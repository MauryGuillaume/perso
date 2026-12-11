/* ==========================================================================
   ab-veille-140.js — veille technologique : programme du 10 décembre 2026 au
   31 janvier 2027 (v1.40)
   159 idées entièrement neuves (53 très simples, 53 intermédiaires, 53 complètes),
   absentes du catalogue d'avant et des apps déjà créées dans l'Atelier ; chacune
   avec ses concurrents et sa différence. Elles sont écrites en fiches courtes
   (ab-veille-140-simples.js, -intermediaires.js, -completes.js) que V.idee140
   complète (écrans, données, stack, kits, coûts…) selon le niveau.
   Chaque jour du programme reçoit une idée de chaque niveau, dans l'ordre des
   fichiers : V.PROGRAMME_140 = { 'AAAA-MM-JJ': { simple, intermediaire, avance } }.
   ========================================================================== */
(function () {
  const V = AB.veille;
  const KITS_COMPLETE = V.KITS_BASE.concat(['socle-pwa', 'bases-donnees']);
  const VERIFIE = '2026-12-10';
  V.DEBUT_140 = '2026-12-10';
  V.FIN_140 = '2027-01-31';

  /** Concurrents et différence : c = [[nom, ce qu'il fait bien, ce qui lui manque, prix?], …] */
  V.X140 = (verdict, c, angle, ajouts, resume) => ({
    verdict, resume: resume || '', angle, ajouts, verifie: VERIFIE, methode: 'catalogue', sources: [],
    concurrents: c.map(([nom, quoi, limite, prix]) => ({ nom, quoi: quoi || '', limite: limite || '', prix: prix || '', url: '' }))
  });

  const court = f => f.split(/ [(:–-] |[(:,]/)[0].trim();
  const DEFAUTS = {
    simple: i => ({
      serveur: false, duree: '1 à 3 jours', stack: V.STACK_PWA, kits: V.KITS_PWA, roles: 'aucun compte.',
      donnees: [`${i.id} (IndexedDB) : éléments saisis, dates, photos réduites`, 'reglages (localStorage) : préférences, rappels'],
      api: ['Aucune : tout fonctionne sur l’appareil, même hors ligne'], services: ['Aucun'],
      monetisation: { modele: 'Achat unique', prix: i.prix || 'Gratuit pour l’essentiel ; 2,99 € une fois pour les fonctions avancées', objectif: '≈ 3 000 à 6 000 €/an' },
      couts: '0 €',
      risques: ['Visibilité sur les stores : mettre la différence dans le titre et les captures', 'Données seulement sur l’appareil : proposer un export de sauvegarde'],
      evolutions: ['Widget écran d’accueil', 'Synchronisation entre appareils (avec un petit serveur)']
    }),
    intermediaire: i => ({
      serveur: !!i.serveur, duree: '3 jours à 1 semaine', stack: i.serveur ? V.STACK : V.STACK_PWA, kits: i.serveur ? V.KITS_BASE.concat(['socle-pwa']) : V.KITS_PWA,
      roles: 'aucun compte (ou compte facultatif pour sauvegarder).',
      donnees: i.serveur ? ['Sur l’appareil : historique, favoris, réglages (IndexedDB)', 'Serveur : cache des réponses des API, aucune donnée personnelle conservée'] : ['Sur l’appareil : historique, favoris, réglages (IndexedDB)', 'Cache des réponses des API (Cache Storage)'],
      api: ['API publiques appelées depuis l’app'], services: i.serveur ? ['IA : Gemini (offre gratuite au départ) ou Claude', 'Hébergement Render gratuit au départ'] : ['API publiques gratuites'],
      monetisation: { modele: 'Freemium', prix: i.prix || 'Gratuit ; 1,99 €/mois ou 14,99 €/an pour les alertes et les fonctions avancées', objectif: '≈ 5 000 à 12 000 €/an' },
      couts: '0 € au départ',
      risques: ['Dépendance à une source de données : afficher la date et la source, prévoir un repli', 'Visibilité : mettre la différence en avant dès l’icône et le titre'],
      evolutions: ['Notifications intelligentes', 'Version montre connectée']
    }),
    avance: i => ({
      serveur: true, duree: '2 à 3 semaines', stack: V.STACK, kits: KITS_COMPLETE,
      roles: 'membre, administrateur du groupe, modérateur.',
      donnees: ['comptes(id, email, nom, verifie, cree_le)', 'groupes(id, nom, code_invitation, proprietaire)', 'membres(groupe, compte, role)',
        `${i.id.replace(/-/g, '_')}(id, groupe, auteur, contenu, statut, cree_le)`, 'signalements(id, cible, motif, statut)'],
      api: ['Comptes, invitations et groupes (kit App complète)', 'CRUD /api/… des éléments propres à l’app', 'Notifications push : Firebase Cloud Messaging', 'Administration et modération (onglet Gestion de l’Atelier)'],
      services: ['Brevo : 300 emails/jour gratuits', 'Firebase Cloud Messaging : gratuit', 'Cloudflare R2 : 10 Go gratuits pour les photos'],
      monetisation: { modele: 'Freemium', prix: i.prix || 'Gratuit pour un petit groupe ; 2,99 €/mois pour les groupes plus grands et les fonctions avancées', objectif: '≈ 10 000 à 20 000 €/an' },
      couts: '0 € au départ',
      risques: ['Effet réseau : démarrer par un petit cercle (une école, un immeuble, un groupe d’amis)', 'Contenus entre utilisateurs : signalement, modération, CGU (règlement européen DSA)'],
      evolutions: ['Paiements entre membres (Stripe)', 'Version pour d’autres pays']
    })
  };

  /**
   * Complète une fiche courte. i : { id, icone, categorie, titre, accroche, cible, probleme, solution, pourquoi,
   * fonctionnalites[], mvp, existant, (api, services, serveur, prix, ecrans, etapes) }.
   */
  V.idee140 = function (niveau, i) {
    const d = DEFAUTS[niveau](i);
    const f = Object.assign({ niveau, lot: '140' }, d, i);
    f.serveur = niveau === 'simple' ? false : niveau === 'avance' ? true : !!i.serveur;
    if (i.api) f.api = i.api;
    f.ecrans = i.ecrans || ['Accueil'].concat((i.fonctionnalites || []).slice(0, 4).map(court)).concat([niveau === 'avance' ? 'Mon compte et administration' : 'Réglages']);
    f.etapes = i.etapes || [];
    f.evolutions = i.evolutions || d.evolutions;
    return f;
  };

  /** Ajoute un lot de fiches courtes d'un niveau au catalogue. */
  V.ajouter140 = (niveau, liste) => liste.forEach(i => V.CATALOGUE.push(V.idee140(niveau, i)));

  /** Programme : le n-ième jour à partir du 10 décembre reçoit la n-ième idée de chaque niveau. */
  V.programme140 = function () {
    if (V.PROGRAMME_140) return V.PROGRAMME_140;
    const parNiveau = {};
    V.NIVEAUX_ORDRE.forEach(n => { parNiveau[n] = V.CATALOGUE.filter(i => i.lot === '140' && i.niveau === n); });
    const p = {};
    const d = new Date(V.DEBUT_140 + 'T12:00:00');
    for (let k = 0; ; k++) {
      const jour = V.jour(d);
      if (jour > V.FIN_140) break;
      const j = {};
      V.NIVEAUX_ORDRE.forEach(n => { if (parNiveau[n][k]) j[n] = parNiveau[n][k].id; });
      if (Object.keys(j).length) p[jour] = j;
      d.setDate(d.getDate() + 1);
    }
    return (V.PROGRAMME_140 = p);
  };
})();
