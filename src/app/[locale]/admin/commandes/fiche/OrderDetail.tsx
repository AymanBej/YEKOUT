"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import { Logo } from "@/components/Logo";
import {
  formatDate,
  formatPhone,
  formatPrice,
  NEXT_ACTION_LABEL,
  NEXT_STATUS,
  normalizePhone,
  ORDER_STATUS_LABELS,
  ORDER_STATUSES,
  orderErrorText,
  SOURCE_LABELS,
  whatsappTo,
  type Order,
  type OrderStatus,
  type StatusEvent,
} from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import type { ShippingRate } from "@/lib/shop";
import { getSupabase } from "@/lib/supabase";
import { StatusBadge } from "../OrdersList";

const card = "rounded-2xl border border-yk-bordure bg-white p-5";
const input =
  "min-h-11 w-full rounded-xl border border-yk-bordure bg-white px-3 font-normal outline-none focus:border-yk-principal";
const btnGhost =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-yk-bordure bg-white px-5 font-medium text-yk-nuit hover:bg-yk-doux disabled:opacity-60";

/** Message WhatsApp prêt à envoyer, dans la langue utilisée par la cliente sur le site. */
function confirmMessage(o: Order) {
  const total = formatPrice(o.total);
  if (o.locale === "ar")
    return `مرحبًا ${o.customer_name}، معك ياقوت 💎 وصلتنا طلبيتك ${o.number} (${total}). هل يمكنك تأكيد عنوان التوصيل؟ شكرًا!`;
  if (o.locale === "en")
    return `Hello ${o.customer_name}, this is Yekout 💎 We received your order ${o.number} (${total}). Could you confirm the delivery address? Thank you!`;
  return `Bonjour ${o.customer_name}, c'est Yekout 💎 Nous avons bien reçu votre commande ${o.number} (${total}). Pouvez-vous nous confirmer l'adresse de livraison ? Merci !`;
}

function Icon({ d, className = "h-5 w-5" }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d={d} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const PHONE = "M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2";
const CHAT = "M4 20l1.3-3.9A8 8 0 1112 20a8 8 0 01-3.9-1L4 20z";
const PRINT = "M7 8V4h10v4M7 17H5a1 1 0 01-1-1v-6a2 2 0 012-2h12a2 2 0 012 2v6a1 1 0 01-1 1h-2M7 14h10v6H7z";

function Detail({ locale }: { locale: Locale }) {
  const [id, setId] = useState<string | null>(null);
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [history, setHistory] = useState<StatusEvent[]>([]);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  // Coordonnées de la boutique (Admin → Paramètres) pour le bon de livraison
  const [shopInfo, setShopInfo] = useState<{ instagram: string | null; whatsapp: string | null }>({ instagram: null, whatsapp: null });
  const [busy, setBusy] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ customer_name: "", customer_phone: "", governorate: "", city: "", address: "" });
  const [note, setNote] = useState("");
  const [noteSaved, setNoteSaved] = useState(true);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get("id");
    if (v) setId(v);
    else setOrder(null);
  }, []);

  const load = useCallback(async () => {
    if (!id) return;
    const sb = getSupabase();
    const [o, h, r, st] = await Promise.all([
      sb.from("orders").select("*, order_items(*), shipping_rates(name_fr)").eq("id", id).maybeSingle(),
      sb.from("order_status_history").select("*").eq("order_id", id).order("created_at"),
      sb.from("shipping_rates").select("*").order("position"),
      sb.from("settings").select("instagram, whatsapp").eq("id", 1).maybeSingle(),
    ]);
    const info = st.data as { instagram: string | null; whatsapp: string | null } | null;
    setShopInfo({ instagram: info?.instagram?.trim() || null, whatsapp: info?.whatsapp?.trim() || null });
    if (o.error) notify(orderErrorText(o.error), "error");
    const data = (o.data as Order) ?? null;
    setOrder(data);
    setHistory((h.data as StatusEvent[]) ?? []);
    setRates((r.data as ShippingRate[]) ?? []);
    if (data) {
      setNote(data.admin_note ?? "");
      setNoteSaved(true);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function changeStatus(status: OrderStatus) {
    if (!order || status === order.status) return;
    setBusy(true);
    const { error } = await getSupabase().from("orders").update({ status }).eq("id", order.id);
    setBusy(false);
    setConfirmCancel(false);
    if (error) return notify(orderErrorText(error), "error");
    notify(`Commande ${ORDER_STATUS_LABELS[status].toLowerCase()}.`);
    window.dispatchEvent(new Event("yk-orders-changed"));
    load();
  }

  function startEdit() {
    if (!order) return;
    setForm({
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      governorate: order.governorate ?? "",
      city: order.city ?? "",
      address: order.address,
    });
    setEditing(true);
  }

  async function saveContact(e: React.FormEvent) {
    e.preventDefault();
    if (!order) return;
    const phone = normalizePhone(form.customer_phone);
    if (phone.length < 8 || phone.length > 15) return notify("Téléphone invalide : 8 à 15 chiffres.", "error");
    if (form.customer_name.trim().length < 2) return notify("Nom invalide.", "error");
    if (form.address.trim().length < 5) return notify("Adresse trop courte.", "error");
    setBusy(true);
    const { error } = await getSupabase()
      .from("orders")
      .update({
        customer_name: form.customer_name.trim(),
        customer_phone: phone,
        governorate: form.governorate || null,
        city: form.city.trim() || null,
        address: form.address.trim(),
      })
      .eq("id", order.id);
    setBusy(false);
    if (error) return notify(orderErrorText(error), "error");
    setEditing(false);
    notify("Coordonnées enregistrées.");
    load();
  }

  async function saveNote() {
    if (!order) return;
    setBusy(true);
    const { error } = await getSupabase().from("orders").update({ admin_note: note.trim() || null }).eq("id", order.id);
    setBusy(false);
    if (error) return notify(orderErrorText(error), "error");
    setNoteSaved(true);
    notify("Note enregistrée.");
  }

  if (order === undefined) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-10 w-48 animate-pulse rounded-xl bg-white/70" />
        <div className="h-48 animate-pulse rounded-2xl bg-white/70" />
        <div className="h-64 animate-pulse rounded-2xl bg-white/70" />
      </div>
    );
  }
  if (order === null) {
    return (
      <div className="rounded-3xl border border-dashed border-yk-bordure bg-white/60 px-6 py-14 text-center">
        <p className="font-titre text-2xl">Commande introuvable</p>
        <a href={`/${locale}/admin/commandes/`} className="mt-4 inline-block font-medium text-yk-principal underline">
          Retour aux commandes
        </a>
      </div>
    );
  }

  const next = NEXT_STATUS[order.status];
  const items = order.order_items ?? [];
  const governorate = order.shipping_rates?.name_fr ?? order.governorate ?? "";
  const fullAddress = [order.address, order.city, governorate].filter(Boolean).join(", ");

  return (
    <>
      {/* ------------------------------ Écran ------------------------------ */}
      <div className="print:hidden">
        <a href={`/${locale}/admin/commandes/`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-yk-secondaire hover:text-yk-nuit">
          <Icon d="M15 18l-6-6 6-6" className="h-4 w-4" /> Commandes
        </a>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-titre text-4xl font-semibold">{order.number}</h1>
              <StatusBadge status={order.status} />
            </div>
            <p className="mt-1 text-sm text-yk-secondaire">
              {formatDate(order.created_at)} · {SOURCE_LABELS[order.source]}
              {order.source === "site" ? ` · site en ${order.locale.toUpperCase()}` : ""}
            </p>
          </div>
          <button onClick={() => window.print()} className={btnGhost}>
            <Icon d={PRINT} /> Imprimer le bon
          </button>
        </div>

        {/* Actions sur l'état */}
        <div className={`${card} mt-6`}>
          {order.status === "annulee" ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-yk-secondaire">Commande annulée : le stock des produits a été remis en vente.</p>
              <button onClick={() => changeStatus("nouvelle")} disabled={busy} className={btnGhost}>
                Réactiver la commande
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
              {next && (
                <button
                  onClick={() => changeStatus(next)}
                  disabled={busy}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-yk-principal px-6 font-semibold text-white hover:bg-yk-profond disabled:opacity-60"
                >
                  {NEXT_ACTION_LABEL[order.status]} <Icon d="M5 12h14m-5-5l5 5-5 5" />
                </button>
              )}
              <label className="flex items-center gap-2 text-sm text-yk-secondaire">
                ou passer à
                <select
                  value={order.status}
                  disabled={busy}
                  onChange={(e) => {
                    const s = e.target.value as OrderStatus;
                    if (s === "annulee") setConfirmCancel(true);
                    else changeStatus(s);
                  }}
                  className="min-h-11 rounded-xl border border-yk-bordure bg-white px-3 font-normal text-yk-nuit outline-none focus:border-yk-principal"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {ORDER_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </label>
              {!confirmCancel ? (
                <button onClick={() => setConfirmCancel(true)} disabled={busy} className="min-h-11 px-2 text-sm font-medium text-red-700 hover:underline sm:ms-auto">
                  Annuler la commande
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm sm:ms-auto">
                  <span className="text-red-900">Annuler ? Le stock sera remis en vente.</span>
                  <button onClick={() => changeStatus("annulee")} disabled={busy} className="min-h-10 rounded-full bg-red-700 px-4 font-semibold text-white">
                    Oui, annuler
                  </button>
                  <button onClick={() => setConfirmCancel(false)} className="min-h-10 rounded-full px-3 font-medium text-red-900">
                    Non
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
          <div className="flex min-w-0 flex-col gap-6">
            {/* Cliente */}
            <section className={card} aria-labelledby="cliente">
              <div className="flex items-center justify-between gap-3">
                <h2 id="cliente" className="text-lg font-semibold">Cliente</h2>
                {!editing && (
                  <button onClick={startEdit} className="min-h-10 px-2 text-sm font-medium text-yk-principal hover:underline">
                    Modifier
                  </button>
                )}
              </div>

              {!editing ? (
                <>
                  <p className="mt-3 text-lg font-medium">{order.customer_name}</p>
                  <p className="text-yk-secondaire" dir="ltr">{formatPhone(order.customer_phone)}</p>
                  <p className="mt-2">{fullAddress}</p>
                  {order.note && (
                    <p className="mt-3 rounded-xl bg-yk-ciel p-3 text-sm">
                      <span className="font-semibold">Message de la cliente : </span>
                      {order.note}
                    </p>
                  )}
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
                    <a href={`tel:${order.customer_phone}`} className={btnGhost}>
                      <Icon d={PHONE} /> Appeler
                    </a>
                    <a
                      href={whatsappTo(order.customer_phone, confirmMessage(order))}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#1f9d55] px-5 font-semibold text-white hover:bg-[#1a8448]"
                    >
                      <Icon d={CHAT} /> WhatsApp
                    </a>
                  </div>
                </>
              ) : (
                <form onSubmit={saveContact} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className="flex flex-col gap-1 text-sm font-semibold">
                    <span>Nom</span>
                    <input className={input} value={form.customer_name} onChange={(e) => setForm({ ...form, customer_name: e.target.value })} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">
                    <span>Téléphone</span>
                    <input className={input} inputMode="tel" dir="ltr" value={form.customer_phone} onChange={(e) => setForm({ ...form, customer_phone: e.target.value })} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">
                    <span>Gouvernorat</span>
                    <select className={input} value={form.governorate} onChange={(e) => setForm({ ...form, governorate: e.target.value })}>
                      <option value="">—</option>
                      {rates.map((r) => (
                        <option key={r.governorate} value={r.governorate}>
                          {r.name_fr}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-semibold">
                    <span>Ville / délégation</span>
                    <input className={input} value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">
                    <span>Adresse</span>
                    <textarea rows={2} className={`${input} py-2`} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                  </label>
                  <p className="text-xs text-yk-secondaire sm:col-span-2">
                    Les frais de livraison de la commande ne changent pas si vous modifiez le gouvernorat.
                  </p>
                  <div className="flex gap-2 sm:col-span-2">
                    <button type="submit" disabled={busy} className="min-h-11 rounded-full bg-yk-principal px-6 font-semibold text-white hover:bg-yk-profond disabled:opacity-60">
                      Enregistrer
                    </button>
                    <button type="button" onClick={() => setEditing(false)} className="min-h-11 rounded-full px-4 font-medium">
                      Annuler
                    </button>
                  </div>
                </form>
              )}
            </section>

            {/* Articles */}
            <section className={card} aria-labelledby="articles">
              <h2 id="articles" className="text-lg font-semibold">Articles</h2>
              <ul className="mt-3 divide-y divide-yk-doux">
                {items.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      {i.product_id ? (
                        <a href={`/${locale}/admin/produits/edition/?id=${i.product_id}`} className="font-medium hover:underline">
                          {i.product_name}
                        </a>
                      ) : (
                        <span className="font-medium">{i.product_name}</span>
                      )}
                      <p className="text-sm text-yk-secondaire">
                        {i.quantity} × {formatPrice(i.unit_price)}
                        {i.promo_percent ? (
                          <span className="ms-2 rounded-full bg-[#b03a5b]/10 px-2 py-0.5 text-xs font-semibold text-[#b03a5b]">promo −{i.promo_percent} %</span>
                        ) : null}
                      </p>
                    </div>
                    <span className="shrink-0 font-semibold">{formatPrice(i.line_total)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-2 space-y-1.5 border-t border-yk-bordure pt-3 text-sm">
                <div className="flex justify-between"><dt className="text-yk-secondaire">Sous-total</dt><dd>{formatPrice(order.subtotal)}</dd></div>
                {Number(order.discount) > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Remise{order.promo_code ? ` (${order.promo_code})` : ""}</dt>
                    <dd>− {formatPrice(order.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between"><dt className="text-yk-secondaire">Livraison</dt><dd>{formatPrice(order.shipping_fee)}</dd></div>
                <div className="flex justify-between pt-1 text-lg font-semibold">
                  <dt>À encaisser</dt><dd className="text-yk-principal">{formatPrice(order.total)}</dd>
                </div>
              </dl>
            </section>
          </div>

          <div className="flex flex-col gap-6">
            {/* Note interne */}
            <section className={card} aria-labelledby="note">
              <h2 id="note" className="text-lg font-semibold">Note interne</h2>
              <p className="text-xs text-yk-secondaire">Visible seulement par vous.</p>
              <textarea
                rows={4}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setNoteSaved(false);
                }}
                placeholder="Ex. livrer après 17 h, emballage cadeau…"
                className="mt-3 w-full rounded-xl border border-yk-bordure bg-white p-3 font-normal outline-none focus:border-yk-principal"
              />
              <button
                onClick={saveNote}
                disabled={busy || noteSaved}
                className="mt-2 min-h-11 w-full rounded-full bg-yk-nuit font-semibold text-white disabled:opacity-40"
              >
                {noteSaved ? "Enregistrée" : "Enregistrer la note"}
              </button>
            </section>

            {/* Historique */}
            <section className={card} aria-labelledby="historique">
              <h2 id="historique" className="text-lg font-semibold">Historique</h2>
              <ol className="mt-4 space-y-4 border-s-2 border-yk-doux ps-4">
                {[...history].reverse().map((h) => (
                  <li key={h.id} className="relative">
                    <span className="absolute -start-[23px] top-1.5 h-3 w-3 rounded-full border-2 border-white bg-yk-principal" />
                    <p className="text-sm font-medium">
                      {h.old_status ? ORDER_STATUS_LABELS[h.new_status] : "Commande reçue"}
                    </p>
                    <p className="text-xs text-yk-secondaire">
                      {formatDate(h.created_at)}
                      {h.old_status ? "" : h.changed_by ? " · ajoutée par l'admin" : " · par la cliente"}
                    </p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </div>

      {/* -------------------------- Bon de commande (impression) -------------------------- */}
      <div className="hidden text-[13px] text-black print:block">
        <div className="flex items-start justify-between border-b-2 border-black pb-4">
          <Logo />
          <div className="text-right">
            <p className="text-xl font-bold">Bon de commande {order.number}</p>
            <p>{formatDate(order.created_at)}</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider">Livrer à</p>
            <p className="mt-1 text-base font-bold">{order.customer_name}</p>
            <p className="text-base">{formatPhone(order.customer_phone)}</p>
            <p>{fullAddress}</p>
          </div>
          <div className="rounded-lg border-2 border-black p-3 text-right">
            <p className="text-[11px] font-bold uppercase tracking-wider">Paiement à la livraison</p>
            <p className="mt-1 text-2xl font-bold">{formatPrice(order.total)}</p>
          </div>
        </div>
        <table className="mt-6 w-full border-collapse">
          <thead>
            <tr className="border-b border-black text-left">
              <th className="py-2">Article</th>
              <th className="py-2 text-center">Qté</th>
              <th className="py-2 text-right">Prix</th>
              <th className="py-2 text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.id} className="border-b border-zinc-300">
                <td className="py-2">{i.product_name}</td>
                <td className="py-2 text-center">{i.quantity}</td>
                <td className="py-2 text-right">{formatPrice(i.unit_price)}</td>
                <td className="py-2 text-right">{formatPrice(i.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="ml-auto mt-3 w-64 space-y-1">
          <div className="flex justify-between"><span>Sous-total</span><span>{formatPrice(order.subtotal)}</span></div>
          {Number(order.discount) > 0 && (
            <div className="flex justify-between"><span>Remise</span><span>− {formatPrice(order.discount)}</span></div>
          )}
          <div className="flex justify-between"><span>Livraison</span><span>{formatPrice(order.shipping_fee)}</span></div>
          <div className="flex justify-between border-t border-black pt-1 text-base font-bold"><span>Total</span><span>{formatPrice(order.total)}</span></div>
        </div>
        {order.note && <p className="mt-6"><b>Message de la cliente :</b> {order.note}</p>}
        <p className="mt-10 text-center text-xs">
          Merci pour votre confiance 💎 Yekout · Fait main à Sfax · yekout.tn
          {shopInfo.instagram ? ` · instagram.com/${shopInfo.instagram.replace(/^@/, "").replace(/^https?:\/\/(www\.)?instagram\.com\//, "").replace(/\/$/, "")}` : ""}
          {shopInfo.whatsapp ? ` · WhatsApp ${formatPhone(shopInfo.whatsapp.replace(/^\+?216/, ""))}` : ""}
        </p>
      </div>

      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </>
  );
}

export function OrderDetail({ locale }: { locale: Locale }) {
  return <AdminShell locale={locale}>{() => <Detail locale={locale} />}</AdminShell>;
}
