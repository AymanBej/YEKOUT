"use client";

import { useEffect } from "react";
import { dirOf, type Locale } from "@/lib/i18n";

// Met à jour <html lang dir> selon la langue de la page et mémorise le choix.
export function HtmlAttributes({ locale }: { locale: Locale }) {
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dirOf(locale);
    try {
      window.localStorage.setItem("yk-locale", locale);
    } catch {
      /* stockage indisponible : sans conséquence */
    }
  }, [locale]);
  return null;
}
