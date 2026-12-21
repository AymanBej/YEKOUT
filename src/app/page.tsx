"use client";

import { useEffect } from "react";
import { defaultLocale, isLocale } from "@/lib/i18n";

// Page racine "/" : redirige vers la langue du navigateur (fr, en ou ar).
export default function RootRedirect() {
  useEffect(() => {
    let target = defaultLocale as string;
    try {
      const saved = window.localStorage.getItem("yk-locale");
      const nav = (navigator.language || "").slice(0, 2).toLowerCase();
      if (saved && isLocale(saved)) target = saved;
      else if (isLocale(nav)) target = nav;
    } catch {
      /* stockage indisponible : on garde le français */
    }
    window.location.replace(`/${target}/`);
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center">
      <a href={`/${defaultLocale}/`} className="text-yk-principal underline">
        Yekout ياقوت
      </a>
    </main>
  );
}
