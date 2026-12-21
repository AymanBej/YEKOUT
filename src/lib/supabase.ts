import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// Ces deux valeurs sont PUBLIQUES (adresse du projet + clé "anon"/"publishable").
// La sécurité est assurée par les règles RLS dans la base (voir supabase/schema.sql).
// Ne JAMAIS mettre ici la clé "service_role" / "secret".
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) {
    throw new Error("Supabase n'est pas configuré (NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY).");
  }
  if (!client) {
    client = createClient(url as string, anonKey as string, {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}
