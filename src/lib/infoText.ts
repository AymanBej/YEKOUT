import type { Locale } from "@/lib/i18n";

// Textes des pages d'information (À propos, Livraison & retours, FAQ, Confidentialité) en 3 langues.

export type InfoBlock = {
  id?: string;
  title?: string;
  paragraphs?: string[];
  list?: string[];
  qa?: { q: string; a: string }[];
};

export type InfoPage = {
  seoTitle: string;
  seoDescription: string;
  kicker: string;
  title: string;
  intro: string;
  blocks: InfoBlock[];
};

export type InfoKey = "about" | "delivery" | "faq" | "privacy";

type Texts = {
  nav: { about: string; delivery: string; faq: string; privacy: string; care: string; info: string };
  cta: { collection: string; custom: string; track: string; whatsapp: string; email: string };
  updated: string;
  pages: Record<InfoKey, InfoPage>;
  notFound: { title: string; text: string; home: string; collection: string };
};

const EMAIL = "yekout.mimi@gmail.com";

const fr: Texts = {
  nav: {
    about: "À propos",
    delivery: "Livraison & retours",
    faq: "FAQ",
    privacy: "Confidentialité",
    care: "Entretien",
    info: "Informations",
  },
  cta: {
    collection: "Découvrir la collection",
    custom: "Demander une création sur mesure",
    track: "Suivre ma commande",
    whatsapp: "Nous écrire sur WhatsApp",
    email: "Nous écrire par email",
  },
  updated: "Dernière mise à jour : décembre 2026",
  pages: {
    about: {
      seoTitle: "L'histoire de Yekout · Broches brodées main à Sfax",
      seoDescription:
        "Yekout, ce sont les broches de Mariem, brodées à la main à Sfax depuis 2024 avec du cristal, des perles et des sequins. Des pièces uniques faites avec patience et amour.",
      kicker: "Notre histoire",
      title: "Brodé avec patience et amour",
      intro:
        "Derrière chaque broche Yekout, il y a Mariem, une aiguille, du fil, et des heures de patience. Bienvenue dans son petit monde qui brille.",
      blocks: [
        {
          title: "Tout a commencé en 2024",
          paragraphs: [
            "À Sfax, Mariem a commencé à broder ses premières broches en 2024. Une perle, puis une autre, puis un cristal… Très vite, les oiseaux, les papillons et les créatures marines ont pris vie entre ses mains.",
            "Aujourd'hui, chaque création qui sort de son atelier garde le même esprit : prendre le temps, choisir chaque perle, et ne rien laisser au hasard.",
          ],
        },
        {
          title: "Pourquoi « Yekout » ?",
          paragraphs: [
            "Yekout, ياقوت, c'est le nom arabe des pierres précieuses comme le rubis et le saphir. Nous voulions que chaque broche soit portée comme un petit bijou précieux : quelque chose qui attire la lumière et les regards.",
          ],
        },
        {
          title: "Une pièce, des heures de travail",
          paragraphs: [
            "Chaque broche est brodée entièrement à la main, point après point. Les cristaux, les perles et les sequins sont cousus un à un, puis la pièce est finie et vérifiée avant de partir chez vous.",
            "La plupart de nos créations sont des pièces uniques : quand une broche trouve sa propriétaire, il n'y en aura jamais une autre exactement pareille.",
          ],
        },
        {
          title: "Ce qui nous tient à cœur",
          list: [
            "Le fait main : rien n'est fabriqué en série.",
            "Des matières choisies avec soin : cristaux, perles et sequins.",
            "Des créations originales, inspirées par la nature et les couleurs.",
            "Le sur mesure : votre idée peut devenir une broche rien qu'à vous.",
          ],
        },
      ],
    },
    delivery: {
      seoTitle: "Livraison & retours · Yekout",
      seoDescription:
        "Livraison partout en Tunisie en 24 à 72 h, paiement à la livraison. Échange possible sous 3 jours si la broche présente un défaut.",
      kicker: "Livraison & retours",
      title: "Votre broche, livrée avec soin",
      intro: "Tout ce qu'il faut savoir sur la livraison, le paiement et les échanges.",
      blocks: [
        {
          title: "Livraison partout en Tunisie",
          list: [
            "Nous livrons dans les 24 gouvernorats.",
            "Délai : 24 à 72 h après la confirmation de votre commande.",
            "Les frais de livraison dépendent de votre gouvernorat. Ils sont affichés avant que vous validiez la commande.",
            "Chaque broche est emballée avec soin pour voyager sans risque.",
          ],
        },
        {
          title: "Confirmation par téléphone",
          paragraphs: [
            "Après votre commande, nous vous appelons pour la confirmer avant l'envoi. Gardez votre téléphone à portée de main : sans confirmation, la commande ne peut pas partir.",
          ],
        },
        {
          title: "Paiement à la livraison",
          paragraphs: [
            "Vous payez en espèces au livreur, à la réception du colis. Aucun paiement en ligne n'est demandé.",
          ],
        },
        {
          title: "Suivre ma commande",
          paragraphs: [
            "Avec votre numéro de commande et votre téléphone, vous pouvez voir à tout moment où en est votre commande sur la page « Suivre ma commande ».",
          ],
        },
        {
          title: "Échange en cas de défaut",
          paragraphs: [
            "Nos broches sont des pièces uniques, faites à la main : elles ne sont ni reprises ni échangées pour un simple changement d'avis.",
            "Si votre broche présente un défaut à la réception, nous vous proposons un échange :",
          ],
          list: [
            "Signalez le défaut dans les 3 jours qui suivent la réception.",
            "Écrivez-nous sur WhatsApp avec votre numéro de commande et une photo du défaut.",
            "La broche ne doit pas avoir été portée ni abîmée après la réception.",
            "Nous vous recontactons pour organiser l'échange.",
          ],
        },
        {
          title: "Créations sur mesure",
          paragraphs: [
            "Une création sur mesure est faite rien que pour vous, d'après votre demande. Elle n'est pas échangeable, sauf en cas de défaut signalé dans les 3 jours.",
          ],
        },
      ],
    },
    faq: {
      seoTitle: "Questions fréquentes & conseils d'entretien · Yekout",
      seoDescription:
        "Commande, paiement à la livraison, délais, pièces uniques, sur mesure et conseils pour garder votre broche Yekout brillante.",
      kicker: "Questions fréquentes",
      title: "On répond à vos questions",
      intro: "Vous ne trouvez pas votre réponse ? Écrivez-nous sur WhatsApp, on vous répond avec plaisir.",
      blocks: [
        {
          title: "Commande & paiement",
          qa: [
            {
              q: "Comment passer commande ?",
              a: "Ajoutez la broche au panier, cliquez sur « Commander » et remplissez vos coordonnées. Nous vous appelons ensuite pour confirmer avant l'envoi.",
            },
            {
              q: "Comment payer ?",
              a: "En espèces, au livreur, à la réception de votre colis. Aucun paiement en ligne n'est demandé.",
            },
            {
              q: "Puis-je offrir une broche en cadeau ?",
              a: "Bien sûr ! Indiquez-le dans la note de votre commande, nous ferons de notre mieux pour une jolie présentation.",
            },
          ],
        },
        {
          title: "Livraison",
          qa: [
            { q: "En combien de temps vais-je recevoir ma broche ?", a: "En 24 à 72 h après la confirmation de votre commande, partout en Tunisie." },
            { q: "Combien coûte la livraison ?", a: "Le prix dépend de votre gouvernorat. Il s'affiche avant que vous validiez la commande." },
            { q: "Comment suivre ma commande ?", a: "Sur la page « Suivre ma commande », avec votre numéro de commande et votre téléphone." },
            { q: "Ma broche a un défaut, que faire ?", a: "Écrivez-nous sur WhatsApp dans les 3 jours suivant la réception, avec une photo. Nous vous proposons un échange." },
          ],
        },
        {
          title: "Nos broches",
          qa: [
            {
              q: "Les broches sont-elles vraiment uniques ?",
              a: "Oui, la plupart n'existent qu'en un seul exemplaire. C'est indiqué « Pièce unique » sur la fiche de la broche.",
            },
            {
              q: "Puis-je commander une broche personnalisée ?",
              a: "Oui ! Sur la page « Sur mesure », décrivez votre idée (animal, fleur, couleurs…). Nous vous recontactons avec un prix et un délai.",
            },
            {
              q: "Comment porter une broche ?",
              a: "Sur une veste, un manteau, un pull, un sac, un foulard ou même un chapeau. Elle donne de l'éclat à n'importe quelle tenue.",
            },
          ],
        },
        {
          id: "entretien",
          title: "Conseils d'entretien",
          paragraphs: ["Votre broche est un petit bijou fait main. Quelques gestes simples la garderont brillante longtemps :"],
          list: [
            "Rangez-la à plat dans sa pochette ou une boîte, séparée de vos autres bijoux, pour éviter les accrocs.",
            "Gardez-la à l'abri de l'humidité et du soleil direct.",
            "Mettez votre parfum, votre crème ou votre laque avant d'accrocher la broche, jamais après.",
            "Pour la nettoyer, utilisez un pinceau doux ou un chiffon microfibre sec. Pas d'eau, pas de produit.",
            "Ne tirez pas sur les franges, les pampilles ou les plumes. Remettez les plumes en forme du bout des doigts.",
            "Retirez toujours la broche avant de laver ou de repasser le vêtement.",
            "Une perle s'est détachée ? Écrivez-nous, nous verrons ensemble comment la réparer.",
          ],
        },
      ],
    },
    privacy: {
      seoTitle: "Politique de confidentialité · Yekout",
      seoDescription: "Quelles informations Yekout collecte, pourquoi, avec qui elles sont partagées et comment exercer vos droits.",
      kicker: "Confidentialité",
      title: "Vos données, en toute transparence",
      intro: "Nous collectons uniquement ce qui est nécessaire pour préparer et livrer votre commande. Rien de plus.",
      blocks: [
        {
          title: "Ce que nous collectons",
          list: [
            "Pour une commande : votre nom, votre téléphone, votre gouvernorat, votre ville, votre adresse et votre note éventuelle.",
            "Pour une demande sur mesure : votre nom, votre téléphone, la description de votre idée et les photos d'inspiration que vous envoyez.",
            "Pour un avis : votre prénom, votre note et votre commentaire.",
          ],
        },
        {
          title: "Pourquoi",
          list: [
            "Préparer, confirmer et livrer votre commande.",
            "Vous recontacter au sujet de votre commande ou de votre demande sur mesure.",
            "Afficher les avis des clientes, après notre validation.",
            "Nous ne vendons jamais vos données et nous ne les utilisons pas pour de la publicité.",
          ],
        },
        {
          title: "Avec qui elles sont partagées",
          list: [
            "Le livreur, uniquement les informations utiles à la livraison.",
            "Nos prestataires techniques, qui hébergent le site et les données : Supabase (base de données), Cloudflare (hébergement et protection contre les robots) et Resend (emails de notification à la boutique). Ils peuvent se trouver hors de Tunisie.",
          ],
        },
        {
          title: "Cookies et stockage",
          paragraphs: [
            "Le site n'utilise ni cookies publicitaires ni outils de suivi. Votre panier et votre choix de langue sont gardés dans votre navigateur, sur votre appareil. La protection Cloudflare Turnstile vérifie que vous n'êtes pas un robot lors de l'envoi d'un formulaire.",
          ],
        },
        {
          title: "Combien de temps",
          paragraphs: [
            "Nous gardons vos informations le temps nécessaire au traitement de votre commande et au suivi de nos ventes, puis nous les supprimons.",
          ],
        },
        {
          title: "Vos droits",
          paragraphs: [
            "Conformément à la loi organique n° 2004-63 du 27 juillet 2004 sur la protection des données personnelles, vous pouvez demander à consulter, corriger ou supprimer vos informations. Écrivez-nous sur WhatsApp ou à " +
              EMAIL +
              ".",
          ],
        },
      ],
    },
  },
  notFound: {
    title: "Cette page s'est envolée",
    text: "La page que vous cherchez n'existe pas ou n'est plus disponible.",
    home: "Retour à l'accueil",
    collection: "Voir la collection",
  },
};

const en: Texts = {
  nav: {
    about: "About",
    delivery: "Delivery & returns",
    faq: "FAQ",
    privacy: "Privacy",
    care: "Care",
    info: "Information",
  },
  cta: {
    collection: "Discover the collection",
    custom: "Request a custom piece",
    track: "Track my order",
    whatsapp: "Message us on WhatsApp",
    email: "Email us",
  },
  updated: "Last updated: December 2026",
  pages: {
    about: {
      seoTitle: "The Yekout story · Hand-embroidered brooches from Sfax",
      seoDescription:
        "Yekout brooches are hand-embroidered by Mariem in Sfax since 2024, with crystals, beads and sequins. One-of-a-kind pieces made with patience and love.",
      kicker: "Our story",
      title: "Embroidered with patience and love",
      intro:
        "Behind every Yekout brooch there is Mariem, a needle, some thread and hours of patience. Welcome to her sparkling little world.",
      blocks: [
        {
          title: "It all began in 2024",
          paragraphs: [
            "In Sfax, Mariem embroidered her very first brooches in 2024. One bead, then another, then a crystal… Before long, birds, butterflies and sea creatures were coming to life in her hands.",
            "Today, every piece that leaves her workshop keeps the same spirit: take the time, choose every bead, leave nothing to chance.",
          ],
        },
        {
          title: "Why “Yekout”?",
          paragraphs: [
            "Yekout, ياقوت, is the Arabic name for precious stones such as ruby and sapphire. We wanted every brooch to be worn like a small precious jewel: something that catches the light and the eye.",
          ],
        },
        {
          title: "One piece, hours of work",
          paragraphs: [
            "Every brooch is embroidered entirely by hand, stitch by stitch. Crystals, beads and sequins are sewn on one at a time, then the piece is finished and checked before it travels to you.",
            "Most of our creations are one of a kind: once a brooch finds its owner, there will never be another exactly like it.",
          ],
        },
        {
          title: "What matters to us",
          list: [
            "Handmade: nothing is mass-produced.",
            "Carefully chosen materials: crystals, beads and sequins.",
            "Original designs, inspired by nature and colour.",
            "Custom work: your idea can become a brooch that is yours alone.",
          ],
        },
      ],
    },
    delivery: {
      seoTitle: "Delivery & returns · Yekout",
      seoDescription:
        "Delivery anywhere in Tunisia within 24 to 72 hours, cash on delivery. Exchange within 3 days if the brooch has a defect.",
      kicker: "Delivery & returns",
      title: "Your brooch, delivered with care",
      intro: "Everything you need to know about delivery, payment and exchanges.",
      blocks: [
        {
          title: "Delivery anywhere in Tunisia",
          list: [
            "We deliver to all 24 governorates.",
            "Delivery time: 24 to 72 hours after your order is confirmed.",
            "Delivery fees depend on your governorate and are shown before you place your order.",
            "Every brooch is carefully packed to travel safely.",
          ],
        },
        {
          title: "Confirmation by phone",
          paragraphs: [
            "After you order, we call you to confirm before shipping. Please keep your phone nearby: without confirmation, the order cannot be sent.",
          ],
        },
        {
          title: "Cash on delivery",
          paragraphs: ["You pay the courier in cash when you receive your parcel. No online payment is required."],
        },
        {
          title: "Track my order",
          paragraphs: [
            "With your order number and phone number, you can check the status of your order at any time on the “Track my order” page.",
          ],
        },
        {
          title: "Exchange for a defect",
          paragraphs: [
            "Our brooches are handmade, one-of-a-kind pieces: they cannot be returned or exchanged simply because you changed your mind.",
            "If your brooch has a defect when it arrives, we offer an exchange:",
          ],
          list: [
            "Report the defect within 3 days of delivery.",
            "Message us on WhatsApp with your order number and a photo of the defect.",
            "The brooch must not have been worn or damaged after delivery.",
            "We will get back to you to arrange the exchange.",
          ],
        },
        {
          title: "Custom pieces",
          paragraphs: [
            "A custom piece is made just for you, based on your request. It cannot be exchanged, except for a defect reported within 3 days.",
          ],
        },
      ],
    },
    faq: {
      seoTitle: "FAQ & care tips · Yekout",
      seoDescription:
        "Ordering, cash on delivery, delivery times, one-of-a-kind pieces, custom work and tips to keep your Yekout brooch sparkling.",
      kicker: "FAQ",
      title: "Your questions, answered",
      intro: "Can't find your answer? Message us on WhatsApp, we'll be happy to help.",
      blocks: [
        {
          title: "Ordering & payment",
          qa: [
            {
              q: "How do I place an order?",
              a: "Add the brooch to your bag, click “Checkout” and fill in your details. We then call you to confirm before shipping.",
            },
            { q: "How do I pay?", a: "In cash, to the courier, when you receive your parcel. No online payment is required." },
            {
              q: "Can I give a brooch as a gift?",
              a: "Of course! Mention it in your order note and we'll do our best to make it look lovely.",
            },
          ],
        },
        {
          title: "Delivery",
          qa: [
            { q: "How long will delivery take?", a: "24 to 72 hours after your order is confirmed, anywhere in Tunisia." },
            { q: "How much is delivery?", a: "It depends on your governorate and is shown before you place your order." },
            { q: "How can I track my order?", a: "On the “Track my order” page, with your order number and phone number." },
            {
              q: "My brooch has a defect, what should I do?",
              a: "Message us on WhatsApp within 3 days of delivery, with a photo. We will offer you an exchange.",
            },
          ],
        },
        {
          title: "Our brooches",
          qa: [
            {
              q: "Are the brooches really one of a kind?",
              a: "Yes, most of them exist in a single piece. It says “One of a kind” on the brooch's page.",
            },
            {
              q: "Can I order a personalised brooch?",
              a: "Yes! On the “Custom” page, describe your idea (animal, flower, colours…). We will get back to you with a price and a timeframe.",
            },
            {
              q: "How do I wear a brooch?",
              a: "On a jacket, a coat, a jumper, a bag, a scarf or even a hat. It adds sparkle to any outfit.",
            },
          ],
        },
        {
          id: "entretien",
          title: "Care tips",
          paragraphs: ["Your brooch is a small handmade jewel. A few simple habits will keep it sparkling for a long time:"],
          list: [
            "Store it flat in its pouch or a box, away from your other jewellery, to avoid snags.",
            "Keep it away from moisture and direct sunlight.",
            "Put on perfume, cream or hairspray before pinning the brooch, never after.",
            "To clean it, use a soft brush or a dry microfibre cloth. No water, no cleaning products.",
            "Don't pull on fringes, tassels or feathers. Reshape feathers gently with your fingertips.",
            "Always remove the brooch before washing or ironing the garment.",
            "Lost a bead? Message us and we'll see together how to repair it.",
          ],
        },
      ],
    },
    privacy: {
      seoTitle: "Privacy policy · Yekout",
      seoDescription: "What information Yekout collects, why, who it is shared with and how to exercise your rights.",
      kicker: "Privacy",
      title: "Your data, fully transparent",
      intro: "We only collect what is needed to prepare and deliver your order. Nothing more.",
      blocks: [
        {
          title: "What we collect",
          list: [
            "For an order: your name, phone number, governorate, city, address and any note you add.",
            "For a custom request: your name, phone number, the description of your idea and any inspiration photos you send.",
            "For a review: your first name, your rating and your comment.",
          ],
        },
        {
          title: "Why",
          list: [
            "To prepare, confirm and deliver your order.",
            "To contact you about your order or your custom request.",
            "To display customer reviews, after we approve them.",
            "We never sell your data and we do not use it for advertising.",
          ],
        },
        {
          title: "Who it is shared with",
          list: [
            "The courier, only with the information needed for delivery.",
            "Our technical providers, who host the website and the data: Supabase (database), Cloudflare (hosting and bot protection) and Resend (notification emails to the shop). They may be located outside Tunisia.",
          ],
        },
        {
          title: "Cookies and storage",
          paragraphs: [
            "This website uses no advertising cookies and no tracking tools. Your bag and your language choice are kept in your browser, on your device. Cloudflare Turnstile checks that you are not a robot when you submit a form.",
          ],
        },
        {
          title: "How long",
          paragraphs: [
            "We keep your information for as long as needed to process your order and keep track of our sales, then we delete it.",
          ],
        },
        {
          title: "Your rights",
          paragraphs: [
            "Under Tunisian Organic Law No. 2004-63 of 27 July 2004 on the protection of personal data, you can ask to see, correct or delete your information. Message us on WhatsApp or write to " +
              EMAIL +
              ".",
          ],
        },
      ],
    },
  },
  notFound: {
    title: "This page has flown away",
    text: "The page you are looking for does not exist or is no longer available.",
    home: "Back to home",
    collection: "See the collection",
  },
};

const ar: Texts = {
  nav: {
    about: "من نحن",
    delivery: "التوصيل والإرجاع",
    faq: "الأسئلة الشائعة",
    privacy: "الخصوصية",
    care: "العناية",
    info: "معلومات",
  },
  cta: {
    collection: "اكتشفي المجموعة",
    custom: "اطلبي قطعة حسب الطلب",
    track: "تتبّع طلبي",
    whatsapp: "راسلينا على واتساب",
    email: "راسلينا عبر البريد الإلكتروني",
  },
  updated: "آخر تحديث: ديسمبر 2026",
  pages: {
    about: {
      seoTitle: "قصة ياقوت · دبابيس مطرّزة يدويًا في صفاقس",
      seoDescription:
        "دبابيس ياقوت تطرّزها مريم يدويًا في صفاقس منذ 2024 بالكريستال والخرز والترتر. قطع فريدة مصنوعة بصبر وحبّ.",
      kicker: "قصتنا",
      title: "مطرّزة بصبر وحبّ",
      intro: "وراء كل دبوس من ياقوت، هناك مريم، وإبرة، وخيط، وساعات طويلة من الصبر. أهلًا بكِ في عالمها الصغير المتلألئ.",
      blocks: [
        {
          title: "البداية كانت سنة 2024",
          paragraphs: [
            "في صفاقس، طرّزت مريم أولى دبابيسها سنة 2024. حبّة خرز، ثم أخرى، ثم حبّة كريستال… وسرعان ما بدأت الطيور والفراشات وكائنات البحر تنبض بالحياة بين يديها.",
            "واليوم، تحمل كل قطعة تخرج من ورشتها الروح نفسها: أن نأخذ وقتنا، وأن نختار كل حبّة بعناية، وألّا نترك شيئًا للصدفة.",
          ],
        },
        {
          title: "لماذا «ياقوت»؟",
          paragraphs: [
            "الياقوت هو اسم الأحجار الكريمة مثل الياقوت الأحمر والأزرق. أردنا أن يُلبَس كل دبوس كجوهرة صغيرة ثمينة: قطعة تجذب الضوء والأنظار.",
          ],
        },
        {
          title: "قطعة واحدة، وساعات من العمل",
          paragraphs: [
            "كل دبوس مطرّز يدويًا بالكامل، غرزة بعد غرزة. نخيط الكريستال والخرز والترتر حبّة حبّة، ثم نُنهي القطعة ونتحقّق منها قبل أن تصل إليكِ.",
            "معظم إبداعاتنا قطع فريدة: حين يجد الدبوس صاحبته، لن يوجد دبوس آخر مثله تمامًا.",
          ],
        },
        {
          title: "ما يهمّنا",
          list: [
            "العمل اليدوي: لا شيء مصنوع بالجملة.",
            "خامات مختارة بعناية: كريستال وخرز وترتر.",
            "تصاميم أصلية مستوحاة من الطبيعة والألوان.",
            "الطلبات الخاصة: فكرتكِ يمكن أن تصبح دبوسًا لكِ وحدكِ.",
          ],
        },
      ],
    },
    delivery: {
      seoTitle: "التوصيل والإرجاع · ياقوت",
      seoDescription: "توصيل إلى كامل تونس خلال 24 إلى 72 ساعة، والدفع عند الاستلام. استبدال ممكن خلال 3 أيام إذا كان في الدبوس عيب.",
      kicker: "التوصيل والإرجاع",
      title: "دبوسكِ يصلكِ بكل عناية",
      intro: "كل ما تحتاجين معرفته عن التوصيل والدفع والاستبدال.",
      blocks: [
        {
          title: "توصيل إلى كامل تونس",
          list: [
            "نوصّل إلى الولايات الأربع والعشرين.",
            "مدة التوصيل: من 24 إلى 72 ساعة بعد تأكيد الطلب.",
            "تختلف معاليم التوصيل حسب الولاية، وتظهر قبل تأكيد الطلب.",
            "نغلّف كل دبوس بعناية ليصل سالمًا.",
          ],
        },
        {
          title: "التأكيد عبر الهاتف",
          paragraphs: [
            "بعد الطلب، نتصل بكِ لتأكيده قبل الإرسال. أبقي هاتفكِ قريبًا منكِ: دون تأكيد لا يمكن إرسال الطلب.",
          ],
        },
        {
          title: "الدفع عند الاستلام",
          paragraphs: ["تدفعين نقدًا لعامل التوصيل عند استلام الطرد. لا نطلب أي دفع عبر الإنترنت."],
        },
        {
          title: "تتبّع طلبي",
          paragraphs: ["برقم الطلب ورقم هاتفكِ، يمكنكِ معرفة حالة طلبكِ في أي وقت من صفحة «تتبّع طلبي»."],
        },
        {
          title: "الاستبدال في حالة وجود عيب",
          paragraphs: [
            "دبابيسنا قطع فريدة مصنوعة يدويًا: لا تُرجَع ولا تُستبدَل لمجرّد تغيير الرأي.",
            "إذا كان في دبوسكِ عيب عند الاستلام، نقترح عليكِ الاستبدال:",
          ],
          list: [
            "أعلمينا بالعيب خلال 3 أيام من الاستلام.",
            "راسلينا على واتساب برقم الطلب وصورة للعيب.",
            "يجب ألّا يكون الدبوس قد لُبس أو تضرّر بعد الاستلام.",
            "نتصل بكِ لترتيب الاستبدال.",
          ],
        },
        {
          title: "القطع حسب الطلب",
          paragraphs: ["القطعة حسب الطلب تُصنع لكِ وحدكِ حسب طلبكِ، ولا تُستبدَل إلّا في حالة عيب يُعلَن عنه خلال 3 أيام."],
        },
      ],
    },
    faq: {
      seoTitle: "الأسئلة الشائعة ونصائح العناية · ياقوت",
      seoDescription: "الطلب، الدفع عند الاستلام، مدة التوصيل، القطع الفريدة، الطلبات الخاصة، ونصائح للحفاظ على لمعان دبوسكِ.",
      kicker: "الأسئلة الشائعة",
      title: "نجيب عن أسئلتكِ",
      intro: "لم تجدي الإجابة؟ راسلينا على واتساب، يسعدنا الردّ عليكِ.",
      blocks: [
        {
          title: "الطلب والدفع",
          qa: [
            {
              q: "كيف أطلب؟",
              a: "أضيفي الدبوس إلى السلة، اضغطي على «اطلبي» واملئي معلوماتكِ. ثم نتصل بكِ لتأكيد الطلب قبل الإرسال.",
            },
            { q: "كيف أدفع؟", a: "نقدًا لعامل التوصيل عند استلام الطرد. لا نطلب أي دفع عبر الإنترنت." },
            { q: "هل يمكنني تقديم دبوس كهدية؟", a: "بالتأكيد! اكتبي ذلك في ملاحظة الطلب، وسنبذل جهدنا ليكون التقديم جميلًا." },
          ],
        },
        {
          title: "التوصيل",
          qa: [
            { q: "متى يصلني الدبوس؟", a: "خلال 24 إلى 72 ساعة بعد تأكيد الطلب، في كامل تونس." },
            { q: "كم ثمن التوصيل؟", a: "يختلف حسب الولاية، ويظهر قبل تأكيد الطلب." },
            { q: "كيف أتتبّع طلبي؟", a: "من صفحة «تتبّع طلبي»، برقم الطلب ورقم هاتفكِ." },
            { q: "في الدبوس عيب، ماذا أفعل؟", a: "راسلينا على واتساب خلال 3 أيام من الاستلام مع صورة، ونقترح عليكِ الاستبدال." },
          ],
        },
        {
          title: "دبابيسنا",
          qa: [
            { q: "هل الدبابيس فريدة فعلًا؟", a: "نعم، معظمها موجود في نسخة واحدة فقط، وتجدين عبارة «قطعة فريدة» في صفحة الدبوس." },
            {
              q: "هل يمكنني طلب دبوس خاص بي؟",
              a: "نعم! في صفحة «حسب الطلب»، صِفي فكرتكِ (حيوان، زهرة، ألوان…) وسنتصل بكِ بالسعر والمدة.",
            },
            { q: "كيف ألبس الدبوس؟", a: "على سترة أو معطف أو كنزة أو حقيبة أو وشاح أو حتى قبعة. يضيف لمعانًا إلى أي إطلالة." },
          ],
        },
        {
          id: "entretien",
          title: "نصائح العناية",
          paragraphs: ["دبوسكِ جوهرة صغيرة مصنوعة يدويًا. بعض العادات البسيطة تحافظ على لمعانه طويلًا:"],
          list: [
            "احفظيه مسطّحًا في كيسه أو في علبة، بعيدًا عن مجوهراتكِ الأخرى، حتى لا يعلق بها.",
            "أبعديه عن الرطوبة وأشعة الشمس المباشرة.",
            "ضعي العطر أو الكريم أو مثبّت الشعر قبل تثبيت الدبوس، وليس بعده.",
            "لتنظيفه، استعملي فرشاة ناعمة أو قطعة قماش ميكروفايبر جافة. لا ماء ولا مواد تنظيف.",
            "لا تشدّي الأهداب أو الشراشيب أو الريش، وأعيدي تشكيل الريش بلطف بأطراف أصابعكِ.",
            "انزعي الدبوس دائمًا قبل غسل الملابس أو كيّها.",
            "سقطت حبّة خرز؟ راسلينا ونرى معًا كيف نصلحها.",
          ],
        },
      ],
    },
    privacy: {
      seoTitle: "سياسة الخصوصية · ياقوت",
      seoDescription: "ما المعلومات التي يجمعها ياقوت، ولماذا، ومع من تُشارَك، وكيف تمارسين حقوقكِ.",
      kicker: "الخصوصية",
      title: "بياناتكِ بكل شفافية",
      intro: "نجمع فقط ما نحتاجه لتحضير طلبكِ وتوصيله، لا أكثر.",
      blocks: [
        {
          title: "ما الذي نجمعه",
          list: [
            "عند الطلب: الاسم، رقم الهاتف، الولاية، المدينة، العنوان، وملاحظتكِ إن وُجدت.",
            "عند طلب قطعة خاصة: الاسم، رقم الهاتف، وصف فكرتكِ، وصور الإلهام التي ترسلينها.",
            "عند كتابة رأي: اسمكِ الأول، تقييمكِ، وتعليقكِ.",
          ],
        },
        {
          title: "لماذا",
          list: [
            "لتحضير طلبكِ وتأكيده وتوصيله.",
            "للتواصل معكِ بخصوص طلبكِ أو طلبكِ الخاص.",
            "لعرض آراء الحريفات بعد موافقتنا عليها.",
            "لا نبيع بياناتكِ أبدًا، ولا نستعملها للإشهار.",
          ],
        },
        {
          title: "مع من نشاركها",
          list: [
            "عامل التوصيل، فقط المعلومات اللازمة للتوصيل.",
            "مزوّدونا التقنيون الذين يستضيفون الموقع والبيانات: Supabase (قاعدة البيانات)، وCloudflare (الاستضافة والحماية من الروبوتات)، وResend (رسائل التنبيه إلى المتجر). قد يكونون خارج تونس.",
          ],
        },
        {
          title: "ملفات تعريف الارتباط والتخزين",
          paragraphs: [
            "لا يستعمل الموقع ملفات تعريف ارتباط إشهارية ولا أدوات تتبّع. تُحفَظ سلتكِ واختيار اللغة في متصفحكِ على جهازكِ. وتتحقّق حماية Cloudflare Turnstile من أنكِ لستِ روبوتًا عند إرسال أي استمارة.",
          ],
        },
        {
          title: "مدة الحفظ",
          paragraphs: ["نحتفظ بمعلوماتكِ طوال المدة اللازمة لمعالجة طلبكِ ومتابعة مبيعاتنا، ثم نحذفها."],
        },
        {
          title: "حقوقكِ",
          paragraphs: [
            "طبقًا للقانون الأساسي عدد 63 لسنة 2004 المؤرّخ في 27 جويلية 2004 المتعلّق بحماية المعطيات الشخصية، يمكنكِ طلب الاطلاع على معلوماتكِ أو تصحيحها أو حذفها. راسلينا على واتساب أو على " +
              EMAIL +
              ".",
          ],
        },
      ],
    },
  },
  notFound: {
    title: "هذه الصفحة طارت بعيدًا",
    text: "الصفحة التي تبحثين عنها غير موجودة أو لم تعد متاحة.",
    home: "العودة إلى الرئيسية",
    collection: "مشاهدة المجموعة",
  },
};

const texts: Record<Locale, Texts> = { fr, en, ar };

export function getInfoText(locale: Locale): Texts {
  return texts[locale];
}

export const SHOP_EMAIL = EMAIL;

/** Adresse de chaque page d'information (même chemin dans les 3 langues). */
export const infoPath: Record<InfoKey, string> = {
  about: "/a-propos/",
  delivery: "/livraison/",
  faq: "/faq/",
  privacy: "/confidentialite/",
};
