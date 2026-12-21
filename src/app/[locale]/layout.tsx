import { notFound } from "next/navigation";
import { HtmlAttributes } from "@/components/HtmlAttributes";
import { ShopProvider } from "@/components/shop/ShopProvider";
import { SiteChrome } from "@/components/shop/SiteChrome";
import { dirOf, isLocale, locales } from "@/lib/i18n";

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

  return (
    <div dir={dirOf(locale)} lang={locale}>
      <HtmlAttributes locale={locale} />
      <ShopProvider>
        <SiteChrome locale={locale}>{children}</SiteChrome>
      </ShopProvider>
    </div>
  );
}
