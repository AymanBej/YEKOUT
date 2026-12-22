# Yekout ياقوت — Guide complet

Site : **https://yekout.tn** · Admin : **https://yekout.tn/fr/admin/**

Ce fichier résume tout : comment le site est construit, comment le réinstaller de zéro,
et comment l'entretenir au quotidien. Les guides détaillés de chaque étape restent
disponibles (`README.md`, `INSTALLATION-ETAPE-4.md`, `-5.md`, `-6.md`).

---

## 1. Comment c'est construit

| Partie | Où | Rôle |
|---|---|---|
| Site + admin (FR / EN / AR) | Code Next.js (ce dossier) → GitHub → **Cloudflare Workers** | Pages, panier, commande, espace admin |
| Petit programme Google / partages | `worker/index.js` (envoyé avec le site) | Plan du site, aperçus WhatsApp/Instagram, redirections vers yekout.tn |
| Base de données, comptes, photos | **Supabase** | Produits, commandes, avis, sur mesure, codes promo |
| Envoi des commandes + emails | Supabase → Edge Function `passer-commande` + **Resend** | Vérifie l'anti-robots, enregistre, envoie l'alerte email |
| Anti-robots | **Cloudflare Turnstile** | Protège les formulaires |
| Domaine | **OVH** (yekout.tn) → serveurs DNS **Cloudflare** | Adresse du site ; boîte mail OVH conservée |

**Secrets** (jamais dans le code, jamais partagés) : mot de passe de la base, clé
`service_role`/`secret` Supabase, clé Resend (`RESEND_API_KEY`), clé secrète Turnstile
(`TURNSTILE_SECRET`). Ils sont uniquement dans **Supabase → Edge Functions → Secrets**.

Valeurs **publiques** (sans risque) : adresse du projet Supabase, clé `publishable`,
clé de site Turnstile — dans Cloudflare (variables de build) et `wrangler.jsonc`.

---

## 2. Réinstaller de zéro (si un jour il le faut)

Dans l'ordre :

1. **Supabase — base**
   - SQL Editor : `supabase/schema.sql`, puis les migrations `002` → `007` dans l'ordre.
   - Authentication → Users → créer le compte admin, puis suivre le `README.md` (partie 2)
     pour lui donner le rôle admin.
   - Authentication → Sign In / Providers : **désactiver les inscriptions publiques**.
2. **Supabase — fonction de commande**
   - Edge Functions → créer `passer-commande` avec `supabase/functions/passer-commande/index.ts`.
   - Secrets : `RESEND_API_KEY`, `TURNSTILE_SECRET`, `SITE_URL` = `https://yekout.tn`.
   - Puis SQL Editor : `supabase/securite/verrouiller_commandes.sql`.
3. **Catalogue (les 44 broches)**
   - Storage → bucket `products` → glisser le dossier `supabase/seeds/catalogue`.
   - SQL Editor : `supabase/seeds/catalogue-44-broches.sql`.
4. **Code en ligne**
   - Mettre ce dossier sur GitHub, le relier à Cloudflare Workers (projet `yekout`).
   - Variables de build : `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
     `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `NEXT_PUBLIC_SITE_URL` = `https://yekout.tn`.
   - Commande de build : `npm run build` · commande de déploiement : `npx wrangler deploy`.
5. **Domaine**
   - Cloudflare → Workers & Pages → yekout → Domains → ajouter `yekout.tn` et `www.yekout.tn`.
   - Turnstile → Hostnames : `yekout.tn`, `www.yekout.tn`.
   - Supabase → Authentication → URL Configuration : Site URL `https://yekout.tn`,
     Redirect URLs `https://yekout.tn/**`.
6. **Admin → Paramètres** : numéro WhatsApp, Instagram, frais de livraison, emails d'alerte.

---

## 3. Au quotidien

| Je veux… | Où |
|---|---|
| Ajouter / modifier une broche, son prix, ses photos | Admin → **Produits** |
| Voir et traiter les commandes, imprimer un bon | Admin → **Commandes** |
| Répondre aux demandes sur mesure | Admin → **Sur mesure** |
| Publier un avis client | Admin → **Avis** |
| Mettre des broches en promotion (−10 % à −70 %) | Admin → **Promotions** |
| Créer un code promo | Admin → **Codes promo** |
| Changer WhatsApp, frais de livraison, emails d'alerte | Admin → **Paramètres** |
| Modifier les textes À propos / Livraison / FAQ / Confidentialité | `src/lib/infoText.ts` (3 langues) |
| Modifier les titres Google des pages | `src/lib/seo.ts` |

**Photos de nouvelles broches** : utiliser les modèles (fond bleu Yekout, 1080 × 1350)
— version **Site Web** sans texte pour la boutique, version **Instagram** avec cadre et logo.

**Remplacer une photo déjà en ligne** : envoyer le nouveau fichier **sous un nouveau nom**
(ex. `…-v2.webp`), sinon l'ancienne image peut rester affichée jusqu'à une heure.

**Mettre à jour le code** : remplacer les fichiers dans le dossier GitHub →
GitHub Desktop → Commit → Push → Cloudflare met en ligne en 2–3 minutes.

---

## 4. Vérifications utiles

- `https://yekout.tn/sitemap.xml` : liste de toutes les pages et broches pour Google.
- `https://yekout.tn/robots.txt` : l'admin et la commande sont cachés à Google.
- L'ancienne adresse `…workers.dev` et `www.yekout.tn` redirigent vers `yekout.tn`.
- Prochaine étape conseillée : inscrire le site sur **Google Search Console**
  (https://search.google.com/search-console) et y déclarer `https://yekout.tn/sitemap.xml`.
