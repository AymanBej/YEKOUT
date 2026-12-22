"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import { Stars } from "@/components/shop/ui";
import { errorText, formatDate, LOCALE_LABELS, type AdminReview } from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

type Tab = "pending" | "approved";

function Manager({ locale }: { locale: Locale }) {
  const [rows, setRows] = useState<AdminReview[] | null>(null);
  const [tab, setTab] = useState<Tab>("pending");
  const [busy, setBusy] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const { data, error } = await getSupabase()
      .from("reviews")
      .select("*, products(name_fr, slug), orders(number)")
      .order("created_at", { ascending: false })
      .limit(500);
    if (error) notify(errorText(error), "error");
    setRows((data as AdminReview[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(r: AdminReview, action: "approve" | "hide" | "delete") {
    setBusy(r.id);
    const sb = getSupabase().from("reviews");
    const { error } =
      action === "delete" ? await sb.delete().eq("id", r.id) : await sb.update({ is_approved: action === "approve" }).eq("id", r.id);
    setBusy(null);
    setConfirmDelete(null);
    if (error) return notify(errorText(error), "error");
    notify(action === "approve" ? "Avis publié sur le site." : action === "hide" ? "Avis retiré du site." : "Avis supprimé.");
    window.dispatchEvent(new Event("yk-orders-changed"));
    load();
  }

  const pending = (rows ?? []).filter((r) => !r.is_approved);
  const approved = (rows ?? []).filter((r) => r.is_approved);
  const list = tab === "pending" ? pending : approved;
  const avg = approved.length ? approved.reduce((a, r) => a + r.rating, 0) / approved.length : 0;
  const chip = (active: boolean) =>
    `inline-flex min-h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium ${
      active ? "border-yk-principal bg-yk-principal text-white" : "border-yk-bordure bg-white text-yk-nuit hover:bg-yk-doux"
    }`;

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titre text-4xl font-semibold">Avis</h1>
          <p className="mt-1 text-sm text-yk-secondaire">Seules les clientes qui ont reçu leur commande peuvent laisser un avis. Rien n&apos;est publié sans votre accord.</p>
        </div>
        {approved.length > 0 && (
          <p className="flex items-center gap-2 rounded-2xl bg-white px-4 py-3">
            <Stars value={avg} className="h-5 w-5" />
            <span className="font-semibold">{avg.toLocaleString("fr", { maximumFractionDigits: 1 })}</span>
            <span className="text-sm text-yk-secondaire">· {approved.length} publié{approved.length > 1 ? "s" : ""}</span>
          </p>
        )}
      </div>

      <div className="mt-6 flex gap-2">
        <button onClick={() => setTab("pending")} className={chip(tab === "pending")}>
          À valider
          <span className={pending.length && tab !== "pending" ? "rounded-full bg-sky-600 px-1.5 text-xs font-bold text-white" : "opacity-70"}>{pending.length}</span>
        </button>
        <button onClick={() => setTab("approved")} className={chip(tab === "approved")}>
          Publiés <span className="opacity-70">{approved.length}</span>
        </button>
      </div>

      <div className="mt-6">
        {rows === null ? (
          <div className="grid gap-3 md:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-white/70" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-yk-bordure bg-white/60 px-6 py-12 text-center">
            <p className="font-titre text-2xl">{tab === "pending" ? "Aucun avis à valider" : "Aucun avis publié"}</p>
            <p className="mt-2 text-sm text-yk-secondaire">
              {tab === "pending"
                ? "Les clientes peuvent donner leur avis depuis « Suivre ma commande », une fois la commande expédiée."
                : "Les avis que vous publiez apparaissent sur la fiche du produit."}
            </p>
          </div>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {list.map((r) => (
              <li key={r.id} className="flex flex-col rounded-2xl border border-yk-bordure bg-white p-5">
                <div className="flex items-center justify-between gap-3">
                  <Stars value={r.rating} className="h-5 w-5" label={`${r.rating} sur 5`} />
                  <span className="text-xs text-yk-secondaire">{formatDate(r.created_at, false)}</span>
                </div>
                <p className="mt-3 flex-1 whitespace-pre-line leading-relaxed" dir="auto">
                  {r.comment || <span className="italic text-yk-secondaire">Sans commentaire</span>}
                </p>
                <div className="mt-3 text-sm">
                  <p>
                    <span className="font-semibold" dir="auto">{r.customer_name}</span>
                    <span className="text-yk-secondaire"> · site en {LOCALE_LABELS[r.locale]}</span>
                  </p>
                  <p className="mt-0.5 text-yk-secondaire">
                    {r.products ? (
                      <a href={`/${locale}/produit/?p=${r.products.slug}`} target="_blank" rel="noopener noreferrer" className="text-yk-principal hover:underline">
                        {r.products.name_fr}
                      </a>
                    ) : (
                      "Produit supprimé"
                    )}
                    {r.orders && (
                      <>
                        {" · "}
                        <a href={`/${locale}/admin/commandes/fiche/?id=${r.order_id}`} className="hover:underline">
                          commande {r.orders.number}
                        </a>
                      </>
                    )}
                  </p>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-yk-doux pt-4">
                  {!r.is_approved ? (
                    <button onClick={() => act(r, "approve")} disabled={busy === r.id} className="min-h-11 rounded-full bg-yk-principal px-5 font-semibold text-white hover:bg-yk-profond disabled:opacity-60">
                      Publier
                    </button>
                  ) : (
                    <button onClick={() => act(r, "hide")} disabled={busy === r.id} className="min-h-11 rounded-full border border-yk-bordure px-5 font-medium hover:bg-yk-doux disabled:opacity-60">
                      Retirer du site
                    </button>
                  )}
                  {confirmDelete === r.id ? (
                    <span className="ms-auto flex items-center gap-2 text-sm">
                      <span className="text-red-900">Supprimer ?</span>
                      <button onClick={() => act(r, "delete")} className="min-h-10 rounded-full bg-red-700 px-4 font-semibold text-white">Oui</button>
                      <button onClick={() => setConfirmDelete(null)} className="min-h-10 rounded-full px-3 font-medium">Non</button>
                    </span>
                  ) : (
                    <button onClick={() => setConfirmDelete(r.id)} className="ms-auto min-h-11 px-2 text-sm font-medium text-red-700 hover:underline">
                      Supprimer
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </>
  );
}

export function ReviewsManager({ locale }: { locale: Locale }) {
  return <AdminShell locale={locale}>{() => <Manager locale={locale} />}</AdminShell>;
}
