import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { isLocale } from "@/lib/i18n";
import { StoreJsonLd } from "@/components/shop/JsonLd";
import { HomeView } from "./HomeView";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? pageMetadata(locale, "home", "/") : {};
}

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <>
      <StoreJsonLd locale={locale} />
      <HomeView locale={locale} />
    </>
  );
}
