import type { Metadata, Viewport } from "next";
import { SITE_URL } from "@/lib/seo";
import "@fontsource/cormorant-garamond/500.css";
import "@fontsource/cormorant-garamond/600.css";
import "@fontsource/cormorant-garamond/500-italic.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/amiri/400.css";
import "@fontsource/amiri/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Yekout ياقوت · Broches brodées main en cristal",
  description:
    "Broches brodées main en cristal, perles et sequins. Pièces uniques et sur commande, Sfax, Tunisie.",
  metadataBase: new URL(SITE_URL),
  icons: {
    icon: [
      { url: "/favicon.svg", type: "image/svg+xml" },
      { url: "/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: { images: [{ url: "/og-image.jpg", width: 1200, height: 630 }] },
};

export const viewport: Viewport = { themeColor: "#eef3f8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  // La langue et le sens d'écriture sont ajustés par chaque page de langue (voir HtmlAttributes).
  return (
    <html lang="fr" dir="ltr" suppressHydrationWarning>
      <body className="antialiased">{children}</body>
    </html>
  );
}
