<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 13b1e1344298c9cc -->
# FlashEvent sur Google Play — tout ce qu'il faut saisir

Dans l'ordre de la **Play Console** (play.google.com/console). Chaque texte est prêt à copier.
Identifiant de l'app (nom du paquet) : `fr.techview.flashevent` — le même que dans l'Atelier › App mobile, il ne change plus une fois publié.

## 1. Créer l'application

| Champ | Réponse |
| --- | --- |
| Nom de l'application | FlashEvent |
| Langue par défaut | Français (France) – fr-FR |
| Application ou jeu | Application |
| Application gratuite ou payante | Gratuite (les abonnements se vendent dans l'app) |
| Déclarations | Coche le règlement du programme pour les développeurs et les lois d'exportation des États-Unis |

## 2. Configurer votre application (Tableau de bord › « Configurer votre application »)

### Règles de confidentialité
URL :
```text
⟦https://flashevent.onrender.com⟧/confidentialite.html
```

### Accès à l'application
« **Toutes ou certaines fonctionnalités sont soumises à des restrictions** » › Ajouter des instructions :

| Champ | Réponse |
| --- | --- |
| Nom des instructions | Compte de démonstration |
| Nom d'utilisateur, adresse e-mail ou numéro de téléphone | `demo@flashevent.fr` |
| Mot de passe | celui du compte de démo (saisis-le dans la console, **jamais dans ce dossier**) |
| Autres informations | le texte ci-dessous |

```text
FlashEvent permet à un organisateur (mariage, anniversaire…) de recevoir les photos de ses invités. L'organisateur se connecte avec le compte de démonstration ci-dessus, qui contient déjà un événement. Les invités n'ont pas de compte : ils scannent le QR code de l'événement (écran Événement › carte de table), qui ouvre une page web où ils envoient leurs photos avec le code affiché. Les contenus envoyés sont modérés par l'organisateur (masquer, validation avant publication) et chaque invité peut signaler une photo ou un message.

La suppression du compte se trouve dans Compte › Supprimer mon compte.
```

Le compte de démo doit exister **dans l'app en ligne**, avec des données d'exemple, et ne pas expirer.

### Annonces
« Votre application contient-elle des annonces ? » : Non — le bandeau maison du socle ne fait que proposer l'offre payante de l'app ; si tu ajoutes AdMob (pub.admob), réponds Oui

### Classification du contenu
Adresse e-mail : `⟦contact@ton-domaine.fr⟧` · Catégorie : « **Toutes les autres types d'applications** » (utilitaire, productivité, communication…).

| Question (questionnaire IARC) | Réponse |
| --- | --- |
| Violence | Non |
| Éléments qui font peur | Non |
| Sexualité | Non |
| Langage | Non |
| Substances réglementées | Non |
| Jeux d’argent et de hasard | Non |
| Les utilisateurs peuvent interagir ou échanger du contenu | **Oui** |
| Partage de la position avec d’autres utilisateurs | Non |
| Accès non restreint à Internet | Non |
| Achats numériques | **Oui** |

Résultat attendu : calculé par le questionnaire selon les réponses « Oui ».

### Public cible et contenu
Tranches d'âge à cocher : **18 ans et plus**.
« L'application peut-elle attirer involontairement des enfants ? » : Non (rien dans l'app ne vise les enfants).

### Applications d'actualités · Applications gouvernementales · COVID-19
Non · Non · Non (« Mon application n'est pas une application de santé publique COVID-19 »).

### Fonctionnalités financières
« Mon application ne propose aucune fonctionnalité financière ».

### Applications de santé
« Mon application n'a pas de fonctionnalités de santé ».

### Identifiant publicitaire
Non, l'application n'utilise pas l'identifiant publicitaire.

### Sécurité des données

| Question | Réponse |
| --- | --- |
| L'application collecte-t-elle ou partage-t-elle des types de données requis ? | **Oui** |
| Toutes les données sont-elles chiffrées en transit ? | **Oui** (HTTPS imposé en production) |
| Quels moyens proposez-vous pour demander la suppression des données ? | **Les utilisateurs peuvent demander la suppression** : dans l'app (Compte › Supprimer mon compte) et à l'adresse ci-dessous |
| URL de suppression du compte | `⟦https://flashevent.onrender.com⟧/suppression-compte.html` |

Types de données à cocher, puis pour chacun :

| Catégorie › type | Collectée | Partagée | Traitement éphémère | Obligatoire ou facultative | Finalités |
| --- | --- | --- | --- | --- | --- |
| Informations personnelles › Adresse e-mail | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations personnelles › Nom | Oui | Non | Non | Facultative | Gestion du compte, Fonctionnalités de l’appli |
| Informations personnelles › ID utilisateur | Oui | Non | Non | Obligatoire | Gestion du compte |
| Informations financières › Historique des achats | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Photos et vidéos › Photos | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |
| Photos et vidéos › Vidéos | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Messages › Autres messages dans l’appli | Oui | Non | Non | Facultative | Fonctionnalités de l’appli |
| Activité dans les applis › Autre contenu généré par l’utilisateur | Oui | Non | Non | Obligatoire | Fonctionnalités de l’appli |

Ne coche rien d'autre : l'app n'a ni mesure d'audience, ni rapport de plantage, ni traceur.
« Partagée » ne compte pas les sous-traitants qui travaillent pour toi (hébergeur, Stripe, RevenueCat) : seulement les données remises à un tiers pour son propre usage.

## 3. Fiche Play Store principale (Croissance › Présence sur le Play Store)

**Nom de l'application** (10 / 30 caractères)
```text
FlashEvent
```
**Description courte** (76 / 80 caractères)
```text
Un QR code sur les tables et toutes les photos de tes invités dans un album.
```
**Description complète** (1525 / 4000 caractères)
```text
FlashEvent : l'événement en un clin d'œil, toutes les photos en un lieu.

Tu crées ton événement en une minute, tu imprimes la carte avec son QR code et tu la poses sur les tables. Tes invités scannent, choisissent leurs photos et vidéos et les envoient en qualité originale depuis leur téléphone : pas d'application à installer, pas de compte à créer.

CE QUE TU PEUX FAIRE
• Créer un événement : mariage, anniversaire, baptême, voyage entre amis
• Imprimer la carte de table avec le QR code et le code d'accès
• Recevoir les photos en qualité originale, même par dizaines à la fois, avec reprise automatique si le réseau coupe
• Afficher un diaporama en direct sur un écran ou un vidéoprojecteur (Premium)
• Masquer une photo d'un geste, ou tout valider avant publication (Premium)
• Recueillir les mots doux de tes invités dans le livre d'or
• Télécharger tout l'album en un seul fichier ZIP

GRATUIT OU PREMIUM
L'offre Gratuite accueille un événement et jusqu'à 150 photos, gardées un mois, avec un bandeau publicitaire discret. Premium débloque les photos illimitées, les vidéos, le diaporama, la modération avant publication et garde l'album 12 mois. Un événement passé en Premium le reste jusqu'à son expiration.

TES SOUVENIRS RESTENT LES TIENS
L'album est privé : seules les personnes qui ont le code y accèdent. Les photos ne sont jamais revendues ni utilisées pour de la publicité, et l'album est effacé automatiquement à son expiration. Tu peux supprimer ton compte et tous tes albums depuis l'app, à tout moment.
```

**Éléments graphiques** (générés par `node outils/store-visuels.js`, dossier `store/visuels/google-play/`) :

| Élément | Fichier | Exigence |
| --- | --- | --- |
| Icône de l'application | `icone-512.png` | PNG 512 × 512, 1 Mo au plus |
| Image de présentation | `banniere-1024x500.png` | PNG ou JPEG 1024 × 500, sans transparence |
| Captures d'écran du téléphone | `telephone/*.png` | 2 à 8, 1080 × 1920 |
| Captures pour tablette 7" et 10" | `tablette-10/*.png` | facultatif, 1600 × 2560 (les mêmes pour 7" et 10") |

## 4. Paramètres du Play Store

| Champ | Réponse |
| --- | --- |
| Catégorie | Photographie (Photography) |
| Tags | jusqu'à 5, à choisir dans la liste de la console (proches de : mariage, photos, invités, QR code, album) |
| Adresse e-mail | ⟦contact@ton-domaine.fr⟧ |
| Site Web | ⟦https://flashevent.onrender.com⟧ |
| Téléphone | (facultatif) |

## 5. Abonnements (Monétiser › Produits › Abonnements)

Un abonnement par palier payant, avec un **forfait de base** par période (renouvellement automatique). Les identifiants
ne changent plus une fois créés. Dans RevenueCat, chaque produit donne le droit (entitlement) qui porte l'**id du palier** :
c'est ce que le socle lit dans le webhook (`APP_URL/api/offre/revenuecat`).

| Abonnement | Identifiant du produit | Prix | Essai gratuit | Droit RevenueCat (entitlement) |
| --- | --- | --- | --- | --- |
| Premium mensuel | `premium_mensuel` | 9,99 € TTC / mois | — | `premium` |
| Premium annuel | `premium_annuel` | 74,99 € TTC / an | — | `premium` |

Prix : saisis le prix TTC en euros pour la France, laisse Google convertir pour les autres pays.

## 6. Versions

1. **Test interne** (Tests › Test interne) : importe le fichier `.aab` construit depuis l'Atelier (App mobile), ajoute ton adresse comme testeur.
2. **Test fermé** : obligatoire pour un **compte personnel** créé après novembre 2023 : **12 testeurs pendant 14 jours** avant de pouvoir demander l'accès à la production.
3. **Production** › Créer une version › même `.aab` › notes de version (31 / 500 caractères) :
```text
Première version de FlashEvent.
```
4. Envoyer pour examen. La première revue prend souvent plusieurs jours.
