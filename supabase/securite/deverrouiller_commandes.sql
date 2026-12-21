-- Annule le verrouillage : les visiteurs peuvent de nouveau créer
-- une commande directement (sans passer par la fonction anti-robots).
grant execute on function public.create_order(jsonb) to anon, authenticated, service_role;
