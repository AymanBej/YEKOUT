import type { Metadata } from "next";
import { RootRedirect } from "@/components/RootRedirect";
import { buildMetadata } from "@/lib/seo";

// "/" redirige vers /fr/, /en/ ou /ar/ ; pour Google, on indique les 3 versions.
const base = buildMetadata(
  "fr",
  "/",
  "Yekout ياقوت · Broches brodées main en cristal, Sfax",
  "Broches brodées à la main en cristal, perles et sequins. Pièces uniques, paiement à la livraison partout en Tunisie.",
);

export const metadata: Metadata = {
  ...base,
  alternates: { languages: base.alternates?.languages },
  robots: { index: false, follow: true },
};

export default function Page() {
  return <RootRedirect />;
}
