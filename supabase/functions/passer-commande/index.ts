// =====================================================================
//  Yekout — fonction « passer-commande » (Supabase Edge Function)
//
//  1. Vérifie la protection anti-robots Cloudflare Turnstile
//     (seulement si le secret TURNSTILE_SECRET est enregistré).
//  2. Enregistre la commande avec la fonction SQL create_order
//     (prix, stock et livraison sont recalculés par la base).
//  3. Envoie l'alerte « nouvelle commande » par email avec Resend
//     à toutes les adresses de Paramètres → Emails d'alerte
//     (seulement si le secret RESEND_API_KEY est enregistré).
//
//  Secrets à ajouter dans Supabase → Edge Functions → Secrets :
//    RESEND_API_KEY    clé API Resend               (obligatoire pour les emails)
//    TURNSTILE_SECRET  clé secrète Turnstile        (obligatoire pour l'anti-robots)
//    SITE_URL          ex. https://yekout.aymanbejaoui0.workers.dev  (facultatif)
//    ALERT_FROM        ex. Yekout <commandes@yekout.tn>              (facultatif)
//
//  Une alerte qui échoue n'annule JAMAIS la commande.
// =====================================================================
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const money = (n: unknown) =>
  `${new Intl.NumberFormat("fr-TN", { maximumFractionDigits: 3 }).format(Number(n ?? 0))} DT`;

async function verifyTurnstile(token: string, ip: string | null): Promise<boolean> {
  const secret = Deno.env.get("TURNSTILE_SECRET");
  if (!secret) return true; // anti-robots pas encore configuré
  if (!token) return false;
  const form = new FormData();
  form.append("secret", secret);
  form.append("response", token);
  if (ip) form.append("remoteip", ip);
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    const out = await res.json();
    return out.success === true;
  } catch {
    return false;
  }
}

type Order = {
  id: string; number: string; customer_name: string; customer_phone: string; governorate: string | null;
  city: string | null; address: string; note: string | null; locale: string; subtotal: number;
  shipping_fee: number; discount: number; total: number; promo_code: string | null; created_at: string;
  order_items: { product_name: string; quantity: number; unit_price: number; line_total: number }[];
  shipping_rates: { name_fr: string } | null;
};

function alertHtml(o: Order, site: string) {
  const phone = o.customer_phone;
  const shown = phone.length === 8 ? phone.replace(/(\d{2})(\d{3})(\d{3})/, "$1 $2 $3") : phone;
  const wa = `https://wa.me/${phone.length === 8 ? "216" + phone : phone}`;
  const rows = o.order_items.map((i) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #d6e1ec">${esc(i.product_name)}</td>
      <td style="padding:10px 0;border-bottom:1px solid #d6e1ec;text-align:center">× ${i.quantity}</td>
      <td style="padding:10px 0;border-bottom:1px solid #d6e1ec;text-align:right">${money(i.line_total)}</td>
    </tr>`).join("");
  const line = (label: string, value: string, bold = false) => `
    <tr><td style="padding:4px 0;color:#5d728a">${label}</td>
    <td style="padding:4px 0;text-align:right;${bold ? "font-weight:700;font-size:18px;color:#2c4058" : ""}">${value}</td></tr>`;
  const lang = { fr: "Français", en: "English", ar: "العربية" }[o.locale] ?? o.locale;
  return `<!doctype html><html><body style="margin:0;background:#eef3f8;font-family:Arial,Helvetica,sans-serif;color:#2c4058">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px">
    <p style="margin:0 0 16px;font-family:Georgia,serif;font-size:22px;letter-spacing:4px;color:#4a6a8c;text-align:center">YEKOUT</p>
    <div style="background:#fff;border-radius:16px;padding:24px;border:1px solid #d6e1ec">
      <p style="margin:0;color:#5d728a;font-size:13px;text-transform:uppercase;letter-spacing:1px">Nouvelle commande</p>
      <h1 style="margin:4px 0 4px;font-size:26px">${esc(o.number)} · ${money(o.total)}</h1>
      <p style="margin:0 0 20px;color:#5d728a;font-size:14px">Paiement à la livraison · langue du site : ${esc(lang)}</p>

      <h2 style="font-size:15px;margin:0 0 8px">Cliente</h2>
      <p style="margin:0 0 4px;font-size:16px"><b>${esc(o.customer_name)}</b></p>
      <p style="margin:0 0 4px"><a href="tel:${esc(phone)}" style="color:#4a6a8c">${esc(shown)}</a></p>
      <p style="margin:0 0 4px">${esc(o.address)}${o.city ? ", " + esc(o.city) : ""}${o.shipping_rates ? " — " + esc(o.shipping_rates.name_fr) : ""}</p>
      ${o.note ? `<p style="margin:8px 0 0;padding:10px 12px;background:#eef3f8;border-radius:10px"><i>« ${esc(o.note)} »</i></p>` : ""}
      <p style="margin:14px 0 0">
        <a href="tel:${esc(phone)}" style="display:inline-block;padding:10px 16px;border-radius:999px;background:#4a6a8c;color:#fff;text-decoration:none;font-weight:700;margin-right:6px">Appeler</a>
        <a href="${wa}" style="display:inline-block;padding:10px 16px;border-radius:999px;background:#25D366;color:#fff;text-decoration:none;font-weight:700">WhatsApp</a>
      </p>

      <h2 style="font-size:15px;margin:24px 0 4px">Articles</h2>
      <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}</table>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-top:10px">
        ${line("Sous-total", money(o.subtotal))}
        ${Number(o.discount) > 0 ? line(`Remise${o.promo_code ? " (" + esc(o.promo_code) + ")" : ""}`, "− " + money(o.discount)) : ""}
        ${line("Livraison", money(o.shipping_fee))}
        ${line("Total à encaisser", money(o.total), true)}
      </table>

      <p style="margin:24px 0 0;text-align:center">
        <a href="${esc(site)}/fr/admin/commandes/fiche/?id=${esc(o.id)}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#2c4058;color:#fff;text-decoration:none;font-weight:700">Ouvrir la commande</a>
      </p>
    </div>
    <p style="text-align:center;color:#8aa6c2;font-size:12px;margin-top:16px">Alerte automatique du site Yekout</p>
  </div></body></html>`;
}

async function sendAlerts(admin: SupabaseClient, number: string) {
  const key = Deno.env.get("RESEND_API_KEY");
  if (!key) return;
  const [{ data: order }, { data: settings }] = await Promise.all([
    admin.from("orders")
      .select("*, order_items(product_name, quantity, unit_price, line_total), shipping_rates(name_fr)")
      .eq("number", number).single(),
    admin.from("settings").select("alert_emails").eq("id", 1).single(),
  ]);
  const to: string[] = (settings?.alert_emails ?? []).filter((e: string) => /.+@.+\..+/.test(e));
  if (!order || to.length === 0) return;

  const site = (Deno.env.get("SITE_URL") || "https://yekout.aymanbejaoui0.workers.dev").replace(/\/+$/, "");
  const from = Deno.env.get("ALERT_FROM") || "Yekout <onboarding@resend.dev>";
  const html = alertHtml(order as Order, site);
  const subject = `🛍️ Nouvelle commande ${order.number} — ${money(order.total)} — ${order.customer_name}`;

  // Un envoi par adresse : si l'une est refusée, les autres partent quand même.
  await Promise.all(to.map(async (address) => {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [address], subject, html }),
      });
      if (!res.ok) console.error("Resend", address, res.status, await res.text());
    } catch (e) {
      console.error("Resend", address, e);
    }
  }));
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "METHOD" }, 405);

  let body: { order?: Record<string, unknown>; turnstileToken?: string };
  try {
    body = await req.json();
  } catch {
    return json({ error: "BAD_REQUEST" }, 400);
  }
  if (!body?.order || typeof body.order !== "object") return json({ error: "BAD_REQUEST" }, 400);

  const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || null;
  if (!(await verifyTurnstile(String(body.turnstileToken ?? ""), ip))) {
    return json({ error: "CAPTCHA" }, 403);
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // La source est toujours « site » ici : seules les commandes ajoutées par l'admin peuvent en changer.
  const order = { ...body.order };
  delete order.source;

  const { data, error } = await admin.rpc("create_order", { p_order: order });
  if (error) return json({ error: error.message }, 400);

  try {
    await sendAlerts(admin, (data as { number: string }).number);
  } catch (e) {
    console.error("Alerte", e);
  }
  return json(data);
});
