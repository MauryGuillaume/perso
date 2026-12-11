<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 2227bde457cac389 -->
# Dossier des stores — Assiett' : repas et courses

Tout ce qu'il faut pour publier Assiett' : repas et courses sur **Google Play** et l'**App Store** (kit « App complète » 1.6.0, KIT.md § 18).
Seul `store.json` se modifie à la main ; le reste se régénère avec `node outils/store-app.js`.

| Fichier | Contenu |
| --- | --- |
| `store.json` | **La fiche** : textes, catégorie, public, contenu, données collectées, compte de démo, captures à faire |
| `PUBLIER.md` | La liste complète, dans l'ordre : comptes, mise en ligne, app mobile, visuels, envois |
| `GOOGLE-PLAY.md` | Chaque champ de la Play Console : fiche, sécurité des données, classification, public cible, accès, annonces, abonnements |
| `APP-STORE.md` | Chaque champ d'App Store Connect : fiche, confidentialité de l'app, classification par âge, notes de revue, abonnements |
| `visuels/` | Icônes, bannière Play et captures aux tailles exactes (`node outils/store-visuels.js postgres://…`) |
| `../public/confidentialite.html` | Politique de confidentialité → ⟦https://assiett.ton-domaine.fr⟧/confidentialite.html |
| `../public/support.html` | Aide et contact → ⟦https://assiett.ton-domaine.fr⟧/support.html |
| `../public/suppression-compte.html` | Suppression du compte (exigée par Google Play) → ⟦https://assiett.ton-domaine.fr⟧/suppression-compte.html |
| `../public/conditions.html` | Conditions d'utilisation → ⟦https://assiett.ton-domaine.fr⟧/conditions.html |

## État au 16 novembre 2026

- ! règle 30 : à remplir avant de publier, encore des ⟦…⟧ : editeur.nom, editeur.email, editeur.adresse, copyright, urls.app, soustraitants.0.nom … (+5)

Ces pages et ces déclarations décrivent ce que fait l'app : **relis-les** (surtout la confidentialité et les conditions)
et fais-les valider si l'app traite des données sensibles.
