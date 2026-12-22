import { photoUrl } from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

// ---------------------------------------------------------------------
// Données publiques de la boutique (lecture seule, côté visiteur)
// ---------------------------------------------------------------------

export type ShopCategory = {
  id: string;
  slug: string;
  name_fr: string;
  name_en: string | null;
  name_ar: string | null;
  position: number;
};

export type ShopProduct = {
  id: string;
  slug: string;
  category_id: string | null;
  name_fr: string;
  name_en: string | null;
  name_ar: string | null;
  description_fr: string | null;
  description_en: string | null;
  description_ar: string | null;
  materials_fr: string | null;
  materials_en: string | null;
  materials_ar: string | null;
  dimensions: string | null;
  price: number;
  compare_at_price: number | null;
  stock: number;
  is_unique: boolean;
  status: "disponible" | "epuise" | "masque";
  is_featured: boolean;
  position: number;
  created_at: string;
  photos: string[]; // URLs publiques, dans l'ordre
  /** Promotion en cours : pourcentage (10–70) et date de fin (compte à rebours). `price` est alors le prix réduit et `compare_at_price` le prix normal. */
  promo_percent: number | null;
  promo_ends_at: string | null;
};

export type PublicSettings = {
  whatsapp: string | null;
  instagram: string | null;
  freeShippingThreshold: number | null;
  defaultShippingFee: number;
};

export type ShippingRate = { governorate: string; name_fr: string; name_en: string; name_ar: string; price: number };

type Row = Omit<ShopProduct, "photos" | "promo_percent" | "promo_ends_at"> & {
  product_photos: { storage_path: string; position: number }[] | null;
  promo_percent?: number | null;
  promo_price?: number | string | null;
  promo_ends_at?: string | null;
};

const PRODUCT_COLUMNS =
  "id, slug, category_id, name_fr, name_en, name_ar, description_fr, description_en, description_ar, " +
  "materials_fr, materials_en, materials_ar, dimensions, price, compare_at_price, stock, is_unique, status, " +
  "is_featured, position, created_at, product_photos(storage_path, position)";
// Champs calculés par la base (migration 007) : promotion en cours
const PROMO_COLUMNS = ", promo_percent, promo_price, promo_ends_at";
let promoColumns = PROMO_COLUMNS; // vidé si la migration 007 n'est pas encore installée

function toProduct(row: Row): ShopProduct {
  const { product_photos, promo_percent, promo_price, promo_ends_at, ...rest } = row;
  const pct = promo_percent == null || promo_price == null ? null : Number(promo_percent);
  return {
    ...rest,
    price: pct === null ? Number(rest.price) : Number(promo_price),
    compare_at_price: pct !== null ? Number(rest.price) : rest.compare_at_price === null ? null : Number(rest.compare_at_price),
    promo_percent: pct,
    promo_ends_at: pct === null ? null : (promo_ends_at ?? null),
    photos: [...(product_photos ?? [])].sort((a, b) => a.position - b.position).map((p) => photoUrl(p.storage_path)),
  };
}

/** Requête produits ; si la migration 007 manque, on refait la requête sans les promotions. */
async function queryProducts(build: (columns: string) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  let res = await build(PRODUCT_COLUMNS + promoColumns);
  if (res.error && promoColumns && /promo_/.test(res.error.message)) {
    promoColumns = "";
    res = await build(PRODUCT_COLUMNS);
  }
  if (res.error) throw res.error;
  return res.data;
}

/** Tous les produits visibles (les produits masqués ou à 0 DT ne sont jamais affichés). */
export async function fetchProducts(): Promise<ShopProduct[]> {
  const data = await queryProducts((cols) =>
    getSupabase()
      .from("products")
      .select(cols)
      .neq("status", "masque")
      .gt("price", 0)
      .order("position")
      .order("created_at", { ascending: false }),
  );
  return ((data ?? []) as unknown as Row[]).map(toProduct);
}

export async function fetchProduct(slug: string): Promise<ShopProduct | null> {
  const data = await queryProducts((cols) =>
    getSupabase().from("products").select(cols).eq("slug", slug).neq("status", "masque").gt("price", 0).maybeSingle(),
  );
  return data ? toProduct(data as unknown as Row) : null;
}

export async function fetchCategories(): Promise<ShopCategory[]> {
  const { data, error } = await getSupabase()
    .from("categories")
    .select("id, slug, name_fr, name_en, name_ar, position")
    .eq("is_active", true)
    .order("position");
  if (error) throw error;
  return (data ?? []) as ShopCategory[];
}

export async function fetchSettings(): Promise<PublicSettings> {
  const { data } = await getSupabase().rpc("get_public_settings");
  const s = (data ?? {}) as Partial<PublicSettings>;
  return {
    whatsapp: s.whatsapp ?? null,
    instagram: s.instagram ?? null,
    freeShippingThreshold: s.freeShippingThreshold === null || s.freeShippingThreshold === undefined ? null : Number(s.freeShippingThreshold),
    defaultShippingFee: Number(s.defaultShippingFee ?? 7),
  };
}

export async function fetchShippingRates(): Promise<ShippingRate[]> {
  const { data, error } = await getSupabase()
    .from("shipping_rates")
    .select("governorate, name_fr, name_en, name_ar, price")
    .eq("is_active", true)
    .order("position");
  if (error) throw error;
  return ((data ?? []) as ShippingRate[]).map((r) => ({ ...r, price: Number(r.price) }));
}

// ---------------------------------------------------------------------
// Textes traduits : la langue demandée, sinon le français
// ---------------------------------------------------------------------
type Localized = { [key: string]: unknown };

export function tr(item: Localized, field: string, locale: Locale): string {
  const value = item[`${field}_${locale}`];
  if (typeof value === "string" && value.trim() !== "") return value;
  const fallback = item[`${field}_fr`];
  return typeof fallback === "string" ? fallback : "";
}

export function money(value: number, locale: Locale): string {
  const n = new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 3 }).format(value);
  return locale === "ar" ? `${n} د.ت` : locale === "en" ? `${n} TND` : `${n} DT`;
}

/** Nouveau = ajouté il y a moins de 30 jours. */
export function isNew(p: ShopProduct): boolean {
  return Date.now() - new Date(p.created_at).getTime() < 30 * 24 * 3600 * 1000;
}

export function canOrder(p: ShopProduct): boolean {
  return p.status === "disponible" && p.stock > 0;
}

export function maxQuantity(p: { is_unique: boolean; stock: number }): number {
  return p.is_unique ? Math.min(1, p.stock) : Math.min(p.stock, 20);
}

export function whatsappLink(number: string | null, message: string): string | null {
  if (!number) return null;
  return `https://wa.me/${number.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`;
}

export function instagramLink(handle: string | null): string | null {
  if (!handle) return null;
  return `https://www.instagram.com/${handle.replace(/^@/, "")}/`;
}

export const productHref = (locale: Locale, slug: string) => `/${locale}/produit/?p=${encodeURIComponent(slug)}`;
export const collectionHref = (locale: Locale, category?: string) =>
  `/${locale}/collection/${category ? `?c=${encodeURIComponent(category)}` : ""}`;
