import { getSupabase } from "@/lib/supabase";

export type OrderResult = { number: string; subtotal: number; shipping_fee: number; discount: number; total: number };

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "";

/**
 * Envoie la commande d'une cliente.
 *  • D'abord via la fonction « passer-commande » (anti-robots + alerte email).
 *  • Si la fonction n'est pas encore installée, directement à la base :
 *    le site fonctionne donc avant ET après l'installation de l'étape 4.
 */
export async function placeOrder(
  order: Record<string, unknown>,
  turnstileToken: string,
): Promise<{ data?: OrderResult; error?: string }> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string;
  try {
    const res = await fetch(`${url}/functions/v1/passer-commande`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
      body: JSON.stringify({ order, turnstileToken }),
    });
    // 404 : fonction pas encore créée ; 401 : vérification JWT laissée active
    if (res.status !== 404 && res.status !== 401) {
      const body = await res.json().catch(() => ({}));
      if (res.ok && body?.number) return { data: body as OrderResult };
      return { error: String(body?.error || body?.message || `HTTP ${res.status}`) };
    }
  } catch {
    /* fonction injoignable : on passe à la méthode directe */
  }
  const { data, error } = await getSupabase().rpc("create_order", { p_order: order });
  if (error) return { error: error.message || "ERROR" };
  return { data: data as OrderResult };
}
