"use client";

import { useEffect, useMemo, useState } from "react";
import { regularOf, useShop, type CartLine } from "@/components/shop/ShopProvider";
import { getPromoText } from "@/lib/promoText";
import { FadeImage, Icon } from "@/components/shop/ui";
import type { Locale } from "@/lib/i18n";
import { canOrder, collectionHref, fetchProducts, fetchShippingRates, maxQuantity, money, tr, type ShippingRate } from "@/lib/shop";
import { getShopText } from "@/lib/shopText";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { placeOrder, TURNSTILE_SITE_KEY } from "@/lib/order";
import { Turnstile } from "@/components/shop/Turnstile";

type Fields = { name: string; phone: string; governorate: string; city: string; address: string; note: string; website: string };
type Errors = Partial<Record<keyof Fields, string>>;

const digits = (v: string) => v.replace(/[^0-9]/g, "");

export function CheckoutView({ locale }: { locale: Locale }) {
  const t = getShopText(locale).checkout;
  const tc = getShopText(locale).cart;
  const shop = useShop();
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [fields, setFields] = useState<Fields>({ name: "", phone: "", governorate: "", city: "", address: "", note: "", website: "" });
  const [errors, setErrors] = useState<Errors>({});
  const [promo, setPromo] = useState("");
  const [discount, setDiscount] = useState(0);
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [checked, setChecked] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0); // change → nouvelle vérification

  // Charge les gouvernorats et vérifie le panier (prix et stock à jour)
  useEffect(() => {
    if (!isSupabaseConfigured) return;
    fetchShippingRates().then(setRates).catch(() => {});
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || checked || shop.lines.length === 0) return;
    setChecked(true);
    fetchProducts()
      .then((products) => {
        const next: CartLine[] = [];
        let removed = false;
        for (const line of shop.lines) {
          const p = products.find((x) => x.id === line.productId);
          if (!p || !canOrder(p)) {
            removed = true;
            continue;
          }
          next.push({ ...line, price: p.price, regular: regularOf(p), stock: p.stock, is_unique: p.is_unique, photo: p.photos[0] ?? line.photo, quantity: Math.min(line.quantity, maxQuantity(p)) });
        }
        shop.replaceLines(next);
        if (removed) setNotice(t.errUnavailable);
      })
      .catch(() => {});
  }, [shop, checked, t.errUnavailable]);

  const rate = rates.find((r) => r.governorate === fields.governorate);
  const threshold = shop.settings?.freeShippingThreshold ?? null;
  const shipping = useMemo(() => {
    const base = rate?.price ?? shop.settings?.defaultShippingFee ?? 7;
    return threshold !== null && shop.subtotal >= threshold ? 0 : base;
  }, [rate, shop.settings, threshold, shop.subtotal]);
  const effectiveDiscount = Math.min(discount, shop.subtotal);
  const total = Math.max(shop.subtotal - effectiveDiscount, 0) + shipping;

  // Un code promo validé est recalculé si le panier change
  useEffect(() => {
    if (!promoMsg?.ok) return;
    setDiscount(0);
    setPromoMsg(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.subtotal]);

  function set<K extends keyof Fields>(key: K, value: string) {
    setFields((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  async function applyPromo() {
    if (!promo.trim()) return;
    const sb = getSupabase();
    let res = await sb.rpc("validate_promo", { p_code: promo.trim(), p_subtotal: shop.subtotal, p_eligible: shop.eligibleSubtotal });
    if (res.error) res = await sb.rpc("validate_promo", { p_code: promo.trim(), p_subtotal: shop.subtotal }); // migration 007 pas encore installée
    const r = res.data as { valid: boolean; discount: number; reason?: string | null } | null;
    if (r?.valid) {
      setDiscount(Number(r.discount));
      setPromoMsg({ ok: true, text: t.promoOk(money(Number(r.discount), locale)) });
    } else {
      setDiscount(0);
      setPromoMsg({ ok: false, text: r?.reason === "promo_only" ? getPromoText(locale).codeOnlyPromo : t.promoBad });
    }
  }

  function validate(): boolean {
    const e: Errors = {};
    const phone = digits(fields.phone);
    if (fields.name.trim().length < 2) e.name = t.errName;
    if (phone.length < 8 || phone.length > 15) e.phone = t.errPhone;
    if (!fields.governorate) e.governorate = t.errGov;
    if (fields.address.trim().length < 5) e.address = t.errAddress;
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`f-${first}`)?.focus();
    return Object.keys(e).length === 0;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    setNotice(null);
    if (fields.website) return; // champ invisible rempli : robot
    if (shop.lines.length === 0 || !validate()) return;
    if (TURNSTILE_SITE_KEY && !captcha) {
      setNotice(t.errCaptchaWait);
      return;
    }
    setSending(true);
    const { data, error } = await placeOrder(
      {
        customer_name: fields.name.trim(),
        customer_phone: fields.phone,
        governorate: fields.governorate,
        city: fields.city.trim(),
        address: fields.address.trim(),
        note: fields.note.trim(),
        locale,
        promo_code: promoMsg?.ok ? promo.trim() : "",
        items: shop.lines.map((l) => ({ product_id: l.productId, quantity: l.quantity })),
      },
      captcha,
    );
    setSending(false);

    if (error) {
      const msg = error;
      setCaptcha("");
      setCaptchaKey((k) => k + 1); // un jeton anti-robots ne sert qu'une fois
      const sold = msg.match(/OUT_OF_STOCK:([0-9a-f-]{36})/i);
      if (sold) {
        const line = shop.lines.find((l) => l.productId === sold[1]);
        shop.remove(sold[1]);
        setNotice(t.errSold(line ? tr(line, "name", locale) : "?"));
      } else if (msg.includes("PRODUCT_NOT_FOUND")) {
        setChecked(false); // revérifie le panier
        setNotice(t.errUnavailable);
      } else if (msg === "CAPTCHA") {
        setNotice(t.errCaptcha);
      } else {
        setNotice(t.errGeneric);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    const order = data!;
    try {
      window.sessionStorage.setItem(
        "yk-last-order",
        JSON.stringify({ number: order.number, total: Number(order.total), phone: fields.phone, lines: shop.lines }),
      );
    } catch {
      /* sans conséquence */
    }
    shop.clear();
    window.location.href = `/${locale}/merci/?n=${encodeURIComponent(order.number)}`;
  }

  const input = (err?: string) =>
    `min-h-[52px] w-full rounded-2xl border bg-white px-4 text-base outline-none transition focus:border-yk-principal ${err ? "border-red-600" : "border-yk-bordure"}`;
  const label = "flex flex-col gap-1.5 text-sm font-semibold";

  if (shop.lines.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        {notice && <p role="alert" className="mb-6 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{notice}</p>}
        <p className="font-titre text-3xl font-semibold">{t.emptyCart}</p>
        <a href={collectionHref(locale)} className="mt-8 inline-flex min-h-12 items-center rounded-full bg-yk-principal px-6 font-semibold text-white">
          {getShopText(locale).home.cta}
        </a>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 md:pt-10">
      <h1 className="font-titre text-4xl font-semibold md:text-5xl">{t.title}</h1>
      {notice && <p role="alert" className="mt-4 rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{notice}</p>}

      <form onSubmit={submit} noValidate className="mt-6 grid grid-cols-1 gap-8 md:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex flex-col gap-4">
          <h2 className="font-titre text-2xl font-semibold">{t.delivery}</h2>
          <p className="-mt-3 text-sm text-yk-secondaire">{t.callConfirm}</p>

          <label className={label}>
            {t.name}
            <input id="f-name" className={input(errors.name)} autoComplete="name" value={fields.name} onChange={(e) => set("name", e.target.value)} aria-invalid={Boolean(errors.name)} />
            {errors.name && <span className="text-sm font-normal text-red-700">{errors.name}</span>}
          </label>
          <label className={label}>
            {t.phone}
            <input id="f-phone" className={input(errors.phone)} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder={t.phonePh}
              value={fields.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={Boolean(errors.phone)} />
            {errors.phone && <span className="text-sm font-normal text-red-700">{errors.phone}</span>}
          </label>
          <label className={label}>
            {t.governorate}
            <select id="f-governorate" className={input(errors.governorate)} value={fields.governorate} onChange={(e) => set("governorate", e.target.value)} aria-invalid={Boolean(errors.governorate)}>
              <option value="">{t.choose}</option>
              {rates.map((r) => (
                <option key={r.governorate} value={r.governorate}>{tr(r, "name", locale)}</option>
              ))}
            </select>
            {errors.governorate && <span className="text-sm font-normal text-red-700">{errors.governorate}</span>}
          </label>
          <label className={label}>
            {t.city}
            <input id="f-city" className={input()} autoComplete="address-level2" value={fields.city} onChange={(e) => set("city", e.target.value)} />
          </label>
          <label className={label}>
            {t.address}
            <textarea id="f-address" className={`${input(errors.address)} min-h-24 py-3`} autoComplete="street-address"
              value={fields.address} onChange={(e) => set("address", e.target.value)} aria-invalid={Boolean(errors.address)} />
            {errors.address && <span className="text-sm font-normal text-red-700">{errors.address}</span>}
          </label>
          <label className={label}>
            {t.note}
            <input id="f-note" className={input()} placeholder={t.notePh} value={fields.note} onChange={(e) => set("note", e.target.value)} />
          </label>
          {/* Champ piège invisible pour les robots */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>Website<input tabIndex={-1} autoComplete="off" value={fields.website} onChange={(e) => set("website", e.target.value)} /></label>
          </div>
        </div>

        <aside className="flex flex-col gap-4 md:sticky md:top-24 md:self-start">
          <div className="rounded-3xl bg-white p-4 md:p-5">
            <h2 className="font-titre text-2xl font-semibold">{t.summary}</h2>
            <ul className="mt-3 space-y-3">
              {shop.lines.map((l) => (
                <li key={l.productId} className="flex items-center gap-3">
                  <FadeImage src={l.photo} alt="" className="h-16 w-14 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="line-clamp-2 text-sm font-medium">{tr(l, "name", locale)}</p>
                    <p className="text-xs text-yk-secondaire">× {l.quantity}</p>
                  </div>
                  <span className="flex flex-col items-end text-sm">
                    <span className={`font-semibold ${l.regular ? "text-[#b03a5b]" : ""}`}>{money(l.price * l.quantity, locale)}</span>
                    {l.regular ? <span className="text-xs text-yk-secondaire line-through">{money(l.regular * l.quantity, locale)}</span> : null}
                  </span>
                  <button type="button" onClick={() => shop.remove(l.productId)} aria-label={`${tc.remove} ${tr(l, "name", locale)}`}
                    className="flex h-9 w-9 items-center justify-center rounded-full text-yk-secondaire hover:bg-yk-doux">
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex gap-2">
              <label className="sr-only" htmlFor="f-promo">{t.promo}</label>
              <input id="f-promo" value={promo} onChange={(e) => setPromo(e.target.value.toUpperCase())} placeholder={t.promo}
                className="min-h-12 min-w-0 flex-1 rounded-2xl border border-yk-bordure bg-yk-ciel px-4 text-base uppercase" />
              <button type="button" onClick={applyPromo} className="min-h-12 rounded-2xl bg-yk-nuit px-4 text-sm font-semibold text-white">{t.apply}</button>
            </div>
            {promoMsg && <p className={`mt-2 text-sm ${promoMsg.ok ? "text-emerald-700" : "text-red-700"}`} aria-live="polite">{promoMsg.text}</p>}
            {!promoMsg && shop.lines.some((l) => l.regular) && <p className="mt-2 text-xs text-yk-secondaire">{getPromoText(locale).codeNote}</p>}

            <dl className="mt-4 space-y-2 border-t border-yk-doux pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-yk-secondaire">{t.subtotal}</dt><dd>{money(shop.subtotal, locale)}</dd></div>
              <div className="flex justify-between">
                <dt className="text-yk-secondaire">{t.shipping}{rate ? ` (${tr(rate, "name", locale)})` : ""}</dt>
                <dd>{money(shipping, locale)}</dd>
              </div>
              {effectiveDiscount > 0 && (
                <div className="flex justify-between text-emerald-700"><dt>{t.discount}</dt><dd>− {money(effectiveDiscount, locale)}</dd></div>
              )}
              <div className="flex justify-between border-t border-yk-doux pt-3 text-lg font-semibold">
                <dt>{t.total}</dt><dd className="text-yk-principal">{money(total, locale)}</dd>
              </div>
            </dl>
          </div>

          <p className="flex gap-3 rounded-2xl bg-yk-doux p-4 text-sm leading-relaxed">
            <Icon name="card" className="h-5 w-5 shrink-0 text-yk-profond" />
            <span><strong>{t.codTitle}</strong> {t.codText}</span>
          </p>

          {TURNSTILE_SITE_KEY && (
            <Turnstile key={captchaKey} siteKey={TURNSTILE_SITE_KEY} locale={locale} onToken={setCaptcha} />
          )}

          <button type="submit" disabled={sending}
            className="min-h-14 rounded-full bg-yk-principal text-base font-semibold text-white shadow-[0_8px_20px_rgba(74,106,140,0.3)] hover:bg-yk-profond disabled:opacity-70">
            {sending ? t.submitting : t.submit}
          </button>
          <p className="text-center text-xs text-yk-secondaire">{t.after}</p>
        </aside>
      </form>
    </div>
  );
}
