-- =====================================================================
--  À exécuter SEULEMENT APRÈS avoir installé et testé la fonction
--  « passer-commande » (Supabase → Edge Functions) avec Turnstile.
--
--  Effet : les visiteurs ne peuvent plus créer de commande ni de demande
--  sur mesure directement ; ils passent obligatoirement par la fonction,
--  qui vérifie la protection anti-robots. L'admin garde l'ajout manuel.
--
--  Pour annuler : exécuter le fichier deverrouiller_commandes.sql
-- =====================================================================
revoke execute on function public.create_order(jsonb) from public, anon;
grant execute on function public.create_order(jsonb) to authenticated, service_role;

drop policy if exists "requests_envoi" on public.custom_requests;
