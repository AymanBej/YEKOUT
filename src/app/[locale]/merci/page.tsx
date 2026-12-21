import { Suspense } from "react";
import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { ThanksView } from "./ThanksView";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function ThanksPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <Suspense>
      <ThanksView locale={locale} />
    </Suspense>
  );
}
