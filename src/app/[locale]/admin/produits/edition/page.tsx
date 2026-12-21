import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { ProductEditor } from "./ProductEditor";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// Ajout : /admin/produits/edition/   ·   Modification : /admin/produits/edition/?id=…
export default async function ProductEditPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <ProductEditor locale={locale} />;
}
