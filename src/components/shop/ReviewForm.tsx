"use client";

import { useState } from "react";
import { StarInput } from "@/components/shop/ui";
import { getExtraText } from "@/lib/extraText";
import type { Locale } from "@/lib/i18n";
import { submitReview } from "@/lib/requests";

/** Formulaire d'avis (sur la page de suivi : la commande et le téléphone sont déjà vérifiés). */
export function ReviewForm({
  locale,
  number,
  phone,
  productId,
  productName,
  onDone,
  onCancel,
}: {
  locale: Locale;
  number: string;
  phone: string;
  productId: string;
  productName: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const t = getExtraText(locale).review;
  const [rating, setRating] = useState(0);
  const [name, setName] = useState("");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (rating < 1) return setError(t.errRating);
    if (name.trim().length < 2) return setError(t.errName);
    setBusy(true);
    setError("");
    const res = await submitReview({ number, phone, productId, name: name.trim(), rating, comment: comment.trim().slice(0, 1000), locale });
    setBusy(false);
    if (res.ok || res.code === "ALREADY_REVIEWED") return onDone();
    setError(t.errors[res.code ?? "default"] ?? t.errors.default);
  }

  const input = "w-full rounded-2xl border border-yk-bordure bg-white px-4 text-base outline-none focus:border-yk-principal";
  return (
    <form onSubmit={send} className="mt-3 rounded-2xl bg-yk-ciel p-4" noValidate>
      <p className="font-semibold">{t.formTitle(productName)}</p>
      <div className="mt-3">
        <p className="text-sm font-semibold">{t.rating}</p>
        <StarInput value={rating} onChange={setRating} label={t.rating} starLabel={t.stars} />
      </div>
      <label className="mt-3 flex flex-col gap-1.5 text-sm font-semibold">
        {t.name}
        <input className={`${input} min-h-12 font-normal`} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="given-name" />
      </label>
      <label className="mt-3 flex flex-col gap-1.5 text-sm font-semibold">
        {t.comment}
        <textarea className={`${input} min-h-24 py-3 font-normal`} value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} placeholder={t.commentPh} />
      </label>
      {error && <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>}
      <div className="mt-4 flex gap-2">
        <button type="submit" disabled={busy} className="min-h-12 flex-1 whitespace-nowrap rounded-full bg-yk-principal px-5 font-semibold text-white disabled:opacity-60 sm:flex-none">
          {busy ? t.sending : t.send}
        </button>
        <button type="button" onClick={onCancel} className="min-h-12 shrink-0 rounded-full px-4 font-medium text-yk-secondaire">
          {t.cancel}
        </button>
      </div>
    </form>
  );
}
