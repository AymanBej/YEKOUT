import type { NextConfig } from "next";

// Le site est exporté en fichiers statiques (dossier `out/`) pour Cloudflare Pages.
// Toutes les données (produits, commandes) viennent de Supabase côté navigateur.
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
