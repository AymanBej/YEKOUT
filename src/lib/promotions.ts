import type { Locale } from "@/lib/i18n";

// ---------------------------------------------------------------------
// Promotions (−10 % à −70 %) : mêmes règles que la base de données
// (supabase/migrations/007_promotions.sql) pour l'aperçu dans l'admin.
//  • priorité : promo de la broche > promo de la catégorie > promo boutique
//  • à niveau égal : le plus grand pourcentage
//  • prix réduit arrondi au dinar entier
// ---------------------------------------------------------------------

export type PromoScope = "boutique" | "categories" | "produits";

export type Promotion = {
  id: string;
  name: string;
  percent: number;
  scope: PromoScope;
  category_ids: string[];
  product_ids: string[];
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
};

export const PERCENTS = [10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70] as const;

export const SCOPE_RANK: Record<PromoScope, number> = { produits: 1, categories: 2, boutique: 3 };

export function isLive(p: Promotion, now = Date.now()): boolean {
  if (!p.is_active) return false;
  if (p.starts_at && new Date(p.starts_at).getTime() > now) return false;
  if (p.ends_at && new Date(p.ends_at).getTime() <= now) return false;
  return true;
}

export function targets(p: Promotion, product: { id: string; category_id: string | null }): boolean {
  if (p.scope === "boutique") return true;
  if (p.scope === "categories") return !!product.category_id && p.category_ids.includes(product.category_id);
  return p.product_ids.includes(product.id);
}

/** Promotion qui s'applique réellement à une broche (ou null). */
export function resolvePromotion(
  product: { id: string; category_id: string | null },
  promotions: Promotion[],
  now = Date.now(),
): Promotion | null {
  const candidates = promotions.filter((p) => isLive(p, now) && targets(p, product));
  candidates.sort(
    (a, b) =>
      SCOPE_RANK[a.scope] - SCOPE_RANK[b.scope] ||
      b.percent - a.percent ||
      (a.ends_at ? new Date(a.ends_at).getTime() : Infinity) - (b.ends_at ? new Date(b.ends_at).getTime() : Infinity),
  );
  return candidates[0] ?? null;
}

export const discounted = (price: number, percent: number) => Math.round((price * (100 - percent)) / 100);

// ---------------------------------------------------------------------
// Compte à rebours (« Plus que 2 jours »)
// ---------------------------------------------------------------------
const LEFT: Record<Locale, { days: (n: number) => string; hours: (n: number) => string; soon: string; ends: string }> = {
  fr: {
    days: (n) => `Plus que ${n} jour${n > 1 ? "s" : ""}`,
    hours: (n) => `Plus que ${n} h`,
    soon: "Dernières minutes",
    ends: "Fin de la promo",
  },
  en: {
    days: (n) => `${n} day${n > 1 ? "s" : ""} left`,
    hours: (n) => `${n} h left`,
    soon: "Last minutes",
    ends: "Sale ends",
  },
  ar: {
    days: (n) => (n === 1 ? "يوم واحد متبقٍّ" : n === 2 ? "يومان متبقيان" : `${n} أيام متبقية`),
    hours: (n) => `${n} ساعة متبقية`,
    soon: "الدقائق الأخيرة",
    ends: "نهاية التخفيض",
  },
};

/** Texte court du temps restant, ou null si la promo n'a pas de fin (ou est finie). */
export function timeLeft(endsAt: string | null, locale: Locale, now = Date.now()): string | null {
  if (!endsAt) return null;
  const ms = new Date(endsAt).getTime() - now;
  if (ms <= 0) return null;
  const hours = Math.floor(ms / 3_600_000);
  const t = LEFT[locale];
  if (hours >= 48) return t.days(Math.floor(hours / 24));
  if (hours >= 1) return t.hours(hours);
  return t.soon;
}

export const endsLabel = (locale: Locale) => LEFT[locale].ends;
