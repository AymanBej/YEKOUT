"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import { errorText, uniqueSlug, type Category } from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { getSupabase } from "@/lib/supabase";

type Row = Category & { _dirty?: boolean; _new?: boolean; _count?: number };

const inputCls = "min-h-11 w-full rounded-xl border border-yk-bordure bg-white px-3 text-base font-normal text-yk-nuit";

function Manager() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const supabase = getSupabase();
    const [c, p] = await Promise.all([
      supabase.from("categories").select("*").order("position"),
      supabase.from("products").select("category_id"),
    ]);
    if (c.error) notify(errorText(c.error), "error");
    const counts = new Map<string, number>();
    (p.data ?? []).forEach((r) => {
      if (r.category_id) counts.set(r.category_id, (counts.get(r.category_id) ?? 0) + 1);
    });
    setRows(((c.data as Category[]) ?? []).map((cat) => ({ ...cat, _count: counts.get(cat.id) ?? 0 })));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function edit(id: string, patch: Partial<Row>) {
    setRows((list) => (list ?? []).map((r) => (r.id === id ? { ...r, ...patch, _dirty: true } : r)));
  }

  function addRow() {
    const position = Math.max(0, ...(rows ?? []).map((r) => r.position)) + 1;
    setRows((list) => [
      ...(list ?? []),
      { id: crypto.randomUUID(), slug: "", name_fr: "", name_en: "", name_ar: "", position, is_active: true, _new: true, _dirty: true, _count: 0 },
    ]);
  }

  async function saveRow(row: Row) {
    if (row.name_fr.trim().length < 2) return notify("Le nom en français est obligatoire.", "error");
    setBusy(row.id);
    const supabase = getSupabase();
    const data = {
      name_fr: row.name_fr.trim(),
      name_en: row.name_en?.trim() || null,
      name_ar: row.name_ar?.trim() || null,
      position: Number(row.position) || 0,
      is_active: row.is_active,
    };
    const { error } = row._new
      ? await supabase.from("categories").insert({ ...data, slug: await uniqueSlug(data.name_fr, "categories") })
      : await supabase.from("categories").update(data).eq("id", row.id);
    setBusy(null);
    if (error) return notify(errorText(error), "error");
    notify(`Catégorie « ${data.name_fr} » enregistrée ✓`);
    load();
  }

  async function deleteRow(row: Row) {
    if (row._new) {
      setRows((list) => (list ?? []).filter((r) => r.id !== row.id));
      return;
    }
    const msg = row._count
      ? `Supprimer « ${row.name_fr} » ?\n\nSes ${row._count} produit(s) ne seront pas supprimés : ils passeront « Sans catégorie ».`
      : `Supprimer la catégorie « ${row.name_fr} » ?`;
    if (!window.confirm(msg)) return;
    setBusy(row.id);
    const { error } = await getSupabase().from("categories").delete().eq("id", row.id);
    setBusy(null);
    if (error) return notify(errorText(error), "error");
    notify("Catégorie supprimée");
    load();
  }

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-titre text-4xl font-semibold">Catégories</h1>
          <p className="mt-1 text-sm text-yk-secondaire">
            Les univers affichés sur le site. Le nom anglais et arabe est facultatif (le français s&apos;affiche sinon).
          </p>
        </div>
        <button
          type="button"
          onClick={addRow}
          className="min-h-11 rounded-full bg-yk-principal px-6 font-semibold text-white hover:bg-yk-profond"
        >
          + Ajouter une catégorie
        </button>
      </div>

      {!rows && <p className="mt-10 text-center text-yk-secondaire">Chargement…</p>}

      <ul className="mt-6 flex flex-col gap-3">
        {(rows ?? []).map((row) => (
          <li key={row.id} className="rounded-2xl border border-yk-bordure bg-white p-4">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_1fr_1fr_90px]">
              <label className="flex flex-col gap-1 text-xs font-semibold text-yk-secondaire">
                Français *
                <input className={inputCls} value={row.name_fr} onChange={(e) => edit(row.id, { name_fr: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-yk-secondaire">
                English
                <input className={inputCls} value={row.name_en ?? ""} onChange={(e) => edit(row.id, { name_en: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-yk-secondaire">
                عربي
                <input className={inputCls} dir="rtl" lang="ar" value={row.name_ar ?? ""} onChange={(e) => edit(row.id, { name_ar: e.target.value })} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-yk-secondaire">
                Ordre
                <input className={inputCls} inputMode="numeric" value={row.position} onChange={(e) => edit(row.id, { position: Number(e.target.value) || 0 })} />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <label className="flex min-h-11 items-center gap-2 font-medium">
                  <input type="checkbox" className="h-5 w-5 accent-yk-principal" checked={row.is_active} onChange={(e) => edit(row.id, { is_active: e.target.checked })} />
                  Visible sur le site
                </label>
                {!row._new && <span className="text-yk-secondaire">{row._count} produit{(row._count ?? 0) > 1 ? "s" : ""}</span>}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => deleteRow(row)}
                  disabled={busy === row.id}
                  className="min-h-11 rounded-full px-4 text-sm font-medium text-red-700 hover:bg-red-50"
                >
                  {row._new ? "Annuler" : "Supprimer"}
                </button>
                <button
                  type="button"
                  onClick={() => saveRow(row)}
                  disabled={!row._dirty || busy === row.id}
                  className="min-h-11 rounded-full bg-yk-nuit px-5 text-sm font-semibold text-white hover:bg-yk-profond disabled:opacity-40"
                >
                  {busy === row.id ? "…" : "Enregistrer"}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </>
  );
}

export function CategoriesManager({ locale }: { locale: Locale }) {
  return <AdminShell locale={locale}>{() => <Manager />}</AdminShell>;
}
