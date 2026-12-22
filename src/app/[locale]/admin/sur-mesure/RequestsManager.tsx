"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import {
  errorText,
  formatDate,
  formatPhone,
  LOCALE_LABELS,
  REQUEST_STATUS_LABELS,
  REQUEST_STATUS_STYLE,
  REQUEST_STATUSES,
  whatsappTo,
  type CustomRequest,
  type RequestStatus,
} from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import { INSPIRATION_BUCKET } from "@/lib/requests";
import { getSupabase } from "@/lib/supabase";

const card = "rounded-2xl border border-yk-bordure bg-white p-5";
const btnGhost =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-yk-bordure bg-white px-5 font-medium text-yk-nuit hover:bg-yk-doux disabled:opacity-60";

function Badge({ status }: { status: RequestStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${REQUEST_STATUS_STYLE[status]}`}>
      {REQUEST_STATUS_LABELS[status]}
    </span>
  );
}

const photosOf = (r: CustomRequest) => [...(r.photo_paths ?? []), ...(r.photo_path ? [r.photo_path] : [])];
const dateFr = (d: string) => new Date(d + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });

function replyMessage(r: CustomRequest) {
  const first = r.name.split(/\s+/)[0];
  if (r.locale === "ar") return `مرحبًا ${first}، معك ياقوت 💎 وصلنا طلبك لدبّوس حسب الطلب، شكرًا! نودّ الحديث معك عن فكرتك.`;
  if (r.locale === "en") return `Hello ${first}, this is Yekout 💎 We received your custom brooch request, thank you! We'd love to talk about your idea.`;
  return `Bonjour ${first}, c'est Yekout 💎 Nous avons bien reçu votre demande de broche sur mesure, merci ! Nous aimerions en discuter avec vous.`;
}

function Detail({ r, onChanged, onClose, notify }: { r: CustomRequest; onChanged: () => void; onClose: () => void; notify: (m: string, k?: "ok" | "error") => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  const [note, setNote] = useState(r.admin_note ?? "");
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setNote(r.admin_note ?? "");
    setConfirmDelete(false);
    const paths = photosOf(r);
    if (paths.length === 0) return setUrls([]);
    getSupabase()
      .storage.from(INSPIRATION_BUCKET)
      .createSignedUrls(paths, 3600)
      .then(({ data }) => setUrls((data ?? []).map((d) => d.signedUrl).filter(Boolean) as string[]));
  }, [r]);

  async function update(patch: Partial<CustomRequest>, message: string) {
    setBusy(true);
    const { error } = await getSupabase().from("custom_requests").update(patch).eq("id", r.id);
    setBusy(false);
    if (error) return notify(errorText(error), "error");
    notify(message);
    window.dispatchEvent(new Event("yk-orders-changed"));
    onChanged();
  }

  async function remove() {
    setBusy(true);
    const paths = photosOf(r);
    if (paths.length) await getSupabase().storage.from(INSPIRATION_BUCKET).remove(paths);
    const { error } = await getSupabase().from("custom_requests").delete().eq("id", r.id);
    setBusy(false);
    if (error) return notify(errorText(error), "error");
    notify("Demande supprimée.");
    window.dispatchEvent(new Event("yk-orders-changed"));
    onClose();
    onChanged();
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="font-titre text-3xl font-semibold">{r.name}</h2>
            <Badge status={r.status} />
          </div>
          <p className="mt-1 text-sm text-yk-secondaire">
            Reçue le {formatDate(r.created_at)} · site en {LOCALE_LABELS[r.locale]}
          </p>
        </div>
        <button onClick={onClose} className="h-11 w-11 shrink-0 rounded-full text-xl text-yk-secondaire hover:bg-yk-doux lg:hidden" aria-label="Fermer">
          ×
        </button>
      </div>

      <p className="whitespace-pre-line rounded-2xl bg-yk-ciel p-4 leading-relaxed" dir="auto">{r.description}</p>

      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
        {[
          ["Occasion", r.occasion],
          ["Pour le", r.desired_date ? dateFr(r.desired_date) : null],
          ["Budget", r.budget],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-yk-doux p-3">
            <dt className="text-xs text-yk-secondaire">{k}</dt>
            <dd className="mt-0.5 font-medium">{v || "—"}</dd>
          </div>
        ))}
      </dl>

      {urls.length > 0 && (
        <div>
          <p className="text-sm font-semibold">Photos d&apos;inspiration</p>
          <div className="mt-2 flex flex-wrap gap-3">
            {urls.map((u, i) => (
              <a key={i} href={u} target="_blank" rel="noopener noreferrer" className="block h-32 w-32 overflow-hidden rounded-2xl border border-yk-doux">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt={`Photo ${i + 1}`} className="h-full w-full object-cover transition-transform hover:scale-105" />
              </a>
            ))}
          </div>
        </div>
      )}

      <div className={card}>
        <p className="text-lg font-medium">{r.name}</p>
        <p className="text-yk-secondaire" dir="ltr">{formatPhone(r.phone)}</p>
        {r.email && (
          <a href={`mailto:${r.email}`} className="text-sm text-yk-principal underline">
            {r.email}
          </a>
        )}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:flex">
          <a href={`tel:${r.phone}`} className={btnGhost}>Appeler</a>
          <a
            href={whatsappTo(r.phone, replyMessage(r))}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#1f9d55] px-5 font-semibold text-white hover:bg-[#1a8448]"
          >
            WhatsApp
          </a>
        </div>
      </div>

      <div className={card}>
        <p className="text-sm font-semibold">État de la demande</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {REQUEST_STATUSES.map((s) => (
            <button
              key={s}
              disabled={busy || s === r.status}
              onClick={() => update({ status: s }, `Demande : ${REQUEST_STATUS_LABELS[s].toLowerCase()}.`)}
              className={`min-h-10 rounded-full border px-4 text-sm font-medium ${
                s === r.status ? "border-yk-principal bg-yk-principal text-white" : "border-yk-bordure bg-white hover:bg-yk-doux"
              }`}
            >
              {REQUEST_STATUS_LABELS[s]}
            </button>
          ))}
        </div>

        <label className="mt-5 flex flex-col gap-1.5 text-sm font-semibold">
          Note interne <span className="text-xs font-normal text-yk-secondaire">Prix proposé, matières, délai convenu…</span>
          <textarea
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="rounded-xl border border-yk-bordure bg-white p-3 font-normal outline-none focus:border-yk-principal"
          />
        </label>
        <button
          onClick={() => update({ admin_note: note.trim() || null }, "Note enregistrée.")}
          disabled={busy || note === (r.admin_note ?? "")}
          className="mt-2 min-h-11 rounded-full bg-yk-nuit px-6 font-semibold text-white disabled:opacity-40"
        >
          Enregistrer la note
        </button>
      </div>

      <div className="flex justify-end">
        {!confirmDelete ? (
          <button onClick={() => setConfirmDelete(true)} className="min-h-11 px-2 text-sm font-medium text-red-700 hover:underline">
            Supprimer la demande
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-red-50 p-3 text-sm">
            <span className="text-red-900">Supprimer la demande et ses photos ? C&apos;est définitif.</span>
            <button onClick={remove} disabled={busy} className="min-h-10 rounded-full bg-red-700 px-4 font-semibold text-white">
              Oui, supprimer
            </button>
            <button onClick={() => setConfirmDelete(false)} className="min-h-10 rounded-full px-3 font-medium text-red-900">
              Non
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Manager() {
  const [rows, setRows] = useState<CustomRequest[] | null>(null);
  const [filter, setFilter] = useState<"" | RequestStatus>("");
  const [selected, setSelected] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 3500);
  };

  const load = useCallback(async () => {
    const { data, error } = await getSupabase().from("custom_requests").select("*").order("created_at", { ascending: false }).limit(300);
    if (error) notify(errorText(error), "error");
    setRows((data as CustomRequest[]) ?? []);
  }, []);

  useEffect(() => {
    load();
    const id = new URLSearchParams(window.location.search).get("id");
    if (id) setSelected(id);
  }, [load]);

  function open(id: string | null) {
    setSelected(id);
    const url = new URL(window.location.href);
    if (id) url.searchParams.set("id", id);
    else url.searchParams.delete("id");
    window.history.replaceState(null, "", url);
    if (id && window.innerWidth < 1024) window.scrollTo({ top: 0 });
  }

  const counts = (rows ?? []).reduce<Record<string, number>>((a, r) => ({ ...a, [r.status]: (a[r.status] ?? 0) + 1 }), {});
  const list = (rows ?? []).filter((r) => !filter || r.status === filter);
  const current = rows?.find((r) => r.id === selected) ?? null;
  const chip = (active: boolean) =>
    `inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-sm font-medium ${
      active ? "border-yk-principal bg-yk-principal text-white" : "border-yk-bordure bg-white text-yk-nuit hover:bg-yk-doux"
    }`;

  return (
    <>
      <h1 className="font-titre text-4xl font-semibold">Sur mesure</h1>
      <p className="mt-1 text-sm text-yk-secondaire">Les demandes de créations personnalisées envoyées depuis le site.</p>

      <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1">
        <button onClick={() => setFilter("")} className={chip(filter === "")}>
          Toutes <span className="opacity-70">{rows?.length ?? 0}</span>
        </button>
        {REQUEST_STATUSES.map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={chip(filter === s)}>
            {REQUEST_STATUS_LABELS[s]} <span className="opacity-70">{counts[s] ?? 0}</span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className={current ? "hidden lg:block" : ""}>
          {rows === null ? (
            <div className="space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/70" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-yk-bordure bg-white/60 px-6 py-12 text-center">
              <p className="font-titre text-2xl">Aucune demande</p>
              <p className="mt-2 text-sm text-yk-secondaire">Les demandes du formulaire « Sur mesure » apparaîtront ici.</p>
            </div>
          ) : (
            <ul className="space-y-2">
              {list.map((r) => (
                <li key={r.id}>
                  <button
                    onClick={() => open(r.id)}
                    className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                      r.id === selected ? "border-yk-principal bg-yk-ciel" : "border-yk-bordure bg-white hover:bg-yk-ciel"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold">{r.name}</span>
                      <Badge status={r.status} />
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-yk-secondaire" dir="auto">{r.description}</p>
                    <p className="mt-2 text-xs text-yk-secondaire">
                      {formatDate(r.created_at)}
                      {r.occasion ? ` · ${r.occasion}` : ""}
                      {photosOf(r).length ? ` · ${photosOf(r).length} photo${photosOf(r).length > 1 ? "s" : ""}` : ""}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className={current ? "" : "hidden lg:block"}>
          {current ? (
            <div className="rounded-3xl bg-white/60 p-1 lg:p-0">
              <button onClick={() => open(null)} className="mb-2 inline-flex min-h-11 items-center text-sm font-medium text-yk-secondaire lg:hidden">
                ‹ Toutes les demandes
              </button>
              <Detail r={current} onChanged={load} onClose={() => open(null)} notify={notify} />
            </div>
          ) : (
            <div className="flex h-full min-h-60 items-center justify-center rounded-3xl border border-dashed border-yk-bordure text-sm text-yk-secondaire">
              Choisissez une demande pour la voir.
            </div>
          )}
        </div>
      </div>
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </>
  );
}

export function RequestsManager({ locale }: { locale: Locale }) {
  return <AdminShell locale={locale}>{() => <Manager />}</AdminShell>;
}
