"use client";

import { useShop } from "@/components/shop/ShopProvider";
import { Icon } from "@/components/shop/ui";
import { getExtraText } from "@/lib/extraText";
import type { Locale } from "@/lib/i18n";
import { getInfoText, infoPath, SHOP_EMAIL, type InfoKey } from "@/lib/infoText";
import { collectionHref, whatsappLink } from "@/lib/shop";

const Gem = () => (
  <svg viewBox="0 0 100 100" className="mt-[7px] h-3 w-3 shrink-0" aria-hidden="true">
    <polygon points="30,12 70,12 90,38 50,92 10,38" fill="#6f8faf" />
  </svg>
);

/** Mise en page commune des pages À propos, Livraison & retours, FAQ et Confidentialité. */
export function InfoView({ locale, page }: { locale: Locale; page: InfoKey }) {
  const t = getInfoText(locale);
  const p = t.pages[page];
  const shop = useShop();
  const wa = whatsappLink(shop.settings?.whatsapp ?? null, locale === "ar" ? "مرحبًا!" : locale === "en" ? "Hello!" : "Bonjour !");
  const others = (Object.keys(infoPath) as InfoKey[]).filter((k) => k !== page);
  const navLabel: Record<InfoKey, string> = { about: t.nav.about, delivery: t.nav.delivery, faq: t.nav.faq, privacy: t.nav.privacy };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-12 pt-8 md:pt-14">
      <header className={page === "about" ? "md:grid md:grid-cols-[1fr_220px] md:items-center md:gap-8" : ""}>
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-yk-moyen">{p.kicker}</p>
          <h1 className="font-titre mt-2 text-4xl font-semibold leading-tight md:text-5xl">{p.title}</h1>
          <p className="mt-4 text-[17px] leading-relaxed text-yk-secondaire">{p.intro}</p>
        </div>
        {page === "about" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/hero.svg" alt="" className="mx-auto mt-8 w-48 md:mt-0 md:w-full" />
        )}
      </header>

      {page === "faq" && (
        <nav className="mt-6 flex flex-wrap gap-2" aria-label={p.kicker}>
          {p.blocks.map((b, i) => (
            <a key={i} href={`#${b.id ?? `s${i}`}`} className="inline-flex min-h-10 items-center rounded-full border border-yk-bordure bg-white px-4 text-sm font-medium hover:border-yk-principal">
              {b.title}
            </a>
          ))}
        </nav>
      )}

      <div className="mt-8 space-y-5">
        {p.blocks.map((b, i) => (
          <section key={i} id={b.id ?? `s${i}`} className="scroll-mt-24 rounded-3xl bg-white p-6 md:p-8">
            {b.title && <h2 className="font-titre text-2xl font-semibold md:text-3xl">{b.title}</h2>}
            {b.paragraphs?.map((para, j) => (
              <p key={j} className="mt-3 text-[15px] leading-relaxed">{para}</p>
            ))}
            {b.list && (
              <ul className="mt-3 space-y-2.5 text-[15px] leading-relaxed">
                {b.list.map((item, j) => (
                  <li key={j} className="flex gap-3"><Gem />{item}</li>
                ))}
              </ul>
            )}
            {b.qa && (
              <div className="mt-3 divide-y divide-yk-doux">
                {b.qa.map((qa, j) => (
                  <details key={j} className="group py-1">
                    <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-2 font-medium [&::-webkit-details-marker]:hidden">
                      {qa.q}
                      <span className="text-xl text-yk-principal transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden="true">+</span>
                    </summary>
                    <p className="pb-3 text-[15px] leading-relaxed text-yk-secondaire">{qa.a}</p>
                  </details>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {page === "about" && (
          <>
            <a href={collectionHref(locale)} className="inline-flex min-h-14 items-center justify-center rounded-full bg-yk-principal px-7 font-semibold text-white hover:bg-yk-profond">
              {t.cta.collection}
            </a>
            <a href={`/${locale}/sur-mesure/`} className="inline-flex min-h-14 items-center justify-center rounded-full border-[1.5px] border-yk-bordure bg-white px-7 font-semibold">
              {t.cta.custom}
            </a>
          </>
        )}
        {page === "delivery" && (
          <a href={`/${locale}/suivi/`} className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full bg-yk-principal px-7 font-semibold text-white hover:bg-yk-profond">
            <Icon name="package" className="h-5 w-5" /> {getExtraText(locale).navTrack}
          </a>
        )}
        {page !== "about" && wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-full border-[1.5px] border-yk-bordure bg-white px-7 font-semibold">
            <Icon name="chat" className="h-5 w-5 text-yk-principal" /> {t.cta.whatsapp}
          </a>
        )}
        {page === "privacy" && (
          <a href={`mailto:${SHOP_EMAIL}`} className="inline-flex min-h-14 items-center justify-center rounded-full border-[1.5px] border-yk-bordure bg-white px-7 font-semibold">
            {t.cta.email}
          </a>
        )}
      </div>

      {page === "privacy" && <p className="mt-6 text-sm text-yk-secondaire">{t.updated}</p>}

      <nav className="mt-10 border-t border-yk-bordure pt-6" aria-label={t.nav.info}>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
          {others.map((k) => (
            <li key={k}>
              <a href={`/${locale}${infoPath[k]}`} className="inline-flex min-h-10 items-center text-yk-principal hover:underline">{navLabel[k]}</a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
