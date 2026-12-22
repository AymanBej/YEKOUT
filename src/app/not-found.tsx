/* eslint-disable @next/next/no-html-link-for-pages -- page 404 statique : liens simples voulus */
import type { Metadata } from "next";
import { Logo } from "@/components/Logo";
import { getInfoText } from "@/lib/infoText";

// Page « introuvable » (404), en 3 langues car on ne connaît pas la langue de l'adresse demandée.
export const metadata: Metadata = {
  title: { absolute: "Page introuvable · Yekout ياقوت" },
  robots: { index: false, follow: false },
};

export default function NotFound() {
  const fr = getInfoText("fr").notFound;
  const en = getInfoText("en").notFound;
  const ar = getInfoText("ar").notFound;
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12 text-center">
      <a href="/fr/" aria-label="Yekout"><Logo /></a>
      <svg viewBox="0 0 120 120" className="mt-10 h-28 w-28" aria-hidden="true">
        <polygon points="36,20 84,20 108,52 60,112 12,52" fill="#dce6f0" stroke="#9db0c4" strokeWidth="3" strokeLinejoin="round" />
        <polygon points="36,20 60,20 48,52" fill="#ffffff" opacity="0.7" />
        <polyline points="12,52 108,52" fill="none" stroke="#9db0c4" strokeWidth="3" />
        <text x="60" y="47" textAnchor="middle" fontSize="20" fontWeight="600" fill="#4a6a8c" fontFamily="serif">404</text>
      </svg>
      <h1 className="font-titre mt-6 text-4xl font-semibold">{fr.title}</h1>
      <p className="mt-3 max-w-md text-yk-secondaire">{fr.text}</p>
      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <a href="/fr/" className="inline-flex min-h-12 items-center justify-center rounded-full bg-yk-principal px-6 font-semibold text-white hover:bg-yk-profond">{fr.home}</a>
        <a href="/fr/collection/" className="inline-flex min-h-12 items-center justify-center rounded-full border-[1.5px] border-yk-bordure bg-white px-6 font-semibold">{fr.collection}</a>
      </div>
      <div className="mt-10 grid gap-4 border-t border-yk-bordure pt-6 text-sm text-yk-secondaire sm:grid-cols-2 sm:gap-10">
        <p lang="en">{en.title}. <a href="/en/" className="font-medium text-yk-principal underline">{en.home}</a></p>
        <p lang="ar" dir="rtl" style={{ fontFamily: "var(--font-arabe)" }} className="text-base">{ar.title}. <a href="/ar/" className="font-medium text-yk-principal underline">{ar.home}</a></p>
      </div>
    </main>
  );
}
