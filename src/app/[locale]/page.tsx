import { Gem } from "@/components/Logo";
import { getDict, isLocale } from "@/lib/i18n";
import { notFound } from "next/navigation";

// Page d'accueil provisoire (étape 1). Le catalogue arrive à l'étape 3.
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDict(locale);

  return (
    <main className="mx-auto flex max-w-3xl flex-col items-center px-4 py-20 text-center">
      <Gem className="h-24 w-24" />
      <h1 className="font-titre mt-6 text-5xl font-semibold tracking-[0.25em] sm:text-6xl">YEKOUT</h1>
      <p className="mt-2 text-3xl text-yk-principal" style={{ fontFamily: "var(--font-arabe)" }}>
        ياقوت
      </p>
      <p className="font-titre mt-6 text-2xl italic text-yk-principal">« {t.slogan} »</p>
      <p className="mt-4 text-yk-secondaire">{t.tagline}</p>
      <p className="mt-10 rounded-2xl bg-yk-doux px-6 py-4 text-yk-nuit">{t.comingSoon}</p>
      <a
        href="https://www.instagram.com/creation.mimi.2/"
        className="mt-6 inline-flex min-h-11 items-center rounded-full bg-yk-principal px-6 font-medium text-white hover:bg-yk-profond"
      >
        {t.followUs}
      </a>
    </main>
  );
}
