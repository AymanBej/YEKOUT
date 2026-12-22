import type { Metadata } from "next";

// L'espace admin ne doit jamais apparaître dans Google.
export const metadata: Metadata = {
  title: { absolute: "Espace admin · Yekout" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
