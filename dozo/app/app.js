/* app/app.js — Dozo : une dose de mieux par jour. Chaque jour, une gélule à ouvrir et un mini-défi de 2 minutes,
   seul ou en tribu. Kit « App complète » : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.

   nom, version      identité (le nom affiché peut être changé par APP_NOM ou le réglage partagé app_nom)
   variables         clés VAPID (notifications web push), tâche des notifications
   roles             aucun rôle métier : admin, vip et utilisateur du socle suffisent
   offre             Gratuit (5 univers, dose légère, 1 joker, duo) / Premium (8 univers, niveaux, cures, tribus de 10…)
   tables, rgpd      pour l'Atelier : libellés, colonnes d'affichage et masquées ; données personnelles et conservation
   reglages          paramètres partagés (Atelier › Réglages)
   routes(r, ctx)    API métier (KIT.md § 7)
   demarrage(ctx)    toutes les 5 minutes : notification du matin (dose prête) et rappel doux du soir

   Dozo ne donne aucun conseil de santé : les défis sont des micro-actions du quotidien, rédigées et relues à la main,
   sans effort intense ni privation ; « pas aujourd'hui » est toujours possible. */
'use strict';
const crypto = require('crypto');

const UNIVERS = ['lien', 'calme', 'corps', 'curiosite', 'maison', 'planete', 'audace', 'gratitude'];
const UNIVERS_GRATUITS = ['lien', 'calme', 'corps', 'curiosite', 'maison'];
const NOMS_UNIVERS = { lien: 'Lien', calme: 'Calme', corps: 'Corps', curiosite: 'Curiosité', maison: 'Chez moi', planete: 'Planète', audace: 'Audace', gratitude: 'Gratitude' };
const EMOJIS = ['coeur', 'rire', 'bravo'];
const MIMES = { 'image/jpeg': [0xFF, 0xD8, 0xFF], 'image/png': [0x89, 0x50, 0x4E, 0x47], 'image/webp': [0x52, 0x49, 0x46, 0x46] };
const PHOTO_MAX = 1.5 * 1048576;
const AUJOURDHUI = `(now() at time zone 'Europe/Paris')::date`;
const COL_DOSE = `x.id, x.jour::text as jour, x.statut, x.jokers, x.tribu_id, x.cure_suivie_id, x.secours, x.ressenti, x.retour, x.note, x.partage,
  (x.photo is not null) as photo, x.fait_le, d.code as defi_code, d.univers, d.niveau, d.texte, d.astuce, d.cure_jour`;

module.exports = {
  nom: 'Dozo',
  version: '1.0.0',

  variables: [
    { cle: 'VAPID_PUBLIQUE', type: 'texte', role: 'Clé publique VAPID des notifications web push (npm run vapid) ; vide = notifications désactivées' },
    { cle: 'VAPID_PRIVEE', type: 'texte', secret: true, role: 'Clé privée VAPID des notifications web push (npm run vapid)' },
    { cle: 'VAPID_CONTACT', type: 'texte', role: 'Contact exigé par les services de notification (mailto:… ou https://…) ; vide = APP_URL' },
    { cle: 'NOTIFICATIONS_ACTIVES', type: 'booleen', defaut: '1', role: '1 : tâche des notifications du matin et du soir active ; 0 : aucune notification envoyée (tests, préproduction)' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true,
        limites: { jokers_jour: 1, secours_30j: 1, tribus: 1, membres_tribu: 2, photos: 10, historique_mois: 2, niveau_max: 1, univers_premium: 0 },
        avantages: ['Une dose par jour dans 5 univers', 'Pilulier de la semaine, série et collection de gélules', '1 joker par jour, 1 gélule de secours par mois', 'Un duo pour faire la même dose à deux'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 1.99, an: 14.99 }, essaiJours: 7, limites: { jokers_jour: 3, secours_30j: 4, tribus: 5, membres_tribu: 10 },
        avantages: ['Les 8 univers : Planète, Audace et Gratitude en plus', 'Choix du niveau : légère, normale ou forte', 'Cures de 7 et 21 jours', '3 jokers par jour, 4 gélules de secours par mois',
          'Tribus jusqu’à 10 personnes', 'Historique complet, boîtes du mois et photos souvenirs illimitées', 'Sans publicité'] }
    ]
  },

  tables: {
    defis: { libelle: 'Défis (catalogue)', affichage: 'texte' },
    cures: { libelle: 'Cures', affichage: 'titre' },
    doses: { libelle: 'Doses du jour', affichage: 'jour', colonnesMasquees: ['photo'], colonnesLectureSeule: ['photo_mime', 'photo_taille'] },
    cures_suivies: { libelle: 'Cures suivies', affichage: 'debut_le' },
    tribus: { libelle: 'Tribus', affichage: 'nom' },
    membres_tribu: { libelle: 'Membres des tribus', affichage: 'pseudo' },
    tribus_jours: { libelle: 'Doses des tribus', affichage: 'jour', lectureSeule: true },
    reactions: { libelle: 'Réactions', affichage: 'emoji' },
    preferences: { libelle: 'Préférences', affichage: 'compte_id' },
    appareils_push: { libelle: 'Appareils (notifications)', affichage: 'libelle', colonnesMasquees: ['endpoint', 'cle_p256dh', 'cle_auth'], lectureSeule: true },
    notifications_envoyees: { libelle: 'Notifications envoyées', affichage: 'jour', lectureSeule: true }
  },

  rgpd: [
    { table: 'doses', colonne: 'compte_id', action: 'supprimer', colonnes: ['note', 'photo', 'ressenti'], conservation: 'tant que le compte existe ; supprimées avec le compte (notes et photos souvenirs comprises)' },
    { table: 'cures_suivies', colonne: 'compte_id', action: 'supprimer', colonnes: ['debut_le'], conservation: 'tant que le compte existe' },
    { table: 'membres_tribu', colonne: 'compte_id', action: 'supprimer', colonnes: ['pseudo'], conservation: 'tant que la personne est dans la tribu' },
    { table: 'reactions', colonne: 'compte_id', action: 'supprimer', colonnes: ['emoji'], conservation: 'tant que le compte existe' },
    { table: 'preferences', colonne: 'compte_id', action: 'supprimer', colonnes: ['heure_matin', 'heure_soir', 'univers_exclus'], conservation: 'tant que le compte existe' },
    { table: 'appareils_push', colonne: 'compte_id', action: 'supprimer', colonnes: ['endpoint', 'libelle'], conservation: 'tant que les notifications sont activées sur l’appareil' },
    { table: 'notifications_envoyees', colonne: 'compte_id', action: 'supprimer', colonnes: ['jour', 'moment'], conservation: '60 jours' }
  ],

  reglages: [
    { cle: 'jours_sans_repetition', libelle: 'Jours avant qu’un même défi puisse revenir pour une personne', type: 'entier', defaut: 365 }
  ],

  routes(r, { base, journal, env, erreur, offre }) {
    outils = { base, journal, env, erreur, offre };
    const texte = (v, max, nom, facultatif) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères maximum.`);
      return s;
    };
    const uuid = (v, nom) => { if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''))) throw erreur(404, `${nom} introuvable.`); return String(v); };
    const entier = (v, min, max, nom, facultatif) => {
      if (v === undefined || v === null || v === '') { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      const n = Number(v);
      if (!Number.isInteger(n) || n < min || n > max) throw erreur(400, `${nom} : nombre entier de ${min} à ${max}.`);
      return n;
    };
    const booleen = v => v === true || v === 'true' || v === '1' || v === 1 || v === 'on' ? true : v === false || v === 'false' || v === '0' || v === 0 || v === '' ? false : null;
    const moi = ctx => ctx.utilisateur.id;
    const jourIso = v => { const s = String(v || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s + 'T00:00:00Z'))) throw erreur(400, 'Date invalide (aaaa-mm-jj).'); return s; };

    /** Photo souvenir envoyée en base64 (réduite par l'app) : format contrôlé sur le contenu, 1,5 Mo au plus. */
    function lirePhoto(c) {
      const mime = String(c.photo_mime || '');
      if (!MIMES[mime]) throw erreur(400, 'Photo : format JPEG, PNG ou WebP attendu.');
      const b64 = String(c.photo || '').replace(/^data:[^,]*,/, '');
      if (!b64 || !/^[A-Za-z0-9+/=\s]+$/.test(b64)) throw erreur(400, 'Photo manquante ou illisible.');
      const contenu = Buffer.from(b64, 'base64');
      if (!contenu.length) throw erreur(400, 'Photo vide.');
      if (contenu.length > PHOTO_MAX) throw erreur(413, 'Photo trop lourde : 1,5 Mo au plus.');
      if (!MIMES[mime].every((o, i) => contenu[i] === o) || (mime === 'image/webp' && contenu.slice(8, 12).toString() !== 'WEBP')) throw erreur(400, 'Le contenu de la photo ne correspond pas à son format.');
      return { contenu, mime };
    }
    const nbPhotos = async ctx => (await base.une('select count(*)::int as n from doses where compte_id = $1 and photo is not null', [moi(ctx)])).n;

    /* ---------- Aujourd'hui ---------- */
    r.get('/api/aujourdhui', async (req, ctx) => ({ ...(await etatDuJour(ctx)) }));

    /** Ouvrir la gélule : tire la dose du jour (une seule par jour : la rouvrir rend la même). */
    r.post('/api/aujourdhui/ouvrir', async (req, ctx) => {
      await tirerDose(ctx);
      return etatDuJour(ctx);
    });

    /** « Une autre » : un joker par jour en Gratuit, 3 en Premium. La dose devient personnelle (hors tribu). */
    r.post('/api/aujourdhui/autre', async (req, ctx) => {
      const dose = await doseDuJour(moi(ctx));
      if (!dose) throw erreur(409, 'Ouvre d’abord ta gélule du jour.');
      if (dose.statut === 'faite') throw erreur(409, 'Ta dose du jour est déjà faite : bravo !');
      if (dose.cure_suivie_id) throw erreur(409, 'Pendant une cure, la dose du jour vient de la cure. Tu peux la passer si besoin.');
      await offre.limite(ctx, 'jokers_jour', dose.jokers);
      const defi = await choisirDefi(ctx, { exclure: [dose.defi_id] });
      if (!defi) throw erreur(409, 'Aucune autre dose disponible pour l’instant.');
      await base.requete(`update doses set defi_id = $2, jokers = jokers + 1, statut = 'tiree', tribu_id = null where id = $1`, [dose.id, defi]);
      return etatDuJour(ctx);
    });

    r.post('/api/aujourdhui/accepter', async (req, ctx) => {
      const dose = await doseDuJour(moi(ctx));
      if (!dose) throw erreur(409, 'Ouvre d’abord ta gélule du jour.');
      if (dose.statut !== 'faite') await base.requete(`update doses set statut = 'acceptee' where id = $1`, [dose.id]);
      return etatDuJour(ctx);
    });

    /** « Pas aujourd'hui » : la série tient si on ne passe pas plus d'une fois par semaine. */
    r.post('/api/aujourdhui/passer', async (req, ctx) => {
      const dose = await doseDuJour(moi(ctx));
      if (!dose) throw erreur(409, 'Ouvre d’abord ta gélule du jour.');
      if (dose.statut === 'faite') throw erreur(409, 'Ta dose du jour est déjà faite.');
      await base.requete(`update doses set statut = 'passee', fait_le = null where id = $1`, [dose.id]);
      return etatDuJour(ctx);
    });

    /** « C'est fait ! » : ressenti, difficulté, note et photo souvenir facultatifs. */
    r.post('/api/aujourdhui/fait', { limite: 2.6e6 }, async (req, ctx) => {
      const dose = await doseDuJour(moi(ctx));
      if (!dose) throw erreur(409, 'Ouvre d’abord ta gélule du jour.');
      const c = ctx.corps || {};
      const m = { statut: 'faite', ressenti: entier(c.ressenti, 1, 4, 'Le ressenti', true), retour: c.retour ? (['facile', 'juste', 'difficile'].includes(c.retour) ? c.retour : null) : null,
        note: texte(c.note, 500, 'La note', true) };
      if (c.partage !== undefined) m.partage = booleen(c.partage) !== false;
      if (c.photo) {
        if (!dose.photo) await offre.limite(ctx, 'photos', await nbPhotos(ctx));
        const p = lirePhoto(c);
        Object.assign(m, { photo: p.contenu, photo_mime: p.mime, photo_taille: p.contenu.length });
      }
      const cols = Object.keys(m);
      await base.requete(`update doses set ${cols.map((k, i) => `${k} = $${i + 2}`).join(', ')}, fait_le = coalesce(fait_le, now()) where id = $1`, [dose.id, ...cols.map(k => m[k])]);
      return etatDuJour(ctx);
    });

    /* ---------- Historique (pilulier) ---------- */
    async function doseDe(ctx, id) {
      const x = await base.une(`select ${COL_DOSE}, x.compte_id from doses x join defis d on d.id = x.defi_id where x.id = $1 and x.compte_id = $2`, [uuid(id, 'Dose'), moi(ctx)]);
      if (!x) throw erreur(404, 'Dose introuvable.');
      return x;
    }
    const moisMin = async ctx => {
      const n = await offre.limiteDe(ctx, 'historique_mois');
      if (n === Infinity) return null;
      return (await base.une(`select to_char(date_trunc('month', ${AUJOURDHUI}) - make_interval(months => $1::int - 1), 'YYYY-MM') as m`, [n])).m;
    };

    /** Le mois demandé (aaaa-mm) : chaque jour avec sa dose ; Gratuit = le mois en cours et le précédent. */
    r.get('/api/doses', async (req, ctx) => {
      const auj = await base.une(`select ${AUJOURDHUI}::text as j`);
      const mois = /^\d{4}-\d{2}$/.test(String(ctx.query.mois || '')) ? ctx.query.mois : auj.j.slice(0, 7);
      const min = await moisMin(ctx);
      if (min && mois < min) { const e = erreur(402, 'L’historique complet fait partie de l’offre Premium.'); e.palier = 'premium'; throw e; }
      const doses = await base.lignes(`select ${COL_DOSE} from doses x join defis d on d.id = x.defi_id
        where x.compte_id = $1 and x.jour >= ($2 || '-01')::date and x.jour < ($2 || '-01')::date + interval '1 month' order by x.jour`, [moi(ctx), mois]);
      return { mois, doses, mois_min: min, aujourdhui: auj.j, secours: await etatSecours(ctx) };
    });

    r.get('/api/doses/:id', async (req, ctx) => ({ dose: await doseDe(ctx, ctx.params.id) }));

    /** Modifier le souvenir d'une dose faite (note, ressenti, partage, photo ; photo: null la retire). */
    r.put('/api/doses/:id', { limite: 2.6e6 }, async (req, ctx) => {
      const x = await doseDe(ctx, ctx.params.id);
      if (x.statut !== 'faite') throw erreur(409, 'Seule une dose faite garde un souvenir.');
      const c = ctx.corps || {};
      const m = {};
      if (c.note !== undefined) m.note = texte(c.note, 500, 'La note', true);
      if (c.ressenti !== undefined) m.ressenti = entier(c.ressenti, 1, 4, 'Le ressenti', true);
      if (c.partage !== undefined) m.partage = booleen(c.partage) !== false;
      if (c.photo === null) Object.assign(m, { photo: null, photo_mime: null, photo_taille: null });
      else if (c.photo) {
        if (!x.photo) await offre.limite(ctx, 'photos', await nbPhotos(ctx));
        const p = lirePhoto(c);
        Object.assign(m, { photo: p.contenu, photo_mime: p.mime, photo_taille: p.contenu.length });
      }
      const cols = Object.keys(m);
      if (cols.length) await base.requete(`update doses set ${cols.map((k, i) => `${k} = $${i + 2}`).join(', ')} where id = $1`, [x.id, ...cols.map(k => m[k])]);
      return { dose: await doseDe(ctx, x.id) };
    });

    /** Photo souvenir : à son auteur, ou aux membres de la tribu de la dose si elle est partagée. */
    r.get('/api/doses/:id/photo', async (req, ctx) => {
      const p = await base.une(`select x.photo, x.photo_mime from doses x where x.id = $1 and x.photo is not null and (x.compte_id = $2 or (x.partage and x.tribu_id is not null
        and exists (select 1 from membres_tribu m where m.tribu_id = x.tribu_id and m.compte_id = $2)))`, [uuid(ctx.params.id, 'Photo'), moi(ctx)]);
      if (!p) throw erreur(404, 'Photo introuvable.');
      ctx.res.writeHead(200, { 'Content-Type': p.photo_mime, 'Content-Length': p.photo.length, 'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; sandbox" });
      ctx.res.end(p.photo);
    });

    /** Gélule de secours : rattrape un jour des 7 derniers (compte comme fait pour la série). 1 par mois en Gratuit, 4 en Premium. */
    r.post('/api/secours', async (req, ctx) => {
      const jour = jourIso((ctx.corps || {}).jour);
      const ok = await base.une(`select $1::date between ${AUJOURDHUI} - 7 and ${AUJOURDHUI} - 1 as ok`, [jour]);
      if (!ok.ok) throw erreur(400, 'Une gélule de secours rattrape un des 7 derniers jours.');
      const existe = await base.une(`select id, statut from doses where compte_id = $1 and jour = $2`, [moi(ctx), jour]);
      if (existe && existe.statut === 'faite') throw erreur(409, 'Ce jour-là est déjà fait.');
      const s = await etatSecours(ctx);
      await offre.limite(ctx, 'secours_30j', s.utilisees);
      if (existe) await base.requete(`update doses set statut = 'faite', secours = true, fait_le = now() where id = $1`, [existe.id]);
      else {
        const defi = await choisirDefi(ctx, { jour });
        await base.requete(`insert into doses (compte_id, jour, defi_id, statut, secours, fait_le) values ($1, $2, $3, 'faite', true, now())`, [moi(ctx), jour, defi]);
      }
      await journal(ctx, 'gelule_secours', jour);
      return { ok: true, secours: await etatSecours(ctx) };
    });

    /* ---------- Collection et boîte du mois ---------- */
    r.get('/api/collection', async (req, ctx) => collection(moi(ctx)));

    r.get('/api/bilan', async (req, ctx) => {
      const auj = await base.une(`select ${AUJOURDHUI}::text as j`);
      const mois = /^\d{4}-\d{2}$/.test(String(ctx.query.mois || '')) ? ctx.query.mois : auj.j.slice(0, 7);
      const min = await moisMin(ctx);
      if (min && mois < min) { const e = erreur(402, 'Les boîtes des mois passés font partie de l’offre Premium.'); e.palier = 'premium'; throw e; }
      const [chiffres, univers, souvenir, jours] = await Promise.all([
        base.une(`select count(*) filter (where statut = 'faite')::int as faites, count(*) filter (where statut = 'passee')::int as passees,
            count(*) filter (where secours)::int as secours, round(avg(ressenti), 1)::float as ressenti
          from doses where compte_id = $1 and jour >= ($2 || '-01')::date and jour < ($2 || '-01')::date + interval '1 month'`, [moi(ctx), mois]),
        base.lignes(`select d.univers, count(*)::int as n from doses x join defis d on d.id = x.defi_id where x.compte_id = $1 and x.statut = 'faite' and not x.secours
            and x.jour >= ($2 || '-01')::date and x.jour < ($2 || '-01')::date + interval '1 month' group by d.univers order by n desc, d.univers`, [moi(ctx), mois]),
        base.une(`select ${COL_DOSE} from doses x join defis d on d.id = x.defi_id where x.compte_id = $1 and x.statut = 'faite' and (x.note is not null or x.photo is not null)
            and x.jour >= ($2 || '-01')::date and x.jour < ($2 || '-01')::date + interval '1 month' order by (x.photo is not null) desc, x.ressenti desc nulls last, x.jour desc limit 1`, [moi(ctx), mois]),
        base.une(`select extract(day from (($1 || '-01')::date + interval '1 month' - interval '1 day'))::int as n,
            case when $1 = to_char(${AUJOURDHUI}, 'YYYY-MM') then extract(day from ${AUJOURDHUI})::int else null end as ecoules`, [mois])
      ]);
      return { mois, chiffres, univers, souvenir, jours_mois: jours.n, jours_ecoules: jours.ecoules || jours.n, mois_min: min };
    });

    /* ---------- Cures (Premium) ---------- */
    r.get('/api/cures', async (req, ctx) => {
      const enCours = await cureEnCours(moi(ctx));   // d'abord : une cure arrivée au bout est close ici
      const [cures, passees] = await Promise.all([
        base.lignes(`select c.id, c.code, c.titre, c.description, c.emoji, c.jours from cures c where c.actif order by c.ordre, c.titre`),
        base.lignes(`select s.cure_id, count(*)::int as n from cures_suivies s where s.compte_id = $1 and s.terminee_le is not null group by s.cure_id`, [moi(ctx)])
      ]);
      const finies = Object.fromEntries(passees.map(p => [p.cure_id, p.n]));
      return { cures: cures.map(c => Object.assign(c, { terminee: finies[c.id] || 0 })), en_cours: enCours };
    });

    r.post('/api/cures/:code/commencer', { palier: 'premium' }, async (req, ctx) => {
      const cure = await base.une('select id, titre, jours from cures where code = $1 and actif', [String(ctx.params.code || '')]);
      if (!cure) throw erreur(404, 'Cure introuvable.');
      if (await cureEnCours(moi(ctx))) throw erreur(409, 'Une cure est déjà en cours : arrête-la d’abord.');
      const dose = await doseDuJour(moi(ctx));
      // Aujourd'hui = jour 1, sauf si la dose du jour est déjà faite ou passée : la cure commence demain
      const demain = dose && ['faite', 'passee'].includes(dose.statut);
      const s = await base.une(`insert into cures_suivies (compte_id, cure_id, debut_le) values ($1, $2, ${AUJOURDHUI} + $3::int) returning id`, [moi(ctx), cure.id, demain ? 1 : 0]);
      if (dose && !demain) {
        const d1 = await base.une('select id from defis where cure_id = $1 and cure_jour = 1', [cure.id]);
        if (d1) await base.requete(`update doses set defi_id = $2, cure_suivie_id = $3, tribu_id = null, statut = 'tiree' where id = $1`, [dose.id, d1.id, s.id]);
      }
      await journal(ctx, 'cure_commencee', cure.id);
      return { ok: true, demain, en_cours: await cureEnCours(moi(ctx)) };
    });

    r.post('/api/cures/arreter', async (req, ctx) => {
      const c = await cureEnCours(moi(ctx));
      if (!c) throw erreur(404, 'Aucune cure en cours.');
      await base.requete('update cures_suivies set abandonnee_le = now() where id = $1', [c.id]);
      return { ok: true };
    });

    /* ---------- Tribus ---------- */
    const pseudoDe = (ctx, v) => texte(v || ctx.utilisateur.nom || String(ctx.utilisateur.email || '').split('@')[0], 30, 'Le prénom affiché');
    const nbTribus = async ctx => (await base.une('select count(*)::int as n from membres_tribu where compte_id = $1', [moi(ctx)])).n;
    async function tribuDe(ctx, id) {
      const t = await base.une(`select t.id, t.nom, t.code, t.max_membres, t.cree_par = $2 as createur from tribus t join membres_tribu m on m.tribu_id = t.id and m.compte_id = $2 where t.id = $1`,
        [uuid(id, 'Tribu'), moi(ctx)]);
      if (!t) throw erreur(404, 'Tribu introuvable.');
      return t;
    }
    const codeTribu = () => Array.from(crypto.randomBytes(8), o => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[o % 31]).join('');

    r.get('/api/tribus', async (req, ctx) => {
      const tribus = await base.lignes(`select t.id, t.nom, t.code, t.max_membres, (select count(*)::int from membres_tribu x where x.tribu_id = t.id) as membres,
          (select count(*)::int from doses x where x.tribu_id = t.id and x.jour = ${AUJOURDHUI} and x.statut = 'faite') as faites_auj
        from tribus t join membres_tribu m on m.tribu_id = t.id where m.compte_id = $1 order by m.cree_le`, [moi(ctx)]);
      const pref = await preferencesDe(moi(ctx));
      return { tribus, tribu_du_jour: pref.tribu_id, limite: await offre.limiteDe(ctx, 'tribus') === Infinity ? null : await offre.limiteDe(ctx, 'tribus') };
    });

    r.post('/api/tribus', async (req, ctx) => {
      await offre.limite(ctx, 'tribus', await nbTribus(ctx));
      const c = ctx.corps || {};
      const nom = texte(c.nom, 40, 'Le nom de la tribu');
      const max = Math.min(50, await offre.limiteDe(ctx, 'membres_tribu'));
      const t = await base.transaction(async q => {
        let ligne = null;
        for (let i = 0; i < 5 && !ligne; i++) ligne = (await q.query(`insert into tribus (nom, code, cree_par, max_membres) values ($1, $2, $3, $4) on conflict (code) do nothing returning id`,
          [nom, codeTribu(), moi(ctx), max])).rows[0];
        if (!ligne) throw erreur(500, 'Code de tribu indisponible, réessaie.');
        await q.query('insert into membres_tribu (tribu_id, compte_id, pseudo) values ($1, $2, $3)', [ligne.id, moi(ctx), pseudoDe(ctx, c.pseudo)]);
        await q.query(`insert into preferences (compte_id, tribu_id) values ($1, $2) on conflict (compte_id) do update set tribu_id = coalesce(preferences.tribu_id, excluded.tribu_id)`, [moi(ctx), ligne.id]);
        return ligne;
      });
      await journal(ctx, 'tribu_creee', t.id);
      return { tribu: await tribuDe(ctx, t.id) };
    });

    r.post('/api/tribus/rejoindre', async (req, ctx) => {
      const c = ctx.corps || {};
      const code = String(c.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!/^[A-Z2-9]{8}$/.test(code)) throw erreur(400, 'Le code d’une tribu fait 8 caractères.');
      const t = await base.une('select id, max_membres, (select count(*)::int from membres_tribu m where m.tribu_id = t.id) as n from tribus t where code = $1', [code]);
      if (!t) throw erreur(404, 'Aucune tribu avec ce code.');
      if (await base.une('select 1 from membres_tribu where tribu_id = $1 and compte_id = $2', [t.id, moi(ctx)])) return { tribu: await tribuDe(ctx, t.id), deja: true };
      await offre.limite(ctx, 'tribus', await nbTribus(ctx));
      if (t.n >= t.max_membres) throw erreur(409, t.max_membres === 2 ? 'Ce duo est déjà complet : son créateur peut passer à Premium pour une tribu jusqu’à 10.' : `Cette tribu est complète (${t.max_membres} personnes).`);
      await base.requete('insert into membres_tribu (tribu_id, compte_id, pseudo) values ($1, $2, $3)', [t.id, moi(ctx), pseudoDe(ctx, c.pseudo)]);
      await base.requete(`insert into preferences (compte_id, tribu_id) values ($1, $2) on conflict (compte_id) do update set tribu_id = coalesce(preferences.tribu_id, excluded.tribu_id)`, [moi(ctx), t.id]);
      await journal(ctx, 'tribu_rejointe', t.id);
      return { tribu: await tribuDe(ctx, t.id) };
    });

    /** Fil du jour de la tribu : la dose commune, qui l'a faite, ressentis, notes et photos partagées, réactions. */
    r.get('/api/tribus/:id', async (req, ctx) => {
      const t = await tribuDe(ctx, ctx.params.id);
      const [defi, membres, semaine] = await Promise.all([
        base.une(`select d.univers, d.texte, d.astuce from tribus_jours j join defis d on d.id = j.defi_id where j.tribu_id = $1 and j.jour = ${AUJOURDHUI}`, [t.id]),
        base.lignes(`select m.compte_id = $2 as moi, m.pseudo, x.id as dose_id, x.statut, x.ressenti, x.fait_le,
            case when x.partage or m.compte_id = $2 then x.note end as note, (x.photo is not null and (x.partage or m.compte_id = $2)) as photo,
            (select coalesce(json_object_agg(e.emoji, e.n), '{}') from (select emoji, count(*)::int as n from reactions where dose_id = x.id group by emoji) e) as reactions,
            (select emoji from reactions where dose_id = x.id and compte_id = $2) as ma_reaction
          from membres_tribu m left join doses x on x.compte_id = m.compte_id and x.jour = ${AUJOURDHUI} and x.tribu_id = m.tribu_id
          where m.tribu_id = $1 order by (m.compte_id = $2) desc, x.fait_le nulls last, m.pseudo`, [t.id, moi(ctx)]),
        base.une(`select count(*)::int as n from doses x where x.tribu_id = $1 and x.statut = 'faite' and x.jour > ${AUJOURDHUI} - 7`, [t.id])
      ]);
      const pref = await preferencesDe(moi(ctx));
      return { tribu: t, defi, membres, faites_semaine: semaine.n, tribu_du_jour: pref.tribu_id === t.id };
    });

    r.put('/api/tribus/:id', async (req, ctx) => {
      const t = await tribuDe(ctx, ctx.params.id);
      const c = ctx.corps || {};
      if (c.pseudo !== undefined) await base.requete('update membres_tribu set pseudo = $3 where tribu_id = $1 and compte_id = $2', [t.id, moi(ctx), pseudoDe(ctx, c.pseudo)]);
      if (c.nom !== undefined) {
        if (!t.createur) throw erreur(403, 'Seul le créateur renomme la tribu.');
        await base.requete('update tribus set nom = $2 where id = $1', [t.id, texte(c.nom, 40, 'Le nom de la tribu')]);
      }
      return { tribu: await tribuDe(ctx, t.id) };
    });

    /** Quitter la tribu (la dernière personne qui part l'efface). */
    r.delete('/api/tribus/:id', async (req, ctx) => {
      const t = await tribuDe(ctx, ctx.params.id);
      await base.transaction(async q => {
        await q.query('delete from membres_tribu where tribu_id = $1 and compte_id = $2', [t.id, moi(ctx)]);
        await q.query('update preferences set tribu_id = null where compte_id = $1 and tribu_id = $2', [moi(ctx), t.id]);
        await q.query('delete from tribus where id = $1 and not exists (select 1 from membres_tribu where tribu_id = $1)', [t.id]);
      });
      await journal(ctx, 'tribu_quittee', t.id);
      return { ok: true };
    });

    /** Réagir à la dose d'un autre membre (❤️ 😂 👏) ; emoji vide = retirer sa réaction. */
    r.post('/api/doses/:id/reaction', async (req, ctx) => {
      const x = await base.une(`select x.id from doses x where x.id = $1 and x.compte_id <> $2 and x.tribu_id is not null
        and exists (select 1 from membres_tribu m where m.tribu_id = x.tribu_id and m.compte_id = $2)`, [uuid(ctx.params.id, 'Dose'), moi(ctx)]);
      if (!x) throw erreur(404, 'Dose introuvable.');
      const emoji = (ctx.corps || {}).emoji;
      if (!emoji) await base.requete('delete from reactions where dose_id = $1 and compte_id = $2', [x.id, moi(ctx)]);
      else {
        if (!EMOJIS.includes(emoji)) throw erreur(400, 'Réaction inconnue.');
        await base.requete(`insert into reactions (dose_id, compte_id, emoji) values ($1, $2, $3) on conflict (dose_id, compte_id) do update set emoji = excluded.emoji`, [x.id, moi(ctx), emoji]);
      }
      return { ok: true };
    });

    /* ---------- Préférences ---------- */
    r.get('/api/preferences', async (req, ctx) => {
      const p = await preferencesDe(moi(ctx));
      const appareils = await base.lignes('select id, libelle, cree_le from appareils_push where compte_id = $1 order by cree_le desc', [moi(ctx)]);
      return { preferences: p, appareils, push: { disponible: pushPret(), cle: env.get('VAPID_PUBLIQUE') || null },
        univers: UNIVERS.map(u => ({ id: u, nom: NOMS_UNIVERS[u], premium: !UNIVERS_GRATUITS.includes(u) })),
        niveau_max: Math.min(3, await offre.limiteDe(ctx, 'niveau_max')), univers_premium: await offre.limiteDe(ctx, 'univers_premium') > 0 };
    });

    r.put('/api/preferences', async (req, ctx) => {
      const c = ctx.corps || {};
      await preferencesDe(moi(ctx));
      const m = {};
      if (c.heure_matin !== undefined) m.heure_matin = entier(c.heure_matin, 5, 12, 'L’heure du matin');
      if (c.heure_soir !== undefined) m.heure_soir = entier(c.heure_soir, 16, 23, 'L’heure du soir');
      if (c.niveau !== undefined) {
        m.niveau = entier(c.niveau, 1, 3, 'Le niveau');
        await offre.limite(ctx, 'niveau_max', m.niveau - 1);
      }
      if (c.univers_exclus !== undefined) {
        const l = [...new Set([].concat(c.univers_exclus || []).map(String))];
        if (l.some(u => !UNIVERS.includes(u))) throw erreur(400, 'Univers inconnu.');
        if (UNIVERS_GRATUITS.every(u => l.includes(u))) throw erreur(400, 'Garde au moins un des univers Lien, Calme, Corps, Curiosité ou Chez moi.');
        m.univers_exclus = l;
      }
      if (c.tribu_id !== undefined) {
        if (c.tribu_id === null || c.tribu_id === '') m.tribu_id = null;
        else m.tribu_id = (await tribuDe(ctx, c.tribu_id)).id;
      }
      if (c.rappels_push !== undefined) m.rappels_push = booleen(c.rappels_push) !== false;
      if (c.bienvenue_vue !== undefined) m.bienvenue_vue = booleen(c.bienvenue_vue) !== false;
      const cols = Object.keys(m);
      if (cols.length) await base.requete(`update preferences set ${cols.map((k, i) => `${k} = $${i + 2}`).join(', ')} where compte_id = $1`, [moi(ctx), ...cols.map(k => m[k])]);
      return { preferences: await preferencesDe(moi(ctx)) };
    });

    /* ---------- Notifications ---------- */
    r.post('/api/push', async (req, ctx) => {
      if (!pushPret()) throw erreur(503, 'Les notifications ne sont pas encore activées sur ce serveur.');
      const c = ctx.corps || {};
      const endpoint = String(c.endpoint || '');
      const cles = c.keys || {};
      if (!/^https:\/\/[^\s]{8,1000}$/.test(endpoint)) throw erreur(400, 'Abonnement aux notifications invalide.');
      const p256 = Buffer.from(String(cles.p256dh || ''), 'base64url'), auth = Buffer.from(String(cles.auth || ''), 'base64url');
      if (p256.length !== 65 || p256[0] !== 4 || auth.length !== 16) throw erreur(400, 'Clés de notification invalides.');
      await base.requete(`insert into appareils_push (compte_id, endpoint, cle_p256dh, cle_auth, libelle) values ($1, $2, $3, $4, $5)
        on conflict (endpoint) do update set compte_id = excluded.compte_id, cle_p256dh = excluded.cle_p256dh, cle_auth = excluded.cle_auth, libelle = excluded.libelle`,
        [moi(ctx), endpoint, cles.p256dh, cles.auth, texte(c.libelle, 80, 'L’appareil', true)]);
      await preferencesDe(moi(ctx));
      await base.requete('update preferences set rappels_push = true where compte_id = $1', [moi(ctx)]);
      return { ok: true };
    });
    r.delete('/api/push', async (req, ctx) => {
      const c = ctx.corps || {};
      if (c.id) await base.requete('delete from appareils_push where id = $1 and compte_id = $2', [uuid(c.id, 'Appareil'), moi(ctx)]);
      else await base.requete('delete from appareils_push where endpoint = $1 and compte_id = $2', [String(c.endpoint || ''), moi(ctx)]);
      return { ok: true };
    });
    r.post('/api/push/essai', async (req, ctx) => {
      if (!pushPret()) throw erreur(503, 'Les notifications ne sont pas encore activées sur ce serveur.');
      const n = await notifierCompte(moi(ctx), { title: 'Dozo 💊', body: 'Les notifications sont bien activées : à demain matin pour ta dose !', url: '/#/aujourdhui', tag: 'essai' });
      if (!n) throw erreur(409, 'Aucun appareil n’a reçu la notification : active-les à nouveau sur cet appareil.');
      return { ok: true, appareils: n };
    });

    /** Démonstration (captures des stores, essais) : remplit 5 semaines d'historique du compte connecté.
        Fermée en production (404) ; n'écrit que dans le compte qui l'appelle, sur des jours encore vides. */
    r.post('/api/demo/historique', async (req, ctx) => {
      if (env.get('APP_ENV') === 'production') throw erreur(404, 'Adresse inconnue.');
      const notes = ['Appel de 20 minutes avec ma grand-mère, elle était ravie.', 'Le tiroir de la cuisine enfin rangé !', 'Trois respirations avant d’ouvrir mes mails : vraiment plus calme.',
        'J’ai goûté un plat éthiopien, à refaire.', 'Escaliers au lieu de l’ascenseur, 4 étages.', 'Petit mot de remerciement laissé à la boulangère.'];
      const lignes = await base.lignes(`select g::date::text as jour, extract(isodow from g)::int as dow from generate_series(${AUJOURDHUI} - 34, ${AUJOURDHUI} - 1, interval '1 day') g`);
      let n = 0;
      for (const [i, l] of lignes.entries()) {
        if (await base.une('select 1 from doses where compte_id = $1 and jour = $2', [moi(ctx), l.jour])) continue;
        const statut = i === 6 || i === 17 ? 'passee' : i === 9 ? null : 'faite';
        if (!statut) continue;
        const defi = await choisirDefi(ctx, { jour: l.jour, sansHier: true });
        await base.requete(`insert into doses (compte_id, jour, defi_id, statut, ressenti, retour, note, fait_le) values ($1, $2, $3, $4, $5, $6, $7, case when $4 = 'faite' then $2::date + time '19:00' end)`,
          [moi(ctx), l.jour, defi, statut, statut === 'faite' ? 2 + (i % 3) : null, statut === 'faite' ? ['juste', 'facile', 'juste'][i % 3] : null, statut === 'faite' && i % 5 === 0 ? notes[(i / 5) % notes.length] : null]);
        n++;
      }
      return { ok: true, doses: n };
    });
  },

  async demarrage({ env }) {
    if (!env.get('NOTIFICATIONS_ACTIVES')) return;
    const lancer = () => tacheNotifications().catch(e => console.error('[dozo] notifications : ' + e.message));
    setTimeout(lancer, 15000).unref();
    setInterval(lancer, 5 * 60 * 1000).unref();
  },

  // Pour les tests (sans serveur)
  tacheNotifications: maintenant => tacheNotifications(maintenant),
  chiffrerPush: (abonnement, texte) => chiffrerPush(abonnement, Buffer.from(texte)),
  clesVapid: () => clesVapid(),
  serie: (doses, aujourdhui) => calculerSerie(doses, aujourdhui)
};

let outils = null;   // { base, journal, env, erreur, offre } reçus du socle par routes()

/* ======================= Le cœur : la dose du jour ======================= */

async function reglage(cle, min, max) {
  const decl = module.exports.reglages.find(x => x.cle === cle);
  const r = await outils.base.une('select valeur from reglages where cle = $1', [cle]);
  const v = r && r.valeur != null && r.valeur !== '' ? Number(r.valeur) : NaN;
  return Number.isFinite(v) && v >= min && v <= max ? Math.floor(v) : decl.defaut;
}

async function preferencesDe(compteId) {
  return outils.base.une(`insert into preferences (compte_id) values ($1) on conflict (compte_id) do update set compte_id = excluded.compte_id
    returning heure_matin, heure_soir, niveau, univers_exclus, tribu_id, rappels_push, bienvenue_vue`, [compteId]);
}

async function doseDuJour(compteId) {
  return outils.base.une(`select id, defi_id, statut, jokers, tribu_id, cure_suivie_id, (photo is not null) as photo from doses where compte_id = $1 and jour = ${AUJOURDHUI}`, [compteId]);
}

/** Cure en cours, avec le jour où l'on en est ; une cure arrivée au bout est close au passage. */
async function cureEnCours(compteId) {
  const { base } = outils;
  const c = await base.une(`select s.id, s.cure_id, s.debut_le::text as debut_le, c.code, c.titre, c.emoji, c.jours, (${AUJOURDHUI} - s.debut_le + 1) as jour,
      (select count(*)::int from doses x where x.cure_suivie_id = s.id and x.statut = 'faite') as faites
    from cures_suivies s join cures c on c.id = s.cure_id where s.compte_id = $1 and s.terminee_le is null and s.abandonnee_le is null`, [compteId]);
  if (!c) return null;
  if (c.jour > c.jours) {
    await base.requete('update cures_suivies set terminee_le = now() where id = $1', [c.id]);
    return null;
  }
  return c;
}

/** Choisit un défi du catalogue pour ce compte : univers permis par l'offre et les préférences, niveau du compte,
    jour de semaine ou de week-end, pas le même univers que la veille, pas un défi déjà eu depuis « jours_sans_repetition ».
    Si le catalogue est épuisé, on relâche les contraintes une à une. */
async function choisirDefi(ctx, o = {}) {
  const { base, offre } = outils;
  const pref = await preferencesDe(ctx.utilisateur.id);
  const premiumUnivers = await offre.limiteDe(ctx, 'univers_premium') > 0;
  let univers = UNIVERS.filter(u => (premiumUnivers || UNIVERS_GRATUITS.includes(u)) && !(pref.univers_exclus || []).includes(u));
  if (!univers.length) univers = UNIVERS_GRATUITS.slice();
  const niveau = Math.max(1, Math.min(pref.niveau, await offre.limiteDe(ctx, 'niveau_max')));
  const jour = o.jour || (await base.une(`select ${AUJOURDHUI}::text as j`)).j;
  const repet = await reglage('jours_sans_repetition', 0, 3650);
  const hier = o.sansHier ? null : await base.une(`select d.univers from doses x join defis d on d.id = x.defi_id where x.compte_id = $1 and x.jour = $2::date - 1`, [ctx.utilisateur.id, jour]);
  const essais = [
    { niveauExact: true, hier: true, repet: true }, { niveauExact: true, hier: false, repet: true },
    { niveauExact: false, hier: false, repet: true }, { niveauExact: false, hier: false, repet: false }
  ];
  for (const e of essais) {
    const d = await base.une(`select d.id from defis d
      where d.actif and d.cure_id is null and d.univers = any($1::text[]) and ${e.niveauExact ? 'd.niveau = $2' : 'd.niveau <= $2'}
        and d.moment in ('tous', case when extract(isodow from $3::date) >= 6 then 'weekend' else 'semaine' end)
        and not (d.id = any($4::uuid[]))
        ${e.hier && hier ? `and d.univers <> $5` : 'and $5::text is not distinct from $5::text'}
        ${e.repet ? `and not exists (select 1 from doses x where x.compte_id = $6 and x.defi_id = d.id and x.jour > $3::date - $7::int)` : 'and $6::uuid is not null and $7::int is not null'}
      order by ${e.repet ? '' : `(select max(x.jour) from doses x where x.compte_id = $6 and x.defi_id = d.id) nulls first, `}random() limit 1`,
      [univers, niveau, jour, o.exclure || [], hier ? hier.univers : null, ctx.utilisateur.id, repet]);
    if (d) return d.id;
  }
  return null;
}

/** Défi commun de la tribu pour aujourd'hui (tiré une fois, par le premier membre qui ouvre sa gélule) :
    univers des 5 gratuits et dose légère, pour que tout le monde puisse le faire. */
async function defiTribu(tribuId) {
  const { base } = outils;
  const deja = await base.une(`select defi_id from tribus_jours where tribu_id = $1 and jour = ${AUJOURDHUI}`, [tribuId]);
  if (deja) return deja.defi_id;
  const d = await base.une(`select d.id from defis d where d.actif and d.cure_id is null and d.niveau = 1 and d.univers = any($2::text[])
      and d.moment in ('tous', case when extract(isodow from ${AUJOURDHUI}) >= 6 then 'weekend' else 'semaine' end)
      and not exists (select 1 from tribus_jours j where j.tribu_id = $1 and j.defi_id = d.id and j.jour > ${AUJOURDHUI} - 365)
    order by random() limit 1`, [tribuId, UNIVERS_GRATUITS]);
  if (!d) return null;
  await base.requete(`insert into tribus_jours (tribu_id, jour, defi_id) values ($1, ${AUJOURDHUI}, $2) on conflict (tribu_id, jour) do nothing`, [tribuId, d.id]);
  return (await base.une(`select defi_id from tribus_jours where tribu_id = $1 and jour = ${AUJOURDHUI}`, [tribuId])).defi_id;
}

/** Tire la dose du jour si elle n'existe pas : la cure en cours d'abord, sinon la dose de la tribu du jour, sinon un tirage personnel. */
async function tirerDose(ctx) {
  const { base, erreur } = outils;
  const id = ctx.utilisateur.id;
  if (await doseDuJour(id)) return;
  let defi = null, tribu = null, cure = null;
  const c = await cureEnCours(id);
  if (c && c.jour >= 1 && c.jour <= c.jours) {
    const d = await base.une('select id from defis where cure_id = $1 and cure_jour = $2', [c.cure_id, c.jour]);
    if (d) { defi = d.id; cure = c.id; }
  }
  if (!defi) {
    const pref = await preferencesDe(id);
    if (pref.tribu_id && await base.une('select 1 from membres_tribu where tribu_id = $1 and compte_id = $2', [pref.tribu_id, id])) {
      defi = await defiTribu(pref.tribu_id);
      if (defi) tribu = pref.tribu_id;
    }
  }
  if (!defi) defi = await choisirDefi(ctx);
  if (!defi) throw erreur(503, 'Le catalogue des défis est vide : réessaie plus tard.');
  await base.requete(`insert into doses (compte_id, jour, defi_id, tribu_id, cure_suivie_id) values ($1, ${AUJOURDHUI}, $2, $3, $4) on conflict (compte_id, jour) do nothing`, [id, defi, tribu, cure]);
}

/** Série : jours faits d'affilée jusqu'à hier (aujourd'hui compte s'il est fait). Un « pas aujourd'hui » par semaine
    (lundi-dimanche) ne casse pas la série ; un jour sans dose la casse. doses : [{ jour, statut }]. */
function calculerSerie(doses, aujourdhui) {
  const parJour = new Map(doses.map(d => [d.jour, d.statut]));
  const moins = (iso, n) => { const x = new Date(iso + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - n); return x.toISOString().slice(0, 10); };
  const lundi = iso => { const x = new Date(iso + 'T00:00:00Z'); return moins(iso, (x.getUTCDay() + 6) % 7); };
  let jour = parJour.get(aujourdhui) === 'faite' ? aujourdhui : moins(aujourdhui, 1);
  let serie = 0;
  const passes = new Map();
  for (let i = 0; i < 1000; i++) {
    const s = parJour.get(jour);
    if (s === 'faite') serie++;
    else if (s === 'passee') {
      const l = lundi(jour);
      passes.set(l, (passes.get(l) || 0) + 1);
      if (passes.get(l) > 1) break;
    } else break;
    jour = moins(jour, 1);
  }
  return serie;
}

async function etatSecours(ctx) {
  const { base, offre } = outils;
  const [u, jours] = await Promise.all([
    base.une(`select count(*)::int as n from doses where compte_id = $1 and secours and fait_le > now() - interval '30 days'`, [ctx.utilisateur.id]),
    base.lignes(`select g::date::text as jour from generate_series(${AUJOURDHUI} - 7, ${AUJOURDHUI} - 1, interval '1 day') g
      where not exists (select 1 from doses x where x.compte_id = $1 and x.jour = g::date and x.statut = 'faite') order by g desc`, [ctx.utilisateur.id])
  ]);
  const max = await offre.limiteDe(ctx, 'secours_30j');
  return { utilisees: u.n, max: max === Infinity ? null : max, restantes: max === Infinity ? null : Math.max(0, max - u.n), jours_rattrapables: jours.map(j => j.jour) };
}

/** Tout ce que l'écran « Aujourd'hui » affiche. */
async function etatDuJour(ctx) {
  const { base, offre } = outils;
  const id = ctx.utilisateur.id;
  const auj = (await base.une(`select ${AUJOURDHUI}::text as j, extract(isodow from ${AUJOURDHUI})::int as dow`));
  const [dose, histo, pref, cure, jokersMax, derniers] = await Promise.all([
    base.une(`select ${COL_DOSE}, t.nom as tribu_nom from doses x join defis d on d.id = x.defi_id left join tribus t on t.id = x.tribu_id where x.compte_id = $1 and x.jour = ${AUJOURDHUI}`, [id]),
    base.lignes(`select jour::text as jour, statut from doses where compte_id = $1 and jour > ${AUJOURDHUI} - 800 order by jour desc`, [id]),
    preferencesDe(id),
    cureEnCours(id),
    offre.limiteDe(ctx, 'jokers_jour'),
    base.lignes(`select x.retour, d.niveau from doses x join defis d on d.id = x.defi_id where x.compte_id = $1 and x.statut = 'faite' and x.retour is not null and x.cure_suivie_id is null order by x.jour desc limit 3`, [id])
  ]);
  const lundi = (() => { const x = new Date(auj.j + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() - (auj.dow - 1)); return x; })();
  const parJour = new Map(histo.map(h => [h.jour, h.statut]));
  const semaine = Array.from({ length: 7 }, (_, i) => { const x = new Date(lundi); x.setUTCDate(x.getUTCDate() + i); const j = x.toISOString().slice(0, 10); return { jour: j, statut: parJour.get(j) || null, aujourdhui: j === auj.j, futur: j > auj.j }; });
  // Ajustement du niveau : 3 « facile » d'affilée au niveau du compte → proposer de monter ; 3 « difficile » → de descendre
  let suggestion = null;
  if (derniers.length === 3 && derniers.every(d => d.retour === 'facile' && d.niveau === pref.niveau) && pref.niveau < 3) suggestion = { niveau: pref.niveau + 1, sens: 'monter' };
  if (derniers.length === 3 && derniers.every(d => d.retour === 'difficile' && d.niveau === pref.niveau) && pref.niveau > 1) suggestion = { niveau: pref.niveau - 1, sens: 'descendre' };
  const total = histo.filter(h => h.statut === 'faite').length;
  return {
    aujourdhui: auj.j, dose, semaine, serie: calculerSerie(histo, auj.j), total_faites: total,
    jokers: { utilises: dose ? dose.jokers : 0, max: jokersMax === Infinity ? null : jokersMax },
    cure, suggestion, preferences: pref, nom_univers: dose ? NOMS_UNIVERS[dose.univers] : null
  };
}

/** Collection de gélules, calculée depuis l'historique : une par univers, dorées (semaine complète), rares (mois complet), séries. */
async function collection(compteId) {
  const { base } = outils;
  const [parUnivers, histo, semaines, mois] = await Promise.all([
    base.lignes(`select d.univers, count(*)::int as n from doses x join defis d on d.id = x.defi_id where x.compte_id = $1 and x.statut = 'faite' and not x.secours group by d.univers`, [compteId]),
    base.lignes(`select jour::text as jour, statut from doses where compte_id = $1 order by jour`, [compteId]),
    base.lignes(`select to_char(date_trunc('week', jour), 'YYYY-MM-DD') as lundi from doses where compte_id = $1 and statut = 'faite'
      group by date_trunc('week', jour) having count(*) = 7 order by 1`, [compteId]),
    base.lignes(`select to_char(date_trunc('month', jour), 'YYYY-MM') as mois from doses where compte_id = $1 and statut = 'faite'
      group by date_trunc('month', jour) having count(*) = extract(day from date_trunc('month', jour) + interval '1 month' - interval '1 day') order by 1`, [compteId])
  ]);
  const n = Object.fromEntries(parUnivers.map(u => [u.univers, u.n]));
  // Meilleure série de jours faits (les « pas aujourd'hui » ne comptent pas ici)
  let meilleure = 0, courante = 0, avant = null;
  for (const h of histo) {
    if (h.statut !== 'faite') { courante = 0; avant = h.jour; continue; }
    const suite = avant && (Date.parse(h.jour) - Date.parse(avant)) === 864e5;
    courante = suite ? courante + 1 : 1; avant = h.jour; meilleure = Math.max(meilleure, courante);
  }
  // La série en cours suit la règle de l'écran Aujourd'hui (une pause par semaine permise) : la meilleure n'est jamais plus petite
  const auj = (await base.une(`select ${AUJOURDHUI}::text as j`)).j;
  meilleure = Math.max(meilleure, calculerSerie(histo, auj));
  const saison = m => ['hiver', 'hiver', 'printemps', 'printemps', 'printemps', 'été', 'été', 'été', 'automne', 'automne', 'automne', 'hiver'][Number(m.slice(5, 7)) - 1];
  return {
    univers: UNIVERS.map(u => ({ id: u, nom: NOMS_UNIVERS[u], faites: n[u] || 0, debloquee: (n[u] || 0) >= 1, brillante: (n[u] || 0) >= 10, premium: !UNIVERS_GRATUITS.includes(u) })),
    dorees: semaines.length, rares: mois.map(m => ({ mois: m.mois, saison: saison(m.mois) })),
    series: [7, 30, 100].map(s => ({ jours: s, atteinte: meilleure >= s })), meilleure_serie: meilleure,
    total: histo.filter(h => h.statut === 'faite').length
  };
}

/* ======================= Notifications web push (RFC 8030, 8291, 8292), sans dépendance ======================= */

/** Nouvelle paire de clés VAPID (npm run vapid). */
function clesVapid() {
  const ecdh = crypto.createECDH('prime256v1');
  ecdh.generateKeys();
  return { publique: ecdh.getPublicKey().toString('base64url'), privee: ecdh.getPrivateKey().toString('base64url') };
}
const pushPret = () => !!(outils && outils.env.get('VAPID_PUBLIQUE') && outils.env.get('VAPID_PRIVEE'));

/** Jeton VAPID (JWT ES256) pour l'origine du service de notification. */
function enteteVapid(endpoint) {
  const { env } = outils;
  const pub = Buffer.from(env.get('VAPID_PUBLIQUE'), 'base64url');
  const cle = crypto.createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', d: env.get('VAPID_PRIVEE'),
    x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33, 65).toString('base64url') } });
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const contact = env.get('VAPID_CONTACT') || env.get('APP_URL') || 'mailto:contact@exemple.fr';
  const donnees = `${b64({ typ: 'JWT', alg: 'ES256' })}.${b64({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: contact })}`;
  const signature = crypto.sign('sha256', Buffer.from(donnees), { key: cle, dsaEncoding: 'ieee-p1363' }).toString('base64url');
  return `vapid t=${donnees}.${signature}, k=${env.get('VAPID_PUBLIQUE')}`;
}

/** Chiffrement « aes128gcm » du message pour un appareil (RFC 8291). */
function chiffrerPush({ p256dh, auth }, message) {
  const uaPublique = Buffer.from(p256dh, 'base64url'), secret = Buffer.from(auth, 'base64url');
  const ecdh = crypto.createECDH('prime256v1');
  const asPublique = ecdh.generateKeys();
  const partage = ecdh.computeSecret(uaPublique);
  const ikm = Buffer.from(crypto.hkdfSync('sha256', partage, secret, Buffer.concat([Buffer.from('WebPush: info\0'), uaPublique, asPublique]), 32));
  const sel = crypto.randomBytes(16);
  const cek = Buffer.from(crypto.hkdfSync('sha256', ikm, sel, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(crypto.hkdfSync('sha256', ikm, sel, Buffer.from('Content-Encoding: nonce\0'), 12));
  const c = crypto.createCipheriv('aes-128-gcm', cek, nonce);
  const chiffre = Buffer.concat([c.update(Buffer.concat([message, Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const entete = Buffer.alloc(21); sel.copy(entete, 0); entete.writeUInt32BE(4096, 16); entete[20] = 65;
  return Buffer.concat([entete, asPublique, chiffre]);
}

/** Envoie une notification à un appareil ; supprime l'appareil si le service répond qu'il n'existe plus (404, 410). */
async function envoyerPush(appareil, contenu) {
  const corps = chiffrerPush({ p256dh: appareil.cle_p256dh, auth: appareil.cle_auth }, Buffer.from(JSON.stringify(contenu)));
  const res = await fetch(appareil.endpoint, { method: 'POST', body: corps, signal: AbortSignal.timeout(20000),
    headers: { Authorization: enteteVapid(appareil.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '43200', Urgency: 'normal' } });
  if (res.status === 404 || res.status === 410) { await outils.base.requete('delete from appareils_push where id = $1', [appareil.id]); return false; }
  if (!res.ok) throw new Error(`push ${res.status}`);
  return true;
}
async function notifierCompte(compteId, contenu) {
  if (!pushPret()) return 0;
  let n = 0;
  for (const a of await outils.base.lignes('select id, endpoint, cle_p256dh, cle_auth from appareils_push where compte_id = $1', [compteId])) {
    try { if (await envoyerPush(a, contenu)) n++; } catch (e) { console.error('[dozo] notification : ' + e.message); }
  }
  return n;
}

let dernierePurge = '';
/** Toutes les 5 minutes : à l'heure du matin choisie par chaque compte, « ta dose du jour est prête » ; à l'heure du soir,
    un rappel doux si la dose n'est ni faite ni passée. Une seule fois par jour et par moment (table notifications_envoyees),
    et seulement dans les 3 heures qui suivent l'heure choisie (pas de notification à minuit après une panne). */
async function tacheNotifications() {
  if (!outils || !pushPret()) return null;
  const { base } = outils;
  const t = await base.une(`select ${AUJOURDHUI}::text as jour, extract(hour from now() at time zone 'Europe/Paris')::int as heure`);
  const bilan = { matin: 0, soir: 0, echecs: 0 };
  const comptes = await base.lignes(`
    select u.id, coalesce(p.heure_matin, 8) as heure_matin, coalesce(p.heure_soir, 20) as heure_soir, x.statut, d.texte
      from utilisateurs u join (select distinct compte_id from appareils_push) a on a.compte_id = u.id
      left join preferences p on p.compte_id = u.id
      left join doses x on x.compte_id = u.id and x.jour = $1::date left join defis d on d.id = x.defi_id
     where u.actif and coalesce(p.rappels_push, true)
       and (($2::int >= coalesce(p.heure_matin, 8) and $2::int < coalesce(p.heure_matin, 8) + 3 and not exists (select 1 from notifications_envoyees n where n.compte_id = u.id and n.jour = $1::date and n.moment = 'matin'))
         or ($2::int >= coalesce(p.heure_soir, 20) and $2::int < coalesce(p.heure_soir, 20) + 3 and coalesce(x.statut, 'tiree') in ('tiree', 'acceptee')
             and not exists (select 1 from notifications_envoyees n where n.compte_id = u.id and n.jour = $1::date and n.moment = 'soir')))
     limit 5000`, [t.jour, t.heure]);
  for (const c of comptes) {
    const soir = t.heure >= c.heure_soir;
    const moment = soir ? 'soir' : 'matin';
    if (!(await base.une(`insert into notifications_envoyees (compte_id, jour, moment) values ($1, $2, $3) on conflict do nothing returning id`, [c.id, t.jour, moment]))) continue;
    const contenu = soir
      ? { title: 'Ta dose t’attend 💊', body: c.statut === 'acceptee' && c.texte ? c.texte : 'Ta gélule du jour n’est pas encore ouverte : 2 minutes, c’est tout.', url: '/#/aujourdhui', tag: 'dose-' + t.jour }
      : { title: 'Ta dose du jour est prête 💊', body: 'Touche la gélule pour découvrir ton défi du jour.', url: '/#/aujourdhui', tag: 'dose-' + t.jour };
    const n = await notifierCompte(c.id, contenu);
    if (n) bilan[moment]++;
    else { bilan.echecs++; await base.requete(`update notifications_envoyees set statut = 'echec' where compte_id = $1 and jour = $2 and moment = $3`, [c.id, t.jour, moment]); }
  }
  if (dernierePurge !== t.jour) { dernierePurge = t.jour; await base.requete(`delete from notifications_envoyees where jour < $1::date - 60`, [t.jour]); }
  return bilan;
}

// npm run vapid : affiche une paire de clés VAPID à copier dans les variables de l'hébergeur
if (require.main === module && process.argv.includes('--vapid')) {
  const c = clesVapid();
  console.log(`VAPID_PUBLIQUE=${c.publique}\nVAPID_PRIVEE=${c.privee}`);
}
