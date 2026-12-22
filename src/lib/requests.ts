import { compressImage } from "@/lib/admin";
import { getSupabase } from "@/lib/supabase";

export const INSPIRATION_BUCKET = "custom-requests";

/** Compresse une photo d'inspiration et l'envoie dans le stockage privé. Renvoie son chemin. */
export async function uploadInspiration(folder: string, file: File): Promise<string> {
  const blob = await compressImage(file, 1600, 0.82, "image/jpeg");
  const path = `${folder}/${crypto.randomUUID()}.jpg`;
  const { error } = await getSupabase()
    .storage.from(INSPIRATION_BUCKET)
    .upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw error;
  return path;
}

export type CustomRequestInput = {
  name: string;
  phone: string;
  email: string | null;
  occasion: string | null;
  desired_date: string | null;
  budget: string | null;
  description: string;
  photo_paths: string[];
  locale: string;
};

/**
 * Envoie une demande sur mesure.
 *  • D'abord via la fonction « passer-commande » (anti-robots + alerte email).
 *  • Si la fonction n'est pas installée ou pas encore mise à jour : directement à la base.
 */
export async function sendCustomRequest(request: CustomRequestInput, turnstileToken: string): Promise<{ ok: boolean; error?: string }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;
  try {
    const res = await fetch(`${url}/functions/v1/passer-commande`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify({ type: "sur-mesure", request, turnstileToken }),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body?.ok) return { ok: true };
    // 404 / 401 : fonction absente ; BAD_REQUEST : ancienne version de la fonction
    if (![404, 401].includes(res.status) && body?.error !== "BAD_REQUEST") {
      return { ok: false, error: String(body?.error || `HTTP ${res.status}`) };
    }
  } catch {
    /* fonction injoignable : méthode directe */
  }
  const { error } = await getSupabase().from("custom_requests").insert(request);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export type TrackedOrder = {
  number: string;
  status: string;
  created_at: string;
  total: number;
  items: { name: string; quantity: number; product_id: string | null; slug: string | null; reviewed?: boolean }[];
  history: { status: string; at: string }[];
};

export async function trackOrder(number: string, phone: string): Promise<{ data: TrackedOrder | null; error?: boolean }> {
  const { data, error } = await getSupabase().rpc("track_order", { p_number: number, p_phone: phone });
  if (error) return { data: null, error: true };
  return { data: (data as TrackedOrder) ?? null };
}

export async function submitReview(input: {
  number: string;
  phone: string;
  productId: string;
  name: string;
  rating: number;
  comment: string;
  locale: string;
}): Promise<{ ok: boolean; code?: string }> {
  const { error } = await getSupabase().rpc("submit_review", {
    p_number: input.number,
    p_phone: input.phone,
    p_product_id: input.productId,
    p_name: input.name,
    p_rating: input.rating,
    p_comment: input.comment,
    p_locale: input.locale,
  });
  if (!error) return { ok: true };
  const code = ["ALREADY_REVIEWED", "NOT_DELIVERED", "ORDER_NOT_FOUND", "PRODUCT_NOT_IN_ORDER"].find((c) => error.message?.includes(c));
  return { ok: false, code };
}

export type PublicReview = { id: string; customer_name: string; rating: number; comment: string | null; created_at: string; locale: string };

export async function fetchReviews(productId: string): Promise<PublicReview[]> {
  const { data } = await getSupabase()
    .from("reviews")
    .select("id, customer_name, rating, comment, created_at, locale")
    .eq("product_id", productId)
    .eq("is_approved", true)
    .order("created_at", { ascending: false })
    .limit(50);
  return (data as PublicReview[]) ?? [];
}

/** « Amel Ben Ali » → « Amel B. » (on n'affiche jamais le nom complet). */
export function shortName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
}
