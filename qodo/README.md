# Qodo — Vos QR codes, simples et sûrs

PWA mobile en HTML, CSS et JavaScript vanilla, construite sur le **kit « Socle PWA » v2.0**.
Un scanner qui montre l'adresse réelle avant de l'ouvrir et signale les liens douteux, et un créateur de QR codes
statiques (sans redirection, valables pour toujours). Tout reste sur le téléphone : aucun serveur, aucun service externe.

**Version 1.0.0** : scanner (caméra et image), aperçu d'adresse et alertes, création lien et wifi avec export PNG, historique local.

## Lancement en local (Node 18+)

```bash
node outils/servir.js . 8080        # puis http://localhost:8080
node outils/verifier-pwa.js .       # recette → « Conforme »
```

Sur téléphone, la caméra exige **https** (ou `localhost`). Pour tester sur le réseau local, passez par un tunnel https
(par exemple `npx localtunnel --port 8080` ou `cloudflared tunnel --url http://localhost:8080`), ou utilisez « Choisir une image ».

## Déploiement

L'app est **statique** : copiez le dossier sur n'importe quel hébergement **https** (Netlify, Cloudflare Pages, GitHub Pages,
OVH, o2switch…). Aucun build, aucune variable, aucune base de données côté serveur.

- Ne déployez pas `outils/` (outils de développement), c'est sans danger s'il y reste.
- La CSP est déclarée dans `index.html`. Si l'hébergeur ajoute ses propres en-têtes, gardez `media-src 'self' blob: mediastream:`.
- L'app fonctionne dans un sous-dossier (`start_url` et chemins relatifs).

## Mise à jour

1. Modifiez les fichiers.
2. **Changez `VERSION` dans `sw.js`** (ex. `qodo-v1.0.1`) : sinon les téléphones gardent l'ancienne version.
3. Si vous ajoutez un fichier, ajoutez-le à `FICHIERS` dans `sw.js`.
4. `node outils/verifier-pwa.js .` → « Conforme », puis redéployez. La nouvelle version s'affiche à la réouverture de l'app.

## Variables et réglages

Qodo n'a **aucune variable d'environnement** (pas de serveur). Les réglages sont dans le code :

| Clé | Fichier | Rôle | Obligatoire | Défaut | Secrète |
|---|---|---|---|---|---|
| `VERSION` | `sw.js` | Nom du cache ; à changer à chaque livraison | oui | `qodo-v1.0.0` | non |
| `FICHIERS` | `sw.js` | Fichiers mis en cache pour le hors ligne | oui | tous les fichiers de l'app | non |
| `RACCOURCISSEURS` | `qodo-analyse.js` | Domaines de liens raccourcis signalés | oui | ~40 domaines | non |
| `EXTENSIONS_DOUTEUSES` | `qodo-analyse.js` | Extensions de domaine signalées | oui | .zip, .mov, .xyz, .top… | non |
| `MARQUES` | `qodo-analyse.js` | Marques souvent imitées → domaines officiels | oui | PayPal, Amazon, Ameli, impots.gouv… | non |
| `--primaire`, `--accent`… | `style.css` | Charte (aucune couleur en dur ailleurs) | oui | `#0F766E`, `#14B8A6`, `#F59E0B` | non |
| `--qr-fonce`, `--qr-clair` | `style.css` | Couleurs des QR codes créés | oui | `#0B1F1D` sur `#FFFFFF` | non |

## Structure

| Fichier | Rôle |
|---|---|
| `index.html` | Coquille du socle (barre, `#vue`, onglets, toast), CSP |
| `style.css` | Charte Qodo + classes du socle + styles des écrans |
| `app.js` | Socle : `appli.esc`, `appli.api` (non utilisé), `appli.toast`, routeur ; + `copier`, `partager`, `date` |
| `ecran-scanner.js` | Onglet **Scanner** : caméra arrière, lampe si dispo, « Choisir une image » |
| `ecran-resultat.js` | **Résultat** (`#/resultat/<id>`) : contenu décodé, adresse complète, verdict, actions |
| `ecran-creer.js` | Onglet **Créer** (`#/creer/lien`, `#/creer/wifi`) : formulaire, aperçu, PNG, partage |
| `ecran-historique.js` | Onglet **Historique** : filtres, suppression, tout effacer |
| `qodo-analyse.js` | Type de contenu, analyse des liens, wifi / vCard / MECARD / iCal / mailto / tel / sms / geo |
| `qodo-donnees.js` | IndexedDB `qodo` → magasin `historique` { id, contenu, type, date, origine } |
| `qodo-qr.js` | Lecture (BarcodeDetector, repli jsQR chargé à la demande) et dessin des QR codes |
| `qodo-icones.js` | Pictogrammes SVG |
| `lib/jsqr.js` | jsQR 1.4.0 (Apache-2.0) |
| `lib/qrcode.js` | qrcode-generator 1.4.4 (MIT) |

## Analyse des liens

Un lien est « À vérifier » s'il présente au moins un de ces signes, affichés en clair : raccourcisseur, `http://`, adresse IP,
punycode (`xn--`), `@` dans l'adresse, extension douteuse, port inhabituel, plus de 4 sous-domaines, fichier d'application
(.apk, .exe…), nom de marque hors de ses domaines officiels. Les schémas `javascript:`, `data:`, `file:`, `intent:`… sont bloqués.
**La détection est imparfaite** : l'adresse complète est toujours affichée, nom du site surligné.

## Licences

Voir `LICENCES.md`.
