"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getDict, type Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";
import { formatDate, formatPrice, type Order } from "@/lib/admin";
import { StatusBadge } from "./commandes/OrdersList";

type Stats = { newOrders: number; inProgress: number; revenue: number; products: number };

function StatCard({ label, value, href }: { label: string; value: string; href?: string }) {
  const body = (
    <>
      <p className="text-sm text-yk-secondaire">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-yk-nuit">{value}</p>
    </>
  );
  const cls = "block rounded-2xl border border-yk-bordure bg-white p-5";
  return href ? (
    <a href={href} className={`${cls} transition-shadow hover:shadow-md`}>
      {body}
    </a>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function DashboardContent({ locale }: { locale: Locale }) {
  const t = getDict(locale).admin;
  const [stats, setStats] = useState<Stats | null>(null);

  useEffect(() => {
    getSupabase()
      .rpc("admin_dashboard_stats")
      .then(({ data, error }) => {
        if (!error && data) setStats(data as Stats);
      });
  }, []);

  const fmt = (n: number) => new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 3 }).format(n);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label={t.statNew} value={stats ? fmt(stats.newOrders) : "—"} href={`/${locale}/admin/commandes/?etat=nouvelle`} />
      <StatCard label={t.statInProgress} value={stats ? fmt(stats.inProgress) : "—"} href={`/${locale}/admin/commandes/`} />
      <StatCard label={t.statRevenue} value={stats ? `${fmt(stats.revenue)} DT` : "—"} />
      <StatCard label={t.statProducts} value={stats ? fmt(stats.products) : "—"} href={`/${locale}/admin/produits/`} />
    </div>
  );
}

function LatestOrders({ locale }: { locale: Locale }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  useEffect(() => {
    getSupabase()
      .from("orders")
      .select("id, number, status, customer_name, total, created_at")
      .order("created_at", { ascending: false })
      .limit(6)
      .then(({ data }) => setOrders((data as Order[]) ?? []));
  }, []);

  return (
    <section className="mt-8 rounded-2xl border border-yk-bordure bg-white" aria-labelledby="dernieres">
      <div className="flex items-center justify-between gap-3 px-5 pt-5">
        <h2 id="dernieres" className="text-lg font-semibold">Dernières commandes</h2>
        <a href={`/${locale}/admin/commandes/`} className="text-sm font-medium text-yk-principal hover:underline">
          Tout voir
        </a>
      </div>
      {orders === null ? (
        <div className="space-y-2 p-5">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-12 animate-pulse rounded-xl bg-yk-ciel" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <p className="px-5 pb-6 pt-3 text-sm text-yk-secondaire">Pas encore de commande. Elles apparaîtront ici.</p>
      ) : (
        <ul className="mt-2 divide-y divide-yk-doux pb-2">
          {orders.map((o) => (
            <li key={o.id}>
              <a href={`/${locale}/admin/commandes/fiche/?id=${o.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-yk-ciel">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">
                    {o.number} · {o.customer_name}
                  </span>
                  <span className="block text-xs text-yk-secondaire">{formatDate(o.created_at)}</span>
                </span>
                <span className="hidden font-semibold sm:block">{formatPrice(o.total)}</span>
                <StatusBadge status={o.status} />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export function Dashboard({ locale }: { locale: Locale }) {
  return (
    <AdminShell locale={locale}>
      {(user) => (
        <>
          <h1 className="font-titre text-4xl font-semibold">Tableau de bord</h1>
          <p className="mt-1 text-sm text-yk-secondaire">Bienvenue, {user.email}</p>
          <div className="mt-8">
            <DashboardContent locale={locale} />
          </div>
          <LatestOrders locale={locale} />
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={`/${locale}/admin/commandes/nouvelle/`}
              className="inline-flex min-h-11 items-center rounded-full bg-yk-nuit px-6 font-semibold text-white hover:opacity-90"
            >
              + Ajouter une commande
            </a>
            <a
              href={`/${locale}/admin/produits/edition/`}
              className="inline-flex min-h-11 items-center rounded-full bg-yk-principal px-6 font-semibold text-white hover:bg-yk-profond"
            >
              + Ajouter un produit
            </a>
            <a
              href={`/${locale}/admin/produits/`}
              className="inline-flex min-h-11 items-center rounded-full border border-yk-bordure bg-white px-6 font-medium text-yk-nuit hover:bg-yk-doux"
            >
              Voir les produits
            </a>
          </div>
        </>
      )}
    </AdminShell>
  );
}
