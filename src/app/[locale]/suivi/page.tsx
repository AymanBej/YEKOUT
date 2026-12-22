import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { TrackView } from "./TrackView";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <TrackView locale={locale} />;
}
