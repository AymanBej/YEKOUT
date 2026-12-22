"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import { errorText, formatPrice, type PromoCode } from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

const input =
  "min-h-12 w-full rounded-xl border border-yk-bordure bg-white px-3 font-normal outline-none focus:border-yk-principal";
const label = "flex flex-col gap-1.5 text-sm font-semibold";

/** ISO → AAAA-MM-JJ à l'heure de Tunis (pour les champs date). */
const toDay = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date(iso)) : "";
const dayFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Tunis" }).format(new Date(iso));

type Form = {
  id: string | null;
  code: string;
  type: "pourcentage" | "montant";
  value: string;
  min_order: string;
  starts: string;
  ends: string;
  max_uses: string;
  is_active: boolean;
};
const EMPTY: Form = { id: null, code: "", type: "pourcentage", value: "", min_order: "", starts: "", ends: "", max_uses: "", is_active: true };

function state(p: PromoCode): { label: string; style: string } {
  const now = Date.now();
  if (!p.is_active) return { label: "Désactivé", style: "bg-zinc-100 text-zinc-600" };
  if (p.ends_at && new Date(p.ends_at).getTime() < now) return { label: "Expiré", style: "bg-zinc-100 text-zinc-600" };
  if (p.max_uses !== null && p.used_count >= p.max_uses) return { label: "Épuisé", style: "bg-amber-50 text-amber-900" };
  if (p.starts_at && new Date(p.starts_at).getTime() > now) return { label: "Programmé", style: "bg-indigo-50 text-indigo-900" };
  return { label: "Actif", style: "bg-emerald-50 text-emerald-800" };
}

function describe(p: PromoCode) {
  const off = p.type === "pourcentage" ? `−${Number(p.value)} %` : `−${formatPrice(p.value)}`;
  const parts = [off];
  if (Number(p.min_order) > 0) parts.push(`dès ${formatPrice(p.min_order)} d'achat`);
  return parts.join(" ");
}

function Manager() {
  const [rows, setRows] = useState<PromoCode[] | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().from("promo_codes").select("*").order("created_at", { ascending: false });
    if (error) notify(errorText(error), "error");
    setRows((data as PromoCode[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function edit(p: PromoCode) {
    setForm({
      id: p.id,
      code: p.code,
      type: p.type,
      value: String(Number(p.value)),
      min_order: Number(p.min_order) ? String(Number(p.min_order)) : "",
      starts: toDay(p.starts_at),
      ends: toDay(p.ends_at),
      max_uses: p.max_uses ? String(p.max_uses) : "",
      is_active: p.is_active,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const code = form.code.trim().toUpperCase();
    const value = Number(form.value.replace(",", "."));
    const min = form.min_order ? Number(form.min_order.replace(",", ".")) : 0;
    const maxUses = form.max_uses ? Number(form.max_uses) : null;
    if (!/^[A-Z0-9_-]{3,30}$/.test(code)) return notify("Code : 3 à 30 lettres, chiffres, - ou _ (sans espace ni accent).", "error");
    if (!(value > 0)) return notify("Indiquez la valeur de la réduction.", "error");
    if (form.type === "pourcentage" && value > 100) return notify("Un pourcentage ne peut pas dépasser 100 %.", "error");
    if (!(min >= 0)) return notify("Montant minimum invalide.", "error");
    if (maxUses !== null && !(maxUses >= 1 && Number.isInteger(maxUses))) return notify("Nombre d'utilisations invalide.", "error");
    if (form.starts && form.ends && form.ends < form.starts) return notify("La date de fin est avant la date de début.", "error");

    const row = {
      code,
      type: form.type,
      value,
      min_order: min,
      starts_at: form.starts ? `${form.starts}T00:00:00+01:00` : null,
      ends_at: form.ends ? `${form.ends}T23:59:59+01:00` : null,
      max_uses: maxUses,
      is_active: form.is_active,
    };
    setBusy(true);
    const sb = getSupabase().from("promo_codes");
    const { error } = form.id ? await sb.update(row).eq("id", form.id) : await sb.insert(row);
    setBusy(false);
    if (error) {
      const msg = error.message.includes("duplicate") || error.code === "23505" ? `Le code ${code} existe déjà.` : errorText(error);
      return notify(msg, "error");
    }
    notify(form.id ? "Code modifié." : `Code ${code} créé.`);
    setForm(null);
    load();
  }

  async function toggle(p: PromoCode) {
    const { error } = await getSupabase().from("promo_codes").update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return notify(errorText(error), "error");
    notify(p.is_active ? `${p.code} désactivé.` : `${p.code} activé.`);
    load();
  }

  async function remove(p: PromoCode) {
    const { error } = await getSupabase().from("promo_codes").delete().eq("id", p.id);
    setConfirmDelete(null);
    if (error) return notify(errorText(error), "error");
    notify(`${p.code} supprimé.`);
    load();
  }

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titre text-4xl font-semibold">Codes promo</h1>
          <p className="mt-1 text-sm text-yk-secondaire">Les clientes saisissent le code dans le panier, la réduction est calculée automatiquement.</p>
        </div>
        {!form && (
          <button onClick={() => setForm({ ...EMPTY })} className="min-h-11 rounded-full bg-yk-principal px-5 font-semibold text-white hover:bg-yk-profond">
            + Nouveau code
          </button>
        )}
      </div>

      {form && (
        <form onSubmit={save} className="mt-6 rounded-2xl border border-yk-bordure bg-white p-5" noValidate>
          <h2 className="text-lg font-semibold">{form.id ? `Modifier ${form.code}` : "Nouveau code"}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className={label}>
              <span>Code *</span>
              <input
                className={`${input} font-mono uppercase tracking-wider`}
                value={form.code}
                onChange={(e) => set("code", e.target.value.toUpperCase().replace(/\s/g, ""))}
                placeholder="AID10"
                maxLength={30}
                autoComplete="off"
              />
            </label>
            <fieldset className={label}>
              <legend className="mb-1.5">Type de réduction *</legend>
              <div className="flex gap-2">
                {(["pourcentage", "montant"] as const).map((t) => (
                  <button
                    type="button"
                    key={t}
                    onClick={() => set("type", t)}
                    aria-pressed={form.type === t}
                    className={`min-h-12 flex-1 rounded-xl border text-sm font-medium ${
                      form.type === t ? "border-yk-principal bg-yk-principal text-white" : "border-yk-bordure bg-white hover:bg-yk-doux"
                    }`}
                  >
                    {t === "pourcentage" ? "Pourcentage %" : "Montant DT"}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className={label}>
              <span>{form.type === "pourcentage" ? "Réduction (%) *" : "Réduction (DT) *"}</span>
              <input className={input} type="number" min={0} step={form.type === "pourcentage" ? 1 : 0.5} value={form.value} onChange={(e) => set("value", e.target.value)} placeholder={form.type === "pourcentage" ? "10" : "5"} />
            </label>
            <label className={label}>
              <span>Achat minimum (DT)</span>
              <input className={input} type="number" min={0} value={form.min_order} onChange={(e) => set("min_order", e.target.value)} placeholder="Aucun" />
            </label>
            <label className={label}>
              <span>Valable à partir du</span>
              <input className={input} type="date" value={form.starts} onChange={(e) => set("starts", e.target.value)} />
            </label>
            <label className={label}>
              <span>Jusqu&apos;au (inclus)</span>
              <input className={input} type="date" value={form.ends} onChange={(e) => set("ends", e.target.value)} />
            </label>
            <label className={label}>
              <span>Nombre d&apos;utilisations max.</span>
              <input className={input} type="number" min={1} step={1} value={form.max_uses} onChange={(e) => set("max_uses", e.target.value)} placeholder="Illimité" />
            </label>
            <label className="flex items-center gap-3 self-end text-sm font-semibold sm:min-h-12">
              <input type="checkbox" checked={form.is_active} onChange={(e) => set("is_active", e.target.checked)} className="h-5 w-5 accent-yk-principal" />
              Actif (utilisable tout de suite)
            </label>
          </div>
          <div className="mt-5 flex gap-2">
            <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-yk-principal px-6 font-semibold text-white hover:bg-yk-profond disabled:opacity-60">
              {busy ? "Enregistrement…" : form.id ? "Enregistrer" : "Créer le code"}
            </button>
            <button type="button" onClick={() => setForm(null)} className="min-h-12 rounded-full px-5 font-medium">
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="mt-6">
        {rows === null ? (
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="h-20 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          !form && (
            <div className="rounded-3xl border border-dashed border-yk-bordure bg-white/60 px-6 py-12 text-center">
              <p className="font-titre text-2xl">Aucun code promo</p>
              <p className="mt-2 text-sm text-yk-secondaire">Créez un code pour une fête, l&apos;Aïd ou vos abonnées Instagram.</p>
            </div>
          )
        ) : (
          <ul className="space-y-2">
            {rows.map((p) => {
              const st = state(p);
              return (
                <li key={p.id} className="flex flex-col gap-3 rounded-2xl border border-yk-bordure bg-white p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        onClick={() => navigator.clipboard?.writeText(p.code).then(() => notify(`${p.code} copié.`))}
                        className="rounded-lg bg-yk-ciel px-2.5 py-1 font-mono text-lg font-semibold tracking-wider hover:bg-yk-doux"
                        title="Copier le code"
                      >
                        {p.code}
                      </button>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.style}`}>{st.label}</span>
                    </div>
                    <p className="mt-1.5 text-sm">{describe(p)}</p>
                    <p className="text-xs text-yk-secondaire">
                      Utilisé {p.used_count} fois{p.max_uses ? ` sur ${p.max_uses}` : ""}
                      {p.starts_at ? ` · dès le ${dayFr(p.starts_at)}` : ""}
                      {p.ends_at ? ` · jusqu'au ${dayFr(p.ends_at)}` : ""}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                      <span className="relative inline-flex">
                        <input type="checkbox" checked={p.is_active} onChange={() => toggle(p)} className="peer sr-only" />
                        <span className="h-7 w-12 rounded-full bg-yk-bordure transition-colors peer-checked:bg-yk-principal peer-focus-visible:ring-2 peer-focus-visible:ring-yk-principal peer-focus-visible:ring-offset-2" />
                        <span className="absolute start-1 top-1 h-5 w-5 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
                      </span>
                      {p.is_active ? "Actif" : "Inactif"}
                    </label>
                    <button onClick={() => edit(p)} className="min-h-11 rounded-full border border-yk-bordure px-4 text-sm font-medium hover:bg-yk-doux">
                      Modifier
                    </button>
                    {confirmDelete === p.id ? (
                      <span className="flex items-center gap-1 text-sm">
                        <button onClick={() => remove(p)} className="min-h-10 rounded-full bg-red-700 px-4 font-semibold text-white">Supprimer</button>
                        <button onClick={() => setConfirmDelete(null)} className="min-h-10 rounded-full px-3 font-medium">Non</button>
                      </span>
                    ) : (
                      <button onClick={() => setConfirmDelete(p.id)} className="h-11 w-11 rounded-full text-xl text-yk-secondaire hover:bg-red-50 hover:text-red-700" aria-label={`Supprimer ${p.code}`}>
                        ×
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </>
  );
}

export function PromoManager({ locale }: { locale: Locale }) {
  void locale;
  return <AdminShell locale={locale}>{() => <Manager />}</AdminShell>;
}
