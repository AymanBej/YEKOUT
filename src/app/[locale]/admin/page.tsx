import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { Dashboard } from "./Dashboard";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <Dashboard locale={locale} />;
}
