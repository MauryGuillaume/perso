/* ==========================================================================
   ab-veille-couts.js — coûts détaillés d'une idée d'app (v1.38.2)
   Principe : démarrer gratuitement (ou au plus bas) avec les offres gratuites des
   services, puis passer aux offres payantes poste par poste quand l'app rapporte.
   V.couts(idee) → { depart: [{ poste, offre, prix }], totalDepart, unique,
                     evolution: [{ quand, action, prix }], totalEnsuite }
   Une idée peut fournir son propre détail (champ couts_detail, ex. idée de l'IA) ;
   sinon il est déduit de ce qu'elle utilise (serveur, IA, photos, emails, paiement…).
   Les prix sont indicatifs (fin 2026) : à vérifier sur le site de chaque service.
   ========================================================================== */
(function () {
  const V = AB.veille;

  /** Ce que l'idée utilise, d'après ses textes. */
  function besoins(i) {
    const t = JSON.stringify([i.api, i.services, i.donnees, i.stack, i.fonctionnalites, i.etapes, i.monetisation]).toLowerCase();
    const a = re => re.test(t);
    return {
      serveur: !!i.serveur,
      ia: a(/claude|gemini|whisper|transcription|\bl’ia\b|\bl'ia\b|par l’ia|api claude|openai/) && !!i.serveur,
      stockage: !!i.serveur && a(/photo|audio|s3|stockage|documents|image/),
      emails: !!i.serveur && a(/email|e-mail|brevo|courriel|invitation/),
      push: a(/push|firebase|apns|notification/),
      sms: a(/\bsms\b/),
      stripe: a(/stripe/),
      achatsIntegres: a(/achat intégré|achats intégrés|revenuecat|in-app/),
      carte: a(/maptiler|leaflet|maplibre|carte ign|tuiles/),
      tempsReel: a(/websocket|temps réel/) && !!i.serveur,
      plantnet: a(/plantnet|pl@ntnet/)
    };
  }

  V.couts = function (i) {
    const d = i.couts_detail;
    if (d && Array.isArray(d.depart) && d.depart.length) {
      return { depart: d.depart, evolution: d.evolution || [], totalDepart: d.totalDepart || '', unique: d.unique || '', totalEnsuite: d.totalEnsuite || i.couts || '' };
    }
    const b = besoins(i);
    const depart = [], evolution = [];
    const L = (poste, offre, prix) => depart.push({ poste, offre, prix });
    const E = (quand, action, prix) => evolution.push({ quand, action, prix });

    if (!b.serveur) {
      L('Hébergement de l’app web', 'Cloudflare Pages, Netlify ou GitHub Pages (offre gratuite)', '0 €');
      L('Données', 'Sur le téléphone de l’utilisateur (IndexedDB) : rien à payer', '0 €');
    } else {
      L('Serveur Node.js', 'Render, offre gratuite (s’endort après 15 min sans visite, réveil en ~30 s)', '0 €');
      L('Base PostgreSQL', 'Neon, offre gratuite (0,5 Go, région Europe) ou Supabase gratuit', '0 €');
      L('Sauvegardes', 'Historique de restauration court inclus dans Neon gratuit + export pg_dump chaque semaine sur ton ordinateur', '0 €');
      E('Dès les premiers utilisateurs réguliers', 'Serveur Render Starter : plus de mise en veille, réponse immédiate', '≈ 7 €/mois');
      E('Base > 0,5 Go ou besoin de restauration à l’instant près', 'Neon payant (ou PostgreSQL Render)', '≈ 7 à 20 €/mois');
    }
    L('Adresse web', i.serveur ? 'Sous-domaine gratuit (mon-app.onrender.com)' : 'Sous-domaine gratuit (mon-app.pages.dev)', '0 €');
    E('Quand l’app a un nom définitif', 'Nom de domaine .fr ou .com', '≈ 10 €/an');
    if (b.ia) {
      L('Intelligence artificielle', 'Google Gemini, offre gratuite (quota par minute et par jour)', '0 €');
      E('Quand le quota gratuit ne suffit plus', 'Gemini ou Claude payants à l’usage, avec un quota par utilisateur dans l’app', '≈ 0,2 à 1 € par utilisateur actif/mois');
    }
    if (b.stockage) {
      L('Photos et fichiers', 'Cloudflare R2, offre gratuite (10 Go)', '0 €');
      E('Au-delà de 10 Go', 'Cloudflare R2 payant', '≈ 0,015 €/Go/mois');
    }
    if (b.emails) {
      L('Envoi d’emails', 'Brevo, offre gratuite (300 emails/jour)', '0 €');
      E('Au-delà de 300 emails/jour', 'Brevo Starter', '≈ 9 €/mois');
    }
    if (b.push) L('Notifications', b.serveur ? 'Firebase Cloud Messaging (gratuit)' : 'Notifications locales du téléphone (gratuit)', '0 €');
    if (b.sms) {
      L('Vérification des comptes', 'Par email au départ (gratuit) plutôt que par SMS', '0 €');
      E('Si la fraude augmente', 'Vérification par SMS', '≈ 0,05 € par SMS');
    }
    if (b.carte) L('Cartes', 'Fonds IGN ou OpenStreetMap (gratuits), MapTiler offre gratuite si besoin', '0 €');
    if (b.plantnet) L('Reconnaissance de plantes', 'API Pl@ntNet, offre gratuite (500 identifications/jour)', '0 €');
    if (b.tempsReel) L('Temps réel (WebSocket)', 'Sur le même serveur Render (gratuit ; coupé pendant la mise en veille)', '0 €');
    if (b.stripe) L('Paiement en ligne', 'Stripe : aucun abonnement, commission seulement sur les ventes', '1,5 % + 0,25 € par paiement');
    if (b.achatsIntegres) L('Achats dans l’app', 'Apple et Google : commission seulement sur les ventes (programme petites entreprises)', '15 % des ventes');
    L('Publication Android', 'Google Play : compte développeur', '25 $ une fois (≈ 23 €)');
    L('Publication iPhone', 'Au départ : app web installable depuis Safari (gratuit)', '0 €');
    E('Dès que l’app rapporte ≈ 10 €/mois', 'Compte développeur Apple pour publier sur l’App Store', '99 $/an (≈ 8 €/mois)');

    return {
      depart, evolution,
      totalDepart: '0 €/mois',
      unique: '25 $ une fois (Google Play)',
      totalEnsuite: i.serveur && i.couts ? `${i.couts}` : ''
    };
  };

  /** Texte court pour le prompt de création. */
  V.coutsPourPrompt = function (i) {
    const c = V.couts(i);
    return `démarrer gratuitement (${c.totalDepart}, ${c.unique}) avec : ${c.depart.map(x => `${x.poste} → ${x.offre} (${x.prix})`).join(' ; ')}. `
      + `Ne rien choisir qui oblige à payer au lancement ; le code doit permettre de passer ensuite aux offres payantes sans réécriture : ${c.evolution.map(x => `${x.quand} : ${x.action} (${x.prix})`).join(' ; ')}.`;
  };
})();
