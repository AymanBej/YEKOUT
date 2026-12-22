# Yekout ياقوت — Boutique en ligne

Broches brodées main en cristal, perles et sequins · Sfax, Tunisie.

Site en **français, anglais et arabe**, avec un **espace admin** pour gérer le catalogue et les commandes.

| Partie | Technologie |
|---|---|
| Site + espace admin | Next.js (export statique) + Tailwind CSS |
| Base de données, connexion admin, photos | Supabase (PostgreSQL) |
| Hébergement | Cloudflare (Workers + fichiers statiques) |

---

## Avancement

- [x] **Étape 1** — Base de données complète, sécurité, connexion admin, 3 langues
- [x] **Étape 2** — Admin produits (catégories, photos, stock, 3 langues)
- [x] **Étape 3** — Site client (accueil, collection, fiche produit, panier, commande, confirmation)
- [x] **Étape 4** — Admin commandes (états, fiche, bon imprimable, ajout manuel, export Excel, paramètres, alertes email, anti-robots)
- [x] **Étape 5** — Suivi de commande, demandes sur mesure (photos + alerte email), avis vérifiés, codes promo
- [x] **Étape 6** — Pages À propos / Livraison / FAQ / Confidentialité, référencement Google, bouton WhatsApp, page 404
- [x] **Promotions** — −10 % à −70 % par boutique, catégorie ou broche (voir `INSTALLATION-PROMOTIONS.md`)
- [x] **Domaine** — https://yekout.tn (Cloudflare), anciennes adresses redirigées

➡️ **Guide complet (réinstallation, entretien, où modifier quoi) : [`GUIDE-COMPLET.md`](GUIDE-COMPLET.md)**

---

## Mise en place (étape 1)

### 1. Créer la base de données (Supabase)

1. Créez un compte gratuit sur <https://supabase.com> puis **New project** :
   - nom : `yekout`
   - mot de passe de la base : choisissez-en un solide et **gardez-le pour vous**
   - région : une région en **Europe** (la plus proche de la Tunisie)
2. Dans le projet : **SQL Editor → New query**, collez **tout** le fichier
   [`supabase/schema.sql`](supabase/schema.sql), puis cliquez sur **Run**.
   Vous devez voir « Success ».

### 2. Créer votre compte admin

1. **Authentication → Users → Add user → Create new user** : votre email + un mot de passe,
   en cochant **Auto Confirm User**.
2. Retournez dans **SQL Editor**, et exécutez (avec **votre** email) :

   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'votre-email@exemple.com';
   ```

3. **Important :** fermez les inscriptions publiques, pour que personne d'autre ne puisse
   créer de compte : **Authentication → Sign In / Providers → désactivez « Allow new users to sign up »**.

### 3. Récupérer les deux valeurs publiques

Dans Supabase : **Project Settings → API** (ou le bouton **Connect**) :

- **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- **Publishable key** (ou **anon public**) → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

> ⚠️ Ne partagez et ne copiez jamais la clé **secret / service_role**, ni le mot de passe de la base.

### 4. Mettre le site en ligne (Cloudflare)

1. Créez un compte gratuit sur <https://dash.cloudflare.com>.
2. **Workers & Pages → Create → Import a repository**, choisissez ce dépôt GitHub.
3. Dans le projet : **Settings → Build** :
   - **Build command** : `npm run build`
   - **Deploy command** : `npx wrangler deploy`
   - **Build variables** (variables de *construction*) :
     - `NEXT_PUBLIC_SUPABASE_URL` = la Project URL
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = la Publishable key
     - `NODE_VERSION` = `22`
4. Le nom du projet Cloudflare doit être identique au champ `"name"` du fichier
   [`wrangler.jsonc`](wrangler.jsonc) (par défaut : `yekout`).
5. Relancez un déploiement. Le site sera en ligne sur `https://yekout.<votre-compte>.workers.dev`.

Ensuite, **chaque modification envoyée sur GitHub met le site à jour automatiquement.**

### 5. Tester l'étape 1

- `https://<votre-site>.workers.dev/fr/admin/` → page de connexion → connectez-vous → tableau de bord.
- Mauvais mot de passe → refusé.
- Les boutons **FR / EN / عربي** changent la langue (l'arabe s'affiche de droite à gauche).

---

## Mise à jour de la base (à faire une fois par étape)

Quand une étape ajoute un fichier dans `supabase/migrations/`, exécutez-le dans Supabase
(**SQL Editor → New query → coller → Run**). Chaque fichier peut être relancé sans risque.

| Fichier | Étape | Contenu |
|---|---|---|
| `002_details_produits.sql` | 2 | Matières (3 langues) et dimensions des produits |
| `003_reglages_boutique.sql` | 3 | WhatsApp, Instagram, livraison 7 DT, catégorie Papillons, garde-fou « prix à 0 » |
| `004_commandes.sql` | 4 | Liste des emails d'alerte, compteurs de commandes |
| `005_avis_sur_mesure.sql` | 5 | Avis réservés aux clientes livrées, champs sur mesure (occasion, date, 3 photos), suivi enrichi |

> Nouvelle installation : exécutez `schema.sql`, puis tous les fichiers de `migrations/` dans l'ordre.

## Alertes email et anti-robots (étape 4)

Le site fonctionne sans cette partie ; elle ajoute l'email « nouvelle commande » et la protection anti-robots.
Le guide pas à pas est dans `INSTALLATION-ETAPE-4.md`. En résumé :

1. **Supabase → Edge Functions → Deploy a new function → Via Editor**, nom `passer-commande`,
   coller `supabase/functions/passer-commande/index.ts`, puis désactiver **Verify JWT**.
2. **Secrets** de la fonction : `RESEND_API_KEY` (et `TURNSTILE_SECRET` quand Turnstile est créé).
3. **Cloudflare → Turnstile** : créer un widget, mettre la *Site Key* dans la variable de build
   `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, et la *Secret Key* dans le secret `TURNSTILE_SECRET` de Supabase.
4. Quand tout marche : exécuter `supabase/securite/verrouiller_commandes.sql` (les commandes passent
   alors obligatoirement par la vérification anti-robots). Pour revenir en arrière : `deverrouiller_commandes.sql`.

## Pour les développeurs

```bash
npm install
cp .env.example .env.local   # puis remplir les deux valeurs
npm run dev                  # http://localhost:3000
npm run build                # génère le site statique dans out/
npm run test:db              # teste le schéma SQL (sécurité, commandes, stock)
```

### Organisation

```
src/app/[locale]/            pages boutique par langue (fr, en, ar) : accueil, collection, produit, commande, merci
src/app/[locale]/admin/      espace admin (protégé) : tableau de bord, produits, catégories
src/components/admin/        menu admin, messages
src/lib/admin.ts             types, compression des photos, utilitaires
src/components/              logo, sélecteur de langue, garde admin
src/components/shop/         en-tête, panier, cartes produit
src/lib/shop.ts              lecture du catalogue, prix, liens WhatsApp
src/lib/shopText.ts          textes de la boutique en 3 langues
src/lib/i18n.ts              textes en 3 langues
src/lib/supabase.ts          connexion à Supabase
supabase/schema.sql          toute la base : tables, sécurité, fonctions
supabase/tests/              tests automatiques du schéma
```

### Sécurité (résumé)

- Les visiteurs **lisent** le catalogue visible et **créent** des commandes uniquement via la fonction
  `create_order`, qui **recalcule les prix, la livraison et la réduction** dans la base et **réserve le stock**.
- Les commandes, codes promo, paramètres privés et demandes sur mesure ne sont lisibles **que par l'admin**
  (règles RLS + fonction `is_admin()`).
- Le suivi de commande demande le **numéro de commande + le téléphone** du client.
