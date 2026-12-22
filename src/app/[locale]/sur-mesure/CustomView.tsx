"use client";

import { useEffect, useRef, useState } from "react";
import { useShop } from "@/components/shop/ShopProvider";
import { Turnstile } from "@/components/shop/Turnstile";
import { Icon } from "@/components/shop/ui";
import { BUDGETS_FR, getExtraText, OCCASIONS_FR } from "@/lib/extraText";
import type { Locale } from "@/lib/i18n";
import { TURNSTILE_SITE_KEY } from "@/lib/order";
import { sendCustomRequest, uploadInspiration } from "@/lib/requests";
import { collectionHref, whatsappLink } from "@/lib/shop";

type Photo = { id: string; preview: string; path: string | null; failed?: boolean };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function CustomView({ locale }: { locale: Locale }) {
  const t = getExtraText(locale).custom;
  const shop = useShop();
  const folder = useRef<string>("");
  const fileInput = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ name: "", phone: "", email: "", occasion: -1, date: "", budget: -1, description: "", website: "" });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [captcha, setCaptcha] = useState("");
  const [captchaKey, setCaptchaKey] = useState(0);
  const [minDate, setMinDate] = useState("");

  useEffect(() => {
    folder.current = crypto.randomUUID();
    const d = new Date();
    d.setDate(d.getDate() + 7);
    setMinDate(d.toISOString().slice(0, 10));
  }, []);

  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: "" }));
  };

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    const room = 3 - photos.length;
    for (const file of Array.from(files).slice(0, room)) {
      const id = crypto.randomUUID();
      const preview = URL.createObjectURL(file);
      setPhotos((p) => [...p, { id, preview, path: null }]);
      try {
        const path = await uploadInspiration(folder.current, file);
        setPhotos((p) => p.map((x) => (x.id === id ? { ...x, path } : x)));
      } catch {
        setPhotos((p) => p.filter((x) => x.id !== id));
        URL.revokeObjectURL(preview);
        setNotice(t.errPhoto);
      }
    }
    if (fileInput.current) fileInput.current.value = "";
  }

  function validate() {
    const e: Record<string, string> = {};
    const digits = f.phone.replace(/[^0-9]/g, "");
    if (f.name.trim().length < 2) e.name = t.errName;
    if (digits.length < 8 || digits.length > 15) e.phone = t.errPhone;
    if (f.email.trim() && !EMAIL.test(f.email.trim())) e.email = t.errEmail;
    if (f.description.trim().length < 10) e.description = t.errDescription;
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) document.getElementById(`c-${first}`)?.focus();
    return !first;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    if (f.website) return; // robot
    if (!validate()) return;
    if (TURNSTILE_SITE_KEY && !captcha) return setNotice(t.errCaptchaWait);
    if (photos.some((p) => !p.path)) return; // envoi des photos en cours

    setBusy(true);
    const res = await sendCustomRequest(
      {
        name: f.name.trim(),
        phone: f.phone,
        email: f.email.trim() || null,
        occasion: f.occasion >= 0 ? OCCASIONS_FR[f.occasion] : null,
        desired_date: f.date || null,
        budget: f.budget >= 0 ? BUDGETS_FR[f.budget] : null,
        description: f.description.trim().slice(0, 2000),
        photo_paths: photos.map((p) => p.path!).filter(Boolean),
        locale,
      },
      captcha,
    );
    setBusy(false);
    setCaptcha("");
    setCaptchaKey((k) => k + 1);
    if (!res.ok) {
      setNotice(res.error === "CAPTCHA" ? t.errCaptcha : t.errGeneric);
      return;
    }
    setDone(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const input = (err?: string) =>
    `min-h-[52px] w-full rounded-2xl border bg-white px-4 text-base font-normal outline-none transition focus:border-yk-principal ${err ? "border-red-600" : "border-yk-bordure"}`;
  const label = "flex flex-col gap-1.5 text-sm font-semibold";
  const err = (k: string) => errors[k] && <span className="text-sm font-normal text-red-700">{errors[k]}</span>;

  if (done) {
    const wa = whatsappLink(shop.settings?.whatsapp ?? null, "");
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-yk-principal text-white">
          <Icon name="check" className="h-8 w-8" strokeWidth={2.4} />
        </div>
        <h1 className="font-titre mt-6 text-4xl font-semibold">{t.doneTitle}</h1>
        <p className="mt-3 text-yk-secondaire">{t.doneText}</p>
        <div className="mt-8 flex flex-col gap-3">
          <a href={collectionHref(locale)} className="flex min-h-12 items-center justify-center rounded-full bg-yk-principal font-semibold text-white">
            {t.doneBack}
          </a>
          {wa && (
            <a href={wa} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-yk-bordure font-semibold">
              <Icon name="chat" className="h-5 w-5 text-yk-principal" /> WhatsApp
            </a>
          )}
          <button
            type="button"
            onClick={() => {
              setDone(false);
              setPhotos([]);
              folder.current = crypto.randomUUID();
              setF({ ...f, occasion: -1, date: "", budget: -1, description: "" });
            }}
            className="min-h-12 text-sm font-medium text-yk-secondaire underline"
          >
            {t.doneAnother}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-12">
      {/* En-tête : texte + illustration */}
      <section className="grid items-center gap-8 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:gap-14">
        <div className="order-2 md:order-1">
          <p className="text-[11px] uppercase tracking-[0.25em] text-yk-secondaire">{t.kicker}</p>
          <h1 className="font-titre mt-2 text-4xl font-semibold leading-tight md:text-6xl">{t.title}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-yk-secondaire md:text-lg">{t.intro}</p>
          <a
            href="#demande"
            className="mt-7 inline-flex min-h-14 items-center gap-2 rounded-full bg-yk-principal px-7 text-base font-semibold text-white shadow-[0_8px_20px_rgba(74,106,140,0.3)] hover:bg-yk-profond"
          >
            <Icon name="sparkle" className="h-5 w-5" /> {t.formCta}
          </a>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/sur-mesure.svg"
          alt=""
          width={800}
          height={1000}
          className="order-1 mx-auto aspect-[4/5] w-full max-w-[300px] rounded-b-[28px] object-cover md:order-2 md:max-w-[440px]"
          style={{ borderTopLeftRadius: "50% 40%", borderTopRightRadius: "50% 40%" }}
        />
      </section>

      {/* Les 3 étapes */}
      <ol className="mt-10 grid gap-3 md:mt-14 md:grid-cols-3 md:gap-5">
        {t.steps.map((s, i) => (
          <li key={i} className="flex items-center gap-4 rounded-3xl bg-white px-5 py-4 md:flex-col md:items-start md:gap-3 md:p-6">
            <span className="font-titre flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-yk-doux text-xl font-semibold text-yk-principal">
              {i + 1}
            </span>
            <span>
              <span className="block font-semibold">{s}</span>
              <span className="mt-0.5 block text-sm text-yk-secondaire">{t.stepsHelp[i]}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* Formulaire */}
      <section id="demande" className="mx-auto mt-12 max-w-3xl scroll-mt-24 md:mt-16">
        <h2 className="font-titre text-center text-3xl font-semibold md:text-4xl">{t.formTitle}</h2>
        <p className="mt-2 text-center text-sm text-yk-secondaire">{t.formSub}</p>
        <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-4 rounded-3xl bg-white p-5 md:gap-5 md:p-9">
          {notice && <p role="alert" className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-900">{notice}</p>}

          <label className={label}>
            {t.description}
            <textarea
              id="c-description"
              className={`${input(errors.description)} !min-h-36 py-3`}
              value={f.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder={t.descriptionPh}
              maxLength={2000}
              aria-invalid={Boolean(errors.description)}
            />
            {err("description")}
          </label>

          {/* Photos */}
          <div>
            <p className="text-sm font-semibold">{t.photos}</p>
            <p className="text-xs text-yk-secondaire">{t.photosHelp}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              {photos.map((p) => (
                <div key={p.id} className="relative h-24 w-24 overflow-hidden rounded-2xl bg-yk-doux">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.preview} alt="" className={`h-full w-full object-cover ${p.path ? "" : "opacity-50"}`} />
                  {!p.path && <span className="absolute inset-0 m-auto h-7 w-7 animate-spin rounded-full border-2 border-white border-t-transparent" aria-hidden="true" />}
                  <button
                    type="button"
                    onClick={() => setPhotos(photos.filter((x) => x.id !== p.id))}
                    aria-label={t.removePhoto}
                    className="absolute end-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-yk-nuit shadow"
                  >
                    <Icon name="close" className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {photos.length < 3 && (
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex h-24 w-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-yk-bordure text-xs font-medium text-yk-secondaire hover:border-yk-principal hover:text-yk-principal"
                >
                  <Icon name="camera" className="h-6 w-6" />
                  {t.addPhoto}
                </button>
              )}
              <input ref={fileInput} type="file" accept="image/*" multiple className="hidden" onChange={(e) => addPhotos(e.target.files)} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>
              {t.occasion}
              <select className={input()} value={f.occasion} onChange={(e) => set("occasion", Number(e.target.value))}>
                <option value={-1}>{t.occasionNone}</option>
                {t.occasions.map((o, i) => (
                  <option key={i} value={i}>{o}</option>
                ))}
              </select>
            </label>
            <label className={label}>
              {t.budget}
              <select className={input()} value={f.budget} onChange={(e) => set("budget", Number(e.target.value))}>
                <option value={-1}>{t.occasionNone}</option>
                {t.budgets.map((o, i) => (
                  <option key={i} value={i}>{o}</option>
                ))}
              </select>
            </label>
            <label className={`${label} sm:col-span-2`}>
              {t.date}
              <input type="date" className={input()} min={minDate} value={f.date} onChange={(e) => set("date", e.target.value)} />
              <span className="text-xs font-normal text-yk-secondaire">{t.dateHelp}</span>
            </label>
          </div>

          <div className="mt-2 grid gap-4 border-t border-yk-doux pt-5 sm:grid-cols-2">
            <label className={`${label} sm:col-span-2`}>
              {t.name}
              <input id="c-name" className={input(errors.name)} autoComplete="name" value={f.name} onChange={(e) => set("name", e.target.value)} aria-invalid={Boolean(errors.name)} />
              {err("name")}
            </label>
            <label className={label}>
              {t.phone}
              <input id="c-phone" className={input(errors.phone)} type="tel" inputMode="tel" dir="ltr" autoComplete="tel" placeholder={t.phonePh} value={f.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={Boolean(errors.phone)} />
              {err("phone")}
            </label>
            <label className={label}>
              {t.email}
              <input id="c-email" className={input(errors.email)} type="email" dir="ltr" autoComplete="email" value={f.email} onChange={(e) => set("email", e.target.value)} aria-invalid={Boolean(errors.email)} />
              {err("email")}
            </label>
          </div>

          {/* Champ piège invisible pour les robots */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => set("website", e.target.value)} /></label>
          </div>

          {TURNSTILE_SITE_KEY && <Turnstile key={captchaKey} siteKey={TURNSTILE_SITE_KEY} locale={locale} onToken={setCaptcha} />}

          <button
            type="submit"
            disabled={busy || photos.some((p) => !p.path)}
            className="mt-1 flex min-h-14 items-center justify-center gap-2 rounded-full bg-yk-principal text-base font-semibold text-white shadow-[0_8px_20px_rgba(74,106,140,0.3)] hover:bg-yk-profond disabled:opacity-60"
          >
            <Icon name="sparkle" className="h-5 w-5" />
            {busy ? t.sending : t.submit}
          </button>
        </form>
      </section>
    </div>
  );
}
