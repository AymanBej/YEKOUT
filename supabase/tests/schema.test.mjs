// Test automatique du schéma : une base PostgreSQL en mémoire simule Supabase.
// Lancer avec :  npm run test:db
import { PGlite } from "@electric-sql/pglite";
import { readFileSync, readdirSync } from "fs";

const db = new PGlite();
const q = async (sql, params) => (await db.query(sql, params)).rows;
const ok = (cond, msg) => { console.log((cond ? "PASS " : "FAIL ") + msg); if (!cond) process.exitCode = 1; };
const expectErr = async (fn, re, msg) => {
  try { await fn(); ok(false, msg + " (aucune erreur)"); }
  catch (e) { ok(re.test(e.message), msg + " → " + e.message); }
};

// --- Stubs Supabase (auth, storage, rôles) ---
await db.exec(`
  create role anon nologin; create role authenticated nologin;
  create schema auth; create schema storage;
  create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;
`);

try { await db.exec(readFileSync(new URL("../schema.sql", import.meta.url), "utf8")); } catch (e) { console.log("ERREUR SCHEMA:", e.message, e.where || ""); process.exit(1); }
console.log("Schéma chargé sans erreur.");
// Les migrations doivent pouvoir être rejouées sans erreur sur une base à jour
for (const f of readdirSync(new URL("../migrations/", import.meta.url)).sort()) {
  await db.exec(readFileSync(new URL("../migrations/" + f, import.meta.url), "utf8"));
  console.log("Migration rejouée sans erreur : " + f);
}

await db.exec(`
  grant select, insert, update, delete on all tables in schema public to anon, authenticated;
  grant usage on all sequences in schema public to anon, authenticated;
  grant select, insert on storage.objects to anon, authenticated;
`);

const ADMIN = "11111111-1111-1111-1111-111111111111";
const OTHER = "22222222-2222-2222-2222-222222222222";
await db.exec(`insert into auth.users values ('${ADMIN}','admin@yk.tn'),('${OTHER}','autre@yk.tn');
  insert into public.admins (user_id) select id from auth.users where email='admin@yk.tn';`);

const as = async (role, sub, fn) => {
  await db.exec(`set role ${role}; select set_config('request.jwt.sub', '${sub ?? ""}', false);`);
  try { return await fn(); } finally { await db.exec(`reset role; select set_config('request.jwt.sub','',false);`); }
};

// Produits de test (en admin)
const prods = await as("authenticated", ADMIN, async () => {
  const cat = (await q(`select id from categories where slug='oiseaux'`))[0].id;
  await q(`insert into products (slug, category_id, name_fr, price, stock, is_unique) values
     ('perroquet', $1, 'Broche perroquet', 85, 1, true),
     ('grenade',   $1, 'Broche grenade',   60, 3, false),
     ('cachee',    $1, 'Broche cachée',    50, 2, false),
     ('gratuit',   $1, 'Broche sans prix',  0, 1, true)`, [cat]);
  await q(`update products set status='masque' where slug='cachee'`);
  await q(`insert into promo_codes (code, type, value, min_order) values ('AID10','pourcentage',10,50)`);
  await q(`update settings set alert_email='alerte@yk.tn', free_shipping_threshold=200 where id=1`);
  return Object.fromEntries((await q(`select slug, id from products`)).map(r => [r.slug, r.id]));
});
ok(Object.keys(prods).length === 4, "l'admin peut créer des produits");

// --- Visiteur ---
await as("anon", null, async () => {
  const visible = await q(`select slug from products order by slug`);
  ok(visible.map(r => r.slug).join(",") === "gratuit,grenade,perroquet", "visiteur : voit les produits visibles, pas les masqués");
  await expectErr(() => q(`update products set price=1 where slug='grenade'`).then(async () => {
    const p = await q(`select price from products where slug='grenade'`);
    if (Number(p[0].price) === 1) throw new Error("prix modifié !"); else throw new Error("0 ligne modifiée (RLS)");
  }), /0 ligne/, "visiteur : ne peut pas modifier un prix");
  ok((await q(`select * from orders`)).length === 0, "visiteur : ne voit aucune commande");
  ok((await q(`select * from settings`)).length === 0, "visiteur : ne voit pas les paramètres privés");
  const pub = (await q(`select get_public_settings() s`))[0].s;
  ok(!("alert_email" in pub) && Number(pub.freeShippingThreshold) === 200, "visiteur : paramètres publics sans l'email");
  const pr = (await q(`select validate_promo('aid10', 100) r`))[0].r;
  ok(pr.valid === true && Number(pr.discount) === 10, "code promo AID10 : 10 % de 100 = 10");
  ok((await q(`select is_admin() a`))[0].a === false, "visiteur : is_admin() = false");
  await expectErr(() => q(`select admin_dashboard_stats()`), /FORBIDDEN/, "visiteur : stats admin refusées");

  // Commande : le navigateur tente d'envoyer un faux prix → ignoré
  const r = (await q(`select create_order($1::jsonb) r`, [JSON.stringify({
    customer_name: "Sarra Ben Ali", customer_phone: "+216 22 333 444", governorate: "sfax",
    address: "Route de Tunis km 5", locale: "ar", promo_code: "aid10",
    items: [{ product_id: prods.perroquet, quantity: 1, price: 1 }, { product_id: prods.grenade, quantity: 2 }],
  })]))[0].r;
  ok(r.number === "YK-0001", "commande créée avec le numéro YK-0001");
  ok(Number(r.subtotal) === 205 && Number(r.discount) === 20.5 && Number(r.shipping_fee) === 0 && Number(r.total) === 184.5,
     `totaux recalculés par la base (205 - 20,5 + livraison offerte = 184,5) → ${JSON.stringify(r)}`);

  await expectErr(() => q(`select create_order($1::jsonb)`, [JSON.stringify({
    customer_name: "Test", customer_phone: "22333444", governorate: "sfax", address: "Adresse test",
    items: [{ product_id: prods.perroquet, quantity: 1 }] })]), /OUT_OF_STOCK/, "pièce unique déjà vendue : refusée");
  await expectErr(() => q(`select create_order($1::jsonb)`, [JSON.stringify({
    customer_name: "Test", customer_phone: "22333444", governorate: "sfax", address: "Adresse test",
    items: [{ product_id: prods.cachee, quantity: 1 }] })]), /PRODUCT_NOT_FOUND/, "produit masqué : refusé");
  await expectErr(() => q(`select create_order($1::jsonb)`, [JSON.stringify({
    customer_name: "Test", customer_phone: "22333444", governorate: "sfax", address: "Adresse test",
    items: [{ product_id: prods.gratuit, quantity: 1 }] })]), /PRODUCT_NOT_FOUND/, "produit à 0 DT : refusé au visiteur");
  await expectErr(() => q(`select create_order($1::jsonb)`, [JSON.stringify({
    customer_name: "Test", customer_phone: "22333444", governorate: "paris", address: "Adresse test",
    items: [{ product_id: prods.grenade, quantity: 1 }] })]), /INVALID_GOVERNORATE/, "gouvernorat inconnu : refusé");
  await expectErr(() => q(`select create_order($1::jsonb)`, [JSON.stringify({
    customer_name: "Test", customer_phone: "22333444", governorate: "sfax", address: "Adresse test", source: "instagram",
    items: [] })]), /EMPTY_CART/, "panier vide : refusé");

  const tr = (await q(`select track_order('yk-0001', '22 333 444') t`))[0].t;
  ok(tr && tr.status === "nouvelle", "suivi avec le téléphone sans indicatif : OK");
  ok((await q(`select track_order('yk-0001', '99 999 999') t`))[0].t === null, "suivi avec un mauvais téléphone : rien");
  const tr2 = (await q(`select track_order('yk-0001', '+216 22 333 444') t`))[0].t;
  ok(tr2 && tr2.status === "nouvelle" && tr2.items.length === 2, "suivi avec numéro + bon téléphone : OK");

  await q(`insert into custom_requests (name, phone, description) values ('Amel','+216 98 765 432','Une broche hirondelle bleue')`);
  ok((await q(`select * from custom_requests`)).length === 0, "visiteur : envoie une demande sur mesure mais ne peut pas les lire");
  await expectErr(() => q(`insert into reviews (customer_name, rating, comment) values ('Amel', 5, 'Magnifique')`),
    /row-level security|permission/, "avis direct sans commande : refusé");
});

// --- Autre compte connecté, non admin ---
await as("authenticated", OTHER, async () => {
  ok((await q(`select is_admin() a`))[0].a === false, "compte non admin : is_admin() = false");
  ok((await q(`select * from orders`)).length === 0, "compte non admin : ne voit aucune commande");
});

// --- Admin ---
await as("authenticated", ADMIN, async () => {
  const st = (await q(`select admin_dashboard_stats() s`))[0].s;
  ok(st.newOrders === 1 && Number(st.revenue) === 184.5 && st.products === 3,
     `admin : stats du tableau de bord ${JSON.stringify(st)}`);
  const p = await q(`select slug, stock, status from products where slug in ('perroquet','grenade') order by slug`);
  ok(p[0].stock === 1 && p[1].stock === 0 && p[1].status === "epuise", "stock réservé, pièce unique passée en « épuisé »");
  await q(`update orders set status='confirmee' where number='YK-0001'`);
  await q(`update orders set status='annulee' where number='YK-0001'`);
  const p2 = await q(`select slug, stock, status from products where slug in ('perroquet','grenade') order by slug`);
  ok(p2[0].stock === 3 && p2[1].stock === 1 && p2[1].status === "disponible", "annulation : stock remis en vente");
  const h = await q(`select new_status from order_status_history h join orders o on o.id=h.order_id order by h.id`);
  ok(h.map(x => x.new_status).join(">") === "nouvelle>confirmee>annulee", "historique des états enregistré");
  const man = (await q(`select create_order($1::jsonb) r`, [JSON.stringify({
    customer_name: "Cliente Instagram", customer_phone: "50111222", address: "Sfax centre ville",
    source: "instagram", items: [{ product_id: prods.cachee, quantity: 1 }] })]))[0].r;
  ok(/^YK-\d{4}$/.test(man.number), "admin : ajout manuel d'une commande (source Instagram) → " + man.number);
  ok((await q(`select source from orders where number=$1`, [man.number]))[0].source === "instagram", "source enregistrée");
  ok((await q(`select * from custom_requests`)).length === 1, "admin : voit les demandes sur mesure");
});

// --- Étape 4 : compteurs, emails d'alerte, verrouillage ---
await db.exec(`create role service_role nologin; grant usage on schema public to service_role;`);
await as("authenticated", ADMIN, async () => {
  const c = (await q(`select admin_order_counts() c`))[0].c;
  ok(c.annulee === 1 && c.nouvelle === 1, "admin : compteurs par état " + JSON.stringify(c));
  const s = (await q(`select alert_emails from settings where id=1`))[0].alert_emails;
  ok(Array.isArray(s) && s[0] === "yekout.mimi@gmail.com", "email d'alerte enregistré");
});
await as("anon", null, async () => {
  await expectErr(() => q(`select admin_order_counts()`), /FORBIDDEN|permission/, "visiteur : compteurs refusés");
});
await db.exec(readFileSync(new URL("../securite/verrouiller_commandes.sql", import.meta.url), "utf8"));
await as("anon", null, async () => {
  await expectErr(() => q(`select create_order($1::jsonb)`, [JSON.stringify({
    customer_name: "Robot", customer_phone: "22333444", governorate: "sfax", address: "Adresse test",
    items: [{ product_id: prods.grenade, quantity: 1 }] })]), /permission denied/, "verrouillé : un visiteur ne peut plus créer de commande directement");
});
await as("authenticated", ADMIN, async () => {
  const r = (await q(`select create_order($1::jsonb) r`, [JSON.stringify({
    customer_name: "Cliente téléphone", customer_phone: "50111222", address: "Sfax centre ville", source: "telephone",
    items: [{ product_id: prods.grenade, quantity: 1 }] })]))[0].r;
  ok(/^YK-/.test(r.number), "verrouillé : l'admin peut toujours ajouter une commande");
});
await db.exec(readFileSync(new URL("../securite/deverrouiller_commandes.sql", import.meta.url), "utf8"));
await as("anon", null, async () => {
  const r = (await q(`select create_order($1::jsonb) r`, [JSON.stringify({
    customer_name: "Cliente", customer_phone: "22333444", governorate: "sfax", address: "Adresse test",
    items: [{ product_id: prods.grenade, quantity: 1 }] })]))[0].r;
  ok(/^YK-/.test(r.number), "déverrouillé : le visiteur peut de nouveau commander");
});

// --- Étape 5 : avis vérifiés, suivi, sur mesure ---
const manNum = await as("authenticated", ADMIN, async () => {
  const n = (await q(`select number from orders where source='instagram' order by created_at limit 1`))[0].number;
  await q(`update orders set status='livree' where number=$1`, [n]);
  return n;
});
const review = (num, phone, pid) => q(`select submit_review($1, $2, $3::uuid, 'Amel', 5, 'Magnifique', 'ar') r`, [num, phone, pid]);
await as("anon", null, async () => {
  await expectErr(() => review("YK-0001", "22333444", prods.grenade), /NOT_DELIVERED/, "avis : commande annulée → refusé");
  await expectErr(() => review(manNum, "99999999", prods.cachee), /ORDER_NOT_FOUND/, "avis : mauvais téléphone → refusé");
  await expectErr(() => review(manNum, "50111222", prods.grenade), /PRODUCT_NOT_IN_ORDER/, "avis : produit pas dans la commande → refusé");
  ok((await review(manNum.toLowerCase(), "+216 50 111 222", prods.cachee))[0].r.ok === true, "avis : cliente livrée → enregistré");
  await expectErr(() => review(manNum, "50111222", prods.cachee), /ALREADY_REVIEWED/, "avis : un seul par produit et par commande");
  ok((await q(`select * from reviews`)).length === 0, "avis : invisible tant qu'il n'est pas validé");
  const t = (await q(`select track_order($1, '50111222') t`, [manNum]))[0].t;
  ok(t.items[0].reviewed === true && t.items[0].slug === "cachee", "suivi : indique l'avis déjà donné");
});
await as("authenticated", ADMIN, async () => {
  const b = (await q(`select admin_badges() b`))[0].b;
  ok(b.reviews === 1 && b.requests >= 1, "admin : pastilles " + JSON.stringify(b));
  await q(`update reviews set is_approved = true`);
});
await as("anon", null, async () => {
  const r = await q(`select customer_name, rating, locale from reviews`);
  ok(r.length === 1 && r[0].locale === "ar", "avis validé : visible par tous");
  await expectErr(() => q(`select admin_badges()`), /FORBIDDEN|permission/, "visiteur : pastilles refusées");
  await q(`insert into custom_requests (name, phone, description, occasion, desired_date, photo_paths)
           values ('Rim','22111333','Une broche pour mon mariage en bleu','Mariage','2027-06-01', array['a.webp','b.webp'])`);
  await expectErr(() => q(`insert into custom_requests (name, phone, description, photo_paths)
           values ('Rim','22111333','Trop de photos pour une demande', array['a','b','c','d'])`), /photos_max/, "sur mesure : 3 photos maximum");
});
await db.exec(readFileSync(new URL("../securite/verrouiller_commandes.sql", import.meta.url), "utf8"));
await as("anon", null, async () => {
  await expectErr(() => q(`insert into custom_requests (name, phone, description) values ('Robot','22111333','Spam spam spam spam')`),
    /row-level security/, "verrouillé : demande sur mesure directe refusée");
});
await db.exec(readFileSync(new URL("../securite/deverrouiller_commandes.sql", import.meta.url), "utf8"));
await as("anon", null, async () => {
  await q(`insert into custom_requests (name, phone, description) values ('Rim','22111333','Une autre idée de broche')`);
  ok(true, "déverrouillé : demande sur mesure directe acceptée");
});

// --- Étape 7 : promotions ---
const promo = await as("authenticated", ADMIN, async () => {
  const marins = (await q(`insert into categories (slug, name_fr) values ('marins-test','Marins test') returning id`))[0].id;
  const oiseaux = (await q(`select id from categories where slug='oiseaux'`))[0].id;
  const ids = Object.fromEntries((await q(`insert into products (slug, category_id, name_fr, price, stock, is_unique) values
     ('pr-crabe', $1, 'Crabe', 75, 5, false), ('pr-tortue', $1, 'Tortue', 70, 5, false),
     ('pr-colibri', $2, 'Colibri', 85, 5, false), ('pr-libre', null, 'Libre', 100, 5, false)
     returning slug, id`, [marins, oiseaux])).map(r => [r.slug, r.id]));
  await q(`insert into promotions (name, percent, scope) values ('Boutique', 10, 'boutique')`);
  await q(`insert into promotions (name, percent, scope, category_ids) values ('Marins', 20, 'categories', array[$1]::uuid[])`, [marins]);
  await q(`insert into promotions (name, percent, scope, product_ids, ends_at) values ('Crabe', 30, 'produits', array[$1]::uuid[], now() + interval '2 days')`, [ids["pr-crabe"]]);
  await q(`insert into promotions (name, percent, scope, product_ids, is_active) values ('En pause', 70, 'produits', array[$1]::uuid[], false)`, [ids["pr-tortue"]]);
  await q(`insert into promotions (name, percent, scope, product_ids, starts_at) values ('Future', 60, 'produits', array[$1]::uuid[], now() + interval '1 day')`, [ids["pr-tortue"]]);
  await expectErr(() => q(`insert into promotions (name, percent, scope) values ('Trop', 80, 'boutique')`), /check/, "promo : 80 % refusé (max 70 %)");
  await expectErr(() => q(`insert into promotions (name, percent, scope) values ('Trop peu', 5, 'boutique')`), /check/, "promo : 5 % refusé (min 10 %)");
  return { ...ids, marins };
});
await as("anon", null, async () => {
  const rows = Object.fromEntries((await q(`select p.slug, promo_percent(p) pct, promo_price(p) price, promo_ends_at(p) ends
      from products p where p.slug like 'pr-%'`)).map(r => [r.slug, r]));
  ok(rows["pr-crabe"].pct === 30 && Number(rows["pr-crabe"].price) === 53 && rows["pr-crabe"].ends !== null,
     "promo broche > catégorie : crabe −30 %, 75 → 52,5 arrondi à 53 DT, avec date de fin");
  ok(rows["pr-tortue"].pct === 20 && Number(rows["pr-tortue"].price) === 56, "promo en pause ou future ignorée : tortue −20 % (catégorie)");
  ok(rows["pr-colibri"].pct === 10 && Number(rows["pr-colibri"].price) === 77, "promo boutique : colibri −10 %, 85 → 76,5 → 77 DT");
  ok((await q(`select * from promotions`)).length === 0, "visiteur : ne voit pas la liste des promotions");
});
await as("authenticated", ADMIN, async () => { await q(`update promotions set is_active = false where scope = 'boutique'`); });
await as("anon", null, async () => {
  const libre = (await q(`select promo_percent(p) pct from products p where slug='pr-libre'`))[0];
  ok(libre.pct === null, "sans promo active : aucun pourcentage");
  let v = (await q(`select validate_promo('AID10', 153, 0) r`))[0].r;
  ok(v.valid === false && v.reason === "promo_only", "code promo refusé si toutes les broches sont en promo");
  v = (await q(`select validate_promo('AID10', 253, 100) r`))[0].r;
  ok(v.valid === true && Number(v.discount) === 10, "code promo calculé seulement sur les broches sans promo (10 % de 100)");
  const o = (await q(`select create_order($1::jsonb) o`, [JSON.stringify({
    customer_name: "Sana", customer_phone: "22444555", governorate: "sfax", address: "Route de Tunis km 3",
    promo_code: "AID10", items: [{ product_id: promo["pr-crabe"], quantity: 2 }, { product_id: promo["pr-libre"], quantity: 1 }] })]))[0].o;
  ok(Number(o.subtotal) === 206 && Number(o.discount) === 10, "commande : crabe 2 × 53 + libre 100 = 206, code −10 (sur libre seulement) → " + JSON.stringify(o));
  return o.number;
});
await as("authenticated", ADMIN, async () => {
  const lines = await q(`select product_name, unit_price, promo_percent from order_items oi join orders o on o.id = oi.order_id
                         where o.customer_name = 'Sana' order by product_name`);
  ok(Number(lines[0].unit_price) === 53 && lines[0].promo_percent === 30 && lines[1].promo_percent === null,
     "commande : prix promo et pourcentage gardés sur la ligne");
});
console.log(process.exitCode ? "\nDES TESTS ONT ÉCHOUÉ" : "\nTous les tests sont passés.");
