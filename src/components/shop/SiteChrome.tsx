"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { useShop } from "@/components/shop/ShopProvider";
import { FadeImage, Icon } from "@/components/shop/ui";
import { getDict, type Locale } from "@/lib/i18n";
import { collectionHref, instagramLink, maxQuantity, money, productHref, tr, whatsappLink } from "@/lib/shop";
import { getExtraText } from "@/lib/extraText";
import { getShopText } from "@/lib/shopText";
import { getInfoText, infoPath } from "@/lib/infoText";

/** En-tête, panier latéral, pied de page et bouton WhatsApp de la boutique. */
export function SiteChrome({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const isAdmin = pathname.includes("/admin");
  const t = getShopText(locale);
  const shop = useShop();
  const [menuOpen, setMenuOpen] = useState(false);
  const [bump, setBump] = useState(false);

  // Petite animation du panier à chaque ajout
  useEffect(() => {
    if (shop.justAdded === 0) return;
    setBump(true);
    const id = window.setTimeout(() => setBump(false), 450);
    return () => window.clearTimeout(id);
  }, [shop.justAdded]);

  if (isAdmin) {
    return (
      <div className="flex min-h-screen flex-col">
        <header className="border-b border-yk-bordure bg-yk-ciel/90 print:hidden">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <a href={`/${locale}/`} aria-label="Yekout">
              <Logo />
            </a>
            <LanguageSwitcher current={locale} />
          </div>
        </header>
        <div className="flex-1">{children}</div>
      </div>
    );
  }

  const wa = whatsappLink(shop.settings?.whatsapp ?? null, locale === "ar" ? "مرحبًا!" : locale === "en" ? "Hello!" : "Bonjour !");
  const x = getExtraText(locale);
  const ig = instagramLink(shop.settings?.instagram ?? null);
  const info = getInfoText(locale);
  // Bouton WhatsApp flottant : partout sauf pendant la commande ; au-dessus de la barre d'achat sur la fiche produit (mobile)
  const showWa = wa && !pathname.includes("/commande") && !pathname.includes("/merci");
  const onProduct = pathname.includes("/produit");

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-lg focus:bg-white focus:p-3">
        {locale === "ar" ? "تخطي إلى المحتوى" : locale === "en" ? "Skip to content" : "Aller au contenu"}
      </a>
      <header className="sticky top-0 z-30 border-b border-yk-doux bg-yk-ciel/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-2 sm:px-4">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label={t.nav.menu}
            className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-yk-doux md:hidden"
          >
            <Icon name="menu" className="h-6 w-6" />
          </button>
          <a href={`/${locale}/`} aria-label="Yekout" className="flex items-center">
            <Logo />
          </a>
          <nav className="hidden items-center gap-8 text-[15px] font-medium md:flex" aria-label="Navigation">
            <a href={collectionHref(locale)} className="hover:text-yk-principal">{t.nav.collection}</a>
            <a href={`/${locale}/sur-mesure/`} className="hover:text-yk-principal">{t.nav.custom}</a>
            <a href={`/${locale}/suivi/`} className="hover:text-yk-principal">{x.navTrack}</a>
          </nav>
          <div className="flex items-center gap-1">
            <div className="hidden md:block">
              <LanguageSwitcher current={locale} />
            </div>
            <button
              type="button"
              onClick={shop.openDrawer}
              aria-label={`${t.nav.cart} (${shop.count})`}
              className={`relative flex h-11 w-11 items-center justify-center rounded-full transition-transform hover:bg-yk-doux motion-reduce:transition-none ${bump ? "scale-125" : "scale-100"}`}
            >
              <Icon name="bag" className="h-6 w-6" />
              {shop.count > 0 && (
                <span className="absolute end-1 top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-yk-principal px-1 text-[10px] font-semibold text-white">
                  {shop.count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      <MobileMenu open={menuOpen} onClose={() => setMenuOpen(false)} locale={locale} />
      <CartDrawer locale={locale} />

      <main id="contenu" className="flex-1">{children}</main>

      <footer className="mt-16 bg-yk-doux">
        <div className="mx-auto max-w-6xl px-4 py-10 text-center md:flex md:items-start md:justify-between md:text-start">
          <div>
            <p className="font-titre text-2xl font-semibold tracking-[0.25em]" style={{ fontFamily: "var(--font-titre)" }}>
              YEKOUT <span className="tracking-normal" style={{ fontFamily: "var(--font-arabe)" }}>ياقوت</span>
            </p>
            <p className="font-titre mt-1 text-lg italic text-yk-principal">« {getDict(locale).slogan} »</p>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-x-8 text-sm font-medium md:mt-1">
            <nav className="flex flex-col items-center md:items-start" aria-label={t.nav.collection}>
              <a href={collectionHref(locale)} className="inline-flex min-h-10 items-center hover:text-yk-principal">{t.nav.collection}</a>
              <a href={`/${locale}/sur-mesure/`} className="inline-flex min-h-10 items-center hover:text-yk-principal">{t.nav.custom}</a>
              <a href={`/${locale}/suivi/`} className="inline-flex min-h-10 items-center hover:text-yk-principal">{x.navTrack}</a>
              <a href={`/${locale}${infoPath.about}`} className="inline-flex min-h-10 items-center hover:text-yk-principal">{info.nav.about}</a>
            </nav>
            <nav className="flex flex-col items-center md:items-start" aria-label={info.nav.info}>
              <a href={`/${locale}${infoPath.delivery}`} className="inline-flex min-h-10 items-center hover:text-yk-principal">{info.nav.delivery}</a>
              <a href={`/${locale}${infoPath.faq}`} className="inline-flex min-h-10 items-center hover:text-yk-principal">{info.nav.faq}</a>
              <a href={`/${locale}${infoPath.faq}#entretien`} className="inline-flex min-h-10 items-center hover:text-yk-principal">{info.nav.care}</a>
              <a href={`/${locale}${infoPath.privacy}`} className="inline-flex min-h-10 items-center hover:text-yk-principal">{info.nav.privacy}</a>
            </nav>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 md:mt-0">
            {ig && (
              <a href={ig} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium">
                <Icon name="instagram" /> Instagram
              </a>
            )}
            {wa && (
              <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-white px-4 text-sm font-medium">
                <Icon name="chat" /> WhatsApp
              </a>
            )}
          </div>
        </div>
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 border-t border-yk-bordure px-4 py-5 text-xs text-yk-secondaire sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} Yekout ياقوت · Sfax · {t.footer.rights}</span>
          <div className="md:hidden">
            <LanguageSwitcher current={locale} />
          </div>
        </div>
      </footer>

      {showWa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="WhatsApp"
          className={`fixed end-4 z-20 flex h-14 items-center gap-2 rounded-full bg-[#1f9e57] px-4 text-white shadow-[0_8px_20px_rgba(31,158,87,0.35)] transition-transform hover:scale-105 motion-reduce:transition-none md:bottom-6 md:end-6 ${onProduct ? "bottom-28" : "bottom-5"}`}
        >
          <Icon name="chat" className="h-7 w-7" />
          <span className="hidden text-sm font-semibold md:inline">WhatsApp</span>
        </a>
      )}
    </div>
  );
}

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [open, onClose]);
}

function Sheet({
  open,
  onClose,
  side,
  label,
  children,
}: {
  open: boolean;
  onClose: () => void;
  side: "start" | "end";
  label: string;
  children: React.ReactNode;
}) {
  useEscape(open, onClose);
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) panel.current?.focus();
  }, [open]);
  const hidden = side === "end" ? "ltr:translate-x-full rtl:-translate-x-full" : "ltr:-translate-x-full rtl:translate-x-full";
  return (
    <div className={`fixed inset-0 z-40 ${open ? "" : "pointer-events-none"}`} aria-hidden={!open}>
      <div
        onClick={onClose}
        className={`absolute inset-0 bg-yk-nuit/40 transition-opacity duration-300 motion-reduce:transition-none ${open ? "opacity-100" : "opacity-0"}`}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={`absolute inset-y-0 ${side === "end" ? "end-0" : "start-0"} flex w-[88vw] max-w-md flex-col bg-yk-ciel shadow-2xl outline-none transition-transform duration-300 ease-out motion-reduce:transition-none ${open ? "translate-x-0" : hidden}`}
      >
        {children}
      </div>
    </div>
  );
}

function MobileMenu({ open, onClose, locale }: { open: boolean; onClose: () => void; locale: Locale }) {
  const t = getShopText(locale);
  return (
    <Sheet open={open} onClose={onClose} side="start" label={t.nav.menu}>
      <div className="flex h-16 items-center justify-between border-b border-yk-doux px-4">
        <Logo />
        <button type="button" onClick={onClose} aria-label={t.nav.close} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-yk-doux">
          <Icon name="close" />
        </button>
      </div>
      <nav className="flex flex-col p-4 text-lg" aria-label="Navigation">
        <a href={`/${locale}/`} className="flex min-h-14 items-center border-b border-yk-doux">{t.nav.home}</a>
        <a href={collectionHref(locale)} className="flex min-h-14 items-center border-b border-yk-doux">{t.nav.collection}</a>
        <a href={`/${locale}/sur-mesure/`} className="flex min-h-14 items-center border-b border-yk-doux">{t.nav.custom}</a>
        <a href={`/${locale}/suivi/`} className="flex min-h-14 items-center border-b border-yk-doux">{getExtraText(locale).navTrack}</a>
        <a href={`/${locale}${infoPath.about}`} className="flex min-h-14 items-center border-b border-yk-doux">{getInfoText(locale).nav.about}</a>
        <a href={`/${locale}${infoPath.delivery}`} className="flex min-h-12 items-center text-base text-yk-secondaire">{getInfoText(locale).nav.delivery}</a>
        <a href={`/${locale}${infoPath.faq}`} className="flex min-h-12 items-center text-base text-yk-secondaire">{getInfoText(locale).nav.faq}</a>
      </nav>
      <div className="mt-auto p-4">
        <LanguageSwitcher current={locale} />
      </div>
    </Sheet>
  );
}

function CartDrawer({ locale }: { locale: Locale }) {
  const t = getShopText(locale);
  const shop = useShop();
  return (
    <Sheet open={shop.drawerOpen} onClose={shop.closeDrawer} side="end" label={t.cart.title}>
      <div className="flex h-16 items-center justify-between border-b border-yk-doux px-4">
        <h2 className="font-titre text-2xl font-semibold">{t.cart.title}</h2>
        <button type="button" onClick={shop.closeDrawer} aria-label={t.nav.close} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-yk-doux">
          <Icon name="close" />
        </button>
      </div>

      {shop.lines.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-5 p-8 text-center">
          <svg viewBox="0 0 100 100" className="h-16 w-16 opacity-50" aria-hidden="true">
            <polygon points="30,12 70,12 90,38 50,92 10,38" fill="none" stroke="#6f8faf" strokeWidth="3" />
          </svg>
          <p className="text-yk-secondaire">{t.cart.empty}</p>
          <a href={collectionHref(locale)} onClick={shop.closeDrawer} className="inline-flex min-h-12 items-center rounded-full bg-yk-principal px-6 font-semibold text-white">
            {getShopText(locale).home.cta}
          </a>
        </div>
      ) : (
        <>
          <ul className="flex-1 space-y-3 overflow-y-auto p-4">
            {shop.lines.map((l) => (
              <li key={l.productId} className="flex gap-3 rounded-2xl bg-white p-3">
                <a href={productHref(locale, l.slug)} onClick={shop.closeDrawer} className="shrink-0">
                  <FadeImage src={l.photo} alt="" className="h-24 w-20 rounded-xl" />
                </a>
                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <p className="line-clamp-2 font-medium">{tr(l, "name", locale)}</p>
                    <p className="flex items-baseline gap-2 text-sm">
                      <span className={`font-semibold ${l.regular ? "text-[#b03a5b]" : "text-yk-principal"}`}>{money(l.price, locale)}</span>
                      {l.regular ? <span className="text-xs text-yk-secondaire line-through">{money(l.regular, locale)}</span> : null}
                    </p>
                  </div>
                  <div className="flex items-center justify-between">
                    {maxQuantity(l) > 1 ? (
                      <div className="flex items-center gap-2">
                        <button type="button" aria-label={t.cart.less} onClick={() => shop.setQuantity(l.productId, l.quantity - 1)}
                          className="h-9 w-9 rounded-full border border-yk-bordure bg-white text-lg">−</button>
                        <span className="w-5 text-center font-semibold">{l.quantity}</span>
                        <button type="button" aria-label={t.cart.more} disabled={l.quantity >= maxQuantity(l)} onClick={() => shop.setQuantity(l.productId, l.quantity + 1)}
                          className="h-9 w-9 rounded-full border border-yk-bordure bg-white text-lg disabled:opacity-40">+</button>
                      </div>
                    ) : (
                      <span className="text-xs text-yk-secondaire">{t.badge.unique}</span>
                    )}
                    <button type="button" onClick={() => shop.remove(l.productId)} className="min-h-9 px-2 text-sm text-yk-secondaire underline">
                      {t.cart.remove}
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <div className="border-t border-yk-doux bg-white p-4">
            <div className="flex justify-between text-lg font-semibold">
              <span>{t.cart.subtotal}</span>
              <span className="text-yk-principal">{money(shop.subtotal, locale)}</span>
            </div>
            <p className="mt-1 text-xs text-yk-secondaire">{t.cart.shippingNote}</p>
            <a href={`/${locale}/commande/`} className="mt-4 flex min-h-14 items-center justify-center rounded-full bg-yk-principal text-base font-semibold text-white shadow-[0_8px_20px_rgba(74,106,140,0.3)] hover:bg-yk-profond">
              {t.cart.checkout}
            </a>
            <button type="button" onClick={shop.closeDrawer} className="mt-2 min-h-11 w-full text-sm font-medium text-yk-principal">
              {t.cart.continue}
            </button>
          </div>
        </>
      )}
    </Sheet>
  );
}
