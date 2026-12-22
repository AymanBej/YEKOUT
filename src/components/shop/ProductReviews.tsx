"use client";

import { Stars } from "@/components/shop/ui";
import { getExtraText } from "@/lib/extraText";
import type { Locale } from "@/lib/i18n";
import { shortName, type PublicReview } from "@/lib/requests";

export function averageRating(reviews: PublicReview[]): number {
  return reviews.length ? reviews.reduce((a, r) => a + r.rating, 0) / reviews.length : 0;
}

/** Résumé compact sous le prix : ★★★★★ 4,8 (12 avis) */
export function ReviewSummary({ reviews, locale }: { reviews: PublicReview[]; locale: Locale }) {
  if (reviews.length === 0) return null;
  const t = getExtraText(locale).review;
  const avg = averageRating(reviews);
  return (
    <a href="#avis" className="mt-2 inline-flex min-h-8 items-center gap-2 text-sm text-yk-secondaire hover:text-yk-nuit">
      <Stars value={avg} />
      <span className="font-semibold text-yk-nuit">{avg.toLocaleString(locale === "en" ? "en" : "fr", { maximumFractionDigits: 1 })}</span>
      <span className="underline underline-offset-2">({t.count(reviews.length)})</span>
    </a>
  );
}

export function ProductReviews({ reviews, locale }: { reviews: PublicReview[]; locale: Locale }) {
  const t = getExtraText(locale).review;
  const avg = averageRating(reviews);
  const date = (iso: string) =>
    new Intl.DateTimeFormat(locale === "ar" ? "ar-TN" : locale === "en" ? "en-GB" : "fr-FR", { month: "long", year: "numeric" }).format(new Date(iso));

  return (
    <section id="avis" className="scroll-mt-24 px-4 pt-10 md:px-0 md:pt-16" aria-labelledby="avis-titre">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="avis-titre" className="font-titre text-3xl font-semibold">{t.title}</h2>
        {reviews.length > 0 && (
          <p className="flex items-center gap-2">
            <Stars value={avg} className="h-5 w-5" />
            <span className="text-lg font-semibold">{avg.toLocaleString(locale === "en" ? "en" : "fr", { maximumFractionDigits: 1 })}</span>
            <span className="text-sm text-yk-secondaire">· {t.count(reviews.length)}</span>
          </p>
        )}
      </div>

      {reviews.length === 0 ? (
        <p className="mt-3 text-yk-secondaire">{t.none}</p>
      ) : (
        <ul className="mt-4 grid gap-3 md:grid-cols-2">
          {reviews.map((r) => (
            <li key={r.id} className="rounded-3xl bg-white p-5">
              <div className="flex items-center justify-between gap-3">
                <Stars value={r.rating} label={t.stars(r.rating)} />
                <span className="text-xs text-yk-secondaire">{date(r.created_at)}</span>
              </div>
              {r.comment && (
                <p className="mt-3 whitespace-pre-line leading-relaxed" dir="auto">
                  {r.comment}
                </p>
              )}
              <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
                <span className="font-semibold" dir="auto">{shortName(r.customer_name)}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                  ✓ {t.verified}
                </span>
              </p>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-sm text-yk-secondaire">
        {t.howTo}{" "}
        <a href={`/${locale}/suivi/`} className="font-semibold text-yk-principal underline underline-offset-2">
          {t.howToLink}
        </a>
        .
      </p>
    </section>
  );
}
