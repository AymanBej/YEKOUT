"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import {
  errorText,
  photoUrl,
  PHOTO_BUCKET,
  STATUS_LABELS,
  uniqueSlug,
  uploadPhoto,
  type Category,
  type Photo,
  type Product,
  type ProductStatus,
} from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

type Lang = "fr" | "en" | "ar";
const LANGS: { id: Lang; label: string }[] = [
  { id: "fr", label: "Français" },
  { id: "en", label: "English" },
  { id: "ar", label: "عربي" },
];

type Form = {
  name_fr: string; name_en: string; name_ar: string;
  description_fr: string; description_en: string; description_ar: string;
  materials_fr: string; materials_en: string; materials_ar: string;
  dimensions: string;
  category_id: string;
  price: string;
  compare_at_price: string;
  stock: string;
  is_unique: boolean;
  status: ProductStatus;
  is_featured: boolean;
};

const EMPTY: Form = {
  name_fr: "", name_en: "", name_ar: "",
  description_fr: "", description_en: "", description_ar: "",
  materials_fr: "", materials_en: "", materials_ar: "",
  dimensions: "",
  category_id: "",
  price: "",
  compare_at_price: "",
  stock: "1",
  is_unique: true,
  status: "disponible",
  is_featured: false,
};

type PhotoItem =
  | { key: string; kind: "saved"; photo: Photo; url: string }
  | { key: string; kind: "new"; file: File; url: string };

const num = (v: string) => Number(v.trim().replace(",", "."));

function fromProduct(p: Product): Form {
  return {
    name_fr: p.name_fr, name_en: p.name_en ?? "", name_ar: p.name_ar ?? "",
    description_fr: p.description_fr ?? "", description_en: p.description_en ?? "", description_ar: p.description_ar ?? "",
    materials_fr: p.materials_fr ?? "", materials_en: p.materials_en ?? "", materials_ar: p.materials_ar ?? "",
    dimensions: p.dimensions ?? "",
    category_id: p.category_id ?? "",
    price: String(p.price),
    compare_at_price: p.compare_at_price === null ? "" : String(p.compare_at_price),
    stock: String(p.stock),
    is_unique: p.is_unique,
    status: p.status,
    is_featured: p.is_featured,
  };
}

const inputCls =
  "min-h-11 w-full rounded-xl border border-yk-bordure bg-white px-4 text-base font-normal text-yk-nuit placeholder:text-yk-contour";
const labelCls = "flex flex-col gap-1.5 text-sm font-semibold text-yk-nuit";
const cardCls = "rounded-3xl border border-yk-bordure bg-white p-5 sm:p-6";

function Editor({ locale }: { locale: Locale }) {
  const params = useSearchParams();
  const [id, setId] = useState<string | null>(params.get("id"));
  const [form, setForm] = useState<Form>(EMPTY);
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [removed, setRemoved] = useState<Photo[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [lang, setLang] = useState<Lang>("fr");
  const [loading, setLoading] = useState(Boolean(params.get("id")));
  const [saving, setSaving] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const listHref = `/${locale}/admin/produits/`;

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 4000);
  };

  const load = useCallback(async (productId: string | null) => {
    const supabase = getSupabase();
    const { data: cats } = await supabase.from("categories").select("*").order("position");
    setCategories((cats as Category[]) ?? []);
    if (!productId) return;
    const { data, error } = await supabase
      .from("products")
      .select("*, product_photos(id, product_id, storage_path, position)")
      .eq("id", productId)
      .maybeSingle();
    setLoading(false);
    if (error || !data) {
      notify(error ? errorText(error) : "Produit introuvable.", "error");
      return;
    }
    const p = data as Product;
    setForm(fromProduct(p));
    setPhotos(
      [...(p.product_photos ?? [])]
        .sort((a, b) => a.position - b.position)
        .map((ph) => ({ key: ph.id, kind: "saved" as const, photo: ph, url: photoUrl(ph.storage_path) })),
    );
    setRemoved([]);
    setDirty(false);
  }, []);

  useEffect(() => {
    load(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Avertit avant de quitter la page avec des modifications non enregistrées
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  // Libère les aperçus des nouvelles photos
  useEffect(
    () => () => photos.forEach((p) => p.kind === "new" && URL.revokeObjectURL(p.url)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  function set<K extends keyof Form>(key: K, value: Form[K]) {
    setForm((f) => {
      const next = { ...f, [key]: value };
      if (key === "is_unique" && value === true && num(next.stock) > 1) next.stock = "1";
      return next;
    });
    setErrors((e) => ({ ...e, [key]: undefined }));
    setDirty(true);
  }

  function addFiles(files: FileList | File[]) {
    const images = Array.from(files).filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return;
    setPhotos((list) => [
      ...list,
      ...images.map((file) => ({ key: crypto.randomUUID(), kind: "new" as const, file, url: URL.createObjectURL(file) })),
    ]);
    setDirty(true);
  }

  function movePhoto(index: number, delta: number) {
    setPhotos((list) => {
      const next = [...list];
      const target = index + delta;
      if (target < 0 || target >= next.length) return list;
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setDirty(true);
  }

  function removePhoto(item: PhotoItem) {
    setPhotos((list) => list.filter((p) => p.key !== item.key));
    if (item.kind === "saved") setRemoved((r) => [...r, item.photo]);
    else URL.revokeObjectURL(item.url);
    setDirty(true);
  }

  function validate(): boolean {
    const e: Partial<Record<keyof Form, string>> = {};
    if (form.name_fr.trim().length < 2) e.name_fr = "Le nom en français est obligatoire.";
    const price = num(form.price);
    if (form.price.trim() === "" || Number.isNaN(price) || price < 0) e.price = "Indiquez un prix valide (ex. 85 ou 85,500).";
    if (form.compare_at_price.trim() !== "") {
      const old = num(form.compare_at_price);
      if (Number.isNaN(old) || old < 0) e.compare_at_price = "Prix barré invalide.";
    }
    const stock = num(form.stock);
    if (!Number.isInteger(stock) || stock < 0) e.stock = "Le stock doit être un nombre entier (0, 1, 2…).";
    else if (form.is_unique && stock > 1) e.stock = "Une pièce unique a un stock de 0 ou 1.";
    setErrors(e);
    if (e.name_fr) setLang("fr");
    return Object.keys(e).length === 0;
  }

  async function save() {
    if (!validate()) {
      notify("Certains champs sont à corriger.", "error");
      return;
    }
    const supabase = getSupabase();
    setSaving("Enregistrement…");
    try {
      const clean = (v: string) => (v.trim() === "" ? null : v.trim());
      const row = {
        name_fr: form.name_fr.trim(),
        name_en: clean(form.name_en),
        name_ar: clean(form.name_ar),
        description_fr: clean(form.description_fr),
        description_en: clean(form.description_en),
        description_ar: clean(form.description_ar),
        materials_fr: clean(form.materials_fr),
        materials_en: clean(form.materials_en),
        materials_ar: clean(form.materials_ar),
        dimensions: clean(form.dimensions),
        category_id: form.category_id || null,
        price: num(form.price),
        compare_at_price: form.compare_at_price.trim() === "" ? null : num(form.compare_at_price),
        stock: num(form.stock),
        is_unique: form.is_unique,
        status: form.status,
        is_featured: form.is_featured,
      };

      let productId = id;
      if (productId) {
        const { error } = await supabase.from("products").update(row).eq("id", productId);
        if (error) throw error;
      } else {
        const slug = await uniqueSlug(row.name_fr, "products");
        const { data, error } = await supabase.from("products").insert({ ...row, slug }).select("id").single();
        if (error) throw error;
        productId = data.id as string;
        setId(productId);
        window.history.replaceState(null, "", `?id=${productId}`);
      }

      // Photos supprimées
      if (removed.length > 0) {
        setSaving("Suppression des photos…");
        await supabase.storage.from(PHOTO_BUCKET).remove(removed.map((p) => p.storage_path));
        const { error } = await supabase.from("product_photos").delete().in("id", removed.map((p) => p.id));
        if (error) throw error;
      }

      // Nouvelles photos (compressées) + ordre de toutes les photos
      const newCount = photos.filter((p) => p.kind === "new").length;
      let sent = 0;
      for (let i = 0; i < photos.length; i++) {
        const item = photos[i];
        if (item.kind === "new") {
          sent++;
          setSaving(`Envoi des photos ${sent}/${newCount}…`);
          const path = await uploadPhoto(productId, item.file);
          const { error } = await supabase
            .from("product_photos")
            .insert({ product_id: productId, storage_path: path, position: i });
          if (error) throw error;
        } else if (item.photo.position !== i) {
          const { error } = await supabase.from("product_photos").update({ position: i }).eq("id", item.photo.id);
          if (error) throw error;
        }
      }

      setDirty(false);
      await load(productId);
      notify(id ? "Modifications enregistrées ✓" : "Produit ajouté ✓");
    } catch (err) {
      notify(errorText(err), "error");
    } finally {
      setSaving(null);
    }
  }

  async function remove() {
    if (!id) return;
    if (!window.confirm(`Supprimer définitivement « ${form.name_fr} » et ses photos ?\n\nAstuce : pour simplement le cacher du site, choisissez plutôt l'état « Masqué ».`)) return;
    const supabase = getSupabase();
    setSaving("Suppression…");
    const paths = [
      ...photos.filter((p) => p.kind === "saved").map((p) => (p as { photo: Photo }).photo.storage_path),
      ...removed.map((p) => p.storage_path),
    ];
    if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths);
    const { error } = await supabase.from("products").delete().eq("id", id);
    setSaving(null);
    if (error) return notify(errorText(error), "error");
    setDirty(false);
    window.location.href = listHref;
  }

  if (loading) return <p className="p-10 text-center text-yk-secondaire">Chargement du produit…</p>;

  const filled = (l: Lang) => form[`name_${l}` as keyof Form] !== "";

  return (
    <>
      <a href={listHref} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-yk-principal hover:underline">
        ← Retour aux produits
      </a>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-titre text-4xl font-semibold">{id ? form.name_fr || "Produit" : "Nouveau produit"}</h1>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-6">
          {/* Textes en 3 langues */}
          <section className={cardCls} aria-labelledby="t-textes">
            <h2 id="t-textes" className="text-lg font-semibold">Nom et description</h2>
            <div role="tablist" aria-label="Langue" className="mt-4 inline-flex rounded-full bg-yk-doux p-1">
              {LANGS.map((l) => (
                <button
                  key={l.id}
                  role="tab"
                  type="button"
                  aria-selected={lang === l.id}
                  onClick={() => setLang(l.id)}
                  className={`flex min-h-10 items-center gap-2 rounded-full px-4 text-sm font-medium ${
                    lang === l.id ? "bg-white text-yk-nuit shadow-sm" : "text-yk-secondaire"
                  }`}
                >
                  {l.label}
                  <span
                    aria-label={filled(l.id) ? "rempli" : "à compléter"}
                    className={`h-2 w-2 rounded-full ${filled(l.id) ? "bg-emerald-600" : "bg-yk-contour"}`}
                  />
                </button>
              ))}
            </div>
            {lang !== "fr" && (
              <p className="mt-3 text-xs text-yk-secondaire">
                Facultatif : si ce n&apos;est pas rempli, le texte français s&apos;affiche.
              </p>
            )}
            <div className="mt-4 flex flex-col gap-4" dir={lang === "ar" ? "rtl" : "ltr"} lang={lang}>
              <label className={labelCls}>
                <span>
                  Nom {lang === "fr" && <span className="font-normal text-yk-secondaire">(obligatoire)</span>}
                </span>
                <input
                  className={inputCls}
                  value={form[`name_${lang}`]}
                  onChange={(e) => set(`name_${lang}`, e.target.value)}
                  placeholder={lang === "fr" ? "Broche perroquet" : lang === "en" ? "Parrot brooch" : "دبوس الببغاء"}
                  aria-invalid={Boolean(lang === "fr" && errors.name_fr)}
                />
                {lang === "fr" && errors.name_fr && <span className="text-sm font-normal text-red-700">{errors.name_fr}</span>}
              </label>
              <label className={labelCls}>
                Description
                <textarea
                  className={`${inputCls} min-h-32 py-3`}
                  value={form[`description_${lang}`]}
                  onChange={(e) => set(`description_${lang}`, e.target.value)}
                  placeholder={
                    lang === "fr"
                      ? "Couleurs, inspiration, heures de broderie…"
                      : lang === "en"
                        ? "Colours, inspiration, hours of embroidery…"
                        : "الألوان، الإلهام، ساعات التطريز…"
                  }
                />
              </label>
              <label className={labelCls}>
                Matières
                <input
                  className={inputCls}
                  value={form[`materials_${lang}`]}
                  onChange={(e) => set(`materials_${lang}`, e.target.value)}
                  placeholder={lang === "fr" ? "Cristal, perles, sequins" : lang === "en" ? "Crystal, pearls, sequins" : "كريستال، لؤلؤ، ترتر"}
                />
              </label>
            </div>
          </section>

          {/* Photos */}
          <section className={cardCls} aria-labelledby="t-photos">
            <h2 id="t-photos" className="text-lg font-semibold">Photos</h2>
            <p className="mt-1 text-sm text-yk-secondaire">
              La première photo est la photo de couverture. Les photos sont réduites automatiquement pour un site rapide.
            </p>
            {photos.length > 0 && (
              <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {photos.map((item, i) => (
                  <li key={item.key} className="group relative overflow-hidden rounded-2xl border border-yk-bordure bg-yk-doux">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.url} alt={`Photo ${i + 1}`} className="aspect-[4/5] w-full object-cover" />
                    {i === 0 && (
                      <span className="absolute left-2 top-2 rounded-full bg-yk-nuit px-2 py-1 text-[11px] font-semibold text-white">
                        Couverture
                      </span>
                    )}
                    {item.kind === "new" && (
                      <span className="absolute right-2 top-2 rounded-full bg-white px-2 py-1 text-[11px] font-semibold text-yk-nuit">
                        Nouvelle
                      </span>
                    )}
                    <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-2">
                      <div className="flex gap-1">
                        <button type="button" onClick={() => movePhoto(i, -1)} disabled={i === 0} aria-label="Déplacer vers la gauche"
                          className="h-9 w-9 rounded-full bg-white/90 text-yk-nuit disabled:opacity-40">←</button>
                        <button type="button" onClick={() => movePhoto(i, 1)} disabled={i === photos.length - 1} aria-label="Déplacer vers la droite"
                          className="h-9 w-9 rounded-full bg-white/90 text-yk-nuit disabled:opacity-40">→</button>
                      </div>
                      <button type="button" onClick={() => removePhoto(item)} aria-label="Retirer la photo"
                        className="h-9 w-9 rounded-full bg-white/90 text-red-700">✕</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); addFiles(e.dataTransfer.files); }}
              className={`mt-4 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                dragOver ? "border-yk-principal bg-yk-doux" : "border-yk-contour"
              }`}
            >
              <p className="text-sm text-yk-secondaire">Glissez vos photos ici, ou</p>
              <button
                type="button"
                onClick={() => fileInput.current?.click()}
                className="mt-3 min-h-11 rounded-full bg-yk-nuit px-5 text-sm font-semibold text-white hover:bg-yk-profond"
              >
                Choisir des photos
              </button>
              <input
                ref={fileInput}
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ""; }}
              />
            </div>
          </section>
        </div>

        {/* Colonne de droite : vente */}
        <div className="flex flex-col gap-6">
          <section className={cardCls} aria-labelledby="t-vente">
            <h2 id="t-vente" className="text-lg font-semibold">Vente</h2>
            <div className="mt-4 flex flex-col gap-4">
              <label className={labelCls}>
                État sur le site
                <select className={inputCls} value={form.status} onChange={(e) => set("status", e.target.value as ProductStatus)}>
                  {(Object.keys(STATUS_LABELS) as ProductStatus[]).map((s) => (
                    <option key={s} value={s}>{STATUS_LABELS[s]}</option>
                  ))}
                </select>
                <span className="text-xs font-normal text-yk-secondaire">
                  « Masqué » : invisible sur le site. « Épuisé » : visible mais impossible à commander.
                </span>
              </label>
              <label className={labelCls}>
                Prix (DT)
                <input className={inputCls} inputMode="decimal" value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="85" aria-invalid={Boolean(errors.price)} />
                {errors.price && <span className="text-sm font-normal text-red-700">{errors.price}</span>}
              </label>
              <label className={labelCls}>
                <span>
                  Ancien prix barré (DT) <span className="font-normal text-yk-secondaire">· facultatif</span>
                </span>
                <input className={inputCls} inputMode="decimal" value={form.compare_at_price} onChange={(e) => set("compare_at_price", e.target.value)} placeholder="100" aria-invalid={Boolean(errors.compare_at_price)} />
                {errors.compare_at_price && <span className="text-sm font-normal text-red-700">{errors.compare_at_price}</span>}
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                <input type="checkbox" className="h-5 w-5 accent-yk-principal" checked={form.is_unique} onChange={(e) => set("is_unique", e.target.checked)} />
                Pièce unique
              </label>
              <label className={labelCls}>
                Stock
                <input className={inputCls} inputMode="numeric" value={form.stock} onChange={(e) => set("stock", e.target.value)} aria-invalid={Boolean(errors.stock)} />
                {errors.stock ? (
                  <span className="text-sm font-normal text-red-700">{errors.stock}</span>
                ) : (
                  <span className="text-xs font-normal text-yk-secondaire">Passe automatiquement en « Épuisé » quand il atteint 0.</span>
                )}
              </label>
            </div>
          </section>

          <section className={cardCls} aria-labelledby="t-classement">
            <h2 id="t-classement" className="text-lg font-semibold">Classement</h2>
            <div className="mt-4 flex flex-col gap-4">
              <label className={labelCls}>
                Catégorie
                <select className={inputCls} value={form.category_id} onChange={(e) => set("category_id", e.target.value)}>
                  <option value="">Sans catégorie</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name_fr}</option>
                  ))}
                </select>
              </label>
              <label className={labelCls}>
                Dimensions
                <input className={inputCls} value={form.dimensions} onChange={(e) => set("dimensions", e.target.value)} placeholder="6 × 5 cm" />
              </label>
              <label className="flex min-h-11 items-center gap-3 text-sm font-semibold">
                <input type="checkbox" className="h-5 w-5 accent-yk-principal" checked={form.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />
                Mettre en avant sur l&apos;accueil
              </label>
            </div>
          </section>

        </div>
      </div>
      {/* Barre d'enregistrement toujours visible en bas de l'écran */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-yk-bordure bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-end gap-3 px-4 py-3">
          {dirty && !saving && <span className="me-auto hidden text-sm text-yk-secondaire sm:inline">Modifications non enregistrées</span>}
          {id && (
            <button
              type="button"
              onClick={remove}
              disabled={Boolean(saving)}
              className="min-h-11 rounded-full px-4 text-sm font-medium text-red-700 hover:bg-red-50"
            >
              Supprimer
            </button>
          )}
          <button
            type="button"
            onClick={save}
            disabled={Boolean(saving)}
            className="min-h-12 flex-1 rounded-full bg-yk-principal px-6 text-base sm:flex-none sm:px-8 font-semibold text-white hover:bg-yk-profond disabled:opacity-70"
          >
            {saving ?? (id ? "Enregistrer" : "Ajouter le produit")}
          </button>
        </div>
      </div>
      <div className="h-24" aria-hidden="true" />
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </>
  );
}

export function ProductEditor({ locale }: { locale: Locale }) {
  return (
    <AdminShell locale={locale}>
      {() => (
        <Suspense fallback={<p className="p-10 text-center text-yk-secondaire">Chargement…</p>}>
          <Editor locale={locale} />
        </Suspense>
      )}
    </AdminShell>
  );
}
