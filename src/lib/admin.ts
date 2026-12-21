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
export async function compressImage(file: File, maxSize = 1600, quality = 0.82): Promise<Blob> {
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
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", quality));
  if (!blob) throw new Error("Compression impossible");
  return blob;
}

/** Compresse puis envoie une photo ; renvoie son chemin dans le stockage. */
export async function uploadPhoto(productId: string, file: File): Promise<string> {
  const blob = await compressImage(file);
  const path = `${productId}/${crypto.randomUUID()}.webp`;
  const { error } = await getSupabase()
    .storage.from(PHOTO_BUCKET)
    .upload(path, blob, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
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
