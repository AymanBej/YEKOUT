"use client";

import { useEffect, useState } from "react";
import { useShop } from "@/components/shop/ShopProvider";
import { ReviewForm } from "@/components/shop/ReviewForm";
import { Icon } from "@/components/shop/ui";
import { getExtraText } from "@/lib/extraText";
import type { Locale } from "@/lib/i18n";
import { money, productHref, whatsappLink } from "@/lib/shop";
import { trackOrder, type TrackedOrder } from "@/lib/requests";

const STEPS = ["nouvelle", "confirmee", "en_preparation", "expediee", "livree"] as const;

function fmtDate(iso: string, locale: Locale, withTime = false) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR", {
    day: "numeric",
    month: "long",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Tunis",
  }).format(new Date(iso));
}

export function TrackView({ locale }: { locale: Locale }) {
  const t = getExtraText(locale).track;
  const shop = useShop();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [checked, setChecked] = useState({ number: "", phone: "" });
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState<Set<string>>(new Set());

  async function lookup(n: string, p: string) {
    setBusy(true);
    setNotice("");
    const res = await trackOrder(n.trim(), p);
    setBusy(false);
    if (res.error) return setNotice(t.error);
    if (!res.data) return setNotice(t.notFound);
    setOrder(res.data);
    setChecked({ number: n.trim(), phone: p });
    setReviewed(new Set(res.data.items.filter((i) => i.reviewed && i.product_id).map((i) => i.product_id!)));
    const url = new URL(window.location.href);
    url.searchParams.set("n", res.data.number);
    window.history.replaceState(null, "", url);
  }

  // Préremplissage : ?n= dans l'adresse, et téléphone de la dernière commande sur cet appareil
  useEffect(() => {
    const n = new URLSearchParams(window.location.search).get("n") ?? "";
    let p = "";
    try {
      const last = JSON.parse(window.sessionStorage.getItem("yk-last-order") || "null");
      if (last?.number && last.number === n) p = last.phone ?? "";
    } catch {
      /* rien */
    }
    setNumber(n);
    setPhone(p);
    if (n && p) lookup(n, p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!number.trim() || phone.replace(/[^0-9]/g, "").length < 8) return setNotice(t.notFound);
    lookup(number, phone);
  }

  const wa = whatsappLink(shop.settings?.whatsapp ?? null, order ? `${order.number} — ` : "");
  const input = "min-h-[52px] w-full rounded-2xl border border-yk-bordure bg-white px-4 text-base font-normal outline-none focus:border-yk-principal";

  if (!order) {
    return (
      <div className="mx-auto max-w-md px-4 pb-10 pt-8 md:pt-14">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-yk-principal">
          <Icon name="package" className="h-7 w-7" />
        </div>
        <h1 className="font-titre mt-5 text-4xl font-semibold">{t.title}</h1>
        <p className="mt-2 text-yk-secondaire">{t.intro}</p>
        <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-4">
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t.number}
            <input className={`${input} uppercase`} dir="ltr" value={number} onChange={(e) => setNumber(e.target.value)} placeholder={t.numberPh} autoCapitalize="characters" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-semibold">
            {t.phone}
            <input className={input} dir="ltr" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="22 333 444" />
          </label>
          {notice && <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{notice}</p>}
          <button type="submit" disabled={busy} className="min-h-14 rounded-full bg-yk-principal text-base font-semibold text-white hover:bg-yk-profond disabled:opacity-60">
            {busy ? t.loading : t.submit}
          </button>
        </form>
      </div>
    );
  }

  const cancelled = order.status === "annulee";
  const current = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const when = (s: string) => order.history.filter((h) => h.status === s).at(-1)?.at;
  const canReview = order.status === "expediee" || order.status === "livree";

  return (
    <div className="mx-auto max-w-2xl px-4 pb-10 pt-8 md:pt-14">
      <p className="text-sm text-yk-secondaire">{t.orderedOn(fmtDate(order.created_at, locale))}</p>
      <h1 className="font-titre mt-1 text-4xl font-semibold" dir="ltr" style={{ textAlign: "start" }}>{order.number}</h1>

      {/* Étapes */}
      <section className="mt-6 rounded-3xl bg-white p-5 md:p-6" aria-label={t.title}>
        {cancelled ? (
          <p className="rounded-2xl bg-zinc-100 p-4 text-zinc-700">{t.cancelled}</p>
        ) : (
          <ol className="relative">
            {STEPS.map((s, i) => {
              const done = i <= current;
              const isCurrent = i === current;
              const at = when(s);
              return (
                <li key={s} className="relative flex gap-4 pb-6 last:pb-0" aria-current={isCurrent ? "step" : undefined}>
                  {i < STEPS.length - 1 && (
                    <span className={`absolute start-[15px] top-8 h-[calc(100%-2rem)] w-0.5 ${i < current ? "bg-yk-principal" : "bg-yk-doux"}`} aria-hidden="true" />
                  )}
                  <span
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      done ? "bg-yk-principal text-white" : "border-2 border-yk-doux bg-white"
                    } ${isCurrent ? "ring-4 ring-yk-glace" : ""}`}
                  >
                    {done && <Icon name="check" className="h-4 w-4" strokeWidth={2.4} />}
                  </span>
                  <div className="pt-1">
                    <p className={`font-semibold ${done ? "text-yk-nuit" : "text-yk-secondaire/70"}`}>{t.steps[s]}</p>
                    {isCurrent && <p className="mt-0.5 text-sm text-yk-secondaire">{t.stepHelp[s]}</p>}
                    {done && at && <p className="mt-0.5 text-xs text-yk-secondaire">{fmtDate(at, locale, true)}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* Articles */}
      <section className="mt-4 rounded-3xl bg-white p-5 md:p-6">
        <h2 className="font-titre text-2xl font-semibold">{t.items}</h2>
        <ul className="mt-2 divide-y divide-yk-doux">
          {order.items.map((i, k) => (
            <li key={k} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  {i.slug ? (
                    <a href={productHref(locale, i.slug)} className="font-medium hover:underline">{i.name}</a>
                  ) : (
                    <span className="font-medium">{i.name}</span>
                  )}
                  <span className="text-yk-secondaire"> × {i.quantity}</span>
                </span>
                {canReview && i.product_id && (
                  reviewed.has(i.product_id) ? (
                    <span className="text-sm font-medium text-emerald-700">{getExtraText(locale).track.reviewed}</span>
                  ) : reviewing !== i.product_id ? (
                    <button
                      type="button"
                      onClick={() => setReviewing(i.product_id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-full border-[1.5px] border-yk-principal px-4 text-sm font-semibold text-yk-principal"
                    >
                      ★ {t.reviewCta}
                    </button>
                  ) : null
                )}
              </div>
              {reviewing === i.product_id && i.product_id && (
                <ReviewForm
                  locale={locale}
                  number={checked.number}
                  phone={checked.phone}
                  productId={i.product_id}
                  productName={i.name}
                  onCancel={() => setReviewing(null)}
                  onDone={() => {
                    setReviewed(new Set([...reviewed, i.product_id!]));
                    setReviewing(null);
                    setNotice(getExtraText(locale).review.thanks);
                  }}
                />
              )}
            </li>
          ))}
        </ul>
        {!canReview && !cancelled && <p className="mt-2 text-sm text-yk-secondaire">{t.reviewLater}</p>}
        <div className="mt-3 flex justify-between border-t border-yk-doux pt-3 font-semibold">
          <span>{t.total}</span>
          <span>{money(Number(order.total), locale)}</span>
        </div>
      </section>

      {notice && <p role="status" className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900">{notice}</p>}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={() => {
            setOrder(null);
            setNotice("");
            setNumber("");
          }}
          className="min-h-12 rounded-full border-[1.5px] border-yk-bordure px-6 font-semibold"
        >
          {t.other}
        </button>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-6 font-semibold">
            <Icon name="chat" className="h-5 w-5 text-yk-principal" /> WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}
