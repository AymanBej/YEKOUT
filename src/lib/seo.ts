import type { Metadata } from "next";
import { locales, type Locale } from "@/lib/i18n";

// ---------------------------------------------------------------------
// Référencement : titre, description, langues et aperçu de partage de chaque page.
// L'adresse du site vient de la variable de build NEXT_PUBLIC_SITE_URL
// (à passer à https://yekout.tn le jour où le domaine est actif).
// ---------------------------------------------------------------------

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://yekout.aymanbejaoui0.workers.dev").replace(/\/+$/, "");
export const SITE_NAME = "Yekout ياقوت";
export const OG_IMAGE = "/og-image.jpg";

const ogLocale: Record<Locale, string> = { fr: "fr_FR", en: "en_US", ar: "ar_TN" };

type PageKey = "home" | "collection" | "custom" | "track" | "checkout" | "thanks" | "product" | "admin";

const pages: Record<Locale, Record<PageKey, { title: string; description: string }>> = {
  fr: {
    home: {
      title: "Yekout ياقوت · Broches brodées main en cristal, Sfax",
      description:
        "Broches brodées à la main en cristal, perles et sequins : oiseaux, papillons, créatures marines. Pièces uniques, paiement à la livraison partout en Tunisie.",
    },
    collection: {
      title: "La collection de broches · Yekout",
      description: "Toutes nos broches brodées main : oiseaux, papillons, animaux marins, insectes et symboles. Pièces uniques, livrées partout en Tunisie.",
    },
    custom: {
      title: "Broche sur mesure · Yekout",
      description: "Décrivez votre idée, nous la brodons pour vous : une broche personnalisée en cristal, perles et sequins, faite main à Sfax.",
    },
    track: { title: "Suivre ma commande · Yekout", description: "Consultez l'avancement de votre commande Yekout avec votre numéro de commande et votre téléphone." },
    checkout: { title: "Finaliser ma commande · Yekout", description: "Paiement à la livraison, partout en Tunisie." },
    thanks: { title: "Merci pour votre commande · Yekout", description: "Votre commande Yekout est bien enregistrée." },
    product: { title: "Broche brodée main · Yekout", description: "Broche brodée à la main en cristal, perles et sequins. Pièce unique Yekout, paiement à la livraison." },
    admin: { title: "Espace admin · Yekout", description: "" },
  },
  en: {
    home: {
      title: "Yekout ياقوت · Hand-embroidered crystal brooches, Sfax",
      description:
        "Brooches hand-embroidered with crystals, beads and sequins: birds, butterflies, sea creatures. One-of-a-kind pieces, cash on delivery anywhere in Tunisia.",
    },
    collection: {
      title: "The brooch collection · Yekout",
      description: "All our hand-embroidered brooches: birds, butterflies, sea creatures, insects and symbols. One-of-a-kind pieces, delivered across Tunisia.",
    },
    custom: {
      title: "Custom brooch · Yekout",
      description: "Describe your idea and we'll embroider it for you: a personalised crystal, bead and sequin brooch, handmade in Sfax.",
    },
    track: { title: "Track my order · Yekout", description: "Check the progress of your Yekout order with your order number and phone number." },
    checkout: { title: "Checkout · Yekout", description: "Cash on delivery, anywhere in Tunisia." },
    thanks: { title: "Thank you for your order · Yekout", description: "Your Yekout order has been received." },
    product: { title: "Hand-embroidered brooch · Yekout", description: "Brooch hand-embroidered with crystals, beads and sequins. A one-of-a-kind Yekout piece, cash on delivery." },
    admin: { title: "Admin · Yekout", description: "" },
  },
  ar: {
    home: {
      title: "ياقوت Yekout · دبابيس مطرّزة يدويًا بالكريستال، صفاقس",
      description: "دبابيس مطرّزة يدويًا بالكريستال والخرز والترتر: طيور، فراشات، كائنات بحرية. قطع فريدة، والدفع عند الاستلام في كامل تونس.",
    },
    collection: {
      title: "مجموعة الدبابيس · ياقوت",
      description: "كل دبابيسنا المطرّزة يدويًا: طيور، فراشات، كائنات بحرية، حشرات ورموز. قطع فريدة توصَل إلى كامل تونس.",
    },
    custom: {
      title: "دبوس حسب الطلب · ياقوت",
      description: "صِفي فكرتكِ ونطرّزها لكِ: دبوس خاص بالكريستال والخرز والترتر، مصنوع يدويًا في صفاقس.",
    },
    track: { title: "تتبّع طلبي · ياقوت", description: "تابعي حالة طلبكِ من ياقوت برقم الطلب ورقم الهاتف." },
    checkout: { title: "إتمام الطلب · ياقوت", description: "الدفع عند الاستلام في كامل تونس." },
    thanks: { title: "شكرًا على طلبكِ · ياقوت", description: "تمّ تسجيل طلبكِ من ياقوت." },
    product: { title: "دبوس مطرّز يدويًا · ياقوت", description: "دبوس مطرّز يدويًا بالكريستال والخرز والترتر. قطعة فريدة من ياقوت، والدفع عند الاستلام." },
    admin: { title: "لوحة الإدارة · ياقوت", description: "" },
  },
};

/** Pages qui n'ont rien à faire dans Google (panier, commande, suivi, admin). */
const PRIVATE: PageKey[] = ["checkout", "thanks", "track", "admin"];

export function buildMetadata(
  locale: Locale,
  path: string,
  title: string,
  description: string,
  opts: { noindex?: boolean; absoluteTitle?: boolean } = {},
): Metadata {
  const url = `${SITE_URL}/${locale}${path}`;
  const languages: Record<string, string> = {};
  for (const l of locales) languages[l] = `${SITE_URL}/${l}${path}`;
  languages["x-default"] = `${SITE_URL}/fr${path}`;
  return {
    metadataBase: new URL(SITE_URL),
    title: { absolute: title },
    description,
    alternates: { canonical: url, languages },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      title,
      description,
      url,
      locale: ogLocale[locale],
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: SITE_NAME }],
    },
    twitter: { card: "summary_large_image", title, description, images: [OG_IMAGE] },
    robots: opts.noindex ? { index: false, follow: false } : { index: true, follow: true },
  };
}

export function pageMetadata(locale: Locale, key: PageKey, path: string): Metadata {
  const p = pages[locale][key];
  return buildMetadata(locale, path, p.title, p.description, { noindex: PRIVATE.includes(key) });
}
