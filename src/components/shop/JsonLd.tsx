import type { Locale } from "@/lib/i18n";
import { getInfoText } from "@/lib/infoText";
import { OG_IMAGE, SITE_NAME, SITE_URL } from "@/lib/seo";

// Données structurées pour Google (schema.org), écrites dans la page HTML.
function Script({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function FaqJsonLd({ locale }: { locale: Locale }) {
  const qa = getInfoText(locale).pages.faq.blocks.flatMap((b) => b.qa ?? []);
  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "FAQPage",
        inLanguage: locale,
        mainEntity: qa.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
      }}
    />
  );
}

export function StoreJsonLd({ locale }: { locale: Locale }) {
  return (
    <Script
      data={{
        "@context": "https://schema.org",
        "@type": "Store",
        name: SITE_NAME,
        alternateName: ["Yekout", "ياقوت"],
        url: `${SITE_URL}/${locale}/`,
        logo: `${SITE_URL}/icon-512.png`,
        image: `${SITE_URL}${OG_IMAGE}`,
        description:
          locale === "ar"
            ? "دبابيس مطرّزة يدويًا بالكريستال والخرز والترتر، صفاقس، تونس."
            : locale === "en"
              ? "Hand-embroidered crystal, bead and sequin brooches, Sfax, Tunisia."
              : "Broches brodées main en cristal, perles et sequins, Sfax, Tunisie.",
        address: { "@type": "PostalAddress", addressLocality: "Sfax", addressCountry: "TN" },
        areaServed: "TN",
        currenciesAccepted: "TND",
        paymentAccepted: "Cash",
        sameAs: ["https://www.instagram.com/creation.mimi.2/"],
      }}
    />
  );
}
