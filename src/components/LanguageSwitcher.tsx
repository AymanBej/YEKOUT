"use client";

import { usePathname } from "next/navigation";
import { locales, localeNames, type Locale } from "@/lib/i18n";

// Bascule FR / EN / عربي en gardant la même page.
export function LanguageSwitcher({ current }: { current: Locale }) {
  const pathname = usePathname() || `/${current}/`;
  const rest = pathname.replace(/^\/(fr|en|ar)(?=\/|$)/, "");

  return (
    <nav aria-label="Langue / Language / اللغة" className="flex items-center gap-1 text-sm">
      {locales.map((l) => (
        <a
          key={l}
          href={`/${l}${rest || "/"}`}
          lang={l}
          aria-current={l === current ? "true" : undefined}
          className={`rounded-full px-3 py-2 transition-colors ${
            l === current ? "bg-yk-principal text-white" : "text-yk-nuit hover:bg-yk-doux"
          }`}
        >
          {localeNames[l]}
        </a>
      ))}
    </nav>
  );
}
