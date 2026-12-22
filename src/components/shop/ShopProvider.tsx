"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fetchSettings, maxQuantity, type PublicSettings, type ShopProduct } from "@/lib/shop";
import { isSupabaseConfigured } from "@/lib/supabase";

// ---------------------------------------------------------------------
// Panier (mémorisé dans le navigateur) + réglages publics de la boutique
// ---------------------------------------------------------------------

export type CartLine = {
  productId: string;
  slug: string;
  name_fr: string;
  name_en: string | null;
  name_ar: string | null;
  price: number;
  photo: string | null;
  is_unique: boolean;
  stock: number;
  quantity: number;
  /** Prix normal quand la broche est en promotion (sinon absent) : prix barré + code promo non cumulable. */
  regular?: number | null;
};

type ShopContext = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  /** Part du panier sans promotion : seule base des codes promo. */
  eligibleSubtotal: number;
  add: (p: ShopProduct, quantity?: number) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
  replaceLines: (lines: CartLine[]) => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  settings: PublicSettings | null;
  justAdded: number; // change à chaque ajout (petite animation du panier)
};

/** Prix normal d'une broche en promotion (null si pas de promotion en cours). */
export const regularOf = (p: ShopProduct): number | null => (p.promo_percent !== null ? p.compare_at_price : null);

const Ctx = createContext<ShopContext | null>(null);
const STORAGE_KEY = "yk-cart-v1";

export function ShopProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [settings, setSettings] = useState<PublicSettings | null>(null);
  const [justAdded, setJustAdded] = useState(0);

  // Lecture du panier mémorisé
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setLines(JSON.parse(raw) as CartLine[]);
    } catch {
      /* stockage indisponible : panier vide */
    }
    setLoaded(true);
  }, []);

  // Sauvegarde à chaque modification
  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* stockage indisponible : sans conséquence */
    }
  }, [lines, loaded]);

  useEffect(() => {
    if (isSupabaseConfigured) fetchSettings().then(setSettings).catch(() => {});
  }, []);

  const add = useCallback((p: ShopProduct, quantity = 1) => {
    setLines((current) => {
      const max = maxQuantity(p);
      const existing = current.find((l) => l.productId === p.id);
      if (existing) {
        return current.map((l) =>
          l.productId === p.id ? { ...l, quantity: Math.min(max, l.quantity + quantity), price: p.price, regular: regularOf(p), stock: p.stock } : l,
        );
      }
      return [
        ...current,
        {
          productId: p.id,
          slug: p.slug,
          name_fr: p.name_fr,
          name_en: p.name_en,
          name_ar: p.name_ar,
          price: p.price,
          regular: regularOf(p),
          photo: p.photos[0] ?? null,
          is_unique: p.is_unique,
          stock: p.stock,
          quantity: Math.min(max, quantity),
        },
      ];
    });
    setJustAdded((n) => n + 1);
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setLines((current) =>
      current
        .map((l) => (l.productId === productId ? { ...l, quantity: Math.max(0, Math.min(maxQuantity(l), quantity)) } : l))
        .filter((l) => l.quantity > 0),
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setLines((current) => current.filter((l) => l.productId !== productId));
  }, []);

  const value = useMemo<ShopContext>(
    () => ({
      lines,
      count: lines.reduce((n, l) => n + l.quantity, 0),
      subtotal: lines.reduce((n, l) => n + l.price * l.quantity, 0),
      eligibleSubtotal: lines.reduce((n, l) => n + (l.regular ? 0 : l.price * l.quantity), 0),
      add,
      setQuantity,
      remove,
      clear: () => setLines([]),
      replaceLines: setLines,
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      settings,
      justAdded,
    }),
    [lines, add, setQuantity, remove, drawerOpen, settings, justAdded],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useShop(): ShopContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useShop doit être utilisé dans ShopProvider");
  return ctx;
}
