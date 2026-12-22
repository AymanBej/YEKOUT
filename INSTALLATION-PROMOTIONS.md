# Installer les promotions (−10 % à −70 %)

Comptez environ 5 minutes. Faites les parties dans l'ordre.

---

## Partie 1 — Base de données (1 min)

1. Supabase → **SQL Editor** → **New query**.
2. Collez tout le contenu de `supabase/migrations/007_promotions.sql` → **Run**.
3. « Success. No rows returned » = c'est bon.

Rien d'autre à faire dans Supabase : la fonction `passer-commande`, ses secrets et le
verrouillage restent identiques. Le calcul du prix promo se fait dans la base.

## Partie 2 — Mettre le code en ligne (2 min)

1. Décompressez le zip dans `C:\Users\User\Documents\GitHub\YEKOUT` (remplacer les fichiers).
2. GitHub Desktop → message « Promotions » → **Commit to main** → **Push origin**.
3. Attendez que Cloudflare affiche **Success** (2–3 min).

## Partie 3 — Créer une première promotion (2 min)

1. Admin → **Promotions** → **+ Nouvelle promotion**.
2. **Nom** (pour vous) : ex. « Soldes d'hiver ».
3. **Réduction** : touchez une pastille, de −10 % à −70 %.
4. **Sur quoi ?**
   - **Des catégories** : touchez les catégories (ex. Papillons) ;
   - **Des broches choisies** : cherchez et touchez les broches (photo + nouveau prix) ;
   - **Toute la boutique**.
5. **Quand ?** (facultatif) : une date de fin affiche « Plus que 2 jours » sur le site.
6. Regardez l'**aperçu** (ancien → nouveau prix), puis **Créer la promotion**.

Sur le site : badge **−30 %**, prix barré, section **« En promotion »** sur l'accueil et
filtre **« % Promos »** dans la collection.

---

### Bon à savoir

| Question | Réponse |
|---|---|
| Deux promos sur la même broche ? | La promo **de la broche** passe avant celle de sa **catégorie**, qui passe avant **toute la boutique**. À égalité, le plus grand pourcentage. L'aperçu vous le signale (« déjà … »). |
| Comment est arrondi le prix ? | Au **dinar entier** : 75 DT − 30 % = 52,500 → **53 DT**. |
| Et les codes promo ? | Ils ne s'ajoutent **jamais** à une broche déjà en promotion : le code ne s'applique qu'aux autres broches du panier. |
| Arrêter une promo ? | L'interrupteur **Active / En pause**. Elle s'arrête aussi seule à sa date de fin. |
| Une commande garde-t-elle le prix promo ? | Oui : la fiche de commande indique « promo −30 % » sur la ligne, même si la promo est terminée ensuite. |
