-- Étape 5bis — Les clientes ne peuvent plus lister les fichiers du bucket « products ».
-- Les photos restent visibles sur le site (bucket public). Sans risque si relancé.
drop policy if exists "photos_produits_lecture" on storage.objects;
drop policy if exists "photos_produits_lecture_admin" on storage.objects;
create policy "photos_produits_lecture_admin" on storage.objects
  for select to authenticated using (bucket_id = 'products' and public.is_admin());
