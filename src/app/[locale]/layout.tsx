import { notFound } from "next/navigation";
import { HtmlAttributes } from "@/components/HtmlAttributes";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Logo } from "@/components/Logo";
import { dirOf, getDict, isLocale, locales } from "@/lib/i18n";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);

  return (
    <div dir={dirOf(locale)} lang={locale} className="flex min-h-screen flex-col">
      <HtmlAttributes locale={locale} />
      <header className="border-b border-yk-bordure bg-yk-ciel/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <a href={`/${locale}/`} aria-label="Yekout">
            <Logo />
          </a>
          <LanguageSwitcher current={locale} />
        </div>
      </header>

      <div className="flex-1">{children}</div>

      <footer className="border-t border-yk-bordure bg-yk-doux">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-yk-secondaire">
          <span>
            © {new Date().getFullYear()} Yekout ياقوت · {t.footer.rights}
          </span>
          <a href={`/${locale}/admin/`} className="hover:text-yk-nuit">
            {t.nav.admin}
          </a>
        </div>
      </footer>
    </div>
  );
}
