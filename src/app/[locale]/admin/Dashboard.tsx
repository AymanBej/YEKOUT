"use client";

import { useEffect, useState } from "react";
import { AdminGuard } from "@/components/AdminGuard";
import { getDict, type Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

type Stats = { newOrders: number; inProgress: number; revenue: number; products: number };

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-yk-bordure bg-white p-5">
      <p className="text-sm text-yk-secondaire">{label}</p>
      <p className="mt-2 text-3xl font-semibold text-yk-nuit">{value}</p>
    </div>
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

  const fmt = (n: number) =>
    new Intl.NumberFormat(locale === "ar" ? "ar-TN" : `${locale}-TN`, { maximumFractionDigits: 3 }).format(n);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <StatCard label={t.statNew} value={stats ? fmt(stats.newOrders) : "—"} />
      <StatCard label={t.statInProgress} value={stats ? fmt(stats.inProgress) : "—"} />
      <StatCard label={t.statRevenue} value={stats ? `${fmt(stats.revenue)} ${t.currency}` : "—"} />
      <StatCard label={t.statProducts} value={stats ? fmt(stats.products) : "—"} />
    </div>
  );
}

export function Dashboard({ locale }: { locale: Locale }) {
  const t = getDict(locale).admin;
  return (
    <AdminGuard locale={locale}>
      {(user, signOut) => (
        <main className="mx-auto max-w-6xl px-4 py-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="font-titre text-4xl font-semibold">{t.dashboard}</h1>
              <p className="mt-1 text-sm text-yk-secondaire" dir="ltr">
                {t.welcome}, {user.email}
              </p>
            </div>
            <button
              onClick={signOut}
              className="min-h-11 rounded-full bg-yk-doux px-5 font-medium text-yk-nuit hover:bg-yk-glace"
            >
              {t.signOut}
            </button>
          </div>
          <div className="mt-8">
            <DashboardContent locale={locale} />
          </div>
          <p className="mt-10 rounded-2xl bg-yk-doux px-5 py-4 text-sm text-yk-secondaire">{t.nextSteps}</p>
        </main>
      )}
    </AdminGuard>
  );
}
