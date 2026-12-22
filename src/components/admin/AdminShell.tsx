"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { AdminGuard } from "@/components/AdminGuard";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

const NAV = [
  {
    href: "",
    label: "Tableau de bord",
    icon: "M4 13h6V4H4v9zm0 7h6v-5H4v5zm10 0h6v-9h-6v9zm0-16v5h6V4h-6z",
  },
  {
    href: "commandes/",
    label: "Commandes",
    icon: "M6 7h12l-1 13H7L6 7zm3 0V5a3 3 0 016 0v2",
  },
  {
    href: "produits/",
    label: "Produits",
    icon: "M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3zm0 0v18M4 7.5l8 4.5 8-4.5",
  },
  { href: "categories/", label: "Catégories", icon: "M4 6h16M4 12h16M4 18h10" },
  {
    href: "sur-mesure/",
    label: "Sur mesure",
    icon: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  },
  {
    href: "avis/",
    label: "Avis",
    icon: "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z",
  },
  {
    href: "promotions/",
    label: "Promotions",
    icon: "M19 5L5 19M7.5 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3zm9 9a1.5 1.5 0 100-3 1.5 1.5 0 000 3z",
  },
  {
    href: "codes-promo/",
    label: "Codes promo",
    icon: "M4 12V5h7l9 9-7 7-9-9zM8 8.5h.01",
  },
  {
    href: "parametres/",
    label: "Paramètres",
    icon: "M12 15a3 3 0 100-6 3 3 0 000 6zm7.4-3a7.4 7.4 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7.6 7.6 0 00-2-1.2L14.5 3h-5l-.4 2.6a7.6 7.6 0 00-2 1.2l-2.4-1-2 3.4 2 1.6a7.4 7.4 0 000 2.4l-2 1.6 2 3.4 2.4-1a7.6 7.6 0 002 1.2l.4 2.6h5l.4-2.6a7.6 7.6 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z",
  },
] as const;

type Badges = { orders: number; requests: number; reviews: number };
const BADGE_KEY: Record<string, keyof Badges> = {
  "commandes/": "orders",
  "sur-mesure/": "requests",
  "avis/": "reviews",
};

/** Pastilles du menu (nouvelles commandes, demandes, avis à valider), rafraîchies chaque minute. */
function useBadges(): Badges {
  const [b, setB] = useState<Badges>({ orders: 0, requests: 0, reviews: 0 });
  useEffect(() => {
    let alive = true;
    const load = async () => {
      const sb = getSupabase();
      const { data, error } = await sb.rpc("admin_badges");
      if (!alive) return;
      if (!error && data) return setB(data as Badges);
      // Migration 005 pas encore exécutée : seulement les commandes
      const c = await sb.rpc("admin_order_counts");
      if (alive && c.data)
        setB({
          orders: Number((c.data as Record<string, number>).nouvelle ?? 0),
          requests: 0,
          reviews: 0,
        });
    };
    load();
    const id = window.setInterval(load, 60_000);
    window.addEventListener("yk-orders-changed", load);
    return () => {
      alive = false;
      window.clearInterval(id);
      window.removeEventListener("yk-orders-changed", load);
    };
  }, []);
  return b;
}

function CountBadge({ n, active }: { n: number; active: boolean }) {
  if (!n) return null;
  return (
    <span
      className={`ms-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold ${
        active ? "bg-white text-yk-principal" : "bg-yk-principal text-white"
      }`}
    >
      {n}
    </span>
  );
}

/** Cadre commun de l'espace admin : menu + protection d'accès. */
function NavLinks({ base, pathname }: { base: string; pathname: string }) {
  const badges = useBadges();
  return (
    <>
      {NAV.map((item) => {
        const href = base + item.href;
        const active =
          item.href === ""
            ? pathname === base || pathname === base.slice(0, -1)
            : pathname.startsWith(href);
        return (
          <a
            key={item.label}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-11 shrink-0 items-center gap-3 rounded-xl px-4 text-sm font-medium transition-colors ${
              active
                ? "bg-yk-principal text-white"
                : "text-yk-nuit hover:bg-yk-doux"
            }`}
          >
            <svg
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <path d={item.icon} strokeLinejoin="round" />
            </svg>
            {item.label}
            {BADGE_KEY[item.href] && (
              <CountBadge n={badges[BADGE_KEY[item.href]]} active={active} />
            )}
          </a>
        );
      })}
    </>
  );
}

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
        <div
          className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 lg:flex-row lg:py-10"
          dir="ltr"
          lang="fr"
        >
          <aside className="lg:w-56 lg:shrink-0 print:hidden">
            <nav
              aria-label="Menu admin"
              className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible"
            >
              <NavLinks base={base} pathname={pathname} />
            </nav>
            <div className="mt-4 hidden border-t border-yk-bordure pt-4 lg:block">
              <p
                className="truncate px-4 text-xs text-yk-secondaire"
                title={user.email}
              >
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
export function Toast({
  message,
  kind = "ok",
}: {
  message: string | null;
  kind?: "ok" | "error";
}) {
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
