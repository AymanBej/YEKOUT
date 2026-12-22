import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InfoView } from "@/components/shop/InfoView";
import { isLocale, locales } from "@/lib/i18n";
import { getInfoText, infoPath } from "@/lib/infoText";
import { buildMetadata } from "@/lib/seo";


export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const p = getInfoText(locale).pages.delivery;
  return buildMetadata(locale, infoPath.delivery, p.seoTitle, p.seoDescription);
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <InfoView locale={locale} page="delivery" />;
}
