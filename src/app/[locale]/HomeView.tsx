"use client";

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
  whatsappLink,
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

  // Photo phare : la première broche mise en avant (ou la plus récente) qui a une photo
  const hero = useMemo(() => {
    const list = products ?? [];
    return list.find((p) => p.is_featured && p.photos[0]) ?? list.find((p) => p.photos[0]) ?? null;
  }, [products]);

  // Mises en avant d'abord, puis les plus récentes disponibles
  const highlights = useMemo(() => {
    const list = [...(products ?? [])];
    list.sort((a, b) => Number(b.is_featured) - Number(a.is_featured) || Number(canOrder(b)) - Number(canOrder(a)));
    return list.slice(0, 8);
  }, [products]);

  // Univers : seulement les catégories qui ont des produits, illustrées par leur 1ʳᵉ photo
  const universes = useMemo(
    () =>
      categories
        .map((c) => ({ category: c, cover: (products ?? []).find((p) => p.category_id === c.id && p.photos[0])?.photos[0] ?? null, count: (products ?? []).filter((p) => p.category_id === c.id).length }))
        .filter((u) => u.count > 0),
    [categories, products],
  );

  const customWa = whatsappLink(
    settings?.whatsapp ?? null,
    locale === "ar" ? "مرحبًا! أريد دبوسًا حسب الطلب:" : locale === "en" ? "Hello! I would like a custom brooch:" : "Bonjour ! J'aimerais une broche sur mesure :",
  );
  const ig = instagramLink(settings?.instagram ?? null);

  return (
    <div className="mx-auto max-w-6xl">
      {/* Bandeau principal */}
      <section className="px-4 pt-4 md:grid md:grid-cols-2 md:items-center md:gap-12 md:pt-12">
        <div className="relative h-[440px] overflow-hidden rounded-[28px] md:order-2 md:h-[560px] md:rounded-t-[240px] md:rounded-b-[32px]">
          <FadeImage src={hero?.photos[0]} alt={hero ? tr(hero, "name", locale) : ""} eager className="absolute inset-0 h-full w-full" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-yk-nuit/95 via-yk-nuit/80 to-transparent p-6 pt-24 text-white md:hidden">
            <p className="text-[11px] uppercase tracking-[0.25em] opacity-90">{t.home.kicker}</p>
            <h1 className="font-titre mt-2 text-[38px] font-semibold leading-[1.05]">{t.home.title}</h1>
            <a href={collectionHref(locale)} className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-yk-nuit">
              {t.home.cta} <Icon name="arrow" className="h-4 w-4 rtl:rotate-180" />
            </a>
          </div>
        </div>
        <div className="hidden md:block">
          <p className="text-xs uppercase tracking-[0.25em] text-yk-secondaire">{t.home.kicker}</p>
          <h1 className="font-titre mt-4 text-6xl font-semibold leading-[1.02] lg:text-7xl">{t.home.title}</h1>
          <p className="mt-6 max-w-lg text-lg leading-relaxed text-yk-secondaire">{t.home.text}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={collectionHref(locale)} className="inline-flex min-h-14 items-center rounded-full bg-yk-principal px-8 font-semibold text-white shadow-[0_8px_20px_rgba(74,106,140,0.3)] hover:bg-yk-profond">
              {t.home.cta}
            </a>
            {customWa && (
              <a href={customWa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 items-center rounded-full border-[1.5px] border-yk-principal px-7 font-semibold text-yk-principal">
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
      {customWa && (
        <section className="px-4 pt-10 md:pt-16">
          <div className="relative overflow-hidden rounded-[28px] bg-yk-nuit px-6 py-8 text-yk-ciel md:px-14 md:py-14">
            <svg viewBox="0 0 100 100" className="absolute -end-8 -top-8 h-40 w-40 opacity-15 md:h-64 md:w-64" aria-hidden="true">
              <polygon points="30,12 70,12 90,38 50,92 10,38" fill="none" stroke="#dce6f0" strokeWidth="2" />
              <polyline points="10,38 90,38" fill="none" stroke="#dce6f0" strokeWidth="2" />
            </svg>
            <p className="text-[11px] uppercase tracking-[0.25em] text-yk-contour">{t.home.customKicker}</p>
            <h2 className="font-titre mt-2 max-w-xl text-3xl font-semibold leading-tight md:text-5xl">{t.home.customTitle}</h2>
            <p className="mt-3 max-w-lg text-sm leading-relaxed text-yk-glace md:text-base">{t.home.customText}</p>
            <a href={customWa} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-12 items-center gap-2 rounded-full bg-yk-ciel px-6 font-semibold text-yk-nuit">
              <Icon name="chat" /> {t.home.customCta}
            </a>
          </div>
        </section>
      )}

          </div>
  );
}
