-- =====================================================================
--  Yekout — import des 44 broches (catégories, produits, photos)
--  AVANT : envoyer le dossier « catalogue » dans Storage → bucket « products ».
--  Puis : SQL Editor → New query → coller tout → Run.
--  Sans risque si on le relance : rien n'est créé en double.
-- =====================================================================

-- 1) Catégories (les existantes sont gardées telles quelles)
insert into public.categories (slug, name_fr, name_en, name_ar, position) values
  ('animaux-marins', 'Animaux marins', 'Sea creatures', 'كائنات بحرية', 3),
  ('oiseaux', 'Oiseaux', 'Birds', 'طيور', 1),
  ('papillons', 'Papillons', 'Butterflies', 'فراشات', 5),
  ('insectes', 'Insectes', 'Insects', 'حشرات', 6),
  ('symboles', 'Symboles', 'Symbols', 'رموز', 7),
  ('colliers', 'Colliers', 'Necklaces', 'قلائد', 8)
on conflict (slug) do nothing;

-- 2) Produits : pièce unique, stock 1, statut disponible
with d (slug, cat, name_fr, name_en, name_ar, price, featured, pos) as (values
  ('crabe-corail', 'animaux-marins', 'Crabe corail', 'Coral crab', 'سلطعون مرجاني', 75, false, 1),
  ('crabe-vert-emeraude', 'animaux-marins', 'Crabe vert émeraude', 'Emerald green crab', 'سلطعون أخضر زمردي', 75, true, 2),
  ('crabe-rouge-rubis', 'animaux-marins', 'Crabe rouge rubis', 'Ruby red crab', 'سلطعون أحمر ياقوتي', 65, false, 3),
  ('homard-bleu-saphir', 'animaux-marins', 'Homard bleu saphir', 'Sapphire blue lobster', 'كركند أزرق ياقوتي', 70, false, 4),
  ('homard-rouge-a-antennes', 'animaux-marins', 'Homard rouge à antennes', 'Red lobster with antennae', 'كركند أحمر بقرون', 70, false, 5),
  ('homard-rouge-rubis', 'animaux-marins', 'Homard rouge rubis', 'Ruby red lobster', 'كركند أحمر ياقوتي', 70, false, 6),
  ('grand-homard-rouge', 'animaux-marins', 'Grand homard rouge', 'Large red lobster', 'كركند أحمر كبير', 110, true, 7),
  ('poissons-dores-a-pampilles', 'animaux-marins', 'Poissons dorés à pampilles (lot de 4)', 'Golden tasselled fish (set of 4)', 'أسماك ذهبية بأهداب (مجموعة من 4)', 120, false, 8),
  ('poisson-multicolore', 'animaux-marins', 'Poisson multicolore', 'Multicolour fish', 'سمكة متعددة الألوان', 60, false, 9),
  ('poisson-corail-a-cristaux', 'animaux-marins', 'Poisson corail à cristaux', 'Coral fish with crystals', 'سمكة مرجانية بالكريستال', 60, false, 10),
  ('tortue-rose-fuchsia', 'animaux-marins', 'Tortue rose fuchsia', 'Fuchsia pink turtle', 'سلحفاة وردية فوشيا', 70, false, 11),
  ('tortue-cristal', 'animaux-marins', 'Tortue cristal', 'Crystal turtle', 'سلحفاة كريستالية', 70, false, 12),
  ('hippocampe-dore', 'animaux-marins', 'Hippocampe doré', 'Golden seahorse', 'حصان البحر الذهبي', 65, false, 13),
  ('etoile-de-mer-lilas', 'animaux-marins', 'Étoile de mer lilas', 'Lilac starfish', 'نجمة بحر ليلكية', 55, false, 14),
  ('etoile-de-mer-corail', 'animaux-marins', 'Étoile de mer corail', 'Coral starfish', 'نجمة بحر مرجانية', 55, false, 15),
  ('coquillage-corail', 'animaux-marins', 'Coquillage corail', 'Coral seashell', 'صدفة مرجانية', 50, false, 16),
  ('collier-coquillages', 'colliers', 'Collier coquillages', 'Seashell necklace', 'قلادة الأصداف', 120, true, 17),
  ('toucan-plumes-arc-en-ciel', 'oiseaux', 'Toucan aux plumes arc-en-ciel', 'Rainbow-feathered toucan', 'طوقان بريش قوس قزح', 95, true, 18),
  ('toucan-noir-a-plumes', 'oiseaux', 'Toucan noir à plumes', 'Black toucan with feathers', 'طوقان أسود بالريش', 90, false, 19),
  ('mesange-cristal', 'oiseaux', 'Mésange cristal', 'Crystal tit bird', 'عصفور كريستالي', 65, false, 20),
  ('colibri-arc-en-ciel', 'oiseaux', 'Colibri arc-en-ciel', 'Rainbow hummingbird', 'طائر طنان بألوان قوس قزح', 70, false, 21),
  ('paon-a-plumes', 'oiseaux', 'Paon à plumes', 'Feathered peacock', 'طاووس بالريش', 110, true, 22),
  ('perroquet-vert-et-or', 'oiseaux', 'Perroquet vert et or', 'Green and gold parrot', 'ببغاء أخضر وذهبي', 80, false, 23),
  ('perroquet-turquoise', 'oiseaux', 'Perroquet turquoise', 'Turquoise parrot', 'ببغاء فيروزي', 80, false, 24),
  ('martin-pecheur-plumes-orange', 'oiseaux', 'Martin-pêcheur aux plumes orange', 'Kingfisher with orange feathers', 'طائر الرفراف بريش برتقالي', 85, false, 25),
  ('papillon-emeraude-et-or', 'papillons', 'Papillon émeraude et or', 'Emerald and gold butterfly', 'فراشة زمردية وذهبية', 70, false, 26),
  ('papillon-jaune-et-fuchsia', 'papillons', 'Papillon jaune et fuchsia', 'Yellow and fuchsia butterfly', 'فراشة صفراء وفوشيا', 60, false, 27),
  ('papillon-jaune-et-saphir', 'papillons', 'Papillon jaune et saphir', 'Yellow and sapphire butterfly', 'فراشة صفراء وياقوتية', 60, false, 28),
  ('papillon-jaune-et-orange', 'papillons', 'Papillon jaune et orange', 'Yellow and orange butterfly', 'فراشة صفراء وبرتقالية', 60, false, 29),
  ('papillon-fuchsia-a-plumes', 'papillons', 'Papillon fuchsia à plumes', 'Fuchsia feathered butterfly', 'فراشة فوشيا بالريش', 80, false, 30),
  ('papillon-corail-et-fuchsia', 'papillons', 'Papillon corail et fuchsia', 'Coral and fuchsia butterfly', 'فراشة مرجانية وفوشيا', 60, false, 31),
  ('papillon-pastel-turquoise', 'papillons', 'Papillon pastel turquoise', 'Pastel turquoise butterfly', 'فراشة فيروزية فاتحة', 60, false, 32),
  ('papillon-vert-anis', 'papillons', 'Papillon vert anis', 'Anise green butterfly', 'فراشة خضراء فاتحة', 60, false, 33),
  ('papillon-multicolore-cristal', 'papillons', 'Papillon multicolore cristal', 'Multicolour crystal butterfly', 'فراشة كريستالية متعددة الألوان', 65, true, 34),
  ('papillon-fuchsia-et-vert', 'papillons', 'Papillon fuchsia et vert', 'Fuchsia and green butterfly', 'فراشة فوشيا وخضراء', 60, false, 35),
  ('papillon-bleu-et-lilas', 'papillons', 'Papillon bleu et lilas', 'Blue and lilac butterfly', 'فراشة زرقاء وليلكية', 60, false, 36),
  ('fleur-papillon-multicolore', 'papillons', 'Fleur-papillon multicolore', 'Multicolour butterfly flower', 'زهرة فراشة متعددة الألوان', 65, false, 37),
  ('scarabee-bleu-et-vert', 'insectes', 'Scarabée bleu et vert', 'Blue and green beetle', 'خنفساء زرقاء وخضراء', 55, false, 38),
  ('abeille-saphir', 'insectes', 'Abeille saphir', 'Sapphire bee', 'نحلة ياقوتية', 50, false, 39),
  ('serpent-dore', 'symboles', 'Serpent doré', 'Golden snake', 'ثعبان ذهبي', 70, false, 40),
  ('main-de-fatma', 'symboles', 'Main de Fatma', 'Hand of Fatima', 'خمسة', 60, false, 41),
  ('oeil-a-plumes-vertes', 'symboles', 'Œil à plumes vertes', 'Eye with green feathers', 'عين بالريش الأخضر', 65, false, 42),
  ('oeil-multicolore', 'symboles', 'Œil multicolore', 'Multicolour eye', 'عين متعددة الألوان', 55, false, 43),
  ('palette-de-peintre', 'symboles', 'Palette de peintre', 'Painter''s palette', 'لوحة ألوان الرسام', 60, false, 44)
)
insert into public.products
  (slug, category_id, name_fr, name_en, name_ar,
   description_fr, description_en, description_ar,
   materials_fr, materials_en, materials_ar,
   price, stock, is_unique, status, is_featured, position)
select d.slug, c.id, d.name_fr, d.name_en, d.name_ar,
  'Broche « ' || d.name_fr || ' » brodée entièrement à la main à Sfax : cristaux, perles et sequins cousus un à un. Pièce unique Yekout.',
  'Hand-embroidered “' || d.name_en || '” brooch made in Sfax: crystals, beads and sequins sewn one by one. A one-of-a-kind Yekout piece.',
  'بروش «' || d.name_ar || '» مطرّز يدويًا بالكامل في صفاقس: كريستال وخرز وترتر مخيط حبّة حبّة. قطعة فريدة من ياقوت.',
  'Cristaux, perles, sequins, brodés main', 'Crystals, beads, sequins, hand-embroidered', 'كريستال، خرز، ترتر، تطريز يدوي',
  d.price, 1, true, 'disponible', d.featured, d.pos
from d left join public.categories c on c.slug = d.cat
on conflict (slug) do nothing;

-- 3) Photo principale de chaque produit (dossier catalogue/ du bucket products)
insert into public.product_photos (product_id, storage_path, alt_fr, alt_en, alt_ar, position)
select p.id, 'catalogue/' || p.slug || '.webp',
       'Broche ' || p.name_fr || ' — Yekout', p.name_en || ' brooch — Yekout', 'بروش ' || p.name_ar || ' — ياقوت', 0
from public.products p
where p.slug in ('crabe-corail', 'crabe-vert-emeraude', 'crabe-rouge-rubis', 'homard-bleu-saphir', 'homard-rouge-a-antennes', 'homard-rouge-rubis', 'grand-homard-rouge', 'poissons-dores-a-pampilles', 'poisson-multicolore', 'poisson-corail-a-cristaux', 'tortue-rose-fuchsia', 'tortue-cristal', 'hippocampe-dore', 'etoile-de-mer-lilas', 'etoile-de-mer-corail', 'coquillage-corail', 'collier-coquillages', 'toucan-plumes-arc-en-ciel', 'toucan-noir-a-plumes', 'mesange-cristal', 'colibri-arc-en-ciel', 'paon-a-plumes', 'perroquet-vert-et-or', 'perroquet-turquoise', 'martin-pecheur-plumes-orange', 'papillon-emeraude-et-or', 'papillon-jaune-et-fuchsia', 'papillon-jaune-et-saphir', 'papillon-jaune-et-orange', 'papillon-fuchsia-a-plumes', 'papillon-corail-et-fuchsia', 'papillon-pastel-turquoise', 'papillon-vert-anis', 'papillon-multicolore-cristal', 'papillon-fuchsia-et-vert', 'papillon-bleu-et-lilas', 'fleur-papillon-multicolore', 'scarabee-bleu-et-vert', 'abeille-saphir', 'serpent-dore', 'main-de-fatma', 'oeil-a-plumes-vertes', 'oeil-multicolore', 'palette-de-peintre')
  and not exists (select 1 from public.product_photos ph
                  where ph.product_id = p.id and ph.storage_path = 'catalogue/' || p.slug || '.webp');

-- 4) Vérification : doit afficher 44 lignes, chacune avec sa photo
select c.name_fr as categorie, p.name_fr, p.price as prix_dt, p.is_featured as accueil, ph.storage_path as photo
from public.products p
left join public.categories c on c.id = p.category_id
left join public.product_photos ph on ph.product_id = p.id
where ph.storage_path like 'catalogue/%'
order by c.position, p.position;
