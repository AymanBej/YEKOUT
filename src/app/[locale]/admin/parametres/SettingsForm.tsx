"use client";

import { useEffect, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import { errorText } from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

type Rate = { governorate: string; name_fr: string; name_en: string; name_ar: string; price: number; is_active: boolean; position: number };
type Settings = {
  alert_emails: string[];
  whatsapp: string | null;
  instagram: string | null;
  default_shipping_fee: number;
  free_shipping_threshold: number | null;
};

const card = "rounded-2xl border border-yk-bordure bg-white p-5";
const input =
  "min-h-12 w-full rounded-xl border border-yk-bordure bg-white px-3 font-normal outline-none focus:border-yk-principal";
const label = "flex flex-col gap-1.5 text-sm font-semibold";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Form() {
  const [s, setS] = useState<Settings | null>(null);
  const [rates, setRates] = useState<Rate[]>([]);
  const [original, setOriginal] = useState<string>("");
  const [newEmail, setNewEmail] = useState("");
  const [threshold, setThreshold] = useState("");
  const [bulk, setBulk] = useState("");
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 4000);
  };

  async function load() {
    const sb = getSupabase();
    const [a, b] = await Promise.all([
      sb.from("settings").select("alert_emails, whatsapp, instagram, default_shipping_fee, free_shipping_threshold").eq("id", 1).single(),
      sb.from("shipping_rates").select("governorate, name_fr, name_en, name_ar, price, is_active, position").order("position"),
    ]);
    if (a.error) return notify(errorText(a.error).includes("alert_emails") ? "Exécutez d'abord la migration 004 dans Supabase." : errorText(a.error), "error");
    const raw = a.data as Settings;
    const wa = raw.whatsapp ?? "";
    const data = {
      ...raw,
      alert_emails: raw.alert_emails ?? [],
      whatsapp: wa.length === 11 && wa.startsWith("216") ? wa.slice(3).replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3") : wa,
    };
    setS(data);
    setThreshold(data.free_shipping_threshold === null ? "" : String(data.free_shipping_threshold));
    setRates((b.data as Rate[]) ?? []);
    setOriginal(JSON.stringify([data, b.data]));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dirty = s !== null && JSON.stringify([{ ...s, free_shipping_threshold: threshold === "" ? null : Number(threshold) }, rates]) !== original;

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (!s) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="h-10 w-48 animate-pulse rounded-xl bg-white/70" />
        <div className="h-40 animate-pulse rounded-2xl bg-white/70" />
        <div className="h-72 animate-pulse rounded-2xl bg-white/70" />
      </div>
    );
  }

  function addEmail() {
    const e = newEmail.trim().toLowerCase();
    if (!EMAIL.test(e)) return notify("Adresse email invalide.", "error");
    if (s!.alert_emails.includes(e)) return notify("Cette adresse est déjà dans la liste.", "error");
    if (s!.alert_emails.length >= 5) return notify("5 adresses maximum.", "error");
    setS({ ...s!, alert_emails: [...s!.alert_emails, e] });
    setNewEmail("");
  }

  async function save() {
    if (!s) return;
    const fee = Number(s.default_shipping_fee);
    const thr = threshold.trim() === "" ? null : Number(threshold.replace(",", "."));
    if (!(fee >= 0)) return notify("Frais de livraison invalides.", "error");
    if (thr !== null && !(thr >= 0)) return notify("Seuil de livraison gratuite invalide.", "error");
    if (rates.some((r) => !(Number(r.price) >= 0))) return notify("Un tarif de gouvernorat est invalide.", "error");
    const wa = (s.whatsapp ?? "").replace(/[^0-9]/g, "");

    setBusy(true);
    const sb = getSupabase();
    const a = await sb
      .from("settings")
      .update({
        alert_emails: s.alert_emails,
        whatsapp: wa ? (wa.length === 8 ? `216${wa}` : wa) : null,
        instagram: (s.instagram ?? "").replace(/^.*instagram\.com\//, "").replace(/[/@?].*$|^@/g, "").trim() || null,
        default_shipping_fee: fee,
        free_shipping_threshold: thr,
      })
      .eq("id", 1);
    const b = a.error
      ? null
      : await sb.from("shipping_rates").upsert(
          rates.map((r) => ({ ...r, price: Number(r.price) })),
          { onConflict: "governorate" },
        );
    setBusy(false);
    const err = a.error ?? b?.error;
    if (err) return notify(errorText(err), "error");
    notify("Paramètres enregistrés.");
    load();
  }

  return (
    <div className="pb-28">
      <h1 className="font-titre text-4xl font-semibold">Paramètres</h1>
      <p className="mt-1 text-sm text-yk-secondaire">Alertes, contacts et livraison de la boutique.</p>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <section className={card} aria-labelledby="alertes">
          <h2 id="alertes" className="text-lg font-semibold">Emails d&apos;alerte</h2>
          <p className="mt-1 text-sm text-yk-secondaire">Ces adresses reçoivent un email à chaque nouvelle commande du site.</p>
          <ul className="mt-4 space-y-2">
            {s.alert_emails.map((e) => (
              <li key={e} className="flex items-center justify-between gap-2 rounded-xl bg-yk-ciel px-4 py-2">
                <span className="truncate" dir="ltr">{e}</span>
                <button
                  onClick={() => setS({ ...s, alert_emails: s.alert_emails.filter((x) => x !== e) })}
                  className="h-9 w-9 shrink-0 rounded-full text-yk-secondaire hover:bg-red-50 hover:text-red-700"
                  aria-label={`Retirer ${e}`}
                >
                  ×
                </button>
              </li>
            ))}
            {s.alert_emails.length === 0 && <li className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-900">Aucune adresse : personne ne sera prévenu.</li>}
          </ul>
          <div className="mt-3 flex gap-2">
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addEmail();
                }
              }}
              placeholder="ajouter@exemple.com"
              dir="ltr"
              className={input}
              aria-label="Nouvelle adresse"
            />
            <button onClick={addEmail} className="min-h-12 shrink-0 rounded-xl bg-yk-doux px-5 font-semibold text-yk-nuit hover:bg-yk-glace">
              Ajouter
            </button>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-yk-secondaire">
            Tant que la boutique n&apos;a pas son propre nom de domaine, le service d&apos;envoi (Resend) ne livre qu&apos;à l&apos;adresse
            du compte Resend. Pour prévenir d&apos;autres personnes, activez le transfert automatique dans Gmail.
          </p>
        </section>

        <section className={card} aria-labelledby="contacts">
          <h2 id="contacts" className="text-lg font-semibold">Contacts affichés sur le site</h2>
          <div className="mt-4 grid gap-4">
            <label className={label}>
              <span>WhatsApp</span>
              <input className={input} inputMode="tel" dir="ltr" value={s.whatsapp ?? ""} onChange={(e) => setS({ ...s, whatsapp: e.target.value })} placeholder="99 132 844" />
            </label>
            <label className={label}>
              <span>Instagram (nom du compte)</span>
              <input className={input} dir="ltr" value={s.instagram ?? ""} onChange={(e) => setS({ ...s, instagram: e.target.value })} placeholder="creation.mimi.2" />
            </label>
          </div>
        </section>

        <section className={`${card} xl:col-span-2`} aria-labelledby="livraison">
          <h2 id="livraison" className="text-lg font-semibold">Livraison</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={label}>
              <span>Frais par défaut (DT)</span>
              <input className={input} type="number" min={0} step="0.5" value={s.default_shipping_fee} onChange={(e) => setS({ ...s, default_shipping_fee: Number(e.target.value) })} />
            </label>
            <label className={label}>
              <span>Livraison gratuite à partir de (DT)</span>
              <input className={input} type="number" min={0} step="1" value={threshold} onChange={(e) => setThreshold(e.target.value)} placeholder="Vide = jamais gratuite" />
            </label>
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-3">
            <h3 className="font-semibold">Tarif par gouvernorat</h3>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={0}
                step="0.5"
                value={bulk}
                onChange={(e) => setBulk(e.target.value)}
                placeholder="DT"
                aria-label="Tarif pour tous"
                className="min-h-11 w-24 rounded-xl border border-yk-bordure bg-white px-3 font-normal outline-none focus:border-yk-principal"
              />
              <button
                onClick={() => bulk !== "" && setRates(rates.map((r) => ({ ...r, price: Number(bulk) })))}
                className="min-h-11 rounded-xl bg-yk-doux px-4 text-sm font-semibold hover:bg-yk-glace"
              >
                Appliquer à tous
              </button>
            </div>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {rates.map((r, i) => (
              <li key={r.governorate} className={`flex items-center gap-3 rounded-xl border px-3 py-2 ${r.is_active ? "border-yk-doux" : "border-dashed border-yk-bordure opacity-60"}`}>
                <label className="flex flex-1 items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={r.is_active}
                    onChange={(e) => setRates(rates.map((x, j) => (j === i ? { ...x, is_active: e.target.checked } : x)))}
                    className="h-5 w-5 accent-yk-principal"
                    aria-label={`Livrer à ${r.name_fr}`}
                  />
                  {r.name_fr}
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.5"
                  value={r.price}
                  onChange={(e) => setRates(rates.map((x, j) => (j === i ? { ...x, price: Number(e.target.value) } : x)))}
                  aria-label={`Tarif ${r.name_fr}`}
                  className="min-h-10 w-20 rounded-lg border border-yk-bordure px-2 text-right font-normal outline-none focus:border-yk-principal"
                />
                <span className="text-xs text-yk-secondaire">DT</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-yk-secondaire">Un gouvernorat décoché n&apos;apparaît plus dans le formulaire de commande.</p>
        </section>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-yk-bordure bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <p className="text-sm text-yk-secondaire">{dirty ? "Modifications non enregistrées" : "Tout est enregistré"}</p>
          <button onClick={save} disabled={busy || !dirty} className="min-h-12 rounded-full bg-yk-principal px-8 font-semibold text-white hover:bg-yk-profond disabled:opacity-50">
            {busy ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </div>
  );
}

export function SettingsForm({ locale }: { locale: Locale }) {
  void locale;
  return <AdminShell locale={locale}>{() => <Form />}</AdminShell>;
}
