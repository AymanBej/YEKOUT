"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import { errorText, formatPrice, photoUrl } from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { discounted, isLive, PERCENTS, resolvePromotion, type Promotion, type PromoScope } from "@/lib/promotions";
import { getSupabase } from "@/lib/supabase";

// ---------------------------------------------------------------------
// Admin → Promotions : réductions de 10 % à 70 % sur toute la boutique,
// des catégories ou des broches choisies, avec dates et aperçu des prix.
// ---------------------------------------------------------------------

type Cat = { id: string; name_fr: string };
type Prod = {
  id: string;
  name_fr: string;
  price: number;
  category_id: string | null;
  status: string;
  photo: string | null;
};

type Form = {
  id: string | null;
  name: string;
  percent: number;
  scope: PromoScope;
  category_ids: string[];
  product_ids: string[];
  starts: string;
  ends: string;
  is_active: boolean;
};

const EMPTY: Form = { id: null, name: "", percent: 20, scope: "categories", category_ids: [], product_ids: [], starts: "", ends: "", is_active: true };

const input =
  "min-h-12 w-full rounded-xl border border-yk-bordure bg-white px-3 font-normal outline-none focus:border-yk-principal";

const toDay = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Tunis" }).format(new Date(iso)) : "";
const dayFr = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", timeZone: "Africa/Tunis" }).format(new Date(iso));

const SCOPES: { value: PromoScope; label: string; hint: string }[] = [
  { value: "categories", label: "Des catégories", hint: "Ex. tous les papillons" },
  { value: "produits", label: "Des broches choisies", hint: "Une par une, avec photo" },
  { value: "boutique", label: "Toute la boutique", hint: "Toutes les broches" },
];

function state(p: Promotion): { label: string; style: string } {
  const now = Date.now();
  if (p.ends_at && new Date(p.ends_at).getTime() <= now) return { label: "Terminée", style: "bg-zinc-100 text-zinc-600" };
  if (!p.is_active) return { label: "En pause", style: "bg-zinc-100 text-zinc-600" };
  if (p.starts_at && new Date(p.starts_at).getTime() > now) return { label: "Programmée", style: "bg-indigo-50 text-indigo-900" };
  return { label: "En cours", style: "bg-emerald-50 text-emerald-800" };
}

function Manager() {
  const [promos, setPromos] = useState<Promotion[] | null>(null);
  const [cats, setCats] = useState<Cat[]>([]);
  const [prods, setProds] = useState<Prod[]>([]);
  const [form, setForm] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("");
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const sb = getSupabase();
    const [p, c, pr] = await Promise.all([
      sb.from("promotions").select("*").order("created_at", { ascending: false }),
      sb.from("categories").select("id, name_fr").order("position"),
      sb.from("products").select("id, name_fr, price, category_id, status, position, product_photos(storage_path, position)").order("position"),
    ]);
    if (p.error) {
      notify(
        p.error.message.includes("promotions") ? "Installez d'abord la migration 007 (voir le guide)." : errorText(p.error),
        "error",
      );
    }
    setPromos(((p.data as Promotion[]) ?? []).map((x) => ({ ...x, percent: Number(x.percent) })));
    setCats((c.data as Cat[]) ?? []);
    setProds(
      ((pr.data as (Omit<Prod, "photo"> & { product_photos: { storage_path: string; position: number }[] })[]) ?? [])
        .filter((x) => x.status !== "masque" && Number(x.price) > 0)
        .map(({ product_photos, ...x }) => ({
          ...x,
          price: Number(x.price),
          photo: product_photos?.length ? photoUrl([...product_photos].sort((a, b) => a.position - b.position)[0].storage_path) : null,
        })),
    );
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const catName = (id: string | null) => cats.find((c) => c.id === id)?.name_fr ?? "Sans catégorie";
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const toggleIn = (k: "category_ids" | "product_ids", id: string) =>
    setForm((f) => (f ? { ...f, [k]: f[k].includes(id) ? f[k].filter((x) => x !== id) : [...f[k], id] } : f));

  function edit(p: Promotion) {
    setForm({
      id: p.id,
      name: p.name,
      percent: p.percent,
      scope: p.scope,
      category_ids: p.category_ids ?? [],
      product_ids: p.product_ids ?? [],
      starts: toDay(p.starts_at),
      ends: toDay(p.ends_at),
      is_active: p.is_active,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // La promo du formulaire, telle qu'elle serait enregistrée (pour l'aperçu)
  const draft: Promotion | null = useMemo(
    () =>
      form && {
        id: form.id ?? "__draft__",
        name: form.name || "Cette promotion",
        percent: form.percent,
        scope: form.scope,
        category_ids: form.category_ids,
        product_ids: form.product_ids,
        starts_at: null, // l'aperçu montre l'effet « une fois commencée »
        ends_at: null,
        is_active: true,
        created_at: new Date().toISOString(),
      },
    [form],
  );

  // Aperçu : broches visées, avec la promo qui s'appliquera vraiment (priorités)
  const preview = useMemo(() => {
    if (!draft || !promos) return [];
    const others = promos.filter((p) => p.id !== draft.id);
    return prods
      .filter((p) =>
        draft.scope === "boutique" ? true : draft.scope === "categories" ? !!p.category_id && draft.category_ids.includes(p.category_id) : draft.product_ids.includes(p.id),
      )
      .map((p) => {
        const winner = resolvePromotion(p, [...others, draft]);
        return { p, winner, mine: winner?.id === draft.id };
      });
  }, [draft, promos, prods]);

  const visibleProds = prods.filter(
    (p) =>
      (!catFilter || p.category_id === catFilter) &&
      p.name_fr.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").includes(search.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")),
  );

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    const name = form.name.trim();
    if (!name) return notify("Donnez un nom à la promotion (ex. Soldes d'hiver).", "error");
    if (form.scope === "categories" && form.category_ids.length === 0) return notify("Choisissez au moins une catégorie.", "error");
    if (form.scope === "produits" && form.product_ids.length === 0) return notify("Choisissez au moins une broche.", "error");
    if (form.starts && form.ends && form.ends < form.starts) return notify("La date de fin est avant la date de début.", "error");
    const row = {
      name,
      percent: form.percent,
      scope: form.scope,
      category_ids: form.scope === "categories" ? form.category_ids : [],
      product_ids: form.scope === "produits" ? form.product_ids : [],
      starts_at: form.starts ? `${form.starts}T00:00:00+01:00` : null,
      ends_at: form.ends ? `${form.ends}T23:59:59+01:00` : null,
      is_active: form.is_active,
    };
    setBusy(true);
    const sb = getSupabase().from("promotions");
    const { error } = form.id ? await sb.update(row).eq("id", form.id) : await sb.insert(row);
    setBusy(false);
    if (error) return notify(errorText(error), "error");
    notify(form.id ? "Promotion modifiée." : `Promotion « ${name} » créée.`);
    setForm(null);
    load();
  }

  async function toggle(p: Promotion) {
    const { error } = await getSupabase().from("promotions").update({ is_active: !p.is_active }).eq("id", p.id);
    if (error) return notify(errorText(error), "error");
    notify(p.is_active ? `« ${p.name} » mise en pause.` : `« ${p.name} » réactivée.`);
    load();
  }

  async function remove(p: Promotion) {
    const { error } = await getSupabase().from("promotions").delete().eq("id", p.id);
    setConfirmDelete(null);
    if (error) return notify(errorText(error), "error");
    notify(`« ${p.name} » supprimée.`);
    load();
  }

  function describe(p: Promotion): string {
    if (p.scope === "boutique") return "Toute la boutique";
    if (p.scope === "categories") return p.category_ids.map(catName).join(", ");
    return `${p.product_ids.length} broche${p.product_ids.length > 1 ? "s" : ""} choisie${p.product_ids.length > 1 ? "s" : ""}`;
  }

  const liveCount = (p: Promotion) => prods.filter((x) => resolvePromotion(x, promos ?? [])?.id === p.id).length;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titre text-4xl font-semibold">Promotions</h1>
          <p className="mt-1 max-w-2xl text-sm text-yk-secondaire">
            Réductions de 10 % à 70 %, affichées automatiquement sur le site avec le prix barré. Une promo sur une broche passe avant celle de sa
            catégorie. Les codes promo ne s&apos;ajoutent pas aux broches déjà en promotion.
          </p>
        </div>
        {!form && (
          <button onClick={() => setForm({ ...EMPTY })} className="min-h-11 rounded-full bg-yk-principal px-5 font-semibold text-white hover:bg-yk-profond">
            + Nouvelle promotion
          </button>
        )}
      </div>

      {form && (
        <form onSubmit={save} className="mt-6 space-y-6 rounded-2xl border border-yk-bordure bg-white p-5" noValidate>
          <h2 className="text-lg font-semibold">{form.id ? `Modifier « ${form.name} »` : "Nouvelle promotion"}</h2>

          {/* 1. Nom */}
          <label className="flex max-w-md flex-col gap-1.5 text-sm font-semibold">
            <span>1. Nom (pour vous) *</span>
            <input className={input} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Ex. Soldes d'hiver, Aïd, Fête des mères" maxLength={80} />
          </label>

          {/* 2. Pourcentage */}
          <fieldset>
            <legend className="text-sm font-semibold">2. Réduction *</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {PERCENTS.map((n) => (
                <button
                  type="button"
                  key={n}
                  onClick={() => set("percent", n)}
                  aria-pressed={form.percent === n}
                  className={`h-12 min-w-[64px] rounded-xl border px-3 font-semibold tabular-nums transition-colors ${
                    form.percent === n ? "border-[#b03a5b] bg-[#b03a5b] text-white" : "border-yk-bordure bg-white hover:border-[#b03a5b]"
                  }`}
                >
                  −{n} %
                </button>
              ))}
            </div>
          </fieldset>

          {/* 3. Cible */}
          <fieldset>
            <legend className="text-sm font-semibold">3. Sur quoi ? *</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-3">
              {SCOPES.map((s) => (
                <button
                  type="button"
                  key={s.value}
                  onClick={() => set("scope", s.value)}
                  aria-pressed={form.scope === s.value}
                  className={`rounded-xl border p-3 text-start ${form.scope === s.value ? "border-yk-principal bg-yk-ciel ring-1 ring-yk-principal" : "border-yk-bordure hover:bg-yk-ciel"}`}
                >
                  <span className="block font-semibold">{s.label}</span>
                  <span className="text-xs text-yk-secondaire">{s.hint}</span>
                </button>
              ))}
            </div>

            {form.scope === "categories" && (
              <div className="mt-3 flex flex-wrap gap-2">
                {cats.map((c) => {
                  const on = form.category_ids.includes(c.id);
                  const n = prods.filter((p) => p.category_id === c.id).length;
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => toggleIn("category_ids", c.id)}
                      aria-pressed={on}
                      className={`min-h-11 rounded-full border px-4 text-sm font-medium ${on ? "border-yk-principal bg-yk-principal text-white" : "border-yk-bordure bg-white hover:bg-yk-doux"}`}
                    >
                      {on ? "✓ " : ""}
                      {c.name_fr} <span className={on ? "text-white/80" : "text-yk-secondaire"}>({n})</span>
                    </button>
                  );
                })}
              </div>
            )}

            {form.scope === "produits" && (
              <div className="mt-3">
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input className={`${input} sm:max-w-xs`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher une broche…" />
                  <select className={`${input} sm:max-w-xs`} value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
                    <option value="">Toutes les catégories</option>
                    {cats.map((c) => (
                      <option key={c.id} value={c.id}>{c.name_fr}</option>
                    ))}
                  </select>
                  <span className="flex items-center gap-3 text-sm sm:ms-auto">
                    <strong>{form.product_ids.length}</strong> choisie{form.product_ids.length > 1 ? "s" : ""}
                    {form.product_ids.length > 0 && (
                      <button type="button" onClick={() => set("product_ids", [])} className="text-yk-principal underline">
                        Tout enlever
                      </button>
                    )}
                  </span>
                </div>
                <div className="mt-3 grid max-h-[420px] grid-cols-2 gap-2 overflow-y-auto pe-1 sm:grid-cols-3 lg:grid-cols-5">
                  {visibleProds.map((p) => {
                    const on = form.product_ids.includes(p.id);
                    return (
                      <button
                        type="button"
                        key={p.id}
                        onClick={() => toggleIn("product_ids", p.id)}
                        aria-pressed={on}
                        className={`relative overflow-hidden rounded-xl border text-start transition-shadow ${on ? "border-yk-principal ring-2 ring-yk-principal" : "border-yk-bordure hover:shadow"}`}
                      >
                        {p.photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={p.photo} alt="" className="aspect-[4/5] w-full object-cover" loading="lazy" />
                        ) : (
                          <div className="aspect-[4/5] w-full bg-yk-doux" />
                        )}
                        <span className={`absolute end-2 top-2 flex h-7 w-7 items-center justify-center rounded-full text-sm font-bold ${on ? "bg-yk-principal text-white" : "bg-white/90 text-transparent ring-1 ring-yk-bordure"}`}>
                          ✓
                        </span>
                        <span className="block px-2 pt-1.5 text-xs font-medium leading-tight">{p.name_fr}</span>
                        <span className="block px-2 pb-2 text-xs tabular-nums">
                          {on ? (
                            <>
                              <span className="font-semibold text-[#b03a5b]">{formatPrice(discounted(p.price, form.percent))}</span>{" "}
                              <span className="text-yk-secondaire line-through">{formatPrice(p.price)}</span>
                            </>
                          ) : (
                            <span className="text-yk-secondaire">{formatPrice(p.price)}</span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </fieldset>

          {/* 4. Dates */}
          <fieldset>
            <legend className="text-sm font-semibold">4. Quand ? (facultatif)</legend>
            <div className="mt-2 grid max-w-xl gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1.5 text-sm">
                <span>Du</span>
                <input className={input} type="date" value={form.starts} onChange={(e) => set("starts", e.target.value)} />
              </label>
              <label className="flex flex-col gap-1.5 text-sm">
                <span>Au (inclus) — affiche un compte à rebours</span>
                <input className={input} type="date" value={form.ends} onChange={(e) => set("ends", e.target.value)} />
              </label>
            </div>
            <p className="mt-1.5 text-xs text-yk-secondaire">Sans date : la promotion commence tout de suite et dure jusqu&apos;à ce que vous la mettiez en pause.</p>
          </fieldset>

          <label className="flex items-center gap-3 text-sm font-semibold">
            <input type="checkbox" checked={form.is_active} onChange={(e) => set("is_active", e.target.checked)} className="h-5 w-5 accent-yk-principal" />
            Active (visible sur le site{form.starts ? " à partir de la date de début" : " tout de suite"})
          </label>

          {/* Aperçu */}
          <div className="rounded-xl bg-yk-ciel p-4">
            <p className="text-sm font-semibold">
              Aperçu : {preview.filter((x) => x.mine).length} broche{preview.filter((x) => x.mine).length > 1 ? "s" : ""} à −{form.percent} %
            </p>
            {preview.length === 0 ? (
              <p className="mt-1 text-sm text-yk-secondaire">Choisissez des catégories ou des broches pour voir les nouveaux prix.</p>
            ) : (
              <ul className="mt-2 grid max-h-64 gap-1 overflow-y-auto text-sm sm:grid-cols-2">
                {preview.map(({ p, winner, mine }) => (
                  <li key={p.id} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5">
                    <span className="truncate">{p.name_fr}</span>
                    {mine ? (
                      <span className="shrink-0 tabular-nums">
                        <span className="text-yk-secondaire line-through">{formatPrice(p.price)}</span>{" "}
                        <strong className="text-[#b03a5b]">{formatPrice(discounted(p.price, form.percent))}</strong>
                      </span>
                    ) : (
                      <span className="shrink-0 text-xs text-amber-800" title="Une promotion prioritaire s'applique déjà à cette broche">
                        déjà « {winner?.name} » −{winner?.percent} %
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex gap-2">
            <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-yk-principal px-6 font-semibold text-white hover:bg-yk-profond disabled:opacity-60">
              {busy ? "Enregistrement…" : form.id ? "Enregistrer" : "Créer la promotion"}
            </button>
            <button type="button" onClick={() => setForm(null)} className="min-h-12 rounded-full px-5 font-medium">
              Annuler
            </button>
          </div>
        </form>
      )}

      <div className="mt-6">
        {promos === null ? (
          <div className="space-y-3">
            {[0, 1].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : promos.length === 0 ? (
          !form && (
            <div className="rounded-3xl border border-dashed border-yk-bordure bg-white/60 px-6 py-12 text-center">
              <p className="font-titre text-2xl">Aucune promotion</p>
              <p className="mt-2 text-sm text-yk-secondaire">Créez une promotion pour les soldes, l&apos;Aïd ou la fête des mères.</p>
            </div>
          )
        ) : (
          <ul className="space-y-2">
            {promos.map((p) => {
              const st = state(p);
              const n = isLive(p) ? liveCount(p) : null;
              const thumbs = prods.filter((x) => (p.scope === "produits" ? p.product_ids.includes(x.id) : p.scope === "categories" ? !!x.category_id && p.category_ids.includes(x.category_id) : true)).slice(0, 6);
              return (
                <li key={p.id} className="flex flex-col gap-3 rounded-2xl border border-yk-bordure bg-white p-4 lg:flex-row lg:items-center">
                  <span className="flex h-14 w-16 shrink-0 items-center justify-center rounded-xl bg-[#b03a5b] text-lg font-bold text-white tabular-nums">−{p.percent}%</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{p.name}</p>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${st.style}`}>{st.label}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm">{describe(p)}</p>
                    <p className="text-xs text-yk-secondaire">
                      {n !== null ? `${n} broche${n > 1 ? "s" : ""} en promo sur le site` : "Pas visible sur le site pour l'instant"}
                      {p.starts_at ? ` · dès le ${dayFr(p.starts_at)}` : ""}
                      {p.ends_at ? ` · jusqu'au ${dayFr(p.ends_at)}` : ""}
                    </p>
                  </div>
                  <div className="flex -space-x-2">
                    {thumbs.map((x) =>
                      x.photo ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img key={x.id} src={x.photo} alt="" className="h-10 w-10 rounded-full border-2 border-white object-cover" loading="lazy" />
                      ) : null,
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                      <span className="relative inline-flex">
                        <input type="checkbox" checked={p.is_active} onChange={() => toggle(p)} className="peer sr-only" />
                        <span className="h-7 w-12 rounded-full bg-yk-bordure transition-colors peer-checked:bg-yk-principal peer-focus-visible:ring-2 peer-focus-visible:ring-yk-principal peer-focus-visible:ring-offset-2" />
                        <span className="absolute start-1 top-1 h-5 w-5 rounded-full bg-white transition-transform peer-checked:translate-x-5" />
                      </span>
                      {p.is_active ? "Active" : "En pause"}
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
                      <button onClick={() => setConfirmDelete(p.id)} className="h-11 w-11 rounded-full text-xl text-yk-secondaire hover:bg-red-50 hover:text-red-700" aria-label={`Supprimer ${p.name}`}>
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

export function PromotionsManager({ locale }: { locale: Locale }) {
  return <AdminShell locale={locale}>{() => <Manager />}</AdminShell>;
}
