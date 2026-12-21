-- =====================================================================
--  À exécuter SEULEMENT APRÈS avoir installé et testé la fonction
--  « passer-commande » (Supabase → Edge Functions) avec Turnstile.
--
--  Effet : les visiteurs ne peuvent plus créer de commande directement ;
--  ils passent obligatoirement par la fonction, qui vérifie la protection
--  anti-robots avant d'enregistrer. L'admin garde l'ajout manuel.
--
--  Pour annuler : exécuter le fichier deverrouiller_commandes.sql
-- =====================================================================
revoke execute on function public.create_order(jsonb) from public, anon;
grant execute on function public.create_order(jsonb) to authenticated, service_role;
