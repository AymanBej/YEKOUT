-- =====================================================================
--  Étape 5 — Avis vérifiés, demandes sur mesure, suivi de commande
--  À exécuter UNE FOIS dans Supabase : SQL Editor → New query → Run.
--  Sans risque si on le relance.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Demandes sur mesure : occasion, date souhaitée, jusqu'à 3 photos
-- ---------------------------------------------------------------------
alter table public.custom_requests add column if not exists occasion     text;
alter table public.custom_requests add column if not exists desired_date date;
alter table public.custom_requests add column if not exists photo_paths  text[] not null default '{}';

do $$ begin
  alter table public.custom_requests add constraint custom_requests_occasion_len
    check (occasion is null or length(occasion) <= 60);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.custom_requests add constraint custom_requests_photos_max
    check (cardinality(photo_paths) <= 3);
exception when duplicate_object then null; end $$;

-- Photos d'inspiration : images seulement, 5 Mo maximum
update storage.buckets
   set file_size_limit = 5242880,
       allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
 where id = 'custom-requests';

-- ---------------------------------------------------------------------
-- Avis : seulement les clientes qui ont reçu leur commande
-- (numéro de commande + téléphone), un avis par produit et par commande.
-- Les avis restent invisibles tant que l'admin ne les a pas validés.
-- ---------------------------------------------------------------------
alter table public.reviews add column if not exists order_id uuid references public.orders (id) on delete set null;
create unique index if not exists reviews_une_fois on public.reviews (order_id, product_id);

drop policy if exists "reviews_envoi" on public.reviews;   -- plus d'envoi direct
revoke insert on public.reviews from anon;

create or replace function public.submit_review(
  p_number text, p_phone text, p_product_id uuid,
  p_name text, p_rating int, p_comment text, p_locale text default 'fr')
returns json
language plpgsql volatile security definer
set search_path = public
as $$
declare
  v_order public.orders;
begin
  select * into v_order from public.orders
   where number = upper(btrim(p_number))
     and customer_phone = public.normalize_phone(p_phone);
  if not found then
    raise exception 'ORDER_NOT_FOUND' using errcode = 'P0001';
  end if;
  if v_order.status not in ('expediee', 'livree') then
    raise exception 'NOT_DELIVERED' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.order_items
                  where order_id = v_order.id and product_id = p_product_id) then
    raise exception 'PRODUCT_NOT_IN_ORDER' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.reviews
              where order_id = v_order.id and product_id = p_product_id) then
    raise exception 'ALREADY_REVIEWED' using errcode = 'P0001';
  end if;

  insert into public.reviews (product_id, order_id, customer_name, rating, comment, locale)
  values (p_product_id, v_order.id, btrim(p_name), p_rating,
          nullif(btrim(coalesce(p_comment, '')), ''),
          case when p_locale in ('fr', 'en', 'ar') then p_locale else 'fr' end);
  return json_build_object('ok', true);
end;
$$;

-- ---------------------------------------------------------------------
-- Suivi de commande : ajoute le produit et « avis déjà donné »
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
                 'name', i.product_name,
                 'quantity', i.quantity,
                 'product_id', i.product_id,
                 'slug', p.slug,
                 'reviewed', exists (select 1 from public.reviews r
                                      where r.order_id = o.id and r.product_id = i.product_id))
                 order by i.product_name), '[]'::json)
              from public.order_items i
              left join public.products p on p.id = i.product_id
              where i.order_id = o.id),
    'history', (select coalesce(json_agg(json_build_object(
                   'status', h.new_status, 'at', h.created_at) order by h.created_at), '[]'::json)
                from public.order_status_history h where h.order_id = o.id)
  )
  from public.orders o
  where o.number = upper(btrim(p_number))
    and o.customer_phone = public.normalize_phone(p_phone);
$$;

-- ---------------------------------------------------------------------
-- Pastilles du menu admin
-- ---------------------------------------------------------------------
create or replace function public.admin_badges()
returns json
language plpgsql stable security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'FORBIDDEN' using errcode = '42501';
  end if;
  return json_build_object(
    'orders',   (select count(*) from public.orders where status = 'nouvelle'),
    'requests', (select count(*) from public.custom_requests where status = 'nouvelle'),
    'reviews',  (select count(*) from public.reviews where not is_approved));
end;
$$;

revoke execute on function public.submit_review(text, text, uuid, text, int, text, text) from public;
grant execute on function public.submit_review(text, text, uuid, text, int, text, text) to anon, authenticated;
revoke execute on function public.admin_badges() from public, anon;
grant execute on function public.admin_badges() to authenticated;
