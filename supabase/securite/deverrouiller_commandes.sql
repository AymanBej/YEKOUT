-- Annule le verrouillage : les visiteurs peuvent de nouveau créer une
-- commande ou une demande sur mesure directement (sans anti-robots).
grant execute on function public.create_order(jsonb) to anon, authenticated, service_role;

drop policy if exists "requests_envoi" on public.custom_requests;
create policy "requests_envoi" on public.custom_requests
  for insert to anon, authenticated
  with check (status = 'nouvelle' and admin_note is null);
