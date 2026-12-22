-- =====================================================================
--  Étape 7 — Promotions (réductions de 10 % à 70 %)
--  • Une promotion vise : toute la boutique, des catégories, ou des broches choisies.
--  • Priorité : promo de la broche > promo de sa catégorie > promo boutique
--    (à niveau égal, le plus grand pourcentage).
--  • Prix réduit arrondi au dinar entier (52,500 → 53 DT).
--  • Un code promo ne se cumule jamais avec une promotion.
--  Sans risque si on le relance.
-- =====================================================================

create table if not exists public.promotions (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(btrim(name)) between 1 and 80),
  percent      int  not null check (percent between 10 and 70),
  scope        text not null check (scope in ('boutique', 'categories', 'produits')),
  category_ids uuid[] not null default '{}',
  product_ids  uuid[] not null default '{}',
  starts_at    timestamptz,
  ends_at      timestamptz,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint promotions_dates check (starts_at is null or ends_at is null or ends_at > starts_at)
);

drop trigger if exists promotions_touch on public.promotions;
create trigger promotions_touch before update on public.promotions
  for each row execute function public.touch_updated_at();

alter table public.promotions enable row level security;
drop policy if exists "promotions_admin" on public.promotions;
create policy "promotions_admin" on public.promotions
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Prix d'origine gardé sur chaque ligne de commande : pourcentage de la promo appliquée
alter table public.order_items add column if not exists promo_percent int;

-- ---------------------------------------------------------------------
-- Promotion active d'une broche (ou rien)
-- ---------------------------------------------------------------------
create or replace function public.product_active_promotion(p public.products)
returns public.promotions
language sql stable security definer
set search_path = public
as $$
  select pr.*
    from public.promotions pr
   where pr.is_active
     and (pr.starts_at is null or pr.starts_at <= now())
     and (pr.ends_at   is null or pr.ends_at   >  now())
     and (   (pr.scope = 'produits'   and p.id = any (pr.product_ids))
          or (pr.scope = 'categories' and p.category_id is not null and p.category_id = any (pr.category_ids))
          or  pr.scope = 'boutique')
   order by case pr.scope when 'produits' then 1 when 'categories' then 2 else 3 end,
            pr.percent desc,
            pr.ends_at nulls last
   limit 1
$$;

-- Champs calculés lisibles par le site : products?select=...,promo_percent,promo_price,promo_ends_at
create or replace function public.promo_percent(p public.products)
returns int language sql stable security definer set search_path = public
as $$ select (public.product_active_promotion(p)).percent $$;

create or replace function public.promo_price(p public.products)
returns numeric language sql stable security definer set search_path = public
as $$
  select case when x.percent is null then null
              else round(p.price * (100 - x.percent) / 100.0, 0) end
    from (select (public.product_active_promotion(p)).percent) as x(percent)
$$;

create or replace function public.promo_ends_at(p public.products)
returns timestamptz language sql stable security definer set search_path = public
as $$ select (public.product_active_promotion(p)).ends_at $$;

grant execute on function public.product_active_promotion(public.products) to anon, authenticated;
grant execute on function public.promo_percent(public.products) to anon, authenticated;
grant execute on function public.promo_price(public.products) to anon, authenticated;
grant execute on function public.promo_ends_at(public.products) to anon, authenticated;

-- ---------------------------------------------------------------------
-- Codes promo : calculés seulement sur les broches SANS promotion
-- (le minimum de commande reste vérifié sur tout le panier)
-- ---------------------------------------------------------------------
drop function if exists public.validate_promo(text, numeric);
drop function if exists public.compute_promo_discount(text, numeric);

create or replace function public.compute_promo_discount(p_code text, p_subtotal numeric, p_eligible numeric default null)
returns numeric
language plpgsql stable security definer
set search_path = public
as $$
declare
  promo public.promo_codes;
  base  numeric := coalesce(p_eligible, p_subtotal);
begin
  if p_code is null or btrim(p_code) = '' or base <= 0 then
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
    return round(base * promo.value / 100, 3);
  end if;
  return least(promo.value, base);
end;
$$;

create or replace function public.validate_promo(p_code text, p_subtotal numeric, p_eligible numeric default null)
returns json
language plpgsql stable security definer
set search_path = public
as $$
declare
  d numeric := public.compute_promo_discount(p_code, p_subtotal, p_eligible);
  full_d numeric;
begin
  if d > 0 then
    return json_build_object('valid', true, 'discount', d);
  end if;
  -- Code bon, mais toutes les broches du panier sont déjà en promotion
  full_d := public.compute_promo_discount(p_code, p_subtotal, p_subtotal);
  return json_build_object('valid', false, 'discount', 0,
                           'reason', case when full_d > 0 and coalesce(p_eligible, p_subtotal) <= 0 then 'promo_only' end);
end;
$$;

revoke execute on function public.compute_promo_discount(text, numeric, numeric) from public, anon, authenticated;
grant execute on function public.validate_promo(text, numeric, numeric) to anon, authenticated;

-- ---------------------------------------------------------------------
-- create_order : utilise le prix promotionnel et le code promo non cumulable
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
  v_eligible   numeric(10, 3) := 0;   -- part du panier SANS promotion (seule base du code promo)
  v_unit       numeric(10, 3);
  v_pct        int;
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

    -- Prix réel : prix promotionnel s'il y a une promotion active, sinon prix normal
    v_pct  := public.promo_percent(v_product);
    v_unit := coalesce(public.promo_price(v_product), v_product.price);
    v_subtotal := v_subtotal + v_unit * v_qty;
    if v_pct is null then
      v_eligible := v_eligible + v_unit * v_qty;
    end if;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id,
      'product_name', v_product.name_fr,
      'unit_price', v_unit,
      'promo_percent', v_pct,
      'quantity', v_qty,
      'line_total', v_unit * v_qty);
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

  -- Code promo : jamais cumulé avec une promotion (calculé sur les broches sans promo)
  v_discount := public.compute_promo_discount(v_promo, v_subtotal, v_eligible);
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
    insert into public.order_items (order_id, product_id, product_name, unit_price, promo_percent, quantity, line_total)
    values (v_order.id,
            (v_line ->> 'product_id')::uuid,
            v_line ->> 'product_name',
            (v_line ->> 'unit_price')::numeric,
            (v_line ->> 'promo_percent')::int,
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
