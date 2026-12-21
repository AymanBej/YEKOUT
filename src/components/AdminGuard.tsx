"use client";

import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { getDict, type Locale } from "@/lib/i18n";

type State =
  | { kind: "checking" }
  | { kind: "not-configured" }
  | { kind: "not-admin" }
  | { kind: "ok"; user: User };

/**
 * Protège les pages admin côté navigateur :
 *  - pas connecté  → redirection vers la page de connexion
 *  - connecté mais pas admin → message d'accès refusé
 * La vraie protection des données est dans la base (règles RLS + is_admin()).
 */
export function AdminGuard({
  locale,
  children,
}: {
  locale: Locale;
  children: (user: User, signOut: () => Promise<void>) => React.ReactNode;
}) {
  const t = getDict(locale).admin;
  const [state, setState] = useState<State>(
    isSupabaseConfigured ? { kind: "checking" } : { kind: "not-configured" },
  );

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = getSupabase();
    let cancelled = false;

    async function check() {
      const { data } = await supabase.auth.getSession();
      const user = data.session?.user;
      if (!user) {
        window.location.replace(`/${locale}/admin/login/`);
        return;
      }
      const { data: isAdmin, error } = await supabase.rpc("is_admin");
      if (cancelled) return;
      setState(!error && isAdmin === true ? { kind: "ok", user } : { kind: "not-admin" });
    }
    check();

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") window.location.replace(`/${locale}/admin/login/`);
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, [locale]);

  async function signOut() {
    await getSupabase().auth.signOut();
    window.location.replace(`/${locale}/admin/login/`);
  }

  if (state.kind === "checking") {
    return <p className="p-10 text-center text-yk-secondaire">{t.checking}</p>;
  }
  if (state.kind === "not-configured") {
    return <p className="mx-auto max-w-xl p-10 text-center text-yk-nuit">{t.notConfigured}</p>;
  }
  if (state.kind === "not-admin") {
    return (
      <div className="mx-auto max-w-md p-10 text-center">
        <p className="text-yk-nuit">{t.notAdmin}</p>
        <button
          onClick={signOut}
          className="mt-6 min-h-11 rounded-full bg-yk-doux px-6 font-medium text-yk-nuit hover:bg-yk-glace"
        >
          {t.signOut}
        </button>
      </div>
    );
  }
  return <>{children(state.user, signOut)}</>;
}
