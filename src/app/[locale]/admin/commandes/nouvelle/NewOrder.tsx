"use client";

import { useEffect, useMemo, useState } from "react";
import { AdminShell, Toast } from "@/components/admin/AdminShell";
import {
  formatPrice,
  normalizePhone,
  orderErrorText,
  photoUrl,
  SOURCE_LABELS,
  type OrderSource,
  type Product,
} from "@/lib/admin";
import type { Locale } from "@/lib/i18n";
import type { ShippingRate } from "@/lib/shop";
import { getSupabase } from "@/lib/supabase";

type Line = { product: Product; quantity: number };
const SOURCES: OrderSource[] = ["instagram", "whatsapp", "telephone", "autre"];

const input =
  "min-h-12 w-full rounded-xl border border-yk-bordure bg-white px-3 font-normal outline-none focus:border-yk-principal";
const label = "flex flex-col gap-1.5 text-sm font-semibold";
const card = "rounded-2xl border border-yk-bordure bg-white p-5";

function Form({ locale }: { locale: Locale }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [rates, setRates] = useState<ShippingRate[]>([]);
  const [defaultFee, setDefaultFee] = useState(7);
  const [search, setSearch] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [source, setSource] = useState<OrderSource>("instagram");
  const [f, setF] = useState({ name: "", phone: "", governorate: "", city: "", address: "", note: "", adminNote: "" });
  const [confirmed, setConfirmed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<{ message: string; kind: "ok" | "error" } | null>(null);

  const notify = (message: string, kind: "ok" | "error" = "ok") => {
    setToast({ message, kind });
    window.setTimeout(() => setToast(null), 4000);
  };

  useEffect(() => {
    const sb = getSupabase();
    Promise.all([
      sb.from("products").select("*, product_photos(id, product_id, storage_path, position)").gt("stock", 0).neq("status", "epuise").order("position"),
      sb.from("shipping_rates").select("*").eq("is_active", true).order("position"),
      sb.from("settings").select("default_shipping_fee").eq("id", 1).maybeSingle(),
    ]).then(([p, r, s]) => {
      setProducts((p.data as Product[]) ?? []);
      setRates((r.data as ShippingRate[]) ?? []);
      if (s.data) setDefaultFee(Number(s.data.default_shipping_fee));
    });
  }, []);

  const found = useMemo(() => {
    const q = search.trim().toLowerCase();
    const inCart = new Set(lines.map((l) => l.product.id));
    return products
      .filter((p) => !inCart.has(p.id))
      .filter((p) => !q || [p.name_fr, p.name_ar, p.name_en].some((n) => n?.toLowerCase().includes(q)))
      .slice(0, 8);
  }, [products, search, lines]);

  const subtotal = lines.reduce((a, l) => a + Number(l.product.price) * l.quantity, 0);
  const rate = rates.find((r) => r.governorate === f.governorate);
  const shipping = rate ? Number(rate.price) : defaultFee;
  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));

  function add(p: Product) {
    setLines((ls) => [...ls, { product: p, quantity: 1 }]);
    setSearch("");
  }
  function qty(id: string, q: number) {
    setLines((ls) => ls.map((l) => (l.product.id === id ? { ...l, quantity: Math.max(1, Math.min(q, l.product.stock)) } : l)));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const phone = normalizePhone(f.phone);
    if (lines.length === 0) return notify("Ajoutez au moins un produit.", "error");
    if (f.name.trim().length < 2) return notify("Indiquez le nom de la cliente.", "error");
    if (phone.length < 8 || phone.length > 15) return notify("Téléphone invalide : 8 à 15 chiffres.", "error");
    if (f.address.trim().length < 5) return notify("Indiquez l'adresse de livraison.", "error");

    setBusy(true);
    const sb = getSupabase();
    const { data, error } = await sb.rpc("create_order", {
      p_order: {
        source,
        customer_name: f.name.trim(),
        customer_phone: phone,
        governorate: f.governorate,
        city: f.city.trim(),
        address: f.address.trim(),
        note: f.note.trim(),
        locale: "fr",
        items: lines.map((l) => ({ product_id: l.product.id, quantity: l.quantity })),
      },
    });
    if (error) {
      setBusy(false);
      return notify(orderErrorText(error), "error");
    }
    const number = (data as { number: string }).number;
    const { data: row } = await sb.from("orders").select("id").eq("number", number).single();
    if (row && (confirmed || f.adminNote.trim())) {
      await sb
        .from("orders")
        .update({ ...(confirmed ? { status: "confirmee" } : {}), admin_note: f.adminNote.trim() || null })
        .eq("id", row.id);
    }
    window.dispatchEvent(new Event("yk-orders-changed"));
    window.location.href = row ? `/${locale}/admin/commandes/fiche/?id=${row.id}` : `/${locale}/admin/commandes/`;
  }

  return (
    <form onSubmit={submit} className="pb-28">
      <a href={`/${locale}/admin/commandes/`} className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-yk-secondaire hover:text-yk-nuit">
        ‹ Commandes
      </a>
      <h1 className="font-titre text-4xl font-semibold">Nouvelle commande</h1>
      <p className="mt-1 text-sm text-yk-secondaire">
        Pour une vente reçue sur Instagram, WhatsApp ou par téléphone. Le stock est mis à jour automatiquement.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="flex min-w-0 flex-col gap-6">
          <fieldset className={card}>
            <legend className="sr-only">Provenance</legend>
            <p className="text-lg font-semibold">Reçue par</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SOURCES.map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setSource(s)}
                  aria-pressed={source === s}
                  className={`min-h-11 rounded-full border px-5 text-sm font-medium ${
                    source === s ? "border-yk-principal bg-yk-principal text-white" : "border-yk-bordure bg-white hover:bg-yk-doux"
                  }`}
                >
                  {SOURCE_LABELS[s]}
                </button>
              ))}
            </div>
          </fieldset>

          <section className={card} aria-labelledby="produits">
            <h2 id="produits" className="text-lg font-semibold">Produits</h2>
            {lines.length > 0 && (
              <ul className="mt-3 divide-y divide-yk-doux">
                {lines.map(({ product: p, quantity }) => (
                  <li key={p.id} className="flex items-center gap-3 py-3">
                    <Thumb p={p} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{p.name_fr}</p>
                      <p className="text-sm text-yk-secondaire">
                        {formatPrice(p.price)} · {p.stock} en stock
                        {p.status === "masque" ? " · masqué" : ""}
                      </p>
                      {Number(p.price) <= 0 && <p className="text-xs font-semibold text-amber-800">Prix à 0 DT : complétez le prix du produit.</p>}
                    </div>
                    <div className="flex items-center rounded-full border border-yk-bordure">
                      <button type="button" onClick={() => qty(p.id, quantity - 1)} className="h-10 w-10 text-lg" aria-label="Moins">−</button>
                      <span className="w-6 text-center font-semibold">{quantity}</span>
                      <button type="button" onClick={() => qty(p.id, quantity + 1)} disabled={quantity >= p.stock} className="h-10 w-10 text-lg disabled:opacity-30" aria-label="Plus">+</button>
                    </div>
                    <button type="button" onClick={() => setLines((ls) => ls.filter((l) => l.product.id !== p.id))} className="h-10 w-10 rounded-full text-yk-secondaire hover:bg-red-50 hover:text-red-700" aria-label={`Retirer ${p.name_fr}`}>
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <label className="mt-3 block">
              <span className="sr-only">Chercher un produit</span>
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Chercher un produit à ajouter…" className={input} />
            </label>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {found.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => add(p)} className="flex w-full items-center gap-3 rounded-xl border border-yk-doux p-2 text-left hover:border-yk-principal hover:bg-yk-ciel">
                    <Thumb p={p} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{p.name_fr}</span>
                      <span className="block text-xs text-yk-secondaire">
                        {formatPrice(p.price)} · stock {p.stock}
                      </span>
                    </span>
                    <span className="me-2 text-xl text-yk-principal">+</span>
                  </button>
                </li>
              ))}
            </ul>
            {products.length > 0 && found.length === 0 && search && <p className="mt-2 text-sm text-yk-secondaire">Aucun produit disponible ne correspond.</p>}
          </section>

          <section className={card} aria-labelledby="cliente">
            <h2 id="cliente" className="text-lg font-semibold">Cliente</h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <label className={label}>
                <span>Nom *</span>
                <input className={input} value={f.name} onChange={(e) => set("name", e.target.value)} autoComplete="off" />
              </label>
              <label className={label}>
                <span>Téléphone *</span>
                <input className={input} inputMode="tel" dir="ltr" value={f.phone} onChange={(e) => set("phone", e.target.value)} placeholder="22 333 444" autoComplete="off" />
              </label>
              <label className={label}>
                <span>Gouvernorat</span>
                <select className={input} value={f.governorate} onChange={(e) => set("governorate", e.target.value)}>
                  <option value="">Non précisé</option>
                  {rates.map((r) => (
                    <option key={r.governorate} value={r.governorate}>
                      {r.name_fr}
                    </option>
                  ))}
                </select>
              </label>
              <label className={label}>
                <span>Ville / délégation</span>
                <input className={input} value={f.city} onChange={(e) => set("city", e.target.value)} />
              </label>
              <label className={`${label} sm:col-span-2`}>
                <span>Adresse *</span>
                <textarea rows={2} className={`${input} py-3`} value={f.address} onChange={(e) => set("address", e.target.value)} />
              </label>
              <label className={`${label} sm:col-span-2`}>
                <span>Message de la cliente</span>
                <textarea rows={2} className={`${input} py-3`} value={f.note} onChange={(e) => set("note", e.target.value)} />
              </label>
            </div>
          </section>
        </div>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          <div className={card}>
            <h2 className="text-lg font-semibold">Récapitulatif</h2>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-yk-secondaire">Sous-total</dt><dd>{formatPrice(subtotal)}</dd></div>
              <div className="flex justify-between"><dt className="text-yk-secondaire">Livraison{rate ? ` (${rate.name_fr})` : ""}</dt><dd>{formatPrice(shipping)}</dd></div>
              <div className="flex justify-between border-t border-yk-doux pt-2 text-lg font-semibold"><dt>Total</dt><dd className="text-yk-principal">{formatPrice(subtotal + shipping)}</dd></div>
            </dl>
            <label className="mt-4 flex items-start gap-3 text-sm">
              <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} className="mt-0.5 h-5 w-5 accent-yk-principal" />
              <span>Déjà confirmée avec la cliente</span>
            </label>
            <label className="mt-4 flex flex-col gap-1.5 text-sm font-semibold">
              <span>Note interne</span>
              <textarea rows={2} className={`${input} py-2`} value={f.adminNote} onChange={(e) => set("adminNote", e.target.value)} />
            </label>
          </div>
        </aside>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-yk-bordure bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
          <p className="text-sm text-yk-secondaire">
            {lines.length} produit{lines.length > 1 ? "s" : ""} · <span className="font-semibold text-yk-nuit">{formatPrice(subtotal + shipping)}</span>
          </p>
          <button type="submit" disabled={busy} className="min-h-12 rounded-full bg-yk-principal px-8 font-semibold text-white hover:bg-yk-profond disabled:opacity-60">
            {busy ? "Enregistrement…" : "Enregistrer la commande"}
          </button>
        </div>
      </div>
      <Toast message={toast?.message ?? null} kind={toast?.kind} />
    </form>
  );
}

function Thumb({ p }: { p: Product }) {
  const photo = [...(p.product_photos ?? [])].sort((a, b) => a.position - b.position)[0];
  return photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={photoUrl(photo.storage_path)} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
  ) : (
    <span className="h-12 w-12 shrink-0 rounded-lg bg-yk-doux" />
  );
}

export function NewOrder({ locale }: { locale: Locale }) {
  return <AdminShell locale={locale}>{() => <Form locale={locale} />}</AdminShell>;
}
