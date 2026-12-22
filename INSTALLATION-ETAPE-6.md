# Installer l'étape 6 — Pages d'information, Google, finitions

Comptez environ 10 minutes. Faites les parties dans l'ordre.

---

## Partie 1 — Base de données (1 min)

Si vous avez **déjà** lancé la requête qui corrige l'alerte « Clients can list all files »,
vous pouvez passer à la partie 2 (la relancer est sans risque).

1. Supabase → **SQL Editor** → **New query**.
2. Collez le contenu de `supabase/migrations/006_photos_liste_admin.sql` → **Run**.
3. « Success. No rows returned » = c'est bon.

## Partie 2 — Mettre le code en ligne (3 min)

1. Décompressez le zip dans `C:\Users\User\Documents\GitHub\YEKOUT` (remplacer les fichiers).
2. GitHub Desktop → message « Étape 6 » → **Commit to main** → **Push origin**.
3. Attendez que Cloudflare affiche le déploiement en **Success** (2–3 min).

Rien à changer dans Cloudflare : le petit programme pour Google (`worker/index.js`) et ses
réglages (`wrangler.jsonc`) sont envoyés automatiquement avec le site.

## Partie 3 — Vérifier (5 min)

1. **Pied de page** : de nouveaux liens apparaissent → **À propos**, **Livraison & retours**,
   **FAQ**, **Entretien**, **Confidentialité**. Ouvrez-les en FR, EN et عربي.
2. **Bouton WhatsApp vert** en bas de l'écran, sur toutes les pages sauf la commande.
   S'il n'apparaît pas : admin → **Paramètres** → remplissez le **numéro WhatsApp**.
3. **Fiche d'une broche** : deux nouvelles lignes, **Entretien** et **Échange**.
4. **Page introuvable** : ouvrez `…workers.dev/fr/test` → la page « Cette page s'est envolée ».
5. **Plan du site pour Google** : ouvrez `…workers.dev/sitemap.xml` → la liste de toutes les
   pages et de toutes les broches dans les 3 langues.
6. **Aperçu de partage** : envoyez-vous sur WhatsApp le lien d'une broche
   (ex. `…workers.dev/fr/produit/?p=crabe-corail`). L'aperçu doit montrer **la photo, le nom et
   le prix** de la broche. Pour l'accueil, c'est l'image Yekout avec le toucan, le papillon et le crabe.
   (WhatsApp garde parfois l'ancien aperçu d'un lien en mémoire : testez avec un lien jamais envoyé.)

---

### Bon à savoir

| Question | Réponse |
|---|---|
| Où modifier le texte des pages À propos, Livraison, FAQ, Confidentialité ? | Dans `src/lib/infoText.ts` (les 3 langues). Envoyez-moi vos changements, je les fais. |
| Le nouveau produit ajouté dans l'admin apparaît-il dans Google ? | Oui : le plan du site se met à jour tout seul (en moins d'une heure). |
| Si Supabase est en panne ? | Le site s'affiche normalement ; seul l'aperçu de partage revient à l'image générale. |

### Le jour où yekout.tn est actif (on le fera ensemble)

1. Cloudflare → projet **yekout** → **Settings** → **Variables** (de build) : ajouter
   `NEXT_PUBLIC_SITE_URL` = `https://yekout.tn`.
2. Dans `wrangler.jsonc` : `"CANONICAL_ORIGIN": "https://yekout.tn"` → l'adresse
   `…workers.dev` redirigera alors automatiquement vers yekout.tn.
3. Inscrire le site dans **Google Search Console** et y déclarer `https://yekout.tn/sitemap.xml`.
