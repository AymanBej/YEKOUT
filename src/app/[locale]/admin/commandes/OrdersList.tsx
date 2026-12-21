"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import {
  downloadCsv,
  errorText,
  formatDate,
  formatPhone,
  formatPrice,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_STYLE,
  ORDER_STATUSES,
  SOURCE_LABELS,
  type Order,
  type OrderStatus,
} from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

const PAGE = 30;
type Period = "" | "today" | "7d" | "month";
const PERIODS: { id: Period; label: string }[] = [
  { id: "", label: "Toutes les dates" },
  { id: "today", label: "Aujourd'hui" },
  { id: "7d", label: "7 derniers jours" },
  { id: "month", label: "Ce mois-ci" },
];

function since(period: Period): string | null {
  const d = new Date();
  if (period === "today") d.setHours(0, 0, 0, 0);
  else if (period === "7d") d.setDate(d.getDate() - 7);
  else if (period === "month") {
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
  } else return null;
  return d.toISOString();
}

/** Requête commune à la liste et à l'export. */
function query(status: "" | OrderStatus, search: string, period: Period, withItems: boolean) {
  let q = getSupabase()
    .from("orders")
    .select(
      withItems
        ? "*, order_items(product_name, quantity, unit_price, line_total), shipping_rates(name_fr)"
        : "*, order_items(quantity), shipping_rates(name_fr)",
      { count: "exact" },
    )
    .order("created_at", { ascending: false });
  if (status) q = q.eq("status", status);
  const from = since(period);
  if (from) q = q.gte("created_at", from);
  const s = search.trim().replace(/[,()*%\\]/g, " ").trim();
  if (s) {
    const digits = s.replace(/[^0-9]/g, "");
    const parts = [`number.ilike.*${s}*`, `customer_name.ilike.*${s}*`];
    if (digits.length >= 3) parts.push(`customer_phone.ilike.*${digits}*`);
    q = q.or(parts.join(","));
  }
  return q;
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${ORDER_STATUS_STYLE[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

function List({ locale }: { locale: Locale }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<"" | OrderStatus>("");
  const [search, setSearch] = useState("");
  const [period, setPeriod] = useState<Period>("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);
  const reqId = useRef(0);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  // Filtre par état depuis l'adresse (ex. depuis le tableau de bord)
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get("etat");
    if (s && (ORDER_STATUSES as string[]).includes(s)) setStatus(s as OrderStatus);
  }, []);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    setOrders(null);
    const [res, c] = await Promise.all([
      query(status, search, period, false).range(0, PAGE - 1),
      getSupabase().rpc("admin_order_counts"),
    ]);
    if (id !== reqId.current) return;
    if (res.error) notify(errorText(res.error), "error");
    setOrders((res.data as unknown as Order[]) ?? []);
    setTotal(res.count ?? 0);
    if (c.data) setCounts(c.data as Record<string, number>);
  }, [status, search, period]);

  useEffect(() => {
    const t = window.setTimeout(load, search ? 300 : 0);
    return () => window.clearTimeout(t);
  }, [load, search]);

  async function more() {
    if (!orders) return;
    setLoadingMore(true);
    const res = await query(status, search, period, false).range(orders.length, orders.length + PAGE - 1);
    setLoadingMore(false);
    if (res.error) return notify(errorText(res.error), "error");
    setOrders([...orders, ...((res.data as unknown as Order[]) ?? [])]);
  }

  async function exportCsv() {
    setExporting(true);
    const res = await query(status, search, period, true).range(0, 4999);
    setExporting(false);
    if (res.error) return notify(errorText(res.error), "error");
    const rows = (res.data as unknown as Order[]) ?? [];
    if (rows.length === 0) return notify("Aucune commande à exporter.", "error");
    downloadCsv(`commandes-yekout-${new Date().toISOString().slice(0, 10)}.csv`, [
      ["N°", "Date", "État", "Source", "Cliente", "Téléphone", "Gouvernorat", "Ville", "Adresse", "Articles",
        "Sous-total (DT)", "Livraison (DT)", "Remise (DT)", "Code promo", "Total (DT)", "Note de la cliente", "Note interne"],
      ...rows.map((o) => [
        o.number,
        formatDate(o.created_at),
        ORDER_STATUS_LABELS[o.status],
        SOURCE_LABELS[o.source],
        o.customer_name,
        o.customer_phone,
        o.shipping_rates?.name_fr ?? o.governorate ?? "",
        o.city,
        o.address,
        (o.order_items ?? []).map((i) => `${i.quantity} × ${i.product_name}`).join(" + "),
        Number(o.subtotal),
        Number(o.shipping_fee),
        Number(o.discount),
        o.promo_code,
        Number(o.total),
        o.note,
        o.admin_note,
      ]),
    ]);
    notify(`${rows.length} commande${rows.length > 1 ? "s" : ""} exportée${rows.length > 1 ? "s" : ""}.`);
  }

  const all = Object.values(counts).reduce((a, b) => a + Number(b), 0);
  const href = (o: Order) => `/${locale}/admin/commandes/fiche/?id=${o.id}`;
  const itemsCount = (o: Order) => (o.order_items ?? []).reduce((a, i) => a + i.quantity, 0);
  const chip = (active: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
      active ? "border-yk-principal bg-yk-principal text-white" : "border-yk-bordure bg-white text-yk-nuit hover:bg-yk-doux"
    }`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titre text-4xl font-semibold">Commandes</h1>
          <p className="mt-1 text-sm text-yk-secondaire">
            {orders ? `${total} commande${total > 1 ? "s" : ""}` : "Chargement…"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportCsv}
            disabled={exporting}
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-yk-bordure bg-white px-5 font-medium text-yk-nuit hover:bg-yk-doux disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            {exporting ? "Export…" : "Exporter (Excel)"}
          </button>
          <a
            href={`/${locale}/admin/commandes/nouvelle/`}
            className="inline-flex min-h-11 items-center rounded-full bg-yk-principal px-5 font-semibold text-white hover:bg-yk-profond"
          >
            + Ajouter une commande
          </a>
        </div>
      </div>

      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1" role="tablist" aria-label="Filtrer par état">
        <button role="tab" aria-selected={status === ""} onClick={() => setStatus("")} className={chip(status === "")}>
          Toutes <span className="opacity-70">{all}</span>
        </button>
        {ORDER_STATUSES.map((s) => (
          <button key={s} role="tab" aria-selected={status === s} onClick={() => setStatus(s)} className={chip(status === s)}>
            {ORDER_STATUS_LABELS[s]}
            <span className={s === "nouvelle" && counts[s] && status !== s ? "rounded-full bg-sky-600 px-1.5 text-xs font-bold text-white" : "opacity-70"}>
              {counts[s] ?? 0}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Rechercher</span>
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-yk-secondaire" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" strokeLinecap="round" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="N° de commande, nom ou téléphone"
            className="min-h-12 w-full rounded-2xl border border-yk-bordure bg-white pl-12 pr-4 font-normal outline-none focus:border-yk-principal"
          />
        </label>
        <select
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
          aria-label="Période"
          className="min-h-12 rounded-2xl border border-yk-bordure bg-white px-4 font-normal outline-none focus:border-yk-principal"
        >
          {PERIODS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6">
        {orders === null ? (
          <div className="space-y-3" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-yk-bordure bg-white/60 px-6 py-14 text-center">
            <p className="font-titre text-2xl">Aucune commande ici</p>
            <p className="mt-2 text-sm text-yk-secondaire">
              {search || status || period ? "Essayez un autre filtre." : "Les commandes du site apparaîtront ici dès la première."}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile : cartes */}
            <ul className="space-y-3 md:hidden">
              {orders.map((o) => (
                <li key={o.id}>
                  <a href={href(o)} className="block rounded-2xl border border-yk-bordure bg-white p-4 active:bg-yk-doux">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold">{o.number}</p>
                        <p className="truncate text-sm">{o.customer_name}</p>
                      </div>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-3 text-sm text-yk-secondaire">
                      <span>
                        {formatDate(o.created_at)}
                        {o.shipping_rates ? ` · ${o.shipping_rates.name_fr}` : ""}
                        {o.source !== "site" ? ` · ${SOURCE_LABELS[o.source]}` : ""}
                      </span>
                      <span className="shrink-0 text-base font-semibold text-yk-nuit">{formatPrice(o.total)}</span>
                    </div>
                  </a>
                </li>
              ))}
            </ul>

            {/* Ordinateur : tableau */}
            <div className="hidden overflow-hidden rounded-2xl border border-yk-bordure bg-white md:block">
              <table className="w-full text-left text-sm">
                <thead className="bg-yk-ciel text-xs uppercase tracking-wider text-yk-secondaire">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Commande</th>
                    <th className="px-4 py-3 font-semibold">Cliente</th>
                    <th className="px-4 py-3 font-semibold">Livraison</th>
                    <th className="px-4 py-3 text-right font-semibold">Total</th>
                    <th className="px-4 py-3 font-semibold">État</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((o) => (
                    <tr
                      key={o.id}
                      onClick={() => (window.location.href = href(o))}
                      className={`cursor-pointer border-t border-yk-doux hover:bg-yk-ciel ${o.status === "nouvelle" ? "bg-sky-50/50" : ""}`}
                    >
                      <td className="px-4 py-3">
                        <a href={href(o)} className="font-semibold hover:underline">
                          {o.number}
                        </a>
                        <p className="text-xs text-yk-secondaire">
                          {formatDate(o.created_at)}
                          {o.source !== "site" ? ` · ${SOURCE_LABELS[o.source]}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium">{o.customer_name}</p>
                        <p className="text-xs text-yk-secondaire" dir="ltr">
                          {formatPhone(o.customer_phone)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-yk-secondaire">{o.shipping_rates?.name_fr ?? "—"}</td>
                      <td className="px-4 py-3 text-right">
                        <p className="font-semibold">{formatPrice(o.total)}</p>
                        <p className="text-xs text-yk-secondaire">
                          {itemsCount(o)} article{itemsCount(o) > 1 ? "s" : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {orders.length < total && (
              <div className="mt-6 text-center">
                <button
                  onClick={more}
                  disabled={loadingMore}
                  className="min-h-11 rounded-full border border-yk-bordure bg-white px-6 font-medium hover:bg-yk-doux disabled:opacity-60"
                >
                  {loadingMore ? "Chargement…" : `Afficher plus (${total - orders.length})`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </>
  );
}

export function OrdersList({ locale }: { locale: Locale }) {
  return <AdminShell locale={locale}>{() => <List locale={locale} />}</AdminShell>;
}
