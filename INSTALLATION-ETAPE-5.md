# Installer l'étape 5 — Suivi, sur mesure, avis, codes promo

Comptez environ 10 minutes. Faites les parties dans l'ordre.

---

## Partie 1 — Base de données (1 min)

1. Supabase → **SQL Editor** → **New query**.
2. Collez le contenu de `supabase/migrations/005_avis_sur_mesure.sql` → **Run**.
3. « Success. No rows returned » = c'est bon.

## Partie 2 — Mettre le code en ligne (2 min)

1. Décompressez le zip dans `C:\Users\User\Documents\GitHub\YEKOUT` (remplacer les fichiers).
2. GitHub Desktop → message « Étape 5 » → **Commit to main** → **Push origin**.
3. Attendez que Cloudflare affiche le déploiement en **Success** (2–3 min).

## Partie 3 — Mettre à jour la fonction « passer-commande » (3 min)

La fonction gère maintenant aussi les demandes sur mesure (anti-robots + email d'alerte).

1. Ouvrez `supabase\functions\passer-commande\index.ts` avec le Bloc-notes → **Ctrl+A** → **Ctrl+C**.
2. Supabase → **Edge Functions** → **passer-commande** → onglet **Code**.
3. Cliquez dans l'éditeur → **Ctrl+A** → **Suppr** → **Ctrl+V** → **Deploy**.
4. Les secrets (`RESEND_API_KEY`, `TURNSTILE_SECRET`) **ne changent pas** : rien à refaire.

## Partie 4 — Verrouillage mis à jour (1 min)

Le fichier de verrouillage protège maintenant aussi le formulaire sur mesure.
**Seulement après la partie 3** :

Supabase → SQL Editor → collez `supabase/securite/verrouiller_commandes.sql` → **Run**.

(En cas de problème : `deverrouiller_commandes.sql` remet l'ancien fonctionnement.)

## Partie 5 — Tester (5 min)

1. **Sur mesure** : sur le site, menu → **Sur mesure** → remplissez le formulaire avec une photo →
   **Envoyer**. Vous recevez l'email « ✨ Demande sur mesure » et la demande apparaît dans
   l'admin → **Sur mesure**.
2. **Suivi** : menu → **Suivre ma commande** → numéro (ex. YK-0003) + téléphone de la commande.
3. **Avis** : dans l'admin, passez une commande test en **Expédiée** ou **Livrée**, puis sur
   « Suivre ma commande » cliquez **Donner mon avis**. L'avis arrive dans l'admin → **Avis** :
   cliquez **Publier**, il apparaît sur la fiche du produit.
4. **Code promo** : admin → **Codes promo** → **+ Nouveau code** (ex. `TEST10`, 10 %) → testez-le
   dans le panier, puis supprimez-le.

---

### Bon à savoir

| Question | Réponse |
|---|---|
| Qui peut laisser un avis ? | Seulement une cliente dont la commande est **expédiée ou livrée**, avec son numéro de commande et son téléphone. Un avis par broche et par commande. |
| Les avis sont-ils publiés tout seuls ? | **Non.** Ils attendent votre validation dans Admin → Avis. |
| Où sont les photos sur mesure ? | Dans un espace **privé** : seule l'admin peut les voir. L'email contient des liens valables 7 jours. |
| Un code promo peut-il être programmé ? | Oui : dates de début/fin, minimum d'achat, nombre d'utilisations maximum. |
