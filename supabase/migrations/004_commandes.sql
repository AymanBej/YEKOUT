-- =====================================================================
--  Étape 4 — Commandes : emails d'alerte + compteurs pour l'admin
--  À exécuter UNE FOIS dans Supabase : SQL Editor → New query → Run.
--  Sans risque si on le relance.
-- =====================================================================

-- Liste des adresses qui reçoivent l'alerte « nouvelle commande »
alter table public.settings add column if not exists alert_emails text[] not null default '{}';

update public.settings
   set alert_emails = array['yekout.mimi@gmail.com']
 where id = 1 and cardinality(alert_emails) = 0;

-- Nombre de commandes par état (pour le menu et les onglets de l'admin)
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

revoke execute on function public.admin_order_counts() from public, anon;
grant execute on function public.admin_order_counts() to authenticated;
