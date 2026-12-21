-- =====================================================================
--  Produits repris de la page Instagram @creation.mimi.2
--  À exécuter une fois dans Supabase : SQL Editor → New query → Run.
--
--  Les produits sont créés en état « Masqué » avec un prix à 0 :
--  ils restent invisibles sur le site tant que vous n'avez pas
--  ajouté le prix et les photos, puis choisi l'état « Disponible ».
--  Sans risque si on le relance (les produits déjà créés sont ignorés).
--  Nécessite la catégorie « papillons » (migration 003).
-- =====================================================================
insert into public.products
  (slug, category_id, name_fr, name_en, name_ar,
   description_fr, description_en, description_ar,
   materials_fr, materials_en, materials_ar,
   price, stock, is_unique, status, position)
select v.slug, c.id, v.name_fr, v.name_en, v.name_ar,
       v.description_fr, v.description_en, v.description_ar,
       'Cristal, perles, sequins', 'Crystal, pearls, sequins', 'كريستال، لؤلؤ، ترتر',
       0, 1, true, 'masque', v.position
from (values
  ('broche-oiseau-cristal', 'oiseaux',
   'Broche oiseau en cristal', 'Crystal bird brooch', 'دبوس طائر من الكريستال',
   'Un petit oiseau au ventre jaune et à l''aile bleue, perché sur une fleur blanche, entièrement brodé de cristaux.',
   'A little bird with a yellow breast and a blue wing, perched on a white flower, fully embroidered with crystals.',
   'طائر صغير بصدر أصفر وجناح أزرق، يقف على زهرة بيضاء، مطرّز بالكامل بالكريستال.', 1),
  ('broche-perroquet', 'oiseaux',
   'Broche perroquet', 'Parrot brooch', 'دبوس الببغاء',
   'Un perroquet vert éclatant, brodé de perles et de cristaux aux reflets émeraude.',
   'A bright green parrot, embroidered with pearls and emerald-toned crystals.',
   'ببغاء أخضر لامع، مطرّز باللؤلؤ والكريستال بلمعة زمرّدية.', 2),
  ('broche-grenade', 'fruits',
   'Broche grenade', 'Pomegranate brooch', 'دبوس الرمانة',
   'La grenade, symbole tunisien, brodée de cristaux rouges, de perles nacrées et d''une feuille en sequins verts.',
   'The pomegranate, a Tunisian symbol, embroidered with red crystals, pearls and a green sequin leaf.',
   'الرمانة، رمز تونسي، مطرّزة بالكريستال الأحمر واللؤلؤ وورقة من الترتر الأخضر.', 3),
  ('broche-colibri', 'oiseaux',
   'Broche colibri', 'Hummingbird brooch', 'دبوس الطائر الطنّان',
   'Un colibri en plein vol, en sequins et cristaux bleus, avec une touche orangée.',
   'A hummingbird in flight, in blue sequins and crystals with a touch of orange.',
   'طائر طنّان في الطيران، من الترتر والكريستال الأزرق مع لمسة برتقالية.', 4),
  ('broche-hippocampe', 'animaux-marins',
   'Broche hippocampe', 'Seahorse brooch', 'دبوس فرس البحر',
   'Un hippocampe tout en courbes, brodé de cristaux verts, orange et dorés.',
   'A gracefully curved seahorse, embroidered with green, orange and golden crystals.',
   'فرس بحر بانحناءات أنيقة، مطرّز بالكريستال الأخضر والبرتقالي والذهبي.', 5),
  ('broche-toucan', 'oiseaux',
   'Broche toucan', 'Toucan brooch', 'دبوس الطوقان',
   'Un toucan noir et blanc au bec multicolore, orné d''une fleur blanche et de plumes orange et bleues.',
   'A black and white toucan with a colourful beak, a white flower and orange and blue feathers.',
   'طوقان أسود وأبيض بمنقار ملوّن، مزيّن بزهرة بيضاء وريش برتقالي وأزرق.', 6),
  ('broche-poisson', 'animaux-marins',
   'Broche poisson', 'Fish brooch', 'دبوس السمكة',
   'Un poisson scintillant, brodé à la main de cristaux et de perles.',
   'A sparkling fish, hand-embroidered with crystals and pearls.',
   'سمكة لامعة مطرّزة يدويًا بالكريستال واللؤلؤ.', 7),
  ('broche-papillon', 'papillons',
   'Broche papillon', 'Butterfly brooch', 'دبوس الفراشة',
   'Un papillon aux ailes scintillantes, brodé à la main de cristaux et de sequins.',
   'A butterfly with sparkling wings, hand-embroidered with crystals and sequins.',
   'فراشة بأجنحة لامعة مطرّزة يدويًا بالكريستال والترتر.', 8)
) as v(slug, category_slug, name_fr, name_en, name_ar,
       description_fr, description_en, description_ar, position)
left join public.categories c on c.slug = v.category_slug
on conflict (slug) do nothing;
