"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useShop, type CartLine } from "@/components/shop/ShopProvider";
import { Icon } from "@/components/shop/ui";
import type { Locale } from "@/lib/i18n";
import { money, tr, whatsappLink } from "@/lib/shop";
import { getExtraText } from "@/lib/extraText";
import { getShopText } from "@/lib/shopText";

type LastOrder = { number: string; total: number; phone: string; lines: CartLine[] };

export function ThanksView({ locale }: { locale: Locale }) {
  const t = getShopText(locale).thanks;
  const number = useSearchParams().get("n") ?? "";
  const { settings } = useShop();
  const [order, setOrder] = useState<LastOrder | null>(null);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem("yk-last-order");
      const saved = raw ? (JSON.parse(raw) as LastOrder) : null;
      if (saved && saved.number === number) setOrder(saved);
    } catch {
      /* sans conséquence */
    }
  }, [number]);

  const wa = whatsappLink(settings?.whatsapp ?? null, `${locale === "ar" ? "مرحبًا! طلبي رقم" : locale === "en" ? "Hello! My order" : "Bonjour ! Ma commande"} ${number}`);

  return (
    <div className="mx-auto max-w-lg px-4 py-14 text-center">
      <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-yk-principal text-white shadow-[0_8px_24px_rgba(74,106,140,0.35)]">
        <Icon name="check" className="h-10 w-10" strokeWidth={2.4} />
      </div>
      <h1 className="font-titre mt-6 text-4xl font-semibold">{t.title}</h1>

      <div className="mt-8 rounded-3xl bg-white p-6">
        <p className="text-sm text-yk-secondaire">{t.number}</p>
        <p className="mt-1 text-4xl font-semibold tracking-wider text-yk-principal" dir="ltr">{number}</p>
        <p className="mt-3 text-xs text-yk-secondaire">{t.keep}</p>
      </div>

      {order && (
        <div className="mt-4 rounded-3xl bg-white p-6 text-start">
          <ul className="space-y-2 text-sm">
            {order.lines.map((l) => (
              <li key={l.productId} className="flex justify-between gap-3">
                <span>{tr(l, "name", locale)} × {l.quantity}</span>
                <span className="font-medium">{money(l.price * l.quantity, locale)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between border-t border-yk-doux pt-3 font-semibold">
            <span>{getShopText(locale).checkout.total}</span>
            <span className="text-yk-principal">{money(order.total, locale)}</span>
          </p>
          <p className="mt-4 text-sm text-yk-secondaire">{t.text(order.phone)}</p>
        </div>
      )}

      <div className="mt-8 flex flex-col gap-3">
        <a href={`/${locale}/suivi/?n=${encodeURIComponent(number)}`} className="flex min-h-12 items-center justify-center gap-2 rounded-full bg-yk-principal font-semibold text-white">
          <Icon name="package" className="h-5 w-5" /> {getExtraText(locale).navTrack}
        </a>
        <a href={`/${locale}/`} className="flex min-h-12 items-center justify-center rounded-full border-[1.5px] border-yk-bordure font-semibold">{t.home}</a>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-yk-bordure font-semibold">
            <Icon name="chat" className="h-5 w-5 text-yk-principal" /> {t.question}
          </a>
        )}
      </div>
    </div>
  );
}
