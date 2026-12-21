-- =====================================================================
--  Étape 2 — Détails des produits (matières en 3 langues + dimensions)
--  À exécuter UNE FOIS dans Supabase : SQL Editor → New query → Run.
--  Sans risque si on le relance (« if not exists »).
-- =====================================================================
alter table public.products add column if not exists materials_fr text;
alter table public.products add column if not exists materials_en text;
alter table public.products add column if not exists materials_ar text;
alter table public.products add column if not exists dimensions  text;  -- ex. « 6 × 5 cm »
