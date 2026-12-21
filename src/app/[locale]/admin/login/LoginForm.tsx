"use client";

import { useEffect, useState } from "react";
import { Gem } from "@/components/Logo";
import { getDict, type Locale } from "@/lib/i18n";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";

// Traduit l'erreur technique de Supabase en message compréhensible.
function loginErrorMessage(message: string, t: ReturnType<typeof getDict>["admin"]): string {
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) return t.invalid;
  if (m.includes("email not confirmed")) return t.notConfirmed;
  if (m.includes("api key") || m.includes("apikey")) return t.badConfig;
  if (m.includes("fetch") || m.includes("network") || m.includes("failed to")) return t.unreachable;
  if (m.includes("rate limit") || m.includes("too many")) return t.tooMany;
  return `${t.unknownError} (${message})`;
}

export function LoginForm({ locale }: { locale: Locale }) {
  const t = getDict(locale).admin;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Déjà connecté ? On va directement au tableau de bord.
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    getSupabase()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) window.location.replace(`/${locale}/admin/`);
      });
  }, [locale]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!isSupabaseConfigured) {
      setError(t.notConfigured);
      return;
    }
    setLoading(true);
    const { error: err } = await getSupabase().auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (err) {
      setError(loginErrorMessage(err.message, t));
      return;
    }
    window.location.replace(`/${locale}/admin/`);
  }

  return (
    <main className="mx-auto flex max-w-md flex-col px-4 py-16">
      <div className="rounded-3xl border border-yk-bordure bg-white p-8 shadow-sm">
        <div className="flex flex-col items-center text-center">
          <Gem className="h-12 w-12" />
          <h1 className="font-titre mt-4 text-3xl font-semibold">{t.loginTitle}</h1>
          <p className="mt-1 text-sm text-yk-secondaire">{t.loginSubtitle}</p>
        </div>

        <form onSubmit={onSubmit} className="mt-8 flex flex-col gap-4" noValidate>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t.email}
            <input
              type="email"
              autoComplete="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-11 rounded-xl border border-yk-bordure bg-yk-ciel px-4 text-base font-normal"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm font-medium">
            {t.password}
            <input
              type="password"
              autoComplete="current-password"
              required
              dir="ltr"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-11 rounded-xl border border-yk-bordure bg-yk-ciel px-4 text-base font-normal"
            />
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !email || !password}
            className="mt-2 min-h-11 rounded-full bg-yk-principal font-semibold text-white hover:bg-yk-profond disabled:opacity-60"
          >
            {loading ? t.signingIn : t.signIn}
          </button>
        </form>
      </div>
    </main>
  );
}
