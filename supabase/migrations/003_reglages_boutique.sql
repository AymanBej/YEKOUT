-- =====================================================================
--  Étape 3 — Réglages de la boutique + garde-fou « prix à 0 »
--  À exécuter UNE FOIS dans Supabase : SQL Editor → New query → Run.
--  Sans risque si on le relance.
-- =====================================================================

-- Contacts affichés sur le site, livraison à 7 DT partout, pas de livraison offerte
update public.settings
   set whatsapp = '21699132844',
       instagram = 'creation.mimi.2',
       default_shipping_fee = 7,
       free_shipping_threshold = null
 where id = 1;

update public.shipping_rates set price = 7;

-- Catégorie « Papillons » (déjà créée à la main chez vous : ignorée dans ce cas)
insert into public.categories (slug, name_fr, name_en, name_ar, position)
values ('papillons', 'Papillons', 'Butterflies', 'فراشات', 5)
on conflict (slug) do nothing;

-- Garde-fou : un visiteur ne peut jamais commander un produit dont le prix est 0
-- (produit pas encore prêt). L'admin, lui, peut (commande offerte, échange…).
create or replace function public.order_items_guard()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if new.unit_price <= 0 and not public.is_admin() then
    raise exception 'PRODUCT_NOT_FOUND' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

drop trigger if exists order_items_price_guard on public.order_items;
create trigger order_items_price_guard
  before insert on public.order_items
  for each row execute function public.order_items_guard();

revoke execute on function public.order_items_guard() from public, anon, authenticated;
