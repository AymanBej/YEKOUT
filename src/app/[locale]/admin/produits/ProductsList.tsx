"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import {
  errorText,
  formatPrice,
  photoUrl,
  STATUS_LABELS,
  type Category,
  type Product,
  type ProductStatus,
} from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

const STATUS_STYLE: Record<ProductStatus, string> = {
  disponible: "bg-emerald-50 text-emerald-800",
  epuise: "bg-amber-50 text-amber-900",
  masque: "bg-yk-doux text-yk-secondaire",
};

function List({ locale }: { locale: Locale }) {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<"" | ProductStatus>("");
  const [category, setCategory] = useState("");
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [p, c] = await Promise.all([
      supabase
        .from("products")
        .select("*, product_photos(id, product_id, storage_path, position), categories(name_fr)")
        .order("position")
        .order("created_at", { ascending: false }),
      supabase.from("categories").select("*").order("position"),
    ]);
    if (p.error) notify(errorText(p.error), "error");
    setProducts((p.data as Product[]) ?? []);
    setCategories((c.data as Category[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (products ?? []).filter(
      (p) =>
        (!status || p.status === status) &&
        (!category || p.category_id === category) &&
        (!q || [p.name_fr, p.name_en, p.name_ar, p.slug].some((v) => v?.toLowerCase().includes(q))),
    );
  }, [products, search, status, category]);

  async function changeStatus(product: Product, next: ProductStatus) {
    const { error } = await getSupabase().from("products").update({ status: next }).eq("id", product.id);
    if (error) return notify(errorText(error), "error");
    setProducts((list) => (list ?? []).map((p) => (p.id === product.id ? { ...p, status: next } : p)));
    notify(`« ${product.name_fr} » : ${STATUS_LABELS[next].toLowerCase()}`);
  }

  const editHref = (id?: string) => `/${locale}/admin/produits/edition/${id ? `?id=${id}` : ""}`;
  const cover = (p: Product) =>
    [...(p.product_photos ?? [])].sort((a, b) => a.position - b.position)[0]?.storage_path;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titre text-4xl font-semibold">Produits</h1>
          <p className="mt-1 text-sm text-yk-secondaire">
            {products ? `${products.length} produit${products.length > 1 ? "s" : ""}` : "Chargement…"}
          </p>
        </div>
        <a
          href={editHref()}
          className="inline-flex min-h-11 items-center rounded-full bg-yk-principal px-6 font-semibold text-white shadow-sm hover:bg-yk-profond"
        >
          + Ajouter un produit
        </a>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_auto_auto]">
        <label className="sr-only" htmlFor="q">Rechercher</label>
        <input
          id="q"
          type="search"
          placeholder="Rechercher un produit…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="min-h-11 rounded-xl border border-yk-bordure bg-white px-4"
        />
        <label className="sr-only" htmlFor="f-status">Filtrer par état</label>
        <select
          id="f-status"
          value={status}
          onChange={(e) => setStatus(e.target.value as "" | ProductStatus)}
          className="min-h-11 rounded-xl border border-yk-bordure bg-white px-3"
        >
          <option value="">Tous les états</option>
          {(Object.keys(STATUS_LABELS) as ProductStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="f-cat">Filtrer par catégorie</label>
        <select
          id="f-cat"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="min-h-11 rounded-xl border border-yk-bordure bg-white px-3"
        >
          <option value="">Toutes les catégories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name_fr}
            </option>
          ))}
        </select>
      </div>

      {products && products.length === 0 && (
        <div className="mt-10 rounded-3xl border border-dashed border-yk-contour bg-white p-10 text-center">
          <p className="font-titre text-2xl font-semibold">Aucun produit pour l&apos;instant</p>
          <p className="mt-2 text-sm text-yk-secondaire">Ajoutez votre première broche : photos, prix et stock.</p>
          <a
            href={editHref()}
            className="mt-6 inline-flex min-h-11 items-center rounded-full bg-yk-principal px-6 font-semibold text-white hover:bg-yk-profond"
          >
            + Ajouter un produit
          </a>
        </div>
      )}

      {products && products.length > 0 && filtered.length === 0 && (
        <p className="mt-10 text-center text-yk-secondaire">Aucun produit ne correspond à ces filtres.</p>
      )}

      <ul className="mt-6 flex flex-col gap-3">
        {filtered.map((p) => {
          const img = cover(p);
          return (
            <li key={p.id} className="flex items-center gap-4 rounded-2xl border border-yk-bordure bg-white p-3 sm:p-4">
              <a href={editHref(p.id)} className="shrink-0" aria-label={`Modifier ${p.name_fr}`}>
                {img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoUrl(img)} alt="" className="h-20 w-16 rounded-xl object-cover sm:h-24 sm:w-20" loading="lazy" />
                ) : (
                  <span className="flex h-20 w-16 items-center justify-center rounded-xl bg-yk-doux text-[10px] text-yk-secondaire sm:h-24 sm:w-20">
                    Sans photo
                  </span>
                )}
              </a>
              <div className="min-w-0 flex-1">
                <a href={editHref(p.id)} className="line-clamp-2 font-semibold hover:underline">
                  {p.name_fr}
                </a>
                <p className="mt-0.5 text-sm text-yk-secondaire">
                  {p.categories?.name_fr ?? "Sans catégorie"}
                  {p.is_unique ? " · Pièce unique" : ""}
                  {p.is_featured ? " · ★ Mis en avant" : ""}
                </p>
                <p className="mt-1 text-sm">
                  <span className="font-semibold text-yk-principal">{formatPrice(p.price)}</span>
                  <span className="text-yk-secondaire"> · Stock : {p.stock}</span>
                  {(!p.name_en || !p.name_ar) && (
                    <span className="ms-2 rounded-full bg-yk-doux px-2 py-0.5 text-xs text-yk-secondaire">
                      Traduction manquante
                    </span>
                  )}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-2">
                <label className="sr-only" htmlFor={`st-${p.id}`}>État de {p.name_fr}</label>
                <select
                  id={`st-${p.id}`}
                  value={p.status}
                  onChange={(e) => changeStatus(p, e.target.value as ProductStatus)}
                  className={`min-h-10 rounded-full border-0 px-3 text-sm font-medium ${STATUS_STYLE[p.status]}`}
                >
                  {(Object.keys(STATUS_LABELS) as ProductStatus[]).map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
                <a href={editHref(p.id)} className="hidden text-sm font-medium text-yk-principal hover:underline sm:inline">
                  Modifier
                </a>
              </div>
            </li>
          );
        })}
      </ul>
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </>
  );
}

export function ProductsList({ locale }: { locale: Locale }) {
  return <AdminShell locale={locale}>{() => <List locale={locale} />}</AdminShell>;
}
