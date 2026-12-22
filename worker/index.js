// =====================================================================
//  Yekout — petit « Worker » Cloudflare devant le site statique.
//  Il ne s'occupe que de 4 choses pour Google et les partages WhatsApp/Instagram :
//   1. /robots.txt et /sitemap.xml (plan du site, avec toutes les broches) ;
//   2. la langue <html lang dir> de chaque page (fr, en, ar) ;
//   3. le titre, la description et la photo de chaque fiche produit
//      (ce qu'on voit quand on partage le lien d'une broche) ;
//   4. le titre de chaque catégorie de la collection.
//  Le reste (pages, images, scripts) est servi tel quel. En cas de souci
//  (Supabase injoignable…), la page normale est renvoyée : le site ne casse jamais.
// =====================================================================

const LOCALES = ["fr", "en", "ar"];
const STATIC_PAGES = ["/", "/collection/", "/sur-mesure/", "/a-propos/", "/livraison/", "/faq/", "/confidentialite/"];
const PRIVATE_PAGES = ["admin", "commande", "merci", "suivi"];
const SUFFIX = { fr: "Yekout ياقوت", en: "Yekout ياقوت", ar: "ياقوت Yekout" };
const UNIQUE = { fr: "Pièce unique brodée main", en: "One-of-a-kind, hand-embroidered", ar: "قطعة فريدة مطرّزة يدويًا" };
const CAT_TITLE = {
  fr: (n) => `${n} · Broches brodées main · Yekout`,
  en: (n) => `${n} · Hand-embroidered brooches · Yekout`,
  ar: (n) => `${n} · دبابيس مطرّزة يدويًا · ياقوت`,
};
const CAT_DESC = {
  fr: (n) => `Découvrez nos broches « ${n} » brodées à la main en cristal, perles et sequins. Pièces uniques, paiement à la livraison partout en Tunisie.`,
  en: (n) => `Discover our “${n}” brooches, hand-embroidered with crystals, beads and sequins. One-of-a-kind pieces, cash on delivery across Tunisia.`,
  ar: (n) => `اكتشفي دبابيس «${n}» المطرّزة يدويًا بالكريستال والخرز والترتر. قطع فريدة والدفع عند الاستلام في كامل تونس.`,
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Domaine principal (à remplir quand yekout.tn est actif) : l'ancienne adresse y redirige.
    const canonical = (env.CANONICAL_ORIGIN || "").replace(/\/+$/, "");
    if (canonical && url.origin !== canonical && !url.hostname.endsWith("localhost")) {
      return Response.redirect(canonical + url.pathname + url.search, 301);
    }

    if (url.pathname === "/robots.txt") return robots(url);
    if (url.pathname === "/sitemap.xml") {
      try {
        return await sitemap(url, env);
      } catch {
        return new Response("Sitemap indisponible", { status: 503 });
      }
    }

    const response = await env.ASSETS.fetch(request);
    const type = response.headers.get("content-type") || "";
    const match = url.pathname.match(/^\/(fr|en|ar)\//);
    if (!match || !type.includes("text/html")) return response;
    const locale = match[1];

    let rewriter = new HTMLRewriter().on("html", {
      element(e) {
        e.setAttribute("lang", locale);
        e.setAttribute("dir", locale === "ar" ? "rtl" : "ltr");
      },
    });

    try {
      const slug = url.searchParams.get("p");
      const cat = url.searchParams.get("c");
      if (url.pathname === `/${locale}/produit/` && slug) {
        const product = await getProduct(env, slug);
        if (product) rewriter = productRewriter(rewriter, product, locale, url, env);
      } else if (url.pathname === `/${locale}/collection/` && cat) {
        const category = await getCategory(env, cat);
        if (category) rewriter = categoryRewriter(rewriter, category, locale, url);
      }
    } catch {
      /* Supabase indisponible : on garde la page telle quelle */
    }
    return rewriter.transform(response);
  },
};

// ---------------------------------------------------------------------
// Supabase (lecture publique, avec la clé publishable)
// ---------------------------------------------------------------------
async function supa(env, path) {
  const res = await fetch(`${env.SUPABASE_URL}/rest/v1/${path}`, {
    headers: { apikey: env.SUPABASE_KEY, accept: "application/json" },
    cf: { cacheTtl: 300, cacheEverything: true },
  });
  if (!res.ok) throw new Error(`Supabase ${res.status}`);
  return res.json();
}

async function getProduct(env, slug) {
  const base = "products?select=slug,name_fr,name_en,name_ar,description_fr,description_en,description_ar,price,stock,status,product_photos(storage_path,position)";
  const filter = `&slug=eq.${encodeURIComponent(slug)}&status=neq.masque&price=gt.0&limit=1`;
  let rows;
  try {
    rows = await supa(env, base + ",promo_percent,promo_price" + filter); // prix promotionnel (migration 007)
  } catch {
    rows = await supa(env, base + filter);
  }
  const p = rows[0] || null;
  if (p && p.promo_price != null) p.price = p.promo_price; // le prix affiché et partagé est le prix réduit
  return p;
}

async function getCategory(env, slug) {
  const rows = await supa(env, `categories?select=slug,name_fr,name_en,name_ar&is_active=eq.true&slug=eq.${encodeURIComponent(slug)}&limit=1`);
  return rows[0] || null;
}

const pick = (row, field, locale) => (row[`${field}_${locale}`] || "").trim() || row[`${field}_fr`] || "";
const photoUrl = (env, path) => `${env.SUPABASE_URL}/storage/v1/object/public/products/${path.split("/").map(encodeURIComponent).join("/")}`;
const clip = (s, n) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
const escapeXml = (s) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]);

// ---------------------------------------------------------------------
// Fiche produit : titre, description, photo de partage, données Google
// ---------------------------------------------------------------------
function productRewriter(rw, p, locale, url, env) {
  const name = pick(p, "name", locale);
  const title = `${name} · ${SUFFIX[locale]}`;
  const price = Number(p.price);
  const priceText = new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 3 }).format(price) + (locale === "ar" ? " د.ت" : locale === "en" ? " TND" : " DT");
  const promoText = p.promo_percent ? `-${p.promo_percent}% · ` : "";
  const description = clip(`${promoText}${priceText} · ${UNIQUE[locale]}. ${pick(p, "description", locale)}`.trim(), 200);
  const photos = [...(p.product_photos || [])].sort((a, b) => a.position - b.position).map((x) => photoUrl(env, x.storage_path));
  const pageUrl = `${url.origin}/${locale}/produit/?p=${encodeURIComponent(p.slug)}`;
  const available = p.status === "disponible" && p.stock > 0;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    description: pick(p, "description", locale) || name,
    sku: p.slug,
    image: photos,
    brand: { "@type": "Brand", name: "Yekout" },
    offers: {
      "@type": "Offer",
      url: pageUrl,
      priceCurrency: "TND",
      price: price.toFixed(3),
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      seller: { "@type": "Organization", name: "Yekout" },
    },
  };

  rw = setMeta(rw, title, description, pageUrl);
  rw = rw
    .on('meta[property="og:type"]', { element: (e) => e.setAttribute("content", "product") })
    .on('link[rel="alternate"][hreflang]', {
      element(e) {
        const lang = e.getAttribute("hreflang");
        const l = LOCALES.includes(lang) ? lang : "fr";
        e.setAttribute("href", `${url.origin}/${l}/produit/?p=${encodeURIComponent(p.slug)}`);
      },
    })
    .on("head", {
      element(e) {
        e.append(`<meta property="product:price:amount" content="${price.toFixed(3)}">`, { html: true });
        e.append(`<meta property="product:price:currency" content="TND">`, { html: true });
        e.append(`<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>`, { html: true });
      },
    });
  if (photos.length) {
    rw = rw
      .on('meta[property="og:image"]', { element: (e) => e.setAttribute("content", photos[0]) })
      .on('meta[name="twitter:image"]', { element: (e) => e.setAttribute("content", photos[0]) })
      .on('meta[property="og:image:width"], meta[property="og:image:height"]', { element: (e) => e.remove() })
      .on('meta[property="og:image:alt"]', { element: (e) => e.setAttribute("content", name) });
  }
  return rw;
}

function categoryRewriter(rw, c, locale, url) {
  const name = pick(c, "name", locale);
  const pageUrl = `${url.origin}/${locale}/collection/?c=${encodeURIComponent(c.slug)}`;
  rw = setMeta(rw, CAT_TITLE[locale](name), CAT_DESC[locale](name), pageUrl);
  return rw.on('link[rel="alternate"][hreflang]', {
    element(e) {
      const lang = e.getAttribute("hreflang");
      const l = LOCALES.includes(lang) ? lang : "fr";
      e.setAttribute("href", `${url.origin}/${l}/collection/?c=${encodeURIComponent(c.slug)}`);
    },
  });
}

function setMeta(rw, title, description, pageUrl) {
  const content = (value) => ({ element: (e) => e.setAttribute("content", value) });
  return rw
    .on("title", { element: (e) => e.setInnerContent(title) })
    .on('meta[name="description"]', content(description))
    .on('meta[property="og:title"]', content(title))
    .on('meta[property="og:description"]', content(description))
    .on('meta[property="og:url"]', content(pageUrl))
    .on('meta[name="twitter:title"]', content(title))
    .on('meta[name="twitter:description"]', content(description))
    .on('link[rel="canonical"]', { element: (e) => e.setAttribute("href", pageUrl) });
}

// ---------------------------------------------------------------------
// robots.txt et sitemap.xml
// ---------------------------------------------------------------------
function robots(url) {
  const lines = ["User-agent: *", "Allow: /"];
  for (const l of LOCALES) for (const p of PRIVATE_PAGES) lines.push(`Disallow: /${l}/${p}/`);
  lines.push("", `Sitemap: ${url.origin}/sitemap.xml`, "");
  return new Response(lines.join("\n"), { headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "public, max-age=3600" } });
}

async function sitemap(url, env) {
  const [products, categories] = await Promise.all([
    supa(env, "products?select=slug,updated_at&status=neq.masque&price=gt.0&order=position"),
    supa(env, "categories?select=slug&is_active=eq.true&order=position"),
  ]);
  const o = url.origin;
  const entry = (pathFor, lastmod) =>
    LOCALES.map((l) => {
      const alts = LOCALES.map((a) => `<xhtml:link rel="alternate" hreflang="${a}" href="${escapeXml(o + pathFor(a))}"/>`).join("");
      const def = `<xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(o + pathFor("fr"))}"/>`;
      return `<url><loc>${escapeXml(o + pathFor(l))}</loc>${lastmod ? `<lastmod>${lastmod.slice(0, 10)}</lastmod>` : ""}${alts}${def}</url>`;
    }).join("\n");

  const urls = [
    ...STATIC_PAGES.map((p) => entry((l) => `/${l}${p}`)),
    ...categories.map((c) => entry((l) => `/${l}/collection/?c=${encodeURIComponent(c.slug)}`)),
    ...products.map((p) => entry((l) => `/${l}/produit/?p=${encodeURIComponent(p.slug)}`, p.updated_at)),
  ];
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
