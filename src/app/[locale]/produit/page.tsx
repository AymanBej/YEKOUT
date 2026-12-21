import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { ProductView } from "./ProductView";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// Fiche produit : /produit/?p=broche-perroquet
export default async function ProductPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <Suspense>
      <ProductView locale={locale} />
    </Suspense>
  );
}
