"use client";

import { useEffect, useState } from "react";
import { canOrder, isNew, money, productHref, tr, type ShopProduct } from "@/lib/shop";
import { getShopText } from "@/lib/shopText";
import type { Locale } from "@/lib/i18n";
import { timeLeft } from "@/lib/promotions";
import { pctLabel } from "@/lib/promoText";

// ---------------------------------------------------------------------
// Petites briques visuelles partagées par les pages boutique
// ---------------------------------------------------------------------

const ICONS = {
  bag: "M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 0 1 6 0v2",
  menu: "M4 7h16M4 12h11M4 17h16",
  close: "M6 6l12 12M18 6L6 18",
  back: "M15 6l-6 6 6 6",
  arrow: "M5 12h14M13 6l6 6-6 6",
  heart: "M12 21s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 11c0 5.5-7 10-7 10z",
  card: "M3 7h18v12H3zM3 11h18",
  truck: "M3 7h11v9H3zM14 10h4l3 3v3h-7M7 18a1.8 1.8 0 1 0 0 .1M17 18a1.8 1.8 0 1 0 0 .1",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4",
  chat: "M4 20l1.3-3.9A8 8 0 1 1 8 19z",
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM17.5 6.5h.01",
  check: "M5 12l5 5 9-10",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  package: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
} as const;

const STAR = "M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z";

/** Étoiles en lecture seule (note de 0 à 5, demi-étoiles arrondies). */
export function Stars({ value, className = "h-4 w-4", label }: { value: number; className?: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 text-amber-500" dir="ltr" role="img" aria-label={label ?? `${value.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 24 24" className={className} aria-hidden="true">
          <defs>
            <linearGradient id={`half-${i}`}>
              <stop offset="50%" stopColor="currentColor" />
              <stop offset="50%" stopColor="#d6e1ec" />
            </linearGradient>
          </defs>
          <path
            d={STAR}
            fill={value >= i - 0.25 ? "currentColor" : value >= i - 0.75 ? `url(#half-${i})` : "#d6e1ec"}
          />
        </svg>
      ))}
    </span>
  );
}

/** Choix d'une note de 1 à 5 étoiles (boutons radio accessibles). */
export function StarInput({ value, onChange, label, starLabel }: { value: number; onChange: (n: number) => void; label: string; starLabel: (n: number) => string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1" dir="ltr">
      {[1, 2, 3, 4, 5].map((i) => (
        <button
          key={i}
          type="button"
          role="radio"
          aria-checked={value === i}
          aria-label={starLabel(i)}
          onClick={() => onChange(i)}
          className="flex h-11 w-11 items-center justify-center rounded-full transition-transform active:scale-90"
        >
          <svg viewBox="0 0 24 24" className={`h-8 w-8 ${i <= value ? "text-amber-500" : "text-yk-bordure"}`} aria-hidden="true">
            <path d={STAR} fill="currentColor" />
          </svg>
        </button>
      ))}
    </div>
  );
}

export function Icon({ name, className = "h-5 w-5", strokeWidth = 1.8 }: { name: keyof typeof ICONS; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONS[name]} />
    </svg>
  );
}

/** Image qui apparaît en fondu une fois chargée, sur un fond animé. */
export function FadeImage({
  src,
  alt,
  className = "",
  eager = false,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  eager?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);
  if (!src) {
    return (
      <div className={`flex items-center justify-center bg-gradient-to-br from-yk-glace to-yk-doux ${className}`} aria-hidden="true">
        <svg viewBox="0 0 100 100" className="h-1/4 w-1/4 opacity-40">
          <polygon points="30,12 70,12 90,38 50,92 10,38" fill="#9db0c4" />
        </svg>
      </div>
    );
  }
  return (
    <div className={`relative overflow-hidden bg-yk-doux ${loaded ? "" : "animate-pulse motion-reduce:animate-none"} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0 && !loaded) setLoaded(true);
        }}
        className={`h-full w-full object-cover transition-opacity duration-500 motion-reduce:transition-none ${loaded ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}

export function Badge({ children, tone = "light" }: { children: React.ReactNode; tone?: "light" | "dark" | "accent" | "promo" }) {
  const styles = {
    light: "bg-white/95 text-yk-nuit",
    dark: "bg-yk-nuit text-white",
    accent: "bg-yk-principal text-white",
    promo: "bg-[#b03a5b] text-white", // rubis : la couleur des promotions
  };
  return <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide ${styles[tone]}`}>{children}</span>;
}

export function ProductCard({ product, locale, eager = false }: { product: ShopProduct; locale: Locale; eager?: boolean }) {
  const t = getShopText(locale);
  const name = tr(product, "name", locale);
  const available = canOrder(product);
  return (
    <a
      href={productHref(locale, product.slug)}
      className="group block overflow-hidden rounded-[20px] bg-white shadow-[0_6px_20px_rgba(44,64,88,0.07)] transition-transform duration-300 hover:-translate-y-1 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
    >
      <div className="relative">
        <FadeImage
          src={product.photos[0]}
          alt={name}
          eager={eager}
          className="aspect-[4/5] w-full transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
        />
        <div className="absolute start-2.5 top-2.5 flex flex-wrap gap-1.5">
          {!available && <Badge tone="dark">{t.badge.soldOut}</Badge>}
          {available && product.promo_percent !== null && <Badge tone="promo">{pctLabel(product.promo_percent, locale)}</Badge>}
          {available && product.promo_percent === null && product.compare_at_price && product.compare_at_price > product.price && <Badge tone="promo">{t.badge.promo}</Badge>}
          {available && isNew(product) && !product.compare_at_price && <Badge tone="accent">{t.badge.isNew}</Badge>}
          {available && product.is_unique && <Badge>{t.badge.unique}</Badge>}
        </div>
      </div>
      <div className={`px-3 pb-3.5 pt-2.5 ${available ? "" : "opacity-75"}`}>
        <h3 className="line-clamp-2 text-[15px] font-medium leading-snug">{name}</h3>
        <p className="mt-1 flex items-baseline gap-2">
          <span className={`font-semibold ${product.compare_at_price && product.compare_at_price > product.price ? "text-[#b03a5b]" : "text-yk-principal"}`}>
            {money(product.price, locale)}
          </span>
          {product.compare_at_price && product.compare_at_price > product.price && (
            <span className="text-sm text-yk-secondaire line-through">{money(product.compare_at_price, locale)}</span>
          )}
        </p>
        {available && <Countdown endsAt={product.promo_ends_at} locale={locale} className="mt-1 text-xs" />}
      </div>
    </a>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[20px] bg-white" aria-hidden="true">
      <div className="aspect-[4/5] w-full animate-pulse bg-yk-doux motion-reduce:animate-none" />
      <div className="space-y-2 px-3 pb-4 pt-3">
        <div className="h-4 w-3/4 animate-pulse rounded bg-yk-doux motion-reduce:animate-none" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-yk-doux motion-reduce:animate-none" />
      </div>
    </div>
  );
}

export function SectionTitle({ kicker, title, action }: { kicker: string; title: string; action?: React.ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4">
      <div>
        <p className="text-[11px] uppercase tracking-[0.2em] text-yk-secondaire">{kicker}</p>
        <h2 className="font-titre mt-1 text-3xl font-semibold sm:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

/** « Plus que 2 jours » : temps restant d'une promotion, mis à jour chaque minute. */
export function Countdown({ endsAt, locale, className = "" }: { endsAt: string | null; locale: Locale; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    if (!endsAt) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, [endsAt]);
  const text = now === null ? null : timeLeft(endsAt, locale, now);
  if (!text) return null;
  return (
    <p className={`flex items-center gap-1 font-medium text-[#b03a5b] ${className}`}>
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5M9 2h6" strokeLinecap="round" />
      </svg>
      {text}
    </p>
  );
}
