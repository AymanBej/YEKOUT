"use client";

import { getPromoText, pctLabel } from "@/lib/promoText";
import { getInfoText, infoPath } from "@/lib/infoText";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useShop } from "@/components/shop/ShopProvider";
import { Badge, FadeImage, Icon, ProductCard, Countdown } from "@/components/shop/ui";
import type { Locale } from "@/lib/i18n";
import {
  canOrder,
  collectionHref,
  fetchCategories,
  fetchProduct,
  fetchProducts,
  maxQuantity,
  money,
  tr,
  whatsappLink,
  type ShopCategory,
  type ShopProduct,
} from "@/lib/shop";
import { ProductReviews, ReviewSummary } from "@/components/shop/ProductReviews";
import { fetchReviews, type PublicReview } from "@/lib/requests";
import { getShopText } from "@/lib/shopText";
import { isSupabaseConfigured } from "@/lib/supabase";

export function ProductView({ locale }: { locale: Locale }) {
  const t = getShopText(locale);
  const slug = useSearchParams().get("p") ?? "";
  const shop = useShop();
  const [product, setProduct] = useState<ShopProduct | null | undefined>(undefined);
  const [related, setRelated] = useState<ShopProduct[]>([]);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [category, setCategory] = useState<ShopCategory | null>(null);
  const [slide, setSlide] = useState(0);
  const [added, setAdded] = useState(false);
  const gallery = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !slug) return setProduct(null);
    let alive = true;
    (async () => {
      try {
        const p = await fetchProduct(slug);
        if (!alive) return;
        setProduct(p);
        if (!p) return;
        document.title = `${tr(p, "name", locale)} · Yekout ياقوت`;
        fetchReviews(p.id).then((r) => alive && setReviews(r)).catch(() => {});
        const [all, cats] = await Promise.all([fetchProducts(), fetchCategories()]);
        if (!alive) return;
        setCategory(cats.find((c) => c.id === p.category_id) ?? null);
        const others = all.filter((o) => o.id !== p.id && canOrder(o));
        others.sort((a, b) => Number(b.category_id === p.category_id) - Number(a.category_id === p.category_id));
        setRelated(others.slice(0, 4));
      } catch {
        if (alive) setProduct(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [slug, locale]);

  const inCart = useMemo(() => shop.lines.find((l) => l.productId === product?.id)?.quantity ?? 0, [shop.lines, product]);

  // Suit la photo visible pendant le défilement au doigt
  function onScroll() {
    const el = gallery.current;
    if (!el) return;
    setSlide(Math.round(Math.abs(el.scrollLeft) / el.clientWidth));
  }
  function goTo(i: number) {
    const el = gallery.current;
    if (!el) return;
    const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: dir * i * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }

  if (product === undefined) {
    return (
      <div className="mx-auto max-w-6xl md:grid md:grid-cols-2 md:gap-10 md:px-4 md:pt-10" aria-busy="true">
        <div className="aspect-[4/5] w-full animate-pulse bg-yk-doux motion-reduce:animate-none md:rounded-3xl" />
        <div className="space-y-4 p-5">
          <div className="h-10 w-2/3 animate-pulse rounded bg-yk-doux motion-reduce:animate-none" />
          <div className="h-6 w-1/4 animate-pulse rounded bg-yk-doux motion-reduce:animate-none" />
          <div className="h-24 w-full animate-pulse rounded bg-yk-doux motion-reduce:animate-none" />
        </div>
      </div>
    );
  }

  if (product === null) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="font-titre text-3xl font-semibold">{t.product.notFound}</p>
        <a href={collectionHref(locale)} className="mt-8 inline-flex min-h-12 items-center rounded-full bg-yk-principal px-6 font-semibold text-white">
          {t.home.cta}
        </a>
      </div>
    );
  }

  const name = tr(product, "name", locale);
  const description = tr(product, "description", locale);
  const materials = tr(product, "materials", locale);
  const available = canOrder(product);
  const max = maxQuantity(product);
  const full = inCart >= max;
  const photos = product.photos.length > 0 ? product.photos : [null];
  const fee = money(shop.settings?.defaultShippingFee ?? 7, locale);
  const wa = whatsappLink(
    shop.settings?.whatsapp ?? null,
    t.product.whatsappMsg(name, typeof window !== "undefined" ? window.location.href : ""),
  );

  function addToCart() {
    if (!product || !available || full) return;
    shop.add(product, 1);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  }

  return (
    <div className="mx-auto max-w-6xl pb-28 md:px-4 md:pb-10 md:pt-10">
      {/* Galerie + informations : la galerie reste visible pendant la lecture,
          mais seulement à l'intérieur de ce bloc (elle ne recouvre plus la suite) */}
      <div className="md:grid md:grid-cols-2 md:items-start md:gap-12">
      {/* Galerie */}
      <div className="relative md:sticky md:top-24 md:self-start">
        <div
          ref={gallery}
          onScroll={onScroll}
          className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] md:rounded-3xl"
          aria-roledescription="carousel"
        >
          {photos.map((src, i) => (
            <div key={i} className="w-full shrink-0 snap-center" aria-label={t.product.photo(i + 1, photos.length)}>
              <FadeImage src={src} alt={i === 0 ? name : ""} eager={i === 0} className="aspect-[4/5] w-full" />
            </div>
          ))}
        </div>
        <a
          href={collectionHref(locale)}
          aria-label={t.product.back}
          className="absolute start-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 shadow-sm md:hidden"
        >
          <Icon name="back" className="h-5 w-5 rtl:rotate-180" />
        </a>
        {photos.length > 1 && (
          <>
            <div className="absolute inset-x-0 bottom-8 flex justify-center gap-1.5 md:hidden" aria-hidden="true">
              {photos.map((_, i) => (
                <span key={i} className={`h-1.5 rounded-full bg-white transition-all ${slide === i ? "w-5" : "w-1.5 opacity-60"}`} />
              ))}
            </div>
            <div className="mt-3 hidden gap-3 md:flex">
              {photos.map((src, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => goTo(i)}
                  aria-label={t.product.photo(i + 1, photos.length)}
                  aria-current={slide === i}
                  className={`overflow-hidden rounded-xl ring-2 transition ${slide === i ? "ring-yk-principal" : "ring-transparent opacity-70 hover:opacity-100"}`}
                >
                  <FadeImage src={src} alt="" className="h-24 w-20" />
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Informations */}
      <div className="relative -mt-6 rounded-t-[26px] bg-yk-ciel px-5 pt-6 md:mt-0 md:rounded-none md:bg-transparent md:px-0 md:pt-2">
        <div className="flex flex-wrap gap-2">
          {category && (
            <a href={collectionHref(locale, category.slug)} className="rounded-full bg-yk-doux px-3 py-1 text-xs font-semibold text-yk-profond">
              {tr(category, "name", locale)}
            </a>
          )}
          {product.is_unique && <Badge tone="dark">{t.badge.unique}</Badge>}
          {!available && <Badge tone="accent">{t.badge.soldOut}</Badge>}
        </div>
        <h1 className="font-titre mt-3 text-4xl font-semibold leading-tight md:text-5xl">{name}</h1>
        <p className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className={`text-2xl font-semibold ${product.compare_at_price && product.compare_at_price > product.price ? "text-[#b03a5b]" : "text-yk-principal"}`}>
            {money(product.price, locale)}
          </span>
          {product.compare_at_price && product.compare_at_price > product.price && (
            <span className="text-lg text-yk-secondaire line-through">{money(product.compare_at_price, locale)}</span>
          )}
          {available && product.promo_percent !== null && <Badge tone="promo">{pctLabel(product.promo_percent, locale)}</Badge>}
        </p>
        {available && product.compare_at_price && product.compare_at_price > product.price && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="font-medium text-yk-profond">{getPromoText(locale).save(money(product.compare_at_price - product.price, locale))}</span>
            <Countdown endsAt={product.promo_ends_at} locale={locale} />
          </div>
        )}
        <ReviewSummary reviews={reviews} locale={locale} />

        {available && (
          <p className="mt-4 flex items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm">
            <svg viewBox="0 0 100 100" className="h-4 w-4 shrink-0" aria-hidden="true">
              <polygon points="30,12 70,12 90,38 50,92 10,38" fill="#4a6a8c" />
            </svg>
            {product.is_unique ? t.product.onlyOne : product.stock <= 5 ? t.product.left(product.stock) : t.product.inStock(product.stock)}
          </p>
        )}

        {description && <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed">{description}</p>}

        <dl className="mt-5 divide-y divide-yk-doux text-sm">
          {materials && (
            <div className="flex justify-between gap-4 py-3"><dt className="text-yk-secondaire">{t.product.materials}</dt><dd className="text-end font-medium">{materials}</dd></div>
          )}
          {product.dimensions && (
            <div className="flex justify-between gap-4 py-3"><dt className="text-yk-secondaire">{t.product.dimensions}</dt><dd className="text-end font-medium" dir="ltr">{product.dimensions}</dd></div>
          )}
          <div className="flex justify-between gap-4 py-3"><dt className="text-yk-secondaire">{t.product.delivery}</dt><dd className="text-end font-medium">{t.product.deliveryValue(fee)}</dd></div>
          <div className="flex justify-between gap-4 py-3"><dt className="text-yk-secondaire">{t.product.payment}</dt><dd className="text-end font-medium">{t.product.paymentValue}</dd></div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-yk-secondaire">{getInfoText(locale).nav.care}</dt>
            <dd className="text-end font-medium">
              <a href={`/${locale}${infoPath.faq}#entretien`} className="text-yk-principal underline underline-offset-2">{locale === "ar" ? "نصائح العناية" : locale === "en" ? "Care tips" : "Nos conseils"}</a>
            </dd>
          </div>
          <div className="flex justify-between gap-4 py-3">
            <dt className="text-yk-secondaire">{locale === "ar" ? "الاستبدال" : locale === "en" ? "Exchange" : "Échange"}</dt>
            <dd className="text-end font-medium">
              <a href={`/${locale}${infoPath.delivery}`} className="text-yk-principal underline underline-offset-2">{locale === "ar" ? "في حالة عيب، خلال 3 أيام" : locale === "en" ? "If defective, within 3 days" : "Si défaut, sous 3 jours"}</a>
            </dd>
          </div>
        </dl>

        {/* Bouton sur ordinateur */}
        <button
          type="button"
          onClick={addToCart}
          disabled={!available || full}
          className="mt-6 hidden min-h-14 w-full items-center justify-center gap-2 rounded-full bg-yk-principal text-base font-semibold text-white shadow-[0_8px_20px_rgba(74,106,140,0.3)] hover:bg-yk-profond disabled:opacity-60 md:flex"
        >
          <Icon name={added ? "check" : "bag"} />
          {!available ? t.product.soldOut : added || full ? t.product.added : t.product.add}
        </button>

        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-yk-bordure text-sm font-semibold">
            <Icon name="chat" className="h-5 w-5 text-yk-principal" /> {t.product.ask}
          </a>
        )}
      </div>

      </div>

      <ProductReviews reviews={reviews} locale={locale} />

      {related.length > 0 && (
        <section className="px-4 pt-10 md:px-0 md:pt-16">
          <h2 className="font-titre text-3xl font-semibold">{t.product.alsoLike}</h2>
          <div className="mt-4 grid grid-cols-2 gap-3.5 md:grid-cols-4 md:gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} locale={locale} />
            ))}
          </div>
        </section>
      )}

      {/* Barre d'achat fixe sur mobile */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-yk-doux bg-white/95 px-4 pb-5 pt-3 shadow-[0_-8px_24px_rgba(44,64,88,0.08)] backdrop-blur md:hidden">
        <button
          type="button"
          onClick={full && available ? shop.openDrawer : addToCart}
          disabled={!available}
          className="flex min-h-14 w-full items-center justify-center gap-2 rounded-full bg-yk-principal text-base font-semibold text-white disabled:opacity-60"
        >
          <Icon name={added ? "check" : "bag"} />
          {!available ? t.product.soldOut : added || full ? t.product.added : `${t.product.add} · ${money(product.price, locale)}`}
        </button>
      </div>
    </div>
  );
}
