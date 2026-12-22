"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon, ProductCard, ProductCardSkeleton } from "@/components/shop/ui";
import type { Locale } from "@/lib/i18n";
import { canOrder, fetchCategories, fetchProducts, tr, type ShopCategory, type ShopProduct } from "@/lib/shop";
import { getShopText } from "@/lib/shopText";
import { isSupabaseConfigured } from "@/lib/supabase";
import { getPromoText } from "@/lib/promoText";

/** Filtre spécial « Promos » (adresse : /collection/?c=promos) */
const PROMOS = "promos";

type Sort = "new" | "asc" | "desc";

export function CollectionView({ locale }: { locale: Locale }) {
  const t = getShopText(locale);
  const params = useSearchParams();
  const [products, setProducts] = useState<ShopProduct[] | null>(null);
  const [categories, setCategories] = useState<ShopCategory[]>([]);
  const [category, setCategory] = useState(params.get("c") ?? "");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("new");

  useEffect(() => {
    if (!isSupabaseConfigured) return setProducts([]);
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .catch(() => setProducts([]));
  }, []);

  // Garde le filtre dans l'adresse (partageable, bouton retour)
  function pickCategory(slug: string) {
    setCategory(slug);
    const url = new URL(window.location.href);
    if (slug) url.searchParams.set("c", slug);
    else url.searchParams.delete("c");
    window.history.replaceState(null, "", url);
  }

  const usedCategories = useMemo(
    () => categories.filter((c) => (products ?? []).some((p) => p.category_id === c.id)),
    [categories, products],
  );

  const list = useMemo(() => {
    const cat = categories.find((c) => c.slug === category);
    const q = search.trim().toLowerCase();
    const filtered = (products ?? []).filter(
      (p) =>
        (category === PROMOS ? p.promo_percent !== null && canOrder(p) : !cat || p.category_id === cat.id) &&
        (!q || [p.name_fr, p.name_en, p.name_ar, p.description_fr].some((v) => v?.toLowerCase().includes(q))),
    );
    // Disponibles d'abord, puis le tri choisi
    return filtered.sort((a, b) => {
      const avail = Number(canOrder(b)) - Number(canOrder(a));
      if (avail !== 0) return avail;
      if (sort === "asc") return a.price - b.price;
      if (sort === "desc") return b.price - a.price;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [products, categories, category, search, sort]);

  const hasPromos = (products ?? []).some((p) => p.promo_percent !== null && canOrder(p));

  const chip = (active: boolean) =>
    `shrink-0 min-h-10 rounded-full px-4 text-sm font-medium transition-colors ${
      active ? "bg-yk-nuit text-white" : "border border-yk-bordure bg-white text-yk-nuit hover:bg-yk-doux"
    }`;

  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 md:pt-10">
      <h1 className="font-titre text-4xl font-semibold md:text-5xl">{t.catalog.title}</h1>
      <p className="mt-1 text-sm text-yk-secondaire md:text-base">{t.catalog.subtitle}</p>

      <label className="mt-5 flex min-h-12 items-center gap-3 rounded-full border border-yk-bordure bg-white px-4 md:max-w-md">
        <Icon name="search" className="h-5 w-5 text-yk-secondaire" />
        <span className="sr-only">{t.catalog.search}</span>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t.catalog.search}
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-yk-secondaire"
        />
      </label>

      {usedCategories.length > 0 && (
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="group" aria-label={t.catalog.title}>
          <button type="button" onClick={() => pickCategory("")} aria-pressed={!category} className={chip(!category)}>
            {t.catalog.all}
          </button>
          {(hasPromos || category === PROMOS) && (
            <button
              type="button"
              onClick={() => pickCategory(PROMOS)}
              aria-pressed={category === PROMOS}
              className={`shrink-0 min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${
                category === PROMOS ? "bg-[#b03a5b] text-white" : "border border-[#b03a5b]/40 bg-white text-[#b03a5b] hover:bg-[#b03a5b]/5"
              }`}
            >
              % {getPromoText(locale).filter}
            </button>
          )}
          {usedCategories.map((c) => (
            <button key={c.id} type="button" onClick={() => pickCategory(c.slug)} aria-pressed={category === c.slug} className={chip(category === c.slug)}>
              {tr(c, "name", locale)}
            </button>
          ))}
        </div>
      )}

      <div className="mt-4 flex items-center justify-between text-sm text-yk-secondaire">
        <span aria-live="polite">{products ? t.catalog.count(list.length) : ""}</span>
        <label className="flex items-center gap-2">
          <span className="sr-only">{t.catalog.sortLabel}</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="min-h-10 rounded-full bg-transparent px-2 font-medium text-yk-nuit">
            <option value="new">{t.catalog.sortNew}</option>
            <option value="asc">{t.catalog.sortAsc}</option>
            <option value="desc">{t.catalog.sortDesc}</option>
          </select>
        </label>
      </div>

      {products && list.length === 0 ? (
        <p className="mt-16 text-center text-yk-secondaire">{category === PROMOS ? getPromoText(locale).emptyPromos : t.catalog.empty}</p>
      ) : (
        <div className="mt-3 grid grid-cols-2 gap-3.5 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {products
            ? list.map((p, i) => <ProductCard key={p.id} product={p} locale={locale} eager={i < 4} />)
            : Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      )}
    </div>
  );
}
