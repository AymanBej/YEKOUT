import { getSupabase } from "@/lib/supabase";

// ---------------------------------------------------------------------
// Types (miroir des tables de supabase/schema.sql)
// ---------------------------------------------------------------------
export type ProductStatus = "disponible" | "epuise" | "masque";

export type Category = {
  id: string;
  slug: string;
  name_fr: string;
  name_en: string | null;
  name_ar: string | null;
  position: number;
  is_active: boolean;
};

export type Photo = {
  id: string;
  product_id: string;
  storage_path: string;
  position: number;
};

export type Product = {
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
  status: ProductStatus;
  is_featured: boolean;
  position: number;
  created_at: string;
  updated_at: string;
  product_photos?: Photo[];
  categories?: { name_fr: string } | null;
};

export const STATUS_LABELS: Record<ProductStatus, string> = {
  disponible: "Disponible",
  epuise: "Épuisé",
  masque: "Masqué",
};

export const PHOTO_BUCKET = "products";

// ---------------------------------------------------------------------
// Utilitaires
// ---------------------------------------------------------------------

/** « Broche Perroquet bleu ! » → « broche-perroquet-bleu » */
export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** Trouve un identifiant d'URL libre : broche-perroquet, broche-perroquet-2… */
export async function uniqueSlug(base: string, table: "products" | "categories", exceptId?: string) {
  const root = slugify(base) || "produit";
  const { data } = await getSupabase().from(table).select("id, slug").like("slug", `${root}%`);
  const taken = new Set((data ?? []).filter((r) => r.id !== exceptId).map((r) => r.slug as string));
  if (!taken.has(root)) return root;
  for (let i = 2; i < 1000; i++) {
    if (!taken.has(`${root}-${i}`)) return `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

export function photoUrl(path: string): string {
  return getSupabase().storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

export function formatPrice(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return `${new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 3 }).format(value)} DT`;
}

/**
 * Réduit une photo avant l'envoi : 1600 px maximum, format WebP.
 * Une photo de téléphone (3–8 Mo) devient ~150–400 Ko : le site reste rapide
 * et l'espace gratuit Supabase (1 Go) suffit pour des milliers de photos.
 */
export async function compressImage(file: File, maxSize = 1600, quality = 0.82, type = "image/webp"): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas indisponible");
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));
  // Certains Safari ne savent pas créer de WebP : ils renvoient un PNG lourd → JPEG à la place
  if (blob && blob.type !== type) blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
  if (!blob) throw new Error("Compression impossible");
  return blob;
}

/** Compresse puis envoie une photo ; renvoie son chemin dans le stockage. */
export async function uploadPhoto(productId: string, file: File): Promise<string> {
  const blob = await compressImage(file);
  const path = `${productId}/${crypto.randomUUID()}.${blob.type === "image/webp" ? "webp" : "jpg"}`;
  const { error } = await getSupabase()
    .storage.from(PHOTO_BUCKET)
    .upload(path, blob, { contentType: blob.type, cacheControl: "31536000", upsert: false });
  if (error) throw error;
  return path;
}

/** Message d'erreur lisible à partir d'une erreur Supabase. */
export function errorText(err: unknown): string {
  if (!err) return "Erreur inconnue.";
  const message = typeof err === "object" && err && "message" in err ? String((err as { message: unknown }).message) : String(err);
  if (message.includes("duplicate key")) return "Cet élément existe déjà (nom ou identifiant en double).";
  if (message.includes("violates check constraint")) return "Une valeur n'est pas valide (prix ou stock négatif ?).";
  if (message.toLowerCase().includes("row-level security")) return "Action refusée : votre compte n'a pas les droits admin.";
  if (message.toLowerCase().includes("fetch")) return "Connexion impossible. Vérifiez votre accès à internet.";
  return message;
}

// ---------------------------------------------------------------------
// Commandes
// ---------------------------------------------------------------------
export type OrderStatus = "nouvelle" | "confirmee" | "en_preparation" | "expediee" | "livree" | "annulee";
export type OrderSource = "site" | "instagram" | "whatsapp" | "telephone" | "autre";

export type OrderItem = {
  id: string;
  product_id: string | null;
  product_name: string;
  unit_price: number;
  /** Promotion appliquée au moment de la commande (−10 à −70 %), sinon null */
  promo_percent?: number | null;
  quantity: number;
  line_total: number;
};

export type Order = {
  id: string;
  number: string;
  status: OrderStatus;
  source: OrderSource;
  customer_name: string;
  customer_phone: string;
  customer_email: string | null;
  governorate: string | null;
  city: string | null;
  address: string;
  note: string | null;
  admin_note: string | null;
  locale: "fr" | "en" | "ar";
  subtotal: number;
  shipping_fee: number;
  discount: number;
  total: number;
  promo_code: string | null;
  created_at: string;
  updated_at: string;
  order_items?: OrderItem[];
  shipping_rates?: { name_fr: string } | null;
};

export type StatusEvent = {
  id: number;
  old_status: OrderStatus | null;
  new_status: OrderStatus;
  changed_by: string | null;
  created_at: string;
};

export const ORDER_STATUSES: OrderStatus[] = ["nouvelle", "confirmee", "en_preparation", "expediee", "livree", "annulee"];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  nouvelle: "Nouvelle",
  confirmee: "Confirmée",
  en_preparation: "En préparation",
  expediee: "Expédiée",
  livree: "Livrée",
  annulee: "Annulée",
};

export const ORDER_STATUS_STYLE: Record<OrderStatus, string> = {
  nouvelle: "bg-sky-100 text-sky-900",
  confirmee: "bg-indigo-50 text-indigo-900",
  en_preparation: "bg-amber-50 text-amber-900",
  expediee: "bg-violet-50 text-violet-900",
  livree: "bg-emerald-50 text-emerald-800",
  annulee: "bg-zinc-100 text-zinc-600",
};

/** Étape suivante proposée en un clic. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  nouvelle: "confirmee",
  confirmee: "en_preparation",
  en_preparation: "expediee",
  expediee: "livree",
};

export const NEXT_ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  nouvelle: "Confirmer la commande",
  confirmee: "Passer en préparation",
  en_preparation: "Marquer expédiée",
  expediee: "Marquer livrée",
};

export const SOURCE_LABELS: Record<OrderSource, string> = {
  site: "Site",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  telephone: "Téléphone",
  autre: "Autre",
};

export function formatDate(iso: string, withTime = true): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Tunis",
  }).format(new Date(iso));
}

/** 22333444 → 22 333 444 */
export function formatPhone(phone: string): string {
  return phone.length === 8 ? phone.replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3") : phone;
}

export function whatsappTo(phone: string, text = ""): string {
  const intl = phone.length === 8 ? `216${phone}` : phone;
  return `https://wa.me/${intl}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/** Fichier CSV lisible directement par Excel (UTF-8 + « ; »). */
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => {
    if (v === null || v === undefined) return "";
    if (typeof v === "number") return String(v).replace(".", ",");
    const s = String(v);
    return /[";\n\r]/.test(s) || /^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"` : s;
  };
  const text = "\uFEFF" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Traduit les erreurs de commande de la base en français. */
export function orderErrorText(err: unknown): string {
  const msg = typeof err === "object" && err && "message" in err ? String((err as { message: unknown }).message) : String(err ?? "");
  if (msg.includes("OUT_OF_STOCK")) return "Stock insuffisant pour un des produits.";
  if (msg.includes("PRODUCT_NOT_FOUND")) return "Un des produits n'existe plus.";
  if (msg.includes("INVALID_GOVERNORATE")) return "Gouvernorat invalide.";
  if (msg.includes("INVALID_QUANTITY")) return "Quantité invalide (1 à 50).";
  if (msg.includes("EMPTY_CART")) return "Ajoutez au moins un produit.";
  if (msg.includes("customer_phone")) return "Téléphone invalide : 8 à 15 chiffres.";
  if (msg.includes("customer_name")) return "Nom invalide (2 caractères minimum).";
  if (msg.includes("address")) return "Adresse trop courte (5 caractères minimum).";
  return errorText(err);
}

/** Même règle que la base : chiffres seulement, sans 00 ni indicatif 216. */
export function normalizePhone(value: string): string {
  let d = value.replace(/[^0-9]/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("216") && d.length === 11) d = d.slice(3);
  return d;
}

// ---------------------------------------------------------------------
// Sur mesure, avis, codes promo
// ---------------------------------------------------------------------
export type RequestStatus = "nouvelle" | "en_discussion" | "acceptee" | "refusee" | "terminee";
export const REQUEST_STATUSES: RequestStatus[] = ["nouvelle", "en_discussion", "acceptee", "terminee", "refusee"];
export const REQUEST_STATUS_LABELS: Record<RequestStatus, string> = {
  nouvelle: "Nouvelle",
  en_discussion: "En discussion",
  acceptee: "Acceptée",
  terminee: "Terminée",
  refusee: "Refusée",
};
export const REQUEST_STATUS_STYLE: Record<RequestStatus, string> = {
  nouvelle: "bg-sky-100 text-sky-900",
  en_discussion: "bg-amber-50 text-amber-900",
  acceptee: "bg-indigo-50 text-indigo-900",
  terminee: "bg-emerald-50 text-emerald-800",
  refusee: "bg-zinc-100 text-zinc-600",
};

export type CustomRequest = {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  description: string;
  budget: string | null;
  occasion: string | null;
  desired_date: string | null;
  photo_path: string | null;
  photo_paths: string[] | null;
  status: RequestStatus;
  admin_note: string | null;
  locale: "fr" | "en" | "ar";
  created_at: string;
};

export type AdminReview = {
  id: string;
  product_id: string | null;
  order_id: string | null;
  customer_name: string;
  rating: number;
  comment: string | null;
  is_approved: boolean;
  locale: "fr" | "en" | "ar";
  created_at: string;
  products?: { name_fr: string; slug: string } | null;
  orders?: { number: string } | null;
};

export type PromoCode = {
  id: string;
  code: string;
  type: "pourcentage" | "montant";
  value: number;
  min_order: number;
  starts_at: string | null;
  ends_at: string | null;
  max_uses: number | null;
  used_count: number;
  is_active: boolean;
  created_at: string;
};

export const LOCALE_LABELS: Record<string, string> = { fr: "FR", en: "EN", ar: "AR" };
