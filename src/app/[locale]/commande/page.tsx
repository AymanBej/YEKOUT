import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { CheckoutView } from "./CheckoutView";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <CheckoutView locale={locale} />;
}
