import { notFound } from "next/navigation";
import { isLocale, locales } from "@/lib/i18n";
import { LoginForm } from "./LoginForm";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LoginPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <LoginForm locale={locale} />;
}
