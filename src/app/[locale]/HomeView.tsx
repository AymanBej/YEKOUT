"use client";

import { getPromoText } from "@/lib/promoText";
import { useEffect, useMemo, useState } from "react";
import { useShop } from "@/components/shop/ShopProvider";
import { FadeImage, Icon, ProductCard, ProductCardSkeleton, SectionTitle } from "@/components/shop/ui";
import type { Locale } from "@/lib/i18n";
import {
  canOrder,
  collectionHref,
  fetchCategories,
  fetchProducts,
  instagramLink,
  tr,
  type ShopCategory,
  type ShopProduct,
} from "@/lib/shop";
import { getShopText } from "@/lib/shopText";
import { isSupabaseConfigured } from "@/lib/supabase";

export function HomeView({ locale }: { locale: Locale }) {
  const t = getShopText(locale);
  const { settings } = useShop();
  const [products, setProducts] = useState<ShopProduct[] | null>(null);
  const [categories, setCategories] = useState<ShopCategory[]>([]);

  useEffect(() => {
    if (!isSupabaseConfigured) return setProducts([]);
    Promise.all([fetchProducts(), fetchCategories()])
      .then(([p, c]) => {
        setProducts(p);
        setCategories(c);
      })
      .catch(() => setProducts([]));
  }, []);

  // Mises en avant d'abord, puis les plus récentes disponibles
  const highlights = useMemo(() => {
    const list = [...(products ?? [])];
    list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || Number(canOrder(b)) - Number(canOrder(a)));
    return list.slice(0, 8);
  }, [products]);

  // Promotions en cours : les plus fortes réductions d'abord
  const onSale = useMemo(
    () =>
      (products ?? [])
        .filter((p) => p.promo_percent !== null && canOrder(p))
        .sort((a, b) => (b.promo_percent ?? 0) - (a.promo_percent ?? 0))
        .slice(0, 8),
    [products],
  );
  const pt = getPromoText(locale);

  // Univers : seulement les catégories qui ont des produits, illustrées par leur 1ʳᵉ photo
  const universes = useMemo(
    () =>
      categories
        .map((c) => ({ category: c, cover: (products ?? []).find((p) => p.category_id === c.id && p.photos[0])?.photos[0] ?? null, count: (products ?? []).filter((p) => p.category_id === c.id).length }))
        .filter((u) => u.count > 0),
    [categories, products],
  );

  const customHref = `/${locale}/sur-mesure/`;
  const ig = instagramLink(settings?.instagram ?? null);

  return (
    <div className="mx-auto max-w-6xl">
      {/* Bandeau principal : illustration fixe (oiseau, papillon et poisson de cristal) */}
      <section className="px-4 pt-4 md:grid md:grid-cols-2 md:items-center md:gap-12 md:pt-12">
        <div className="mx-auto max-w-sm overflow-hidden rounded-b-[28px] bg-yk-glace md:order-2 md:max-w-none" style={{ borderTopLeftRadius: "50% 40%", borderTopRightRadius: "50% 40%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/hero.svg" alt="" width={800} height={1000} fetchPriority="high" className="block aspect-[4/5] w-full" />
        </div>
        <div className="pt-6 text-center md:pt-0 md:text-start">
          <p className="text-[11px] uppercase tracking-[0.25em] text-yk-secondaire md:text-xs">{t.home.kicker}</p>
          <h1 className="font-titre mt-3 text-[40px] font-semibold leading-[1.05] md:mt-4 md:text-6xl md:leading-[1.02] lg:text-7xl">{t.home.title}</h1>
          <p className="mx-auto mt-4 max-w-lg text-base leading-relaxed text-yk-secondaire md:mx-0 md:mt-6 md:text-lg">{t.home.text}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 md:mt-8 md:justify-start">
            <a href={collectionHref(locale)} className="inline-flex min-h-14 items-center gap-2 rounded-full bg-yk-principal px-8 font-semibold text-white shadow-[0_8px_20px_rgba(74,106,140,0.3)] hover:bg-yk-profond">
              {t.home.cta} <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
            </a>
            {customHref && (
              <a href={customHref} className="hidden min-h-14 items-center rounded-full border-[1.5px] border-yk-principal px-7 font-semibold text-yk-principal md:inline-flex">
                {t.nav.custom}
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Arguments */}
      <section className="grid grid-cols-3 gap-2 px-4 pt-5 md:mt-6 md:gap-4">
        {(["heart", "card", "truck"] as const).map((icon, i) => (
          <div key={icon} className="rounded-2xl bg-white px-2 py-3 text-center text-[11px] leading-snug md:flex md:items-center md:justify-center md:gap-3 md:py-5 md:text-sm">
            <Icon name={icon} className="mx-auto mb-1.5 h-5 w-5 text-yk-principal md:mx-0 md:mb-0" />
            {t.home.trust[i]}
          </div>
        ))}
      </section>

      {/* En promotion (seulement s'il y a des promotions en cours) */}
      {onSale.length > 0 && (
        <section className="pt-10 md:px-4 md:pt-16">
          <div className="flex items-end justify-between gap-4 px-4 md:px-0">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#b03a5b]">{pt.homeKicker}</p>
              <h2 className="font-titre mt-1 text-3xl font-semibold sm:text-4xl">{pt.homeTitle}</h2>
            </div>
            <a href={collectionHref(locale, "promos")} className="shrink-0 pb-1 text-sm font-semibold text-[#b03a5b]">
              {pt.seeAll}
            </a>
          </div>
          <div className="mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
            {onSale.map((p, i) => (
              <div key={p.id} className="w-[44%] shrink-0 snap-start md:w-auto">
                <ProductCard product={p} locale={locale} eager={i < 2} />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Univers */}
      {universes.length > 0 && (
        <section className="px-4 pt-10 md:pt-16">
          <SectionTitle kicker={t.home.universesKicker} title={t.home.universesTitle} />
          <div className="mt-4 grid grid-cols-4 gap-3 md:gap-6">
            {universes.slice(0, 8).map(({ category, cover }) => (
              <a key={category.id} href={collectionHref(locale, category.slug)} className="group text-center">
                <span className="block rounded-full border-2 border-white p-0 shadow-[0_0_0_1.5px_#9db0c4] transition-transform group-hover:scale-105 motion-reduce:transition-none">
                  <FadeImage src={cover} alt="" className="aspect-square w-full rounded-full" />
                </span>
                <span className="mt-2 block text-xs font-medium md:text-base">{tr(category, "name", locale)}</span>
              </a>
            ))}
          </div>
        </section>
      )}

      {/* Nouveautés */}
      <section className="pt-10 md:px-4 md:pt-16">
        <div className="px-4 md:px-0">
          <SectionTitle
            kicker={t.home.newKicker}
            title={t.home.newTitle}
            action={
              <a href={collectionHref(locale)} className="shrink-0 pb-1 text-sm font-semibold text-yk-principal">
                {t.home.seeAll}
              </a>
            }
          />
        </div>
        {products && products.length === 0 ? (
          <div className="mx-4 mt-5 rounded-3xl bg-white p-8 text-center md:mx-0">
            <p className="text-yk-secondaire">{t.home.soon}</p>
            {ig && (
              <a href={ig} target="_blank" rel="noopener noreferrer" className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-yk-principal px-6 font-semibold text-white">
                <Icon name="instagram" /> Instagram
              </a>
            )}
          </div>
        ) : (
          <div className="mt-4 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:px-0">
            {(products ? highlights : Array.from({ length: 4 })).map((p, i) => (
              <div key={products ? (p as ShopProduct).id : i} className="w-[44%] shrink-0 snap-start md:w-auto">
                {products ? <ProductCard product={p as ShopProduct} locale={locale} eager={i < 2} /> : <ProductCardSkeleton />}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Sur mesure */}
      {customHref && (
        <section className="px-4 pt-10 md:pt-16">
          <div className="relative overflow-hidden rounded-[28px] bg-yk-nuit px-6 py-8 text-yk-ciel md:px-14 md:py-14">
            <svg viewBox="0 0 100 100" className="absolute -end-8 -top-8 h-40 w-40 opacity-15 md:h-64 md:w-64" aria-hidden="true">
              <polygon points="30,12 70,12 90,38 50,92 10,38" fill="none" stroke="#dce6f0" strokeWidth="2" />
              <polyline points="10,38 90,38" fill="none" stroke="#dce6f0" strokeWidth="2" />
            </svg>
            <p className="text-[11px] uppercase tracking-[0.25em] text-yk-contour">{t.home.customKicker}</p>
            <h2 className="font-titre mt-2 max-w-xl text-3xl font-semibold leading-tight md:text-5xl">{t.home.customTitle}</h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-yk-glace md:text-base">{t.home.customText}</p>
            <a href={customHref} className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-yk-ciel px-6 font-semibold text-yk-nuit">
              <Icon name="sparkle" /> {t.home.customCta}
            </a>
          </div>
        </section>
      )}

          </div>
  );
}
