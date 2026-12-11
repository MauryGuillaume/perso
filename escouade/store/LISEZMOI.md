<!-- Généré par outils/store-app.js — ne pas modifier : change store/store.json puis relance l'outil. store-empreinte: 4e9f9e90f6e0264c -->
# Dossier des stores — Escouade

Tout ce qu'il faut pour publier Escouade sur **Google Play** et l'**App Store** (kit « App complète » 1.6.0, KIT.md § 18).
Seul `store.json` se modifie à la main ; le reste se régénère avec `node outils/store-app.js`.

| Fichier | Contenu |
| --- | --- |
| `store.json` | **La fiche** : textes, catégorie, public, contenu, données collectées, compte de démo, captures à faire |
| `PUBLIER.md` | La liste complète, dans l'ordre : comptes, mise en ligne, app mobile, visuels, envois |
| `GOOGLE-PLAY.md` | Chaque champ de la Play Console : fiche, sécurité des données, classification, public cible, accès, annonces, abonnements |
| `APP-STORE.md` | Chaque champ d'App Store Connect : fiche, confidentialité de l'app, classification par âge, notes de revue, abonnements |
| `visuels/` | Icônes, bannière Play et captures aux tailles exactes (`node outils/store-visuels.js postgres://…`) |
| `../public/confidentialite.html` | Politique de confidentialité → ⟦https://escouade.onrender.com⟧/confidentialite.html |
| `../public/support.html` | Aide et contact → ⟦https://escouade.onrender.com⟧/support.html |
| `../public/suppression-compte.html` | Suppression du compte (exigée par Google Play) → ⟦https://escouade.onrender.com⟧/suppression-compte.html |
| `../public/conditions.html` | Conditions d'utilisation → ⟦https://escouade.onrender.com⟧/conditions.html |

## État au 8 décembre 2026

- ! règle 30 : à remplir avant de publier, encore des ⟦…⟧ : editeur.nom, editeur.email, editeur.adresse, copyright, urls.app, revue.contact.prenom … (+3)
- ! règle 28 : données de santé : remplis aussi la déclaration « Applis de santé » de Google Play, et vérifie que l’app ne fait pas de diagnostic (règle 1.4.1 d’Apple)

Ces pages et ces déclarations décrivent ce que fait l'app : **relis-les** (surtout la confidentialité et les conditions)
et fais-les valider si l'app traite des données sensibles.
