"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { AdminGuard } from "@/components/AdminGuard";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

const NAV = [
  { href: "", label: "Tableau de bord", icon: "M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6v-9h-6v9zm0-16v5h6V4h-6z" },
  { href: "commandes/", label: "Commandes", icon: "M6 7h12l-1 13H7L6 7zm3 0V5a3 3 0 016 0v2" },
  { href: "produits/", label: "Produits", icon: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zm0 0v18M4 7.5l8 4.5 8-4.5" },
  { href: "categories/", label: "Catégories", icon: "M4 6h16M4 12h16M4 18h10" },
  {
    href: "parametres/",
    label: "Paramètres",
    icon: "M12 15a3 3 0 100-6 3 3 0 000 6zm7.4-3a7.4 7.4 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 00-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 00-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 000 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 002 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
  },
] as const;

const SOON = ["Codes promo", "Avis", "Sur mesure"];

/** Nombre de commandes « Nouvelle » (pastille du menu), rafraîchi chaque minute. */
function useNewOrders() {
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () =>
      getSupabase()
        .rpc("admin_order_counts")
        .then(({ data }) => {
          if (alive && data) setN(Number((data as Record<string, number>).nouvelle ?? 0));
        });
    load();
    const id = window.setInterval(load, 60_000);
    window.addEventListener("yk-orders-changed", load);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.removeEventListener("yk-orders-changed", load);
    };
  }, []);
  return n;
}

function NewOrdersBadge({ active }: { active: boolean }) {
  const n = useNewOrders();
  if (!n) return null;
  return (
    <span
      className={`ms-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
        active ? "bg-white text-yk-principal" : "bg-yk-principal text-white"
      }`}
      aria-label={`${n} nouvelle${n > 1 ? "s" : ""}`}
    >
      {n}
    </span>
  );
}

/** Cadre commun de l'espace admin : menu + protection d'accès. */
export function AdminShell({
  locale,
  children,
}: {
  locale: Locale;
  children: (user: User) => React.ReactNode;
}) {
  const pathname = usePathname() || "";
  const base = `/${locale}/admin/`;

  return (
    <AdminGuard locale={locale}>
      {(user, signOut) => (
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:py-10" dir="ltr" lang="fr">
          <aside className="lg:w-56 lg:shrink-0 print:hidden">
            <nav aria-label="Menu admin" className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
              {NAV.map((item) => {
                const href = base + item.href;
                const active =
                  item.href === "" ? pathname === base || pathname === base.slice(0, -1) : pathname.startsWith(href);
                return (
                  <a
                    key={item.label}
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors ${
                      active ? "bg-yk-principal text-white" : "text-yk-nuit hover:bg-yk-doux"
                    }`}
                  >
                    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d={item.icon} strokeLinejoin="round" />
                    </svg>
                    {item.label}
                    {item.href === "commandes/" && <NewOrdersBadge active={active} />}
                  </a>
                );
              })}
              <div className="hidden px-4 pt-6 text-xs uppercase tracking-widest text-yk-secondaire lg:block">Bientôt</div>
              {SOON.map((label) => (
                <span key={label} className="hidden min-h-9 items-center px-4 text-sm text-yk-secondaire/80 lg:flex">
                  {label}
                </span>
              ))}
            </nav>
            <div className="mt-4 hidden border-t border-yk-bordure pt-4 lg:block">
              <p className="truncate px-4 text-xs text-yk-secondaire" title={user.email}>
                {user.email}
              </p>
              <button
                onClick={signOut}
                className="mt-2 min-h-11 w-full rounded-xl px-4 text-left text-sm font-medium text-yk-nuit hover:bg-yk-doux"
              >
                Se déconnecter
              </button>
            </div>
          </aside>
          <main className="min-w-0 flex-1">{children(user)}</main>
          <button
            onClick={signOut}
            className="min-h-11 rounded-xl bg-yk-doux px-4 text-sm font-medium text-yk-nuit lg:hidden print:hidden"
          >
            Se déconnecter
          </button>
        </div>
      )}
    </AdminGuard>
  );
}

/** Petit message de confirmation / d'erreur en bas de l'écran. */
export function Toast({ message, kind = "ok" }: { message: string | null; kind?: "ok" | "error" }) {
  if (!message) return null;
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`fixed bottom-24 left-1/2 z-50 max-w-[90vw] -translate-x-1/2 rounded-2xl px-5 py-3 text-sm font-medium shadow-lg ${
        kind === "error" ? "bg-red-700 text-white" : "bg-yk-nuit text-white"
      }`}
    >
      {message}
    </div>
  );
}
