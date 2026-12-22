import type { Locale } from "@/lib/i18n";

// Textes des promotions côté boutique (3 langues)
const texts = {
  fr: {
    filter: "Promos",
    homeKicker: "Offres du moment",
    homeTitle: "En promotion",
    seeAll: "Toutes les promos",
    save: (v: string) => `Vous économisez ${v}`,
    codeOnlyPromo: "Ce code ne s'applique pas aux broches déjà en promotion.",
    codeNote: "Les codes promo ne s'ajoutent pas aux broches déjà en promotion.",
    emptyPromos: "Aucune promotion pour le moment.",
  },
  en: {
    filter: "On sale",
    homeKicker: "Current offers",
    homeTitle: "On sale",
    seeAll: "All offers",
    save: (v: string) => `You save ${v}`,
    codeOnlyPromo: "This code doesn't apply to brooches already on sale.",
    codeNote: "Promo codes don't apply to brooches already on sale.",
    emptyPromos: "No offers at the moment.",
  },
  ar: {
    filter: "تخفيضات",
    homeKicker: "عروض الآن",
    homeTitle: "تخفيضات",
    seeAll: "كل التخفيضات",
    save: (v: string) => `توفّرين ${v}`,
    codeOnlyPromo: "هذا الرمز لا ينطبق على الدبابيس المخفّضة.",
    codeNote: "رموز التخفيض لا تُضاف إلى الدبابيس المخفّضة.",
    emptyPromos: "لا توجد تخفيضات حاليًا.",
  },
} as const;

export function getPromoText(locale: Locale) {
  return texts[locale];
}

/** « −20 % » (ou « ‎-20% » en arabe, lu correctement de droite à gauche). */
export const pctLabel = (pct: number, locale: Locale) => (locale === "ar" ? `\u200E-${pct}%` : `−${pct} %`);
