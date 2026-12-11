/* app/app.js — Escouade : défis entre proches (pas, distance, minutes actives, régularité), invitation par lien,
   classement du jour et de la période, équipes, réactions, trophées, anti-triche, défis publics saisonniers, notifications.
   Kit « App complète » (KIT.md) : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.

   nom, version      identité (le nom affiché peut être changé par APP_NOM ou le réglage partagé app_nom)
   variables         rafraîchissement du classement, fuseau, Firebase Cloud Messaging (notifications de l'app mobile)
   roles             aucun rôle métier : organisateur / participant est une colonne de « participants »
   offre             Gratuit (avec pub, tout débloqué) puis Premium (sans pub)
   tables, rgpd, reglages, routes(r, ctx), demarrage(ctx) */
'use strict';
const crypto = require('crypto');

/* ======================================================================== Référentiels */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = ['pas', 'distance', 'minutes', 'regularite'];
const REGLES = ['cumul', 'objectif'];
const SOURCES = ['manuel', 'sante', 'health_connect'];
const EMOJIS = ['👏', '🔥', '💪', '🏆', '😂', '🚀'];
const AVATARS = ['🏃', '🚶', '🏃‍♀️', '🚴', '🏊', '🧗', '⛹️', '🤸', '🧘', '🥾', '⚡', '🔥', '🦊', '🐻', '🐼', '🐯', '🦁', '🐸', '🐧', '🦄', '🐙', '🌟', '🚀', '🏆'];
const TROPHEES = {
  premier_defi: { libelle: 'Premier défi', description: 'Rejoins ou crée ton premier défi', icone: '🎯' },
  '10k': { libelle: '10 000 pas', description: 'Fais 10 000 pas en une journée', icone: '👟' },
  serie_7: { libelle: 'Série de 7', description: 'Atteins ton objectif 7 jours d’affilée', icone: '🔥' },
  serie_30: { libelle: 'Série de 30', description: 'Atteins ton objectif 30 jours d’affilée', icone: '🌋' },
  marathon: { libelle: 'Marathon', description: 'Cumule 42,195 km', icone: '🏅' },
  supporter: { libelle: 'Supporter', description: 'Envoie 20 encouragements', icone: '📣' },
  podium: { libelle: 'Podium', description: 'Termine un défi dans les 3 premiers', icone: '🥉' },
  victoire: { libelle: 'Victoire', description: 'Gagne un défi', icone: '🏆' },
  equipe_gagnante: { libelle: 'Équipe gagnante', description: 'Termine un défi dans l’équipe en tête', icone: '🤝' }
};
const UNITE = { pas: 'pas', distance: 'm', minutes: 'min', regularite: 'jours' };

/* Jour (aaaa-mm-jj) dans un fuseau, et calculs de dates sans fuseau (midi UTC : pas de saut d'heure). */
function jourDans(fuseau, d = new Date()) {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: fuseau, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
  catch (e) { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
}
const versDate = iso => { const [a, m, j] = String(iso).split('-').map(Number); const d = new Date(Date.UTC(a, m - 1, j, 12)); return d.getUTCFullYear() === a && d.getUTCMonth() === m - 1 && d.getUTCDate() === j ? d : null; };
const versIso = d => d.toISOString().slice(0, 10);
const decaler = (iso, n) => { const d = versDate(iso); d.setUTCDate(d.getUTCDate() + n); return versIso(d); };
const ecart = (a, b) => Math.round((versDate(b) - versDate(a)) / 864e5);
const isoDe = v => v instanceof Date ? `${v.getFullYear()}-${String(v.getMonth() + 1).padStart(2, '0')}-${String(v.getDate()).padStart(2, '0')}` : String(v).slice(0, 10);
const nouveauJeton = () => crypto.randomBytes(24).toString('base64url');

/* ======================================================================== Notifications (Firebase Cloud Messaging, API HTTP v1)
   Aucune dépendance : jeton d'accès Google signé en RS256 avec le compte de service (FCM_COMPTE_SERVICE), gardé 50 minutes. */
const fcm = { jeton: null, expire: 0 };
function compteService(env) {
  const brut = String(env.get('FCM_COMPTE_SERVICE') || '').trim();
  if (!brut) return null;
  try { return JSON.parse(brut.startsWith('{') ? brut : Buffer.from(brut, 'base64').toString('utf8')); } catch (e) { return null; }
}
async function jetonGoogle(env) {
  if (fcm.jeton && Date.now() < fcm.expire) return fcm.jeton;
  const cs = compteService(env);
  if (!cs || !cs.client_email || !cs.private_key) return null;
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const t = Math.floor(Date.now() / 1000);
  const corps = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: cs.client_email, scope: 'https://www.googleapis.com/auth/firebase.messaging', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 })}`;
  const signature = crypto.createSign('RSA-SHA256').update(corps).sign(cs.private_key).toString('base64url');
  const rep = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${corps}.${signature}` }), signal: AbortSignal.timeout(8000) });
  if (!rep.ok) throw new Error('jeton Google refusé (' + rep.status + ')');
  const d = await rep.json();
  fcm.jeton = d.access_token; fcm.expire = Date.now() + 50 * 60e3;
  return fcm.jeton;
}
/** Envoie une notification aux téléphones des comptes (s'ils l'acceptent). Ne lève jamais d'erreur : la notification est un plus. */
async function notifier({ base, env }, comptes, titre, texte, lien) {
  try {
    const projet = env.get('FCM_PROJET');
    const ids = [...new Set((comptes || []).filter(Boolean))];
    if (!projet || !ids.length) return 0;
    const appareils = await base.lignes(`select a.id, a.jeton_push from appareils a left join profils p on p.compte_id = a.compte_id
      where a.compte_id = any($1::uuid[]) and coalesce(p.notifications, true)`, [ids]);
    if (!appareils.length) return 0;
    const jeton = await jetonGoogle(env);
    if (!jeton) return 0;
    let envoyes = 0;
    for (const a of appareils) {
      const rep = await fetch(`https://fcm.googleapis.com/v1/projects/${encodeURIComponent(projet)}/messages:send`, {
        method: 'POST', headers: { Authorization: 'Bearer ' + jeton, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(8000),
        body: JSON.stringify({ message: { token: a.jeton_push, notification: { title: String(titre).slice(0, 80), body: String(texte).slice(0, 200) }, data: { lien: String(lien || '#/accueil') } } })
      }).catch(() => null);
      if (rep && rep.ok) envoyes++;
      else if (rep && (rep.status === 404 || rep.status === 400)) await base.requete('delete from appareils where id = $1', [a.id]).catch(() => {});
    }
    return envoyes;
  } catch (e) { console.error('[notifications] ' + e.message); return 0; }
}

/* ======================================================================== Réglages (Atelier › Réglages), relus toutes les 60 s */
const REGLAGES = [
  { cle: 'plafond_pas', libelle: 'Plafond de pas par jour (anti-triche)', type: 'entier', defaut: 60000 },
  { cle: 'plafond_distance_m', libelle: 'Plafond de distance par jour, en mètres (anti-triche)', type: 'entier', defaut: 60000 },
  { cle: 'plafond_minutes', libelle: 'Plafond de minutes actives par jour (anti-triche)', type: 'entier', defaut: 600 },
  { cle: 'conservation_activites_mois', libelle: 'Conservation des activités, en mois (politique de confidentialité)', type: 'entier', defaut: 13 },
  { cle: 'reactions_par_jour', libelle: 'Réactions qu’un compte peut envoyer par jour dans un défi', type: 'entier', defaut: 50 }
];
const cacheReglages = { valeurs: null, lu: 0 };
async function reglages(base) {
  if (cacheReglages.valeurs && Date.now() - cacheReglages.lu < 60e3) return cacheReglages.valeurs;
  const enBase = Object.fromEntries((await base.lignes('select cle, valeur from reglages where cle = any($1)', [REGLAGES.map(r => r.cle)])).map(x => [x.cle, x.valeur]));
  const v = {};
  for (const r of REGLAGES) { const n = Number(enBase[r.cle]); v[r.cle] = Number.isFinite(n) && n > 0 ? Math.round(n) : r.defaut; }
  cacheReglages.valeurs = v; cacheReglages.lu = Date.now();
  return v;
}

/* ======================================================================== Classement d'un défi (calculé, aucune table) */
async function classement(base, d, jour, aujourdhui) {
  const finCompte = d.fin < aujourdhui ? d.fin : aujourdhui;
  const lignes = await base.lignes(`
    with p as (
      select pa.compte_id, pa.equipe, pa.role, coalesce(pr.pseudo, 'Participant') as pseudo, coalesce(pr.avatar, '🏃') as avatar
      from participants pa left join profils pr on pr.compte_id = pa.compte_id
      where pa.defi_id = $1 and pa.quitte_le is null),
    a as (
      select ac.compte_id, ac.jour, ac.pas, ac.distance_m, ac.minutes,
        case $4 when 'pas' then ac.pas when 'distance' then ac.distance_m when 'minutes' then ac.minutes else (ac.pas >= coalesce($5::int, 1))::int end as v
      from activites ac join p on p.compte_id = ac.compte_id
      where ac.jour between $2::date and $3::date
        and not exists (select 1 from signalements s where s.defi_id = $1 and s.cible_id = ac.compte_id and s.jour = ac.jour and s.statut = 'retenu')),
    c as (select compte_id, jour, sum(v) over (partition by compte_id order by jour) as cumul from a),
    t as (select compte_id, sum(v)::bigint as total from a group by compte_id),
    att as (select compte_id, min(jour) as atteint from c where cumul >= $6 group by compte_id)
    select p.compte_id, p.equipe, p.role, p.pseudo, p.avatar, coalesce(t.total, 0)::bigint as total, att.atteint,
      coalesce(case $4 when 'distance' then j.distance_m when 'minutes' then j.minutes else j.pas end, 0) as jour_valeur,
      coalesce(j.v, 0) as jour_v
    from p left join t on t.compte_id = p.compte_id left join att on att.compte_id = p.compte_id
      left join a j on j.compte_id = p.compte_id and j.jour = $7::date`,
  [d.id, d.debut, finCompte, d.type, d.objectif_jour, d.objectif, jour]);
  const ls = lignes.map(l => Object.assign(l, { total: Number(l.total), jour_valeur: Number(l.jour_valeur), atteint: l.atteint ? isoDe(l.atteint) : null }));
  const periode = ls.slice().sort((x, y) => d.regle === 'objectif'
    ? ((x.atteint ? 0 : 1) - (y.atteint ? 0 : 1)) || String(x.atteint || '').localeCompare(String(y.atteint || '')) || y.total - x.total || x.pseudo.localeCompare(y.pseudo)
    : y.total - x.total || x.pseudo.localeCompare(y.pseudo));
  let rang = 0, prec = null;
  periode.forEach((l, i) => { const cle = d.regle === 'objectif' ? `${l.atteint}|${l.total}` : String(l.total); if (cle !== prec) { rang = i + 1; prec = cle; } l.rang = rang; });
  const duJour = ls.slice().sort((x, y) => y.jour_valeur - x.jour_valeur || x.pseudo.localeCompare(y.pseudo)).map((l, i) => ({ compte_id: l.compte_id, pseudo: l.pseudo, avatar: l.avatar, equipe: l.equipe, valeur: l.jour_valeur, fait: d.type === 'regularite' ? !!l.jour_v : null, rang: i + 1 }));
  const equipes = (d.equipes || []).map(nom => {
    const m = ls.filter(l => l.equipe === nom);
    return { nom, membres: m.length, total: m.reduce((s, l) => s + l.total, 0), moyenne: m.length ? Math.round(m.reduce((s, l) => s + l.total, 0) / m.length) : 0 };
  }).sort((x, y) => y.moyenne - x.moyenne || y.total - x.total);
  return { periode, jour: duJour, equipes };
}

module.exports = {
  nom: 'Escouade',
  version: '1.0.0',

  variables: [
    { cle: 'CLASSEMENT_RAFRAICHIR_S', type: 'entier', defaut: '30', role: 'Secondes entre deux rafraîchissements du classement ouvert à l’écran (0 = jamais)' },
    { cle: 'FUSEAU_DEFAUT', type: 'texte', defaut: 'Europe/Paris', role: 'Fuseau horaire qui fixe « aujourd’hui » côté serveur (fin des défis, plafonds de dates)' },
    { cle: 'FCM_PROJET', type: 'texte', role: 'Identifiant du projet Firebase (Paramètres du projet › Général) ; vide = pas de notifications' },
    { cle: 'FCM_COMPTE_SERVICE', type: 'texte', secret: true, role: 'Clé du compte de service Firebase (fichier JSON, collé tel quel ou en base64) pour envoyer les notifications' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: {},
        avantages: ['Défis illimités : pas, distance, minutes actives, régularité', 'Équipes, réactions et trophées', 'Défis publics saisonniers'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 1.99, an: 14.99 }, essaiJours: 7, limites: {},
        avantages: ['Sans publicité', 'Toutes les fonctions de l’offre Gratuit', 'Tu soutiens une app indépendante'] }
    ]
  },

  tables: {
    profils: { libelle: 'Profils', affichage: 'pseudo' },
    defis: { libelle: 'Défis', affichage: 'titre', colonnesLectureSeule: ['clos_le'] },
    participants: { libelle: 'Participants', affichage: 'role' },
    activites: { libelle: 'Activités du jour', affichage: 'jour' },
    reactions: { libelle: 'Réactions', affichage: 'emoji' },
    trophees: { libelle: 'Trophées', affichage: 'code' },
    signalements: { libelle: 'Signalements (anti-triche)', affichage: 'jour' },
    appareils: { libelle: 'Appareils (notifications)', affichage: 'plateforme', lectureSeule: true }
  },

  rgpd: [
    { table: 'profils', colonne: 'compte_id', action: 'supprimer', conservation: 'jusqu’à la suppression du compte' },
    { table: 'activites', colonne: 'compte_id', action: 'supprimer', conservation: '13 mois après le jour concerné (réglage conservation_activites_mois)' },
    { table: 'participants', colonne: 'compte_id', action: 'supprimer', conservation: 'jusqu’à la suppression du compte' },
    { table: 'reactions', colonne: 'auteur_id', action: 'supprimer', conservation: 'jusqu’à la suppression du compte (réactions reçues effacées aussi, par cascade)' },
    { table: 'trophees', colonne: 'compte_id', action: 'supprimer', conservation: 'jusqu’à la suppression du compte' },
    { table: 'signalements', colonne: 'auteur_id', action: 'supprimer', conservation: 'jusqu’à la suppression du compte (signalements reçus effacés aussi, par cascade)' },
    { table: 'appareils', colonne: 'compte_id', action: 'supprimer', conservation: '90 jours sans ouverture de l’app, ou jusqu’à la suppression du compte' },
    { table: 'defis', colonne: 'createur_id', action: 'anonymiser', colonnes: ['createur_id'], conservation: 'le défi reste pour les autres participants, sans son créateur' }
  ],

  reglages: REGLAGES,

  /* ---------------------------------------------------------------- démarrage : clôture des défis finis, purges */
  async demarrage({ base, env }) {
    const ctx = { base, env };
    const cloturer = () => module.exports._cloturerTout(ctx).catch(e => console.error('[clôture] ' + e.message));
    const purger = async () => {
      const r = await reglages(base);
      await base.requete('delete from activites where jour < current_date - make_interval(months => $1)', [r.conservation_activites_mois]).catch(() => {});
      await base.requete("delete from appareils where vu_le < now() - interval '90 days'").catch(() => {});
    };
    setTimeout(cloturer, 5000).unref();
    setInterval(cloturer, 3600e3).unref();
    purger(); setInterval(purger, 864e5).unref();
  },

  /* Clôture des défis finis : trophées de fin et notification du classement final. */
  async _cloturerTout({ base, env }) {
    const auj = jourDans(env.get('FUSEAU_DEFAUT'));
    const finis = await base.lignes('select * from defis where clos_le is null and archive_le is null and fin < $1::date order by fin limit 200', [auj]);
    for (const d of finis) await module.exports._cloturer({ base, env }, d, auj);
  },
  async _cloturer({ base, env }, d, auj) {
    const pris = await base.une('update defis set clos_le = now() where id = $1 and clos_le is null returning id', [d.id]);
    if (!pris) return;
    d.debut = isoDe(d.debut); d.fin = isoDe(d.fin);
    const c = await classement(base, d, d.fin, auj);
    const donner = (compte, code) => base.requete(`insert into trophees (compte_id, code, defi_id) values ($1, $2, $3)
      on conflict (compte_id, code, defi_id) where defi_id is not null do nothing`, [compte, code, d.id]).catch(() => {});
    for (const l of c.periode) {
      const gagnant = d.regle === 'objectif' ? !!l.atteint : l.rang === 1 && l.total > 0;
      if (gagnant) await donner(l.compte_id, 'victoire');
      if (l.rang <= 3 && l.total > 0 && (d.regle === 'cumul' || l.atteint)) await donner(l.compte_id, 'podium');
    }
    if (c.equipes.length > 1 && c.equipes[0].moyenne > 0) for (const l of c.periode.filter(x => x.equipe === c.equipes[0].nom)) await donner(l.compte_id, 'equipe_gagnante');
    for (const l of c.periode) {
      await notifier({ base, env }, [l.compte_id], `${d.titre} : c’est fini !`, l.total > 0 ? `Tu termines ${l.rang === 1 ? '1er' : l.rang + 'e'} sur ${c.periode.length}. Bravo !` : 'Le classement final est prêt.', `#/defis/${d.id}`);
    }
  },

  routes(r, { base, journal, env, erreur }) {
    /* ---------------------------------------------------------------- contrôles */
    const texte = (v, max, nom, min = 1) => {
      const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
      if (!s) throw erreur(400, `${nom} est obligatoire.`);
      if (s.length < min || s.length > max) throw erreur(400, `${nom} : entre ${min} et ${max} caractères.`);
      return s;
    };
    const entier = (v, min, max, nom, defaut) => {
      if (v === '' || v == null) { if (defaut !== undefined) return defaut; throw erreur(400, `${nom} est obligatoire.`); }
      const n = Number(String(v).replace(/\s/g, '').replace(',', '.'));
      if (!Number.isInteger(n) || n < min || n > max) throw erreur(400, `${nom} : un nombre entier entre ${min} et ${max}.`);
      return n;
    };
    const id = (v, nom = 'Élément') => { if (!UUID.test(String(v || ''))) throw erreur(404, `${nom} introuvable.`); return String(v); };
    const jourValide = (v, nom = 'Le jour') => { const s = String(v || ''); if (!JOUR.test(s) || !versDate(s)) throw erreur(400, `${nom} : date au format aaaa-mm-jj attendue.`); return s; };
    const aujourdhui = () => jourDans(env.get('FUSEAU_DEFAUT'));
    const nettoyerDefi = d => d && Object.assign({}, d, { debut: isoDe(d.debut), fin: isoDe(d.fin) });

    /* Profil : créé à la première visite, pseudo tiré du nom ou de l'email, rendu unique. */
    async function profilDe(ctx) {
      const p = await base.une('select * from profils where compte_id = $1', [ctx.utilisateur.id]);
      if (p) return p;
      const u = ctx.utilisateur;
      let racine = String(u.nom || String(u.email || '').split('@')[0] || 'Sportif').replace(/[^\p{L}\p{N} _.-]/gu, '').trim().split(/\s+/)[0] || 'Sportif';
      racine = (racine.length < 2 ? racine + 'x' : racine).slice(0, 20);
      for (let i = 0; i < 20; i++) {
        const pseudo = i ? `${racine}${Math.floor(10 + Math.random() * 990)}` : racine;
        const n = await base.une(`insert into profils (compte_id, pseudo, avatar) values ($1, $2, $3) on conflict do nothing returning *`,
          [u.id, pseudo, AVATARS[Math.floor(Math.random() * 12)]]);
        if (n) return n;
        const deja = await base.une('select * from profils where compte_id = $1', [u.id]);
        if (deja) return deja;
      }
      throw erreur(409, 'Impossible de créer ton profil : réessaie.');
    }

    /* Accès à un défi : participant actif, ou défi public (lecture). */
    async function defiPour(ctx, defiId, { orga = false, lecture = false } = {}) {
      const d = await base.une('select * from defis where id = $1 and archive_le is null', [id(defiId, 'Défi')]);
      if (!d) throw erreur(404, 'Défi introuvable.');
      const moi = await base.une('select role, equipe, quitte_le from participants where defi_id = $1 and compte_id = $2', [d.id, ctx.utilisateur.id]);
      const actif = moi && !moi.quitte_le;
      if (!actif && !(lecture && d.public)) throw erreur(403, 'Tu ne participes pas à ce défi.');
      if (orga && !(actif && moi.role === 'organisateur')) throw erreur(403, 'Seul l’organisateur du défi peut faire ça.');
      return { d: nettoyerDefi(d), moi: actif ? moi : null };
    }

    async function donnerTrophee(compte, code, defiId) {
      const r_ = defiId
        ? await base.une(`insert into trophees (compte_id, code, defi_id) values ($1, $2, $3) on conflict (compte_id, code, defi_id) where defi_id is not null do nothing returning code`, [compte, code, defiId])
        : await base.une(`insert into trophees (compte_id, code) values ($1, $2) on conflict (compte_id, code) where defi_id is null do nothing returning code`, [compte, code]);
      if (r_) notifier({ base, env }, [compte], `Trophée : ${TROPHEES[code].libelle} ${TROPHEES[code].icone}`, TROPHEES[code].description + '. Bien joué !', '#/trophees');
      return r_ ? code : null;
    }

    /* Série : jours d'affilée (jusqu'à aujourd'hui, ou hier si aujourd'hui n'est pas encore atteint) à l'objectif personnel. */
    async function serieDe(compte, objectif, auj) {
      const jours = new Set((await base.lignes(`select jour from activites where compte_id = $1 and pas >= $2 and jour <= $3::date and jour > $3::date - 400 order by jour desc`,
        [compte, objectif, auj])).map(x => isoDe(x.jour)));
      let j = jours.has(auj) ? auj : decaler(auj, -1), n = 0;
      while (jours.has(j)) { n++; j = decaler(j, -1); }
      return n;
    }

    async function rejoindre(ctx, d, equipe) {
      const auj = aujourdhui();
      if (d.fin < auj) throw erreur(400, 'Ce défi est terminé.');
      let eq = null;
      if ((d.equipes || []).length) {
        eq = equipe ? String(equipe) : null;
        if (eq && !d.equipes.includes(eq)) throw erreur(400, 'Équipe inconnue.');
        if (!eq) {   // équipe la moins nombreuse
          const n = Object.fromEntries((await base.lignes('select equipe, count(*)::int as n from participants where defi_id = $1 and quitte_le is null group by equipe', [d.id])).map(x => [x.equipe, x.n]));
          eq = d.equipes.slice().sort((a, b) => (n[a] || 0) - (n[b] || 0))[0];
        }
      }
      await profilDe(ctx);
      const p = await base.une(`insert into participants (defi_id, compte_id, equipe) values ($1, $2, $3)
        on conflict (defi_id, compte_id) do update set quitte_le = null, equipe = coalesce(excluded.equipe, participants.equipe) returning role, equipe`, [d.id, ctx.utilisateur.id, eq]);
      await donnerTrophee(ctx.utilisateur.id, 'premier_defi');
      if (!d.public) {
        const orgas = (await base.lignes(`select compte_id from participants where defi_id = $1 and role = 'organisateur' and quitte_le is null and compte_id <> $2`, [d.id, ctx.utilisateur.id])).map(x => x.compte_id);
        const pr = await base.une('select pseudo from profils where compte_id = $1', [ctx.utilisateur.id]);
        notifier({ base, env }, orgas, `${d.titre} : nouveau participant`, `${pr ? pr.pseudo : 'Quelqu’un'} a rejoint ton défi. Que la meilleure gagne !`, `#/defis/${d.id}`);
      }
      return p;
    }

    /* ---------------------------------------------------------------- profil et accueil */
    r.get('/api/profil', async (req, ctx) => ({ profil: await profilDe(ctx), avatars: AVATARS }));

    r.put('/api/profil', async (req, ctx) => {
      const p = await profilDe(ctx);
      const c = ctx.corps;
      const pseudo = c.pseudo === undefined ? p.pseudo : texte(c.pseudo, 24, 'Le pseudo', 2);
      if (!/^[\p{L}\p{N} _.'-]+$/u.test(pseudo)) throw erreur(400, 'Le pseudo : lettres, chiffres, espaces, points, tirets.');
      const avatar = c.avatar === undefined ? p.avatar : String(c.avatar);
      if (!AVATARS.includes(avatar)) throw erreur(400, 'Choisis un avatar dans la liste.');
      const objectif = c.objectif_jour === undefined ? p.objectif_jour : entier(c.objectif_jour, 1000, 50000, 'L’objectif du jour');
      const notif = c.notifications === undefined ? p.notifications : c.notifications === true || c.notifications === 'true' || c.notifications === 'on' || c.notifications === '1';
      const deja = await base.une('select 1 from profils where lower(pseudo) = lower($1) and compte_id <> $2', [pseudo, ctx.utilisateur.id]);
      if (deja) throw erreur(409, 'Ce pseudo est déjà pris : choisis-en un autre.');
      return { profil: await base.une('update profils set pseudo = $2, avatar = $3, objectif_jour = $4, notifications = $5 where compte_id = $1 returning *', [ctx.utilisateur.id, pseudo, avatar, objectif, notif]) };
    });

    /* Source des données de santé : autoriser (plugin de l'app mobile) ou revenir à la saisie manuelle. */
    r.put('/api/donnees-sante', async (req, ctx) => {
      await profilDe(ctx);
      const source = String(ctx.corps.source || '');
      if (!SOURCES.includes(source)) throw erreur(400, 'Source inconnue.');
      const p = await base.une(`update profils set source_sante = $2, sante_autorise_le = case when $2 = 'manuel' then null else coalesce(sante_autorise_le, now()) end
        where compte_id = $1 returning *`, [ctx.utilisateur.id, source]);
      await journal(ctx, 'sante_source', source);
      return { profil: p };
    });

    r.get('/api/accueil', async (req, ctx) => {
      const p = await profilDe(ctx);
      const auj = ctx.query.jour && JOUR.test(ctx.query.jour) && Math.abs(ecart(aujourdhui(), ctx.query.jour)) <= 1 ? ctx.query.jour : aujourdhui();
      const lundi = decaler(auj, -((versDate(auj).getUTCDay() + 6) % 7));
      const sem = await base.lignes('select jour, pas from activites where compte_id = $1 and jour between $2::date and $3::date', [ctx.utilisateur.id, lundi, decaler(lundi, 6)]);
      const parJour = Object.fromEntries(sem.map(x => [isoDe(x.jour), x.pas]));
      const semaine = Array.from({ length: 7 }, (_, i) => { const j = decaler(lundi, i); return { jour: j, pas: parJour[j] || 0, fait: (parJour[j] || 0) >= p.objectif_jour, auj: j === auj, futur: j > auj }; });
      const duJour = await base.une('select pas, distance_m, minutes, source, plafonne from activites where compte_id = $1 and jour = $2::date', [ctx.utilisateur.id, auj]);
      const defis = (await base.lignes(`select d.* from defis d join participants pa on pa.defi_id = d.id and pa.compte_id = $1 and pa.quitte_le is null
        where d.archive_le is null and d.debut <= $2::date and d.fin >= $2::date order by d.fin limit 6`, [ctx.utilisateur.id, auj])).map(nettoyerDefi);
      const enCours = [];
      for (const d of defis) {
        const c = await classement(base, d, auj, auj);
        const moi = c.periode.find(l => l.compte_id === ctx.utilisateur.id) || {};
        enCours.push({ id: d.id, titre: d.titre, type: d.type, regle: d.regle, objectif: d.objectif, fin: d.fin, public: d.public, rang: moi.rang, total: moi.total || 0, participants: c.periode.length });
      }
      return { profil: p, jour: auj, activite: duJour || { pas: 0, distance_m: 0, minutes: 0 }, serie: await serieDe(ctx.utilisateur.id, p.objectif_jour, auj), semaine, defis: enCours };
    });

    /* ---------------------------------------------------------------- défis */
    r.get('/api/defis', async (req, ctx) => {
      await profilDe(ctx);
      const auj = aujourdhui();
      const mes = (await base.lignes(`select d.*, pa.role, pa.equipe,
          (select count(*)::int from participants x where x.defi_id = d.id and x.quitte_le is null) as participants
        from defis d join participants pa on pa.defi_id = d.id and pa.compte_id = $1 and pa.quitte_le is null
        where d.archive_le is null order by d.fin desc, d.titre limit 200`, [ctx.utilisateur.id])).map(nettoyerDefi);
      const publics = (await base.lignes(`select d.*, (select count(*)::int from participants x where x.defi_id = d.id and x.quitte_le is null) as participants
        from defis d where d.public and d.archive_le is null and d.fin >= $2::date
          and not exists (select 1 from participants pa where pa.defi_id = d.id and pa.compte_id = $1 and pa.quitte_le is null)
        order by d.debut limit 20`, [ctx.utilisateur.id, auj])).map(nettoyerDefi);
      const sans = d => { delete d.jeton_invitation; return d; };
      return { aujourdhui: auj,
        en_cours: mes.filter(d => d.debut <= auj && d.fin >= auj).map(sans), a_venir: mes.filter(d => d.debut > auj).map(sans),
        termines: mes.filter(d => d.fin < auj).map(sans), publics: publics.map(sans) };
    });

    const lireDefi = (c, auj, d0 = {}) => {
      const type = c.type === undefined ? (d0.type || 'pas') : String(c.type);
      if (!TYPES.includes(type)) throw erreur(400, 'Type de défi inconnu.');
      const regle = c.regle === undefined ? (d0.regle || 'cumul') : String(c.regle);
      if (!REGLES.includes(regle)) throw erreur(400, 'Règle inconnue.');
      const maxObj = { pas: 10000000, distance: 10000000, minutes: 100000, regularite: 93 }[type];
      const objectif = c.objectif === undefined && d0.objectif ? d0.objectif : entier(c.objectif, 1, maxObj, 'L’objectif');
      const objectifJour = type === 'regularite' ? (c.objectif_jour === undefined && d0.objectif_jour ? d0.objectif_jour : entier(c.objectif_jour, 1000, 100000, 'Les pas à faire par jour')) : null;
      const debut = c.debut === undefined && d0.debut ? d0.debut : jourValide(c.debut, 'Le début');
      const fin = c.fin === undefined && d0.fin ? d0.fin : jourValide(c.fin, 'La fin');
      if (fin < debut) throw erreur(400, 'La fin doit être après le début.');
      if (ecart(debut, fin) > 92) throw erreur(400, 'Un défi dure 93 jours au plus.');
      if (!d0.id && debut < decaler(auj, -7)) throw erreur(400, 'Le début ne peut pas remonter à plus de 7 jours.');
      if (type === 'regularite' && objectif > ecart(debut, fin) + 1) throw erreur(400, 'L’objectif dépasse le nombre de jours du défi.');
      let equipes = d0.equipes || [];
      if (c.equipes !== undefined) {
        const brut = Array.isArray(c.equipes) ? c.equipes : String(c.equipes || '').split(',');
        equipes = [...new Set(brut.map(x => String(x).replace(/\s+/g, ' ').trim()).filter(Boolean))];
        if (equipes.some(x => x.length > 30)) throw erreur(400, 'Nom d’équipe : 30 caractères au plus.');
        if (equipes.length === 1 || equipes.length > 8) throw erreur(400, 'Équipes : entre 2 et 8 (ou aucune).');
      }
      return { titre: c.titre === undefined && d0.titre ? d0.titre : texte(c.titre, 60, 'Le titre', 2), type, regle, objectif, objectif_jour: objectifJour, debut, fin, equipes };
    };

    async function creerDefi(ctx, publicSaison) {
      const auj = aujourdhui();
      const v = lireDefi(ctx.corps, auj);
      await profilDe(ctx);
      const d = await base.transaction(async c => {
        const n = (await c.query(`insert into defis (titre, type, regle, objectif, objectif_jour, debut, fin, jeton_invitation, equipes, public, saison, createur_id)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning *`,
        [v.titre, v.type, v.regle, v.objectif, v.objectif_jour, v.debut, v.fin, nouveauJeton(), v.equipes, !!publicSaison, publicSaison || null, ctx.utilisateur.id])).rows[0];
        if (!publicSaison) await c.query(`insert into participants (defi_id, compte_id, role, equipe) values ($1, $2, 'organisateur', $3)`, [n.id, ctx.utilisateur.id, v.equipes[0] || null]);
        return n;
      });
      if (!publicSaison) await donnerTrophee(ctx.utilisateur.id, 'premier_defi');
      await journal(ctx, publicSaison ? 'defi_public_cree' : 'defi_cree', d.id);
      return { defi: nettoyerDefi(d) };
    }
    r.post('/api/defis', async (req, ctx) => creerDefi(ctx, null));
    /* Défis publics saisonniers : créés par l'admin, ouverts à tous les comptes. */
    r.post('/api/defis-publics', { role: 'admin' }, async (req, ctx) => creerDefi(ctx, texte(ctx.corps.saison, 40, 'La saison', 2)));

    r.get('/api/defis/:id', async (req, ctx) => {
      const { d, moi } = await defiPour(ctx, ctx.params.id, { lecture: true });
      const participants = await base.lignes(`select pa.compte_id, pa.role, pa.equipe, coalesce(pr.pseudo, 'Participant') as pseudo, coalesce(pr.avatar, '🏃') as avatar
        from participants pa left join profils pr on pr.compte_id = pa.compte_id where pa.defi_id = $1 and pa.quitte_le is null order by pa.cree_le limit 500`, [d.id]);
      if (!(moi && moi.role === 'organisateur')) delete d.jeton_invitation;
      return { defi: d, moi, participants, aujourdhui: aujourdhui(), rafraichir: env.get('CLASSEMENT_RAFRAICHIR_S'), unite: UNITE[d.type] };
    });

    r.patch('/api/defis/:id', async (req, ctx) => {
      const { d } = await defiPour(ctx, ctx.params.id, { orga: true });
      const v = lireDefi(ctx.corps, aujourdhui(), d);
      const n = await base.une(`update defis set titre = $2, type = $3, regle = $4, objectif = $5, objectif_jour = $6, debut = $7, fin = $8, equipes = $9 where id = $1 returning *`,
        [d.id, v.titre, v.type, v.regle, v.objectif, v.objectif_jour, v.debut, v.fin, v.equipes]);
      if (v.equipes.length) await base.requete('update participants set equipe = $2 where defi_id = $1 and (equipe is null or not (equipe = any($3)))', [d.id, v.equipes[0], v.equipes]);
      else await base.requete('update participants set equipe = null where defi_id = $1', [d.id]);
      await journal(ctx, 'defi_modifie', d.id);
      return { defi: nettoyerDefi(n) };
    });

    r.delete('/api/defis/:id', async (req, ctx) => {
      const { d } = await defiPour(ctx, ctx.params.id, { orga: true });
      await base.requete('update defis set archive_le = now() where id = $1', [d.id]);
      await journal(ctx, 'defi_archive', d.id);
      return { ok: true };
    });

    r.post('/api/defis/:id/lien', async (req, ctx) => {
      const { d } = await defiPour(ctx, ctx.params.id, { orga: true });
      const n = await base.une('update defis set jeton_invitation = $2 where id = $1 returning jeton_invitation', [d.id, nouveauJeton()]);
      await journal(ctx, 'defi_lien_renouvele', d.id);
      return { jeton_invitation: n.jeton_invitation };
    });

    r.get('/api/defis/:id/classement', async (req, ctx) => {
      const { d } = await defiPour(ctx, ctx.params.id, { lecture: true });
      const auj = aujourdhui();
      let jour = ctx.query.jour && JOUR.test(ctx.query.jour) && versDate(ctx.query.jour) ? ctx.query.jour : (auj < d.debut ? d.debut : auj > d.fin ? d.fin : auj);
      if (jour < d.debut) jour = d.debut;
      if (jour > d.fin) jour = d.fin;
      if (d.fin < auj && !d.clos_le) module.exports._cloturer({ base, env }, Object.assign({}, d), auj).catch(() => {});
      const c = await classement(base, d, jour, auj);
      const LIMITE = 100;
      const moi = c.periode.find(l => l.compte_id === ctx.utilisateur.id) || null;
      return { defi: { id: d.id, titre: d.titre, type: d.type, regle: d.regle, objectif: d.objectif, objectif_jour: d.objectif_jour, debut: d.debut, fin: d.fin, equipes: d.equipes, public: d.public, saison: d.saison },
        jour, aujourdhui: auj, unite: UNITE[d.type], moi, participants: c.periode.length,
        periode: c.periode.slice(0, LIMITE).map(({ compte_id, pseudo, avatar, equipe, total, atteint, rang }) => ({ compte_id, pseudo, avatar, equipe, total, atteint, rang })),
        du_jour: c.jour.slice(0, LIMITE), equipes: c.equipes, rafraichir: env.get('CLASSEMENT_RAFRAICHIR_S') };
    });

    /* ---------------------------------------------------------------- invitation et participants */
    const parJeton = async jeton => {
      if (!/^[A-Za-z0-9_-]{32}$/.test(String(jeton || ''))) throw erreur(404, 'Lien d’invitation invalide ou expiré.');
      const d = await base.une('select * from defis where jeton_invitation = $1 and archive_le is null', [jeton]);
      if (!d) throw erreur(404, 'Lien d’invitation invalide ou expiré : demande un nouveau lien à l’organisateur.');
      return nettoyerDefi(d);
    };
    r.get('/api/invitations/:jeton', async (req, ctx) => {
      const d = await parJeton(ctx.params.jeton);
      const n = await base.une('select count(*)::int as n from participants where defi_id = $1 and quitte_le is null', [d.id]);
      const orga = await base.une(`select pr.pseudo, pr.avatar from participants pa left join profils pr on pr.compte_id = pa.compte_id where pa.defi_id = $1 and pa.role = 'organisateur' and pa.quitte_le is null order by pa.cree_le limit 1`, [d.id]);
      const deja = await base.une('select 1 from participants where defi_id = $1 and compte_id = $2 and quitte_le is null', [d.id, ctx.utilisateur.id]);
      return { defi: { id: d.id, titre: d.titre, type: d.type, regle: d.regle, objectif: d.objectif, objectif_jour: d.objectif_jour, debut: d.debut, fin: d.fin, equipes: d.equipes },
        participants: n.n, organisateur: orga, deja: !!deja, termine: d.fin < aujourdhui(), unite: UNITE[d.type] };
    });
    r.post('/api/invitations/:jeton', async (req, ctx) => {
      const d = await parJeton(ctx.params.jeton);
      await rejoindre(ctx, d, ctx.corps.equipe);
      await journal(ctx, 'defi_rejoint', d.id);
      return { defi_id: d.id };
    });
    r.post('/api/defis/:id/rejoindre', async (req, ctx) => {
      const d = await base.une('select * from defis where id = $1 and public and archive_le is null', [id(ctx.params.id, 'Défi')]);
      if (!d) throw erreur(404, 'Défi public introuvable.');
      await rejoindre(ctx, nettoyerDefi(d), ctx.corps.equipe);
      return { defi_id: d.id };
    });

    r.post('/api/defis/:id/quitter', async (req, ctx) => {
      const { d, moi } = await defiPour(ctx, ctx.params.id);
      await base.transaction(async c => {
        await c.query(`update participants set quitte_le = now(), role = 'participant' where defi_id = $1 and compte_id = $2`, [d.id, ctx.utilisateur.id]);
        if (moi.role === 'organisateur') await c.query(`update participants set role = 'organisateur' where id = (select id from participants where defi_id = $1 and quitte_le is null order by cree_le limit 1)
          and not exists (select 1 from participants where defi_id = $1 and quitte_le is null and role = 'organisateur')`, [d.id]);
      });
      await journal(ctx, 'defi_quitte', d.id);
      return { ok: true };
    });

    r.patch('/api/defis/:id/participants/:compte', async (req, ctx) => {
      const cible = id(ctx.params.compte, 'Participant');
      const { d, moi } = await defiPour(ctx, ctx.params.id);
      if (cible !== ctx.utilisateur.id && moi.role !== 'organisateur') throw erreur(403, 'Seul l’organisateur change l’équipe des autres.');
      const eq = String(ctx.corps.equipe || '');
      if (!d.equipes.includes(eq)) throw erreur(400, 'Équipe inconnue.');
      const n = await base.une('update participants set equipe = $3 where defi_id = $1 and compte_id = $2 and quitte_le is null returning compte_id, equipe', [d.id, cible, eq]);
      if (!n) throw erreur(404, 'Participant introuvable.');
      return { participant: n };
    });

    r.delete('/api/defis/:id/participants/:compte', async (req, ctx) => {
      const cible = id(ctx.params.compte, 'Participant');
      const { d } = await defiPour(ctx, ctx.params.id, { orga: true });
      if (cible === ctx.utilisateur.id) throw erreur(400, 'Pour partir toi-même, utilise « Quitter le défi ».');
      const n = await base.une(`update participants set quitte_le = now() where defi_id = $1 and compte_id = $2 and quitte_le is null returning id`, [d.id, cible]);
      if (!n) throw erreur(404, 'Participant introuvable.');
      await journal(ctx, 'participant_retire', d.id, { compte: cible });
      return { ok: true };
    });

    /* ---------------------------------------------------------------- activités (saisie ou synchronisation Santé / Health Connect) */
    r.get('/api/activites', async (req, ctx) => {
      const p = await profilDe(ctx);
      const jours = entier(ctx.query.jours, 1, 400, 'Le nombre de jours', 30);
      const auj = aujourdhui();
      const lignes = await base.lignes(`select jour, pas, distance_m, minutes, source, plafonne from activites where compte_id = $1 and jour > $2::date - $3::int and jour <= $2::date + 1 order by jour desc`,
        [ctx.utilisateur.id, auj, jours]);
      const totaux = await base.une('select coalesce(sum(pas), 0)::bigint as pas, coalesce(sum(distance_m), 0)::bigint as distance_m, coalesce(sum(minutes), 0)::bigint as minutes, count(*)::int as jours from activites where compte_id = $1', [ctx.utilisateur.id]);
      const r_ = await reglages(base);
      return { profil: p, aujourdhui: auj, activites: lignes.map(l => Object.assign(l, { jour: isoDe(l.jour) })), totaux: { pas: Number(totaux.pas), distance_m: Number(totaux.distance_m), minutes: Number(totaux.minutes), jours: totaux.jours },
        plafonds: { pas: r_.plafond_pas, distance_m: r_.plafond_distance_m, minutes: r_.plafond_minutes }, conservation_mois: r_.conservation_activites_mois };
    });

    r.post('/api/activites', { limite: 256e3 }, async (req, ctx) => {
      const p = await profilDe(ctx);
      const r_ = await reglages(base);
      const auj = aujourdhui();
      const lot = Array.isArray(ctx.corps.activites) ? ctx.corps.activites : [ctx.corps];
      if (!lot.length || lot.length > 120) throw erreur(400, 'Envoie entre 1 et 120 jours à la fois.');
      const source = ctx.corps.source === undefined ? 'manuel' : String(ctx.corps.source);
      if (!SOURCES.includes(source)) throw erreur(400, 'Source inconnue.');
      const enregistrees = [];
      await base.transaction(async c => {
        for (const a of lot) {
          const jour = jourValide(a.jour);
          if (jour > decaler(auj, 1)) throw erreur(400, 'Impossible d’enregistrer un jour à venir.');
          if (jour < decaler(auj, -92)) throw erreur(400, 'Ce jour est trop ancien (92 jours au plus).');
          const pas = entier(a.pas, 0, 1000000, 'Les pas', 0);
          const dist = entier(a.distance_m, 0, 1000000, 'La distance', 0);
          const min = entier(a.minutes, 0, 1440, 'Les minutes actives', 0);
          const plafonne = pas > r_.plafond_pas || dist > r_.plafond_distance_m || min > r_.plafond_minutes;
          const n = (await c.query(`insert into activites (compte_id, jour, pas, distance_m, minutes, source, plafonne) values ($1, $2, $3, $4, $5, $6, $7)
            on conflict (compte_id, jour) do update set pas = excluded.pas, distance_m = excluded.distance_m, minutes = excluded.minutes, source = excluded.source, plafonne = excluded.plafonne
            returning jour, pas, distance_m, minutes, source, plafonne`,
          [ctx.utilisateur.id, jour, Math.min(pas, r_.plafond_pas), Math.min(dist, r_.plafond_distance_m), Math.min(min, r_.plafond_minutes), source, plafonne])).rows[0];
          enregistrees.push(Object.assign(n, { jour: isoDe(n.jour) }));
        }
      });
      if (enregistrees.some(a => a.plafonne)) await journal(ctx, 'activite_plafonnee', ctx.utilisateur.id, { jours: enregistrees.filter(a => a.plafonne).map(a => a.jour) });
      const nouveaux = [];
      if (enregistrees.some(a => a.pas >= 10000)) nouveaux.push(await donnerTrophee(ctx.utilisateur.id, '10k'));
      const serie = await serieDe(ctx.utilisateur.id, p.objectif_jour, auj);
      if (serie >= 7) nouveaux.push(await donnerTrophee(ctx.utilisateur.id, 'serie_7'));
      if (serie >= 30) nouveaux.push(await donnerTrophee(ctx.utilisateur.id, 'serie_30'));
      const dist = await base.une('select coalesce(sum(distance_m), 0)::bigint as m from activites where compte_id = $1', [ctx.utilisateur.id]);
      if (Number(dist.m) >= 42195) nouveaux.push(await donnerTrophee(ctx.utilisateur.id, 'marathon'));
      return { activites: enregistrees, serie, trophees: nouveaux.filter(Boolean).map(code => Object.assign({ code }, TROPHEES[code])) };
    });

    r.delete('/api/activites', async (req, ctx) => {
      const n = await base.requete('delete from activites where compte_id = $1', [ctx.utilisateur.id]);
      await journal(ctx, 'activites_effacees', ctx.utilisateur.id, { lignes: n.rowCount });
      return { effacees: n.rowCount };
    });

    /* ---------------------------------------------------------------- fil d'encouragements */
    r.get('/api/defis/:id/fil', async (req, ctx) => {
      const { d } = await defiPour(ctx, ctx.params.id, { lecture: true });
      return { defi: { id: d.id, titre: d.titre }, emojis: EMOJIS, reactions: await base.lignes(`select r.id, r.emoji, r.cree_le, r.auteur_id = $2 as de_moi,
          coalesce(a.pseudo, 'Participant') as auteur, coalesce(a.avatar, '🏃') as auteur_avatar, coalesce(c.pseudo, 'Participant') as cible, r.cible_id = $2 as pour_moi
        from reactions r left join profils a on a.compte_id = r.auteur_id left join profils c on c.compte_id = r.cible_id
        where r.defi_id = $1 order by r.cree_le desc limit 100`, [d.id, ctx.utilisateur.id]) };
    });

    r.post('/api/reactions', async (req, ctx) => {
      const { d } = await defiPour(ctx, ctx.corps.defi_id);
      const cible = id(ctx.corps.cible_id, 'Participant');
      const emoji = String(ctx.corps.emoji || '');
      if (!EMOJIS.includes(emoji)) throw erreur(400, 'Réaction inconnue.');
      if (cible === ctx.utilisateur.id) throw erreur(400, 'Encourage plutôt les autres !');
      const ok = await base.une('select 1 from participants where defi_id = $1 and compte_id = $2 and quitte_le is null', [d.id, cible]);
      if (!ok) throw erreur(404, 'Participant introuvable.');
      const r_ = await reglages(base);
      const n = await base.une(`select count(*)::int as n from reactions where defi_id = $1 and auteur_id = $2 and cree_le > now() - interval '1 day'`, [d.id, ctx.utilisateur.id]);
      if (n.n >= r_.reactions_par_jour) throw erreur(429, 'Tu as beaucoup encouragé aujourd’hui : reviens demain !');
      const reaction = await base.une('insert into reactions (defi_id, auteur_id, cible_id, emoji) values ($1, $2, $3, $4) returning id, emoji, cree_le', [d.id, ctx.utilisateur.id, cible, emoji]);
      const moi = await profilDe(ctx);
      notifier({ base, env }, [cible], `${moi.pseudo} t’encourage ${emoji}`, `Dans « ${d.titre} ». Continue comme ça !`, `#/defis/${d.id}/fil`);
      const total = await base.une('select count(*)::int as n from reactions where auteur_id = $1', [ctx.utilisateur.id]);
      if (total.n >= 20) await donnerTrophee(ctx.utilisateur.id, 'supporter');
      return { reaction };
    });

    r.delete('/api/reactions/:id', async (req, ctx) => {
      const n = await base.une('delete from reactions where id = $1 and auteur_id = $2 returning id', [id(ctx.params.id, 'Réaction'), ctx.utilisateur.id]);
      if (!n) throw erreur(404, 'Réaction introuvable.');
      return { ok: true };
    });

    /* ---------------------------------------------------------------- trophées */
    r.get('/api/trophees', async (req, ctx) => {
      const obtenus = await base.lignes(`select t.code, t.obtenu_le, t.defi_id, d.titre as defi from trophees t left join defis d on d.id = t.defi_id
        where t.compte_id = $1 order by t.obtenu_le desc`, [ctx.utilisateur.id]);
      return { obtenus: obtenus.map(t => Object.assign(t, TROPHEES[t.code] || {})), catalogue: Object.entries(TROPHEES).map(([code, t]) => Object.assign({ code, obtenu: obtenus.filter(o => o.code === code).length }, t)) };
    });

    /* ---------------------------------------------------------------- anti-triche : signaler le jour d'un participant */
    r.post('/api/signalements', async (req, ctx) => {
      const { d } = await defiPour(ctx, ctx.corps.defi_id);
      const cible = id(ctx.corps.cible_id, 'Participant');
      if (cible === ctx.utilisateur.id) throw erreur(400, 'Tu ne peux pas te signaler toi-même.');
      const jour = jourValide(ctx.corps.jour);
      if (jour < d.debut || jour > d.fin) throw erreur(400, 'Ce jour ne fait pas partie du défi.');
      const ok = await base.une('select 1 from participants where defi_id = $1 and compte_id = $2', [d.id, cible]);
      if (!ok) throw erreur(404, 'Participant introuvable.');
      const s = await base.une(`insert into signalements (defi_id, auteur_id, cible_id, jour) values ($1, $2, $3, $4)
        on conflict (defi_id, auteur_id, cible_id, jour) do nothing returning id`, [d.id, ctx.utilisateur.id, cible, jour]);
      if (s) await journal(ctx, 'signalement', d.id, { cible, jour });
      return { ok: true, deja: !s };
    });

    /* ---------------------------------------------------------------- appareils (notifications de l'app mobile) */
    r.post('/api/appareils', async (req, ctx) => {
      const jeton = String(ctx.corps.jeton || '').trim();
      if (jeton.length < 20 || jeton.length > 4096) throw erreur(400, 'Jeton de notification invalide.');
      const plateforme = String(ctx.corps.plateforme || '');
      if (!['android', 'ios'].includes(plateforme)) throw erreur(400, 'Plateforme inconnue.');
      await base.requete(`insert into appareils (compte_id, jeton_push, plateforme) values ($1, $2, $3)
        on conflict (jeton_push) do update set compte_id = excluded.compte_id, plateforme = excluded.plateforme, vu_le = now()`, [ctx.utilisateur.id, jeton, plateforme]);
      return { ok: true, actif: !!(env.get('FCM_PROJET') && env.get('FCM_COMPTE_SERVICE')) };
    });
    r.delete('/api/appareils', async (req, ctx) => {
      const jeton = String(ctx.corps.jeton || ctx.query.jeton || '');
      const n = jeton ? await base.requete('delete from appareils where compte_id = $1 and jeton_push = $2', [ctx.utilisateur.id, jeton])
        : await base.requete('delete from appareils where compte_id = $1', [ctx.utilisateur.id]);
      return { retires: n.rowCount };
    });
  }
};
