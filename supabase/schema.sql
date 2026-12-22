-- =====================================================================
--  YEKOUT ياقوت — Schéma de la base de données (Supabase / PostgreSQL)
--  Étape 1 : toutes les tables du projet + sécurité + fonctions.
--
--  À exécuter UNE SEULE FOIS dans Supabase :  SQL Editor → New query →
--  coller tout ce fichier → Run.
--
--  Principe de sécurité (RLS = Row Level Security) :
--    • un visiteur peut LIRE le catalogue visible et CRÉER une commande
--      (uniquement via la fonction create_order, qui recalcule les prix) ;
--    • il ne peut JAMAIS lire les commandes ni modifier le catalogue ;
--    • seuls les comptes présents dans la table `admins` gèrent tout.
-- =====================================================================

-- (gen_random_uuid() est intégré à PostgreSQL : aucune extension nécessaire)

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.product_status as enum ('disponible', 'epuise', 'masque');
create type public.order_status as enum
  ('nouvelle', 'confirmee', 'en_preparation', 'expediee', 'livree', 'annulee');
create type public.order_source as enum ('site', 'instagram', 'whatsapp', 'telephone', 'autre');
create type public.request_status as enum
  ('nouvelle', 'en_discussion', 'acceptee', 'refusee', 'terminee');
create type public.promo_type as enum ('pourcentage', 'montant');

-- ---------------------------------------------------------------------
-- Admins
-- ---------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create policy "admins_lecture_soi" on public.admins
  for select to authenticated using (user_id = auth.uid());

-- Petite fonction utilitaire : met à jour updated_at automatiquement
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- Catalogue
-- ---------------------------------------------------------------------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name_fr    text not null,
  name_en    text,
  name_ar    text,
  position   int  not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.products (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9-]+$'),
  category_id      uuid references public.categories (id) on delete set null,
  name_fr          text not null,
  name_en          text,
  name_ar          text,
  description_fr   text,
  description_en   text,
  description_ar   text,
  materials_fr     text,                                                -- ex. « Cristal, perles, sequins »
  materials_en     text,
  materials_ar     text,
  dimensions       text,                                                -- ex. « 6 × 5 cm »
  price            numeric(10, 3) not null check (price >= 0),          -- en dinars (DT)
  compare_at_price numeric(10, 3) check (compare_at_price is null or compare_at_price >= 0), -- ancien prix barré
  stock            int not null default 1 check (stock >= 0),
  is_unique        boolean not null default true,                       -- pièce unique
  status           public.product_status not null default 'disponible',
  is_featured      boolean not null default false,                      -- mis en avant sur l'accueil
  position         int not null default 0,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index products_category_idx on public.products (category_id);
create index products_status_idx on public.products (status);
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

create table public.product_photos (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  storage_path text not null,               -- chemin dans le bucket "products"
  alt_fr       text,
  alt_en       text,
  alt_ar       text,
  position     int not null default 0,
  created_at   timestamptz not null default now()
);
create index product_photos_product_idx on public.product_photos (product_id, position);

-- ---------------------------------------------------------------------
-- Livraison, promotions, paramètres
-- ---------------------------------------------------------------------
create table public.shipping_rates (
  governorate text primary key,             -- identifiant (ex. "sfax")
  name_fr     text not null,
  name_en     text not null,
  name_ar     text not null,
  price       numeric(10, 3) not null default 8 check (price >= 0),
  position    int not null default 0,
  is_active   boolean not null default true
);

create table public.promo_codes (
  id         uuid primary key default gen_random_uuid(),
  code       text not null unique check (code = upper(code) and code ~ '^[A-Z0-9_-]{3,30}$'),
  type       public.promo_type not null,
  value      numeric(10, 3) not null check (value > 0),
  min_order  numeric(10, 3) not null default 0 check (min_order >= 0),
  starts_at  timestamptz,
  ends_at    timestamptz,
  max_uses   int check (max_uses is null or max_uses > 0),
  used_count int not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  check (type <> 'pourcentage' or value <= 100)
);

create table public.settings (
  id                      int primary key default 1 check (id = 1),  -- une seule ligne
  alert_email             text,          -- (ancien champ, remplacé par alert_emails)
  alert_emails            text[] not null default '{}',  -- reçoivent les alertes de commande (privé)
  whatsapp                text,          -- ex. 21612345678
  instagram               text,          -- ex. yekout.tn
  free_shipping_threshold numeric(10, 3) check (free_shipping_threshold is null or free_shipping_threshold >= 0),
  default_shipping_fee    numeric(10, 3) not null default 8 check (default_shipping_fee >= 0),
  updated_at              timestamptz not null default now()
);
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Commandes
-- ---------------------------------------------------------------------
create sequence public.order_number_seq start 1;

create table public.orders (
  id             uuid primary key default gen_random_uuid(),
  number         text not null unique
                 default ('YK-' || lpad(nextval('public.order_number_seq')::text, 4, '0')),
  status         public.order_status not null default 'nouvelle',
  source         public.order_source not null default 'site',
  customer_name  text not null check (length(customer_name) between 2 and 120),
  customer_phone text not null check (customer_phone ~ '^[0-9]{8,15}$'),  -- chiffres uniquement
  customer_email text check (customer_email is null or length(customer_email) <= 200),
  governorate    text references public.shipping_rates (governorate),
  city           text check (city is null or length(city) <= 120),
  address        text not null check (length(address) between 5 and 500),
  note           text check (note is null or length(note) <= 1000),
  admin_note     text,
  locale         text not null default 'fr' check (locale in ('fr', 'en', 'ar')),
  subtotal       numeric(10, 3) not null default 0,
  shipping_fee   numeric(10, 3) not null default 0,
  discount       numeric(10, 3) not null default 0,
  total          numeric(10, 3) not null default 0,
  promo_code     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index orders_status_idx on public.orders (status, created_at desc);
create index orders_phone_idx on public.orders (customer_phone);
create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();

create table public.order_items (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders (id) on delete cascade,
  product_id   uuid references public.products (id) on delete set null,
  product_name text not null,                -- copie du nom au moment de la commande
  unit_price   numeric(10, 3) not null check (unit_price >= 0),
  quantity     int not null check (quantity between 1 and 50),
  line_total   numeric(10, 3) not null
);
create index order_items_order_idx on public.order_items (order_id);

create table public.order_status_history (
  id         bigserial primary key,
  order_id   uuid not null references public.orders (id) on delete cascade,
  old_status public.order_status,
  new_status public.order_status not null,
  note       text,
  changed_by uuid,                           -- admin qui a fait le changement (null = client)
  created_at timestamptz not null default now()
);
create index order_status_history_order_idx on public.order_status_history (order_id, created_at);

-- ---------------------------------------------------------------------
-- Créations sur mesure & avis clients
-- ---------------------------------------------------------------------
create table public.custom_requests (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(name) between 2 and 120),
  phone       text not null check (phone ~ '^[0-9]{8,15}$'),
  email       text check (email is null or length(email) <= 200),
  description text not null check (length(description) between 10 and 2000),
  budget      text check (budget is null or length(budget) <= 100),
  photo_path  text,                          -- photo d'inspiration (bucket privé)
  status      public.request_status not null default 'nouvelle',
  admin_note  text,
  locale      text not null default 'fr' check (locale in ('fr', 'en', 'ar')),
  created_at  timestamptz not null default now()
);

create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid references public.products (id) on delete set null,
  customer_name text not null check (length(customer_name) between 2 and 80),
  rating        int not null check (rating between 1 and 5),
  comment       text check (comment is null or length(comment) <= 1000),
  is_approved   boolean not null default false,    -- visible seulement après validation
  locale        text not null default 'fr' check (locale in ('fr', 'en', 'ar')),
  created_at    timestamptz not null default now()
);

-- Les numéros des demandes sur mesure sont normalisés de la même façon
create or replace function public.custom_requests_normalize()
returns trigger language plpgsql as $$
begin
  new.phone := public.normalize_phone(new.phone);
  return new;
end;
$$;

-- =====================================================================
--  SÉCURITÉ (RLS)
-- =====================================================================
alter table public.categories           enable row level security;
alter table public.products             enable row level security;
alter table public.product_photos       enable row level security;
alter table public.shipping_rates       enable row level security;
alter table public.promo_codes          enable row level security;
alter table public.settings             enable row level security;
alter table public.orders               enable row level security;
alter table public.order_items          enable row level security;
alter table public.order_status_history enable row level security;
alter table public.custom_requests      enable row level security;
alter table public.reviews              enable row level security;

-- Autorisations d'accès à l'API (les règles RLS ci-dessous filtrent ensuite
-- ce que chacun voit réellement). Écrites ici pour ne pas dépendre du réglage
-- « Grant API access to new tables automatically » de Supabase.
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.products, public.product_photos,
                public.shipping_rates, public.reviews to anon, authenticated;
grant insert on public.custom_requests, public.reviews to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Catalogue : lecture publique de ce qui est visible, gestion par l'admin
create policy "categories_lecture" on public.categories
  for select using (is_active or public.is_admin());
create policy "categories_admin" on public.categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "products_lecture" on public.products
  for select using (status <> 'masque' or public.is_admin());
create policy "products_admin" on public.products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "photos_lecture" on public.product_photos
  for select using (
    exists (select 1 from public.products p
            where p.id = product_id and (p.status <> 'masque' or public.is_admin()))
  );
create policy "photos_admin" on public.product_photos
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

create policy "shipping_lecture" on public.shipping_rates
  for select using (is_active or public.is_admin());
create policy "shipping_admin" on public.shipping_rates
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Codes promo, paramètres, commandes : admin uniquement
-- (les visiteurs passent par les fonctions validate_promo / get_public_settings / create_order)
create policy "promo_admin" on public.promo_codes
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "settings_admin" on public.settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "orders_admin" on public.orders
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "order_items_admin" on public.order_items
  for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "history_admin" on public.order_status_history
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Sur mesure : un visiteur peut envoyer une demande, seul l'admin la lit
create policy "requests_envoi" on public.custom_requests
  for insert to anon, authenticated
  with check (status = 'nouvelle' and admin_note is null);
create policy "requests_admin" on public.custom_requests
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Avis : un visiteur peut laisser un avis (non publié), lecture des avis validés
create policy "reviews_envoi" on public.reviews
  for insert to anon, authenticated with check (is_approved = false);
create policy "reviews_lecture" on public.reviews
  for select using (is_approved or public.is_admin());
create policy "reviews_admin" on public.reviews
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- =====================================================================
--  FONCTIONS
-- =====================================================================

-- Normalise un numéro : chiffres uniquement, et un numéro tunisien est
-- ramené à ses 8 chiffres (+216 22 333 444 → 22333444), pour que le client
-- puisse le saisir avec ou sans indicatif.
create or replace function public.normalize_phone(p text)
returns text language plpgsql immutable as $$
declare
  d text := regexp_replace(coalesce(p, ''), '[^0-9]', '', 'g');
begin
  if d like '00%' then
    d := substr(d, 3);
  end if;
  if d like '216%' and length(d) = 11 then
    d := substr(d, 4);
  end if;
  return d;
end;
$$;

create trigger custom_requests_phone before insert or update on public.custom_requests
  for each row execute function public.custom_requests_normalize();

-- Paramètres publics (sans l'email d'alerte)
create or replace function public.get_public_settings()
returns json
language sql stable security definer
set search_path = public
as $$
  select json_build_object(
    'whatsapp', s.whatsapp,
    'instagram', s.instagram,
    'freeShippingThreshold', s.free_shipping_threshold,
    'defaultShippingFee', s.default_shipping_fee
  )
  from public.settings s where s.id = 1;
$$;

-- Calcule la réduction d'un code promo pour un sous-total donné (0 si invalide)
create or replace function public.compute_promo_discount(p_code text, p_subtotal numeric)
returns numeric
language plpgsql stable security definer
set search_path = public
as $$
declare
  promo public.promo_codes;
begin
  if p_code is null or btrim(p_code) = '' then
    return 0;
  end if;
  select * into promo from public.promo_codes where code = upper(btrim(p_code));
  if not found
     or not promo.is_active
     or (promo.starts_at is not null and now() < promo.starts_at)
     or (promo.ends_at   is not null and now() > promo.ends_at)
     or (promo.max_uses  is not null and promo.used_count >= promo.max_uses)
     or p_subtotal < promo.min_order then
    return 0;
  end if;
  if promo.type = 'pourcentage' then
    return round(p_subtotal * promo.value / 100, 3);
  end if;
  return least(promo.value, p_subtotal);
end;
$$;

-- Version publique : le panier l'utilise pour afficher la réduction
create or replace function public.validate_promo(p_code text, p_subtotal numeric)
returns json
language plpgsql stable security definer
set search_path = public
as $$
declare
  d numeric := public.compute_promo_discount(p_code, p_subtotal);
begin
  return json_build_object('valid', d > 0, 'discount', d);
end;
$$;

-- ---------------------------------------------------------------------
-- create_order : LA seule porte d'entrée pour créer une commande.
-- Les prix, la livraison et la réduction sont recalculés ici à partir
-- de la base : le navigateur n'envoie que les produits et les quantités.
-- Le stock est réservé dans la même opération (pas de double vente).
--
-- p_order = {
--   "customer_name": "...", "customer_phone": "...", "customer_email": "...",
--   "governorate": "sfax", "city": "...", "address": "...", "note": "...",
--   "locale": "fr", "promo_code": "...",
--   "source": "site",                 -- seul un admin peut mettre autre chose
--   "items": [ { "product_id": "uuid", "quantity": 1 }, ... ]
-- }
-- ---------------------------------------------------------------------
create or replace function public.create_order(p_order jsonb)
returns json
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_admin      boolean := public.is_admin();
  v_items      jsonb   := p_order -> 'items';
  v_item       jsonb;
  v_product    public.products;
  v_qty        int;
  v_subtotal   numeric(10, 3) := 0;
  v_shipping   numeric(10, 3);
  v_discount   numeric(10, 3);
  v_threshold  numeric(10, 3);
  v_default    numeric(10, 3);
  v_gov        text := nullif(btrim(p_order ->> 'governorate'), '');
  v_phone      text := public.normalize_phone(p_order ->> 'customer_phone');
  v_promo      text := nullif(upper(btrim(coalesce(p_order ->> 'promo_code', ''))), '');
  v_source     public.order_source := 'site';
  v_locale     text := coalesce(nullif(p_order ->> 'locale', ''), 'fr');
  v_order      public.orders;
  v_lines      jsonb := '[]'::jsonb;
  v_line       jsonb;
begin
  -- Vérifications de base
  if v_items is null or jsonb_typeof(v_items) <> 'array' or jsonb_array_length(v_items) = 0 then
    raise exception 'EMPTY_CART' using errcode = 'P0001';
  end if;
  if jsonb_array_length(v_items) > 30 then
    raise exception 'TOO_MANY_ITEMS' using errcode = 'P0001';
  end if;
  if v_locale not in ('fr', 'en', 'ar') then
    v_locale := 'fr';
  end if;
  if v_admin and nullif(p_order ->> 'source', '') is not null then
    v_source := (p_order ->> 'source')::public.order_source;   -- commande ajoutée à la main
  end if;
  if v_gov is not null and not exists
     (select 1 from public.shipping_rates where governorate = v_gov and is_active) then
    raise exception 'INVALID_GOVERNORATE' using errcode = 'P0001';
  end if;
  if v_gov is null and not v_admin then
    raise exception 'INVALID_GOVERNORATE' using errcode = 'P0001';
  end if;

  -- Produits : verrouillage, contrôle du stock, calcul du sous-total
  for v_item in select * from jsonb_array_elements(v_items) loop
    v_qty := coalesce((v_item ->> 'quantity')::int, 0);
    if v_qty < 1 or v_qty > 50 then
      raise exception 'INVALID_QUANTITY' using errcode = 'P0001';
    end if;

    select * into v_product from public.products
      where id = (v_item ->> 'product_id')::uuid
      for update;
    -- un produit masqué n'est commandable que par l'admin (vente hors site)
    if not found or (v_product.status = 'masque' and not v_admin) then
      raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0001';
    end if;
    if v_product.status = 'epuise' or v_product.stock < v_qty then
      raise exception 'OUT_OF_STOCK:%', v_product.id using errcode = 'P0001';
    end if;

    update public.products
       set stock  = stock - v_qty,
           status = case when stock - v_qty = 0 and status = 'disponible'
                         then 'epuise'::public.product_status else status end
     where id = v_product.id;

    v_subtotal := v_subtotal + v_product.price * v_qty;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'product_name', v_product.name_fr,
      'unit_price', v_product.price,
      'quantity', v_qty,
      'line_total', v_product.price * v_qty);
  end loop;

  -- Livraison
  select free_shipping_threshold, default_shipping_fee
    into v_threshold, v_default
    from public.settings where id = 1;
  select price into v_shipping from public.shipping_rates where governorate = v_gov;
  v_shipping := coalesce(v_shipping, v_default, 0);
  if v_threshold is not null and v_subtotal >= v_threshold then
    v_shipping := 0;
  end if;

  -- Code promo
  v_discount := public.compute_promo_discount(v_promo, v_subtotal);
  if v_discount > 0 then
    update public.promo_codes set used_count = used_count + 1 where code = v_promo;
  else
    v_promo := null;
  end if;

  -- Enregistrement
  insert into public.orders
    (status, source, customer_name, customer_phone, customer_email, governorate, city,
     address, note, locale, subtotal, shipping_fee, discount, total, promo_code)
  values
    ('nouvelle', v_source,
     btrim(p_order ->> 'customer_name'),
     v_phone,
     nullif(btrim(coalesce(p_order ->> 'customer_email', '')), ''),
     v_gov,
     nullif(btrim(coalesce(p_order ->> 'city', '')), ''),
     btrim(coalesce(p_order ->> 'address', '')),
     nullif(btrim(coalesce(p_order ->> 'note', '')), ''),
     v_locale,
     v_subtotal, v_shipping, v_discount,
     greatest(v_subtotal - v_discount, 0) + v_shipping,
     v_promo)
  returning * into v_order;

  for v_line in select * from jsonb_array_elements(v_lines) loop
    insert into public.order_items (order_id, product_id, product_name, unit_price, quantity, line_total)
    values (v_order.id,
            (v_line ->> 'product_id')::uuid,
            v_line ->> 'product_name',
            (v_line ->> 'unit_price')::numeric,
            (v_line ->> 'quantity')::int,
            (v_line ->> 'line_total')::numeric);
  end loop;

  insert into public.order_status_history (order_id, old_status, new_status, changed_by)
  values (v_order.id, null, 'nouvelle', case when v_admin then auth.uid() end);

  return json_build_object(
    'number', v_order.number,
    'subtotal', v_order.subtotal,
    'shipping_fee', v_order.shipping_fee,
    'discount', v_order.discount,
    'total', v_order.total);
end;
$$;

-- ---------------------------------------------------------------------
-- Changement d'état d'une commande : historique + stock
--   • passage à "annulee"       → le stock est remis en vente
--   • sortie de "annulee"       → le stock est de nouveau réservé
-- ---------------------------------------------------------------------
create or replace function public.on_order_status_change()
returns trigger
language plpgsql security definer
set search_path = public
as $$
declare
  it record;
begin
  if new.status is distinct from old.status then
    if new.status = 'annulee' then
      for it in select product_id, quantity from public.order_items
                where order_id = new.id and product_id is not null loop
        update public.products
           set stock  = stock + it.quantity,
               status = case when status = 'epuise' then 'disponible'::public.product_status else status end
         where id = it.product_id;
      end loop;
    elsif old.status = 'annulee' then
      for it in select product_id, quantity from public.order_items
                where order_id = new.id and product_id is not null loop
        update public.products
           set stock  = stock - it.quantity,
               status = case when stock - it.quantity = 0 then 'epuise'::public.product_status else status end
         where id = it.product_id and stock >= it.quantity;
        if not found then
          raise exception 'OUT_OF_STOCK:%', it.product_id using errcode = 'P0001';
        end if;
      end loop;
    end if;

    insert into public.order_status_history (order_id, old_status, new_status, changed_by)
    values (new.id, old.status, new.status, auth.uid());
  end if;
  return new;
end;
$$;

create trigger orders_status_change
  after update of status on public.orders
  for each row execute function public.on_order_status_change();

-- ---------------------------------------------------------------------
-- Suivi de commande par le client : numéro + téléphone
-- ---------------------------------------------------------------------
create or replace function public.track_order(p_number text, p_phone text)
returns json
language sql stable security definer
set search_path = public
as $$
  select json_build_object(
    'number', o.number,
    'status', o.status,
    'created_at', o.created_at,
    'total', o.total,
    'items', (select coalesce(json_agg(json_build_object(
                 'name', i.product_name, 'quantity', i.quantity) order by i.product_name), '[]'::json)
              from public.order_items i where i.order_id = o.id),
    'history', (select coalesce(json_agg(json_build_object(
                   'status', h.new_status, 'at', h.created_at) order by h.created_at), '[]'::json)
                from public.order_status_history h where h.order_id = o.id)
  )
  from public.orders o
  where o.number = upper(btrim(p_number))
    and o.customer_phone = public.normalize_phone(p_phone);
$$;

-- ---------------------------------------------------------------------
-- Chiffres du tableau de bord (admin uniquement)
-- ---------------------------------------------------------------------
create or replace function public.admin_dashboard_stats()
returns json
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return json_build_object(
    'newOrders',  (select count(*) from public.orders where status = 'nouvelle'),
    'inProgress', (select count(*) from public.orders
                    where status in ('confirmee', 'en_preparation', 'expediee')),
    'revenue',    (select coalesce(sum(total), 0) from public.orders
                    where status <> 'annulee'
                      and created_at >= date_trunc('month', now())),
    'products',   (select count(*) from public.products where status <> 'masque')
  );
end;
$$;

-- Nombre de commandes par état (menu et onglets de l'admin)
create or replace function public.admin_order_counts()
returns json
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return coalesce(
    (select json_object_agg(status, n) from (select status, count(*) as n from public.orders group by status) s),
    '{}'::json);
end;
$$;

-- Droits d'exécution des fonctions
revoke execute on function public.compute_promo_discount(text, numeric) from public, anon, authenticated;
revoke execute on function public.on_order_status_change() from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.get_public_settings() to anon, authenticated;
grant execute on function public.validate_promo(text, numeric) to anon, authenticated;
grant execute on function public.create_order(jsonb) to anon, authenticated;
grant execute on function public.track_order(text, text) to anon, authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
revoke execute on function public.admin_order_counts() from public, anon;
grant execute on function public.admin_order_counts() to authenticated;

-- =====================================================================
--  STOCKAGE DES PHOTOS
-- =====================================================================
insert into storage.buckets (id, name, public)
values ('products', 'products', true),              -- photos des produits : publiques
       ('custom-requests', 'custom-requests', false) -- photos d'inspiration : privées
on conflict (id) do nothing;

-- Bucket public : les photos s'affichent par leur lien public sans policy.
-- La lecture via l'API (liste des fichiers) est réservée à l'admin.
create policy "photos_produits_lecture_admin" on storage.objects
  for select to authenticated using (bucket_id = 'products' and public.is_admin());
create policy "photos_produits_ajout" on storage.objects
  for insert to authenticated with check (bucket_id = 'products' and public.is_admin());
create policy "photos_produits_modif" on storage.objects
  for update to authenticated using (bucket_id = 'products' and public.is_admin());
create policy "photos_produits_suppr" on storage.objects
  for delete to authenticated using (bucket_id = 'products' and public.is_admin());

create policy "inspiration_envoi" on storage.objects
  for insert to anon, authenticated with check (bucket_id = 'custom-requests');
create policy "inspiration_lecture_admin" on storage.objects
  for select to authenticated using (bucket_id = 'custom-requests' and public.is_admin());
create policy "inspiration_suppr_admin" on storage.objects
  for delete to authenticated using (bucket_id = 'custom-requests' and public.is_admin());

-- =====================================================================
--  DONNÉES DE DÉPART
-- =====================================================================
insert into public.settings (id, default_shipping_fee) values (1, 8);

insert into public.categories (slug, name_fr, name_en, name_ar, position) values
  ('oiseaux',         'Oiseaux',         'Birds',         'طيور',          1),
  ('fruits',          'Fruits',          'Fruits',        'فواكه',         2),
  ('animaux-marins',  'Animaux marins',  'Sea creatures', 'كائنات بحرية',  3),
  ('fleurs',          'Fleurs',          'Flowers',       'زهور',          4);

-- Les 24 gouvernorats, avec un tarif de livraison par défaut de 8 DT (modifiable dans l'admin)
insert into public.shipping_rates (governorate, name_fr, name_en, name_ar, position) values
  ('tunis',       'Tunis',        'Tunis',       'تونس',        1),
  ('ariana',      'Ariana',       'Ariana',      'أريانة',      2),
  ('ben-arous',   'Ben Arous',    'Ben Arous',   'بن عروس',     3),
  ('manouba',     'La Manouba',   'Manouba',     'منوبة',       4),
  ('nabeul',      'Nabeul',       'Nabeul',      'نابل',        5),
  ('zaghouan',    'Zaghouan',     'Zaghouan',    'زغوان',       6),
  ('bizerte',     'Bizerte',      'Bizerte',     'بنزرت',       7),
  ('beja',        'Béja',         'Beja',        'باجة',        8),
  ('jendouba',    'Jendouba',     'Jendouba',    'جندوبة',      9),
  ('kef',         'Le Kef',       'Kef',         'الكاف',       10),
  ('siliana',     'Siliana',      'Siliana',     'سليانة',      11),
  ('sousse',      'Sousse',       'Sousse',      'سوسة',        12),
  ('monastir',    'Monastir',     'Monastir',    'المنستير',    13),
  ('mahdia',      'Mahdia',       'Mahdia',      'المهدية',     14),
  ('sfax',        'Sfax',         'Sfax',        'صفاقس',       15),
  ('kairouan',    'Kairouan',     'Kairouan',    'القيروان',    16),
  ('kasserine',   'Kasserine',    'Kasserine',   'القصرين',     17),
  ('sidi-bouzid', 'Sidi Bouzid',  'Sidi Bouzid', 'سيدي بوزيد',  18),
  ('gabes',       'Gabès',        'Gabes',       'قابس',        19),
  ('medenine',    'Médenine',     'Medenine',    'مدنين',       20),
  ('tataouine',   'Tataouine',    'Tataouine',   'تطاوين',      21),
  ('gafsa',       'Gafsa',        'Gafsa',       'قفصة',        22),
  ('tozeur',      'Tozeur',       'Tozeur',      'توزر',        23),
  ('kebili',      'Kébili',       'Kebili',      'قبلي',        24);

-- =====================================================================
--  DERNIÈRE ÉTAPE (après avoir créé votre compte dans Authentication → Users) :
--  remplacez l'email ci-dessous par le vôtre, puis exécutez seulement ces lignes.
--
--  insert into public.admins (user_id)
--  select id from auth.users where email = 'votre-email@exemple.com';
-- =====================================================================
