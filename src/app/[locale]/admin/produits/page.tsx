import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { ProductsList } from "./ProductsList";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function ProductsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <ProductsList locale={locale} />;
}
