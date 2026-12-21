import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { CategoriesManager } from "./CategoriesManager";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function CategoriesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <CategoriesManager locale={locale} />;
}
