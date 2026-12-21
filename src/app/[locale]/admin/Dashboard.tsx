"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { getDict, type Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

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
      <StatCard label={t.statNew} value={stats ? fmt(stats.newOrders) : "—"} />
      <StatCard label={t.statInProgress} value={stats ? fmt(stats.inProgress) : "—"} />
      <StatCard label={t.statRevenue} value={stats ? `${fmt(stats.revenue)} DT` : "—"} />
      <StatCard label={t.statProducts} value={stats ? fmt(stats.products) : "—"} href={`/${locale}/admin/produits/`} />
    </div>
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
          <div className="mt-8 flex flex-wrap gap-3">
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
