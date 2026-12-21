# Installer l'étape 4 — Commandes, alertes email, anti-robots

Faites les parties dans l'ordre. **Après la partie 2, l'admin des commandes fonctionne déjà.**
Les parties 3 à 5 ajoutent les alertes email et la protection anti-robots ; le site continue de
prendre les commandes même si elles ne sont pas encore faites.

> 🔒 Rien de secret ne doit passer par une conversation, un email ou GitHub :
> la clé Resend et la clé secrète Turnstile vont **uniquement** dans les Secrets de Supabase.

---

## Partie 1 — Base de données (2 min)

1. Supabase → **SQL Editor** → **New query**.
2. Collez le contenu de `supabase/migrations/004_commandes.sql` → **Run**.
3. « Success. No rows returned » = c'est bon.

## Partie 2 — Mettre le code en ligne (2 min)

1. Décompressez le zip dans `C:\Users\User\Documents\GitHub\YEKOUT` (remplacer les fichiers).
2. GitHub Desktop → message « Étape 4 » → **Commit to main** → **Push origin**.
3. Cloudflare reconstruit le site tout seul (2–3 min).
4. Test : ouvrez `/admin/` → le menu affiche **Commandes** et **Paramètres**.
   Passez une commande test sur le site : elle apparaît dans **Commandes**.

## Partie 3 — Compte Resend (envoi des emails) (5 min)

1. Allez sur **resend.com** → **Sign up** avec **yekout.mimi@gmail.com** → confirmez l'email reçu.
2. Menu **API Keys** → **Create API Key** → nom `yekout-site`, permission **Sending access** → **Add**.
3. **Copiez la clé** (elle commence par `re_`). Elle n'est affichée qu'une fois.
   Ne la collez nulle part ailleurs que dans la partie 4.

> Sans nom de domaine, Resend n'envoie qu'à l'adresse du compte (yekout.mimi@gmail.com).
> Pour prévenir d'autres personnes : Gmail → ⚙️ → **Transfert et POP/IMAP** → ajouter l'adresse,
> puis un filtre « De : onboarding@resend.dev » → **Transférer à**.

## Partie 4 — Fonction « passer-commande » dans Supabase (5 min)

1. Supabase → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Nom de la fonction : **`passer-commande`** (exactement, avec le tiret).
3. Effacez le code d'exemple, collez **tout** le contenu de `supabase/functions/passer-commande/index.ts`
   → **Deploy function**.
4. Dans la fonction → **Details** (ou Settings) → désactivez l'option de vérification JWT (**Verify JWT with legacy secret** ou **Enforce JWT verification**)
   → **Save**. (Le site utilise la nouvelle clé « publishable » ; la sécurité est assurée par Turnstile.)
5. Edge Functions → **Secrets** → **Add new secret** :
   - Name `RESEND_API_KEY` — Value : la clé `re_…` copiée à la partie 3 → **Save**.
6. **Test** : passez une commande sur le site → vous recevez l'email « Nouvelle commande »
   sur yekout.mimi@gmail.com en moins d'une minute (regardez aussi dans *Spam* la première fois
   et marquez-le « Non spam »).

## Partie 5 — Protection anti-robots Cloudflare Turnstile (5 min)

1. Cloudflare → **Turnstile** (menu de gauche) → **Add widget**.
   - Nom : `Yekout`
   - Hostname : `yekout.aymanbejaoui0.workers.dev`
   - Mode : **Managed** → **Create**.
2. Cloudflare affiche deux clés :
   - **Site Key** (publique) → Workers & Pages → **yekout** → **Settings** → **Build** →
     **Variables and secrets** → **Add** : `NEXT_PUBLIC_TURNSTILE_SITE_KEY` = la Site Key.
   - **Secret Key** → Supabase → Edge Functions → **Secrets** → `TURNSTILE_SECRET` = la Secret Key.
3. Cloudflare → yekout → **Deployments** → **Retry deployment** (ou poussez un commit)
   pour que la Site Key soit prise en compte.
4. **Test** : passez une commande. La vérification est le plus souvent invisible ;
   parfois une petite case apparaît au-dessus du bouton.

## Partie 6 — Verrouillage (1 min, quand les parties 4 et 5 marchent)

Supabase → SQL Editor → collez `supabase/securite/verrouiller_commandes.sql` → **Run**.

Désormais, une commande ne peut être créée **que** par la fonction (avec la vérification
anti-robots) ou par vous dans l'admin. En cas de problème, `deverrouiller_commandes.sql`
remet l'ancien fonctionnement.

---

### Si quelque chose ne marche pas

| Symptôme | Cause probable |
|---|---|
| Pas d'email | Secret `RESEND_API_KEY` absent ou mal nommé ; regarder Edge Functions → passer-commande → **Logs** |
| Email reçu dans Spam | Normal au début : « Non spam » une fois suffit |
| « La vérification de sécurité a échoué » | La Site Key (Cloudflare) et la Secret Key (Supabase) ne viennent pas du même widget, ou le hostname est différent |
| Les commandes ne passent plus après le verrouillage | Fonction non déployée ou Verify JWT encore actif → exécuter `deverrouiller_commandes.sql` puis vérifier la partie 4 |
