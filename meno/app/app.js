/* app/app.js — Meno : le jeu de rôle où tout le monde participe. Kit « App complète » 1.7.0 (KIT.md).
   L'hôte (avec compte) ouvre un salon ; les joueurs (sans compte) rejoignent avec un code à 4 chiffres sur /jouer.html.
   Chacun reçoit son rôle en secret sur son téléphone ; la nuit, les votes et le débat se jouent sur les téléphones,
   le téléphone de l'hôte fait la voix du narrateur. Le moteur (app/moteur.js) décide de tout ; chaque téléphone ne
   reçoit que sa vue, par un flux en direct (SSE : le socle n'a pas de WebSocket).
   Offre : Gratuit (rôles du jeu de base, 8 joueurs, sans pub) / Premium 3 € par semaine (tout le reste).
   Routes publiques (/api/table/…) : justifiées dans le README (joueurs sans compte, code + jeton de joueur). */
'use strict';
const crypto = require('crypto');
const M = require('./moteur.js');
const { ROLES, BASE, roleMaison, controler } = require('../public/roles.js');

const EMOJIS = ['🦊', '🐻', '🦉', '🐺', '🐗', '🦌', '🐇', '🦔', '🐸', '🐈', '🐴', '🐮', '🐔', '🦄', '🐲', '🌻', '🍄', '🌙', '⭐', '🔥'];
const COOKIE = 'meno_joueur';
const OUVERTES = ['salon', 'en_cours'];
const CAMPS = ['village', 'loups', 'solitaire'];
const POUVOIRS = ['aucun', 'voir_role', 'voir_camp', 'proteger', 'tuer', 'corbeau'];

module.exports = {
  nom: 'Meno',
  version: '1.0.0',

  variables: [
    { cle: 'JOUEURS_MAX', type: 'entier', defaut: '30', role: 'Joueurs par partie au plus (Premium), hôte compris' },
    { cle: 'DUREE_ETAPE_NUIT', type: 'entier', defaut: '20', role: 'Secondes par étape de nuit proposées par défaut (chaque hôte peut les changer)' },
    { cle: 'DUREE_DEBAT', type: 'entier', defaut: '180', role: 'Secondes de débat proposées par défaut (chaque hôte peut les changer)' },
    { cle: 'JOUEURS_JOURS', type: 'entier', defaut: '7', role: 'Jours avant l’effacement des prénoms et du détail d’une partie finie (le résumé reste)' },
    { cle: 'PARTIE_INACTIVE_HEURES', type: 'entier', defaut: '6', role: 'Une partie sans activité depuis ce nombre d’heures est abandonnée' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: false, limites: { joueurs: 8, compositions: 1 },
        avantages: ['Les 8 rôles du jeu de base', 'Narration en français et ambiance « Forêt »', 'Rôles, votes et débat sur chaque téléphone'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { semaine: 3 }, limites: {},
        avantages: ['Les 66 rôles : extensions et jeux du même style', 'Jusqu’à 30 joueurs', 'Vos rôles maison', 'Compositions enregistrées sans limite', '3 ambiances sonores'] }
    ],
    libellesLimites: { joueurs: ['joueur par partie', 'joueurs par partie'], compositions: ['composition enregistrée', 'compositions enregistrées'] }
  },

  tables: {
    compositions: { libelle: 'Compositions', affichage: 'nom' },
    roles_maison: { libelle: 'Rôles maison', affichage: 'nom' },
    parties: { libelle: 'Parties', affichage: 'code', colonnesLectureSeule: ['etat'] },
    joueurs_partie: { libelle: 'Joueurs des parties', affichage: 'prenom', colonnesMasquees: ['jeton_empreinte'] }
  },

  rgpd: [
    { table: 'compositions', colonne: 'auteur_id', action: 'supprimer', conservation: 'tant que le compte existe' },
    { table: 'roles_maison', colonne: 'auteur_id', action: 'supprimer', conservation: 'tant que le compte existe' },
    { table: 'parties', colonne: 'hote_id', action: 'supprimer', conservation: 'tant que le compte existe (prénoms des joueurs effacés 7 jours après la partie)' },
    { table: 'joueurs_partie', colonne: 'compte_id', action: 'anonymiser', colonnes: ['compte_id'], conservation: '7 jours après la partie' }
  ],

  reglages: [
    { cle: 'message_accueil', libelle: 'Phrase sous le titre de l’accueil', type: 'texte', defaut: 'Chacun son téléphone, tout le monde joue.' }
  ],

  /* ---------- Démarrage : reprise des parties en cours, purges ---------- */
  async demarrage({ base, env }) {
    BASE_ = base;
    const enCours = await base.lignes(`select id from parties where statut = 'en_cours'`);
    for (const p of enCours) planifier(p.id);
    const purger = async () => {
      try {
        await base.requete(`update parties set statut = 'abandonnee', finie_le = now() where statut in ('salon', 'en_cours') and modifie_le < now() - make_interval(hours => $1)`, [env.get('PARTIE_INACTIVE_HEURES')]);
        const vieilles = await base.lignes(`select id from parties where statut in ('finie', 'abandonnee') and etat is not null and coalesce(finie_le, modifie_le) < now() - make_interval(days => $1)`, [env.get('JOUEURS_JOURS')]);
        for (const p of vieilles) {
          await base.requete('delete from joueurs_partie where partie_id = $1', [p.id]);
          await base.requete('update parties set etat = null where id = $1', [p.id]);
        }
        await base.requete(`delete from joueurs_partie j using parties p where p.id = j.partie_id and p.statut in ('finie', 'abandonnee') and coalesce(p.finie_le, p.modifie_le) < now() - make_interval(days => $1)`, [env.get('JOUEURS_JOURS')]);
        for (const [id, s] of salles) if (!s.flux.size && !s.minuterie) salles.delete(id);
      } catch (e) { console.error('[meno] purge : ' + e.message); }
    };
    await purger();
    setInterval(purger, 3600e3).unref();
  },

  routes(r, { base, journal, env, erreur, offre }) {
    BASE_ = base;
    const texte = (v, min, max, nom) => {
      const s = String(v == null ? '' : v).trim().replace(/\s+/g, ' ');
      if (s.length < min) throw erreur(400, `${nom} est obligatoire.`);
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères au plus.`);
      return s;
    };
    const entier = (v, min, max, defaut) => { const n = parseInt(v, 10); return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : defaut; };
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const uuid = (v, quoi) => { if (!UUID.test(String(v || ''))) throw erreur(404, `${quoi} introuvable.`); return String(v); };
    const premium = async ctx => offre.exiger(ctx, 'premium').then(() => true, () => false);
    const empreinte = j => crypto.createHash('sha256').update(j).digest('hex');
    const jeton = () => crypto.randomBytes(24).toString('base64url');
    const emojiDe = v => (EMOJIS.includes(v) ? v : EMOJIS[crypto.randomInt(0, EMOJIS.length)]);

    /** Rôles maison de l'hôte, au format du catalogue. */
    async function mesMaisons(ctx) {
      const l = await base.lignes('select * from roles_maison where auteur_id = $1 and archive_le is null order by nom', [ctx.utilisateur.id]);
      return Object.fromEntries(l.map(x => { const d = roleMaison(x); return [d.id, d]; }));
    }
    /** Vérifie une composition { roleId: n } pour l'hôte : rôles connus, nombres, offre. */
    async function lireComposition(ctx, roles, n, exigerTotal) {
      const maisons = await mesMaisons(ctx);
      const propre = {};
      for (const [k, v] of Object.entries(roles || {})) {
        const nb = entier(v, 0, 30, 0);
        if (!nb) continue;
        if (!ROLES[k] && !maisons[k]) throw erreur(400, `Rôle inconnu : ${String(k).slice(0, 40)}.`);
        propre[k] = nb;
      }
      if (Object.keys(propre).some(k => !BASE.includes(k))) await offre.exiger(ctx, 'premium');
      if (exigerTotal) {
        const c = controler(propre, n, Object.assign({}, ROLES, maisons));
        if (!c.ok) throw erreur(400, c.messages.join(' '));
      }
      return { roles: propre, defs: Object.fromEntries(Object.keys(propre).filter(k => maisons[k]).map(k => [k, maisons[k]])) };
    }

    /* ===== Catalogue et offre de l'hôte ===== */
    r.get('/api/catalogue', async (req, ctx) => ({
      premium: await premium(ctx),
      limites: { joueurs: Math.min(env.get('JOUEURS_MAX'), await offre.limiteDe(ctx, 'joueurs')), compositions: await offre.limiteDe(ctx, 'compositions') },
      maisons: Object.values(await mesMaisons(ctx)),
      durees: Object.assign({}, M.DUREES, { nuit: env.get('DUREE_ETAPE_NUIT'), debat: env.get('DUREE_DEBAT') }),
      etapes: M.ETAPES
    }));

    /* ===== Compositions enregistrées ===== */
    r.get('/api/compositions', async (req, ctx) => ({
      compositions: await base.lignes('select id, nom, nb_joueurs, roles, modifie_le from compositions where auteur_id = $1 order by modifie_le desc', [ctx.utilisateur.id])
    }));
    const maCompo = async (ctx, id) => {
      const c = await base.une('select * from compositions where id = $1 and auteur_id = $2', [uuid(id, 'Composition'), ctx.utilisateur.id]);
      if (!c) throw erreur(404, 'Composition introuvable.');
      return c;
    };
    r.post('/api/compositions', async (req, ctx) => {
      const n = entier(ctx.corps.nb_joueurs, 5, 30, 8);
      const { roles } = await lireComposition(ctx, ctx.corps.roles, n, false);
      await offre.limite(ctx, 'compositions', (await base.une('select count(*)::int as n from compositions where auteur_id = $1', [ctx.utilisateur.id])).n);
      const composition = await base.une('insert into compositions (auteur_id, nom, nb_joueurs, roles) values ($1, $2, $3, $4) returning *',
        [ctx.utilisateur.id, texte(ctx.corps.nom, 1, 60, 'Le nom'), n, JSON.stringify(roles)]);
      return { composition };
    });
    r.put('/api/compositions/:id', async (req, ctx) => {
      const c = await maCompo(ctx, ctx.params.id);
      const n = entier(ctx.corps.nb_joueurs, 5, 30, c.nb_joueurs);
      const { roles } = await lireComposition(ctx, ctx.corps.roles, n, false);
      const composition = await base.une('update compositions set nom = $2, nb_joueurs = $3, roles = $4 where id = $1 returning *',
        [c.id, texte(ctx.corps.nom, 1, 60, 'Le nom'), n, JSON.stringify(roles)]);
      return { composition };
    });
    r.delete('/api/compositions/:id', async (req, ctx) => {
      const c = await maCompo(ctx, ctx.params.id);
      await base.requete('delete from compositions where id = $1', [c.id]);
      return { ok: true };
    });

    /* ===== Rôles maison (Premium) ===== */
    const lireMaison = c => ({
      nom: texte(c.nom, 1, 30, 'Le nom'), emoji: String(c.emoji || '✨').trim().slice(0, 8) || '✨',
      camp: CAMPS.includes(c.camp) ? c.camp : 'village', meute: c.camp === 'loups' && !!c.meute,
      pouvoir: POUVOIRS.includes(c.pouvoir) ? c.pouvoir : 'aucun', texte: texte(c.texte, 1, 600, 'L’explication')
    });
    r.get('/api/roles-maison', async (req, ctx) => ({ roles: await base.lignes('select * from roles_maison where auteur_id = $1 and archive_le is null order by nom', [ctx.utilisateur.id]) }));
    r.post('/api/roles-maison', { palier: 'premium' }, async (req, ctx) => {
      const n = (await base.une('select count(*)::int as n from roles_maison where auteur_id = $1 and archive_le is null', [ctx.utilisateur.id])).n;
      if (n >= 50) throw erreur(400, '50 rôles maison au plus.');
      const x = lireMaison(ctx.corps);
      const role = await base.une('insert into roles_maison (auteur_id, nom, emoji, camp, meute, pouvoir, texte) values ($1, $2, $3, $4, $5, $6, $7) returning *',
        [ctx.utilisateur.id, x.nom, x.emoji, x.camp, x.meute, x.pouvoir, x.texte]);
      return { role };
    });
    r.put('/api/roles-maison/:id', { palier: 'premium' }, async (req, ctx) => {
      const x = lireMaison(ctx.corps);
      const role = await base.une('update roles_maison set nom = $3, emoji = $4, camp = $5, meute = $6, pouvoir = $7, texte = $8 where id = $1 and auteur_id = $2 and archive_le is null returning *',
        [uuid(ctx.params.id, 'Rôle'), ctx.utilisateur.id, x.nom, x.emoji, x.camp, x.meute, x.pouvoir, x.texte]);
      if (!role) throw erreur(404, 'Rôle introuvable.');
      return { role };
    });
    r.delete('/api/roles-maison/:id', async (req, ctx) => {
      const ok = await base.une('update roles_maison set archive_le = now() where id = $1 and auteur_id = $2 and archive_le is null returning id', [uuid(ctx.params.id, 'Rôle'), ctx.utilisateur.id]);
      if (!ok) throw erreur(404, 'Rôle introuvable.');
      return { ok: true };
    });

    /* ===== Parties de l'hôte ===== */
    async function codeLibre() {
      for (let i = 0; i < 40; i++) {
        const code = String(crypto.randomInt(0, 10000)).padStart(4, '0');
        if (!(await base.une(`select 1 from parties where code = $1 and statut in ('salon', 'en_cours')`, [code]))) return code;
      }
      throw erreur(503, 'Trop de parties en cours, réessayez dans un instant.');
    }
    const maPartie = async (ctx, id) => {
      const p = await base.une('select * from parties where id = $1 and hote_id = $2', [uuid(id, 'Partie'), ctx.utilisateur.id]);
      if (!p) throw erreur(404, 'Partie introuvable.');
      return p;
    };
    const cookieJoueur = (ctx, valeur) => ctx.res.setHeader('Set-Cookie', `${COOKIE}=${valeur}; Path=/api/table; HttpOnly; SameSite=Lax; Max-Age=${valeur ? 12 * 3600 : 0}`
      + (env.get('APP_ENV') === 'production' ? '; Secure' : ''));

    r.get('/api/parties', async (req, ctx) => {
      const periode = ['semaine', 'mois', 'annee'].includes(ctx.query.periode) ? ctx.query.periode : 'mois';
      const depuis = { semaine: '7 days', mois: '1 month', annee: '1 year' }[periode];
      const parties = await base.lignes(`select id, code, statut, nb_joueurs, tours, camp_gagnant, duree_s, cree_le, commencee_le, finie_le
        from parties where hote_id = $1 and statut <> 'abandonnee' and cree_le > now() - $2::interval order by cree_le desc limit 50`, [ctx.utilisateur.id, depuis]);
      const ouverte = await base.une(`select id, code, statut from parties where hote_id = $1 and statut in ('salon', 'en_cours') order by cree_le desc limit 1`, [ctx.utilisateur.id]);
      return { periode, parties, jouees: parties.filter(p => p.statut === 'finie').length, joueurs: parties.filter(p => p.statut === 'finie').reduce((a, p) => a + p.nb_joueurs, 0), ouverte };
    });

    r.post('/api/parties', async (req, ctx) => {
      // Une seule partie ouverte par hôte : l'ancienne salle est fermée
      const anciennes = await base.lignes(`update parties set statut = 'abandonnee', finie_le = now() where hote_id = $1 and statut in ('salon', 'en_cours') returning id`, [ctx.utilisateur.id]);
      for (const a of anciennes) fermerSalle(a.id);
      const code = await codeLibre();
      const max = Math.min(env.get('JOUEURS_MAX'), await offre.limiteDe(ctx, 'joueurs'));
      const t = jeton();
      const partie = await base.transaction(async c => {
        const p = (await c.query(`insert into parties (hote_id, code, joueurs_max, options) values ($1, $2, $3, $4) returning *`,
          [ctx.utilisateur.id, code, max, JSON.stringify({ capitaine: true, reveler: 'role', votePublic: true, egalite: 'revote' })])).rows[0];
        if (ctx.corps.hote_joue !== false) {
          await c.query(`insert into joueurs_partie (partie_id, compte_id, prenom, emoji, place, jeton_empreinte) values ($1, $2, $3, $4, 0, $5)`,
            [p.id, ctx.utilisateur.id, texte(ctx.corps.prenom || ctx.utilisateur.nom || 'Hôte', 1, 20, 'Votre prénom'), emojiDe(ctx.corps.emoji), empreinte(t)]);
        }
        return p;
      });
      if (ctx.corps.hote_joue !== false) cookieJoueur(ctx, t);
      await journal(ctx, 'partie_ouverte', partie.id, { code });
      return { partie: { id: partie.id, code: partie.code } };
    });

    r.get('/api/parties/:id', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      return { partie: await vueSalon(p.id, null, true) };
    });

    r.put('/api/parties/:id/salon', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      if (p.statut !== 'salon') throw erreur(409, 'La partie a déjà commencé.');
      const c = ctx.corps;
      const n = (await base.une('select count(*)::int as n from joueurs_partie where partie_id = $1 and not exclu', [p.id])).n;
      const { roles, defs } = await lireComposition(ctx, c.composition || p.composition, Math.max(n, 1), false);
      const d = c.durees || {};
      const durees = {
        nuit: entier(d.nuit, 8, 120, env.get('DUREE_ETAPE_NUIT')), debat: entier(d.debat, 30, 900, env.get('DUREE_DEBAT')),
        vote: entier(d.vote, 15, 300, M.DUREES.vote), revelation: entier(d.revelation, 20, 300, M.DUREES.revelation),
        roles: Object.fromEntries(Object.entries(d.roles || {}).filter(([k]) => M.ETAPES.some(e => e.id === k)).map(([k, v]) => [k, entier(v, 8, 180, 20)]))
      };
      const options = {
        capitaine: c.capitaine !== false, votePublic: c.votePublic !== false,
        reveler: ['role', 'camp', 'rien'].includes(c.reveler) ? c.reveler : 'role', egalite: c.egalite === 'personne' ? 'personne' : 'revote',
        mortsVoient: c.mortsVoient !== false, durees, defs
      };
      await base.transaction(async cx => {
        await cx.query('update parties set composition = $2, options = $3 where id = $1', [p.id, JSON.stringify(roles), JSON.stringify(options)]);
        if (Array.isArray(c.ordre)) {
          const ids = c.ordre.map(String).filter(x => UUID.test(x));
          for (let i = 0; i < ids.length; i++) await cx.query('update joueurs_partie set place = $3 where id = $1 and partie_id = $2', [ids[i], p.id, i]);
        }
      });
      await diffuser(p.id);
      return { ok: true };
    });

    r.post('/api/parties/:id/exclure', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      const jid = uuid(ctx.corps.joueur, 'Joueur');
      if (p.statut === 'salon') {
        await base.requete('update joueurs_partie set exclu = true where id = $1 and partie_id = $2 and compte_id is null', [jid, p.id]);
        fermerJoueur(p.id, jid);
        await diffuser(p.id);
      } else if (p.statut === 'en_cours') {
        await muter(p.id, E => M.commande(E, 'retirer', Date.now(), jid));
      }
      return { ok: true };
    });

    r.post('/api/parties/:id/lancer', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      if (p.statut !== 'salon') throw erreur(409, 'La partie a déjà commencé.');
      const joueurs = await base.lignes('select id, prenom, emoji, place from joueurs_partie where partie_id = $1 and not exclu order by place, cree_le', [p.id]);
      if (joueurs.length < 5) throw erreur(409, 'Il faut au moins 5 joueurs.');
      await offre.limite(ctx, 'joueurs', joueurs.length - 1);
      if (joueurs.length > env.get('JOUEURS_MAX')) throw erreur(409, `${env.get('JOUEURS_MAX')} joueurs au plus.`);
      const { roles, defs } = await lireComposition(ctx, p.composition, joueurs.length, true);
      const options = Object.assign({}, p.options, { defs: undefined });
      const E = M.creer({ joueurs: joueurs.map((j, i) => ({ id: j.id, prenom: j.prenom, emoji: j.emoji, place: i })), composition: roles, defs, options }, Date.now());
      await base.requete(`update parties set statut = 'en_cours', etat = $2, nb_joueurs = $3, commencee_le = now() where id = $1 and statut = 'salon'`, [p.id, JSON.stringify(E), joueurs.length]);
      await journal(ctx, 'partie_lancee', p.id, { joueurs: joueurs.length });
      planifier(p.id);
      await diffuser(p.id);
      return { ok: true };
    });

    r.post('/api/parties/:id/commande', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      if (p.statut !== 'en_cours') throw erreur(409, 'La partie n’est pas en cours.');
      const quoi = String(ctx.corps.quoi || '');
      if (!['pause', 'reprendre', 'prolonger', 'passer'].includes(quoi)) throw erreur(400, 'Commande inconnue.');
      await muter(p.id, E => M.commande(E, quoi, Date.now()));
      return { ok: true };
    });

    r.post('/api/parties/:id/terminer', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      if (!OUVERTES.includes(p.statut)) return { ok: true };
      await base.requete(`update parties set statut = 'abandonnee', finie_le = now() where id = $1`, [p.id]);
      envoyerTous(p.id, 'fermee', {});
      fermerSalle(p.id);
      return { ok: true };
    });

    /* Rejouer : nouveau salon avec les mêmes joueurs connectés (ils reçoivent l'adresse par le flux) */
    r.post('/api/parties/:id/rejouer', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      const anciens = await base.lignes('select prenom, emoji, place, compte_id, jeton_empreinte from joueurs_partie where partie_id = $1 and not exclu order by place', [p.id]);
      await base.requete(`update parties set statut = case when statut = 'finie' then 'finie' else 'abandonnee' end, finie_le = coalesce(finie_le, now()) where hote_id = $1 and statut in ('salon', 'en_cours')`, [ctx.utilisateur.id]);
      const code = await codeLibre();
      const max = Math.min(env.get('JOUEURS_MAX'), await offre.limiteDe(ctx, 'joueurs'));
      const nouvelle = await base.transaction(async c => {
        const n = (await c.query(`insert into parties (hote_id, code, joueurs_max, composition, options) values ($1, $2, $3, $4, $5) returning *`,
          [ctx.utilisateur.id, code, max, JSON.stringify(p.composition), JSON.stringify(p.options)])).rows[0];
        for (const j of anciens.slice(0, max)) await c.query(`insert into joueurs_partie (partie_id, compte_id, prenom, emoji, place, jeton_empreinte) values ($1, $2, $3, $4, $5, $6)`,
          [n.id, j.compte_id, j.prenom, j.emoji, j.place, j.jeton_empreinte]);
        return n;
      });
      envoyerTous(p.id, 'rejouer', { code });
      return { partie: { id: nouvelle.id, code: nouvelle.code } };
    });

    r.get('/api/parties/:id/flux', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      const h = await base.une('select id from joueurs_partie where partie_id = $1 and compte_id = $2 and not exclu order by cree_le limit 1', [p.id, ctx.utilisateur.id]);
      await ouvrirFlux(ctx, p.id, { hote: true, joueur_id: h ? h.id : null });
    });

    /* ===== Joueurs sans compte (routes publiques : code + jeton de joueur) ===== */
    const essais = new Map();
    setInterval(() => { const t = Date.now(); for (const [k, v] of essais) if (t - v.debut > 60000) essais.delete(k); }, 60000).unref();
    async function table(ctx) {
      const code = String(ctx.params.code || '');
      const e = essais.get(ctx.ip) || { debut: Date.now(), n: 0 };
      if (e.n >= 10 && Date.now() - e.debut < 60000) throw erreur(429, 'Trop de codes essayés : attendez une minute.');
      let p = /^[0-9]{4}$/.test(code) && await base.une(`select * from parties where code = $1 and statut in ('salon', 'en_cours')`, [code]);
      // Partie finie depuis peu : ses joueurs gardent l'écran de fin et le récit
      if (!p && /^[0-9]{4}$/.test(code) && ctx.cookies[COOKIE]) p = await base.une(`select p.* from parties p join joueurs_partie j on j.partie_id = p.id
        where p.code = $1 and p.statut = 'finie' and p.finie_le > now() - interval '3 hours' and j.jeton_empreinte = $2 order by p.finie_le desc limit 1`, [code, empreinte(ctx.cookies[COOKIE])]);
      if (!p) {
        if (Date.now() - e.debut > 60000) { e.debut = Date.now(); e.n = 0; }
        e.n++; essais.set(ctx.ip, e);
        throw erreur(404, 'Aucune partie ouverte avec ce code. Vérifiez-le auprès de l’hôte.');
      }
      return p;
    }
    async function moi(ctx, p) {
      const j = ctx.cookies[COOKIE];
      if (!j || j.length > 64) return null;
      return base.une('select * from joueurs_partie where jeton_empreinte = $1 and partie_id = $2 and not exclu', [empreinte(j), p.id]);
    }
    const exigerMoi = async (ctx, p) => { const j = await moi(ctx, p); if (!j) throw erreur(401, 'Rejoignez d’abord la partie avec votre prénom.'); return j; };

    r.get('/api/table/:code', { role: 'public' }, async (req, ctx) => {
      const p = await table(ctx);
      const j = await moi(ctx, p);
      const n = (await base.une('select count(*)::int as n from joueurs_partie where partie_id = $1 and not exclu', [p.id])).n;
      return { table: { code: p.code, statut: p.statut, joueurs: n, complet: n >= p.joueurs_max }, moi: j ? { id: j.id, prenom: j.prenom, emoji: j.emoji } : null, emojis: EMOJIS };
    });

    r.post('/api/table/:code/rejoindre', { role: 'public' }, async (req, ctx) => {
      const p = await table(ctx);
      const deja = await moi(ctx, p);
      if (deja) return { joueur: { id: deja.id, prenom: deja.prenom, emoji: deja.emoji } };
      if (p.statut !== 'salon') throw erreur(409, 'La partie a déjà commencé : attendez la suivante.');
      const prenom = texte(ctx.corps.prenom, 1, 20, 'Votre prénom');
      const t = ctx.cookies[COOKIE] && /^[\w-]{20,64}$/.test(ctx.cookies[COOKIE]) ? ctx.cookies[COOKIE] : jeton();
      const joueur = await base.transaction(async c => {
        await c.query('select id from parties where id = $1 for update', [p.id]);
        const n = (await c.query('select count(*)::int as n, coalesce(max(place), -1) as m from joueurs_partie where partie_id = $1 and not exclu', [p.id])).rows[0];
        if (n.n >= p.joueurs_max) throw erreur(409, `La partie est complète (${p.joueurs_max} joueurs).`);
        if ((await c.query('select 1 from joueurs_partie where partie_id = $1 and jeton_empreinte = $2 and exclu', [p.id, empreinte(t)])).rowCount) throw erreur(403, 'L’hôte vous a retiré de cette partie.');
        if ((await c.query('select 1 from joueurs_partie where partie_id = $1 and not exclu and lower(prenom) = lower($2)', [p.id, prenom])).rowCount) throw erreur(409, 'Ce prénom est déjà pris dans la partie : ajoutez une initiale.');
        return (await c.query(`insert into joueurs_partie (partie_id, prenom, emoji, place, jeton_empreinte) values ($1, $2, $3, $4, $5) returning id, prenom, emoji`,
          [p.id, prenom, emojiDe(ctx.corps.emoji), n.m + 1, empreinte(t)])).rows[0];
      });
      cookieJoueur(ctx, t);
      await diffuser(p.id);
      return { joueur };
    });

    r.get('/api/table/:code/flux', { role: 'public' }, async (req, ctx) => {
      const p = await table(ctx);
      const j = await exigerMoi(ctx, p);
      const hote = p.hote_id && j.compte_id === p.hote_id && ctx.utilisateur && ctx.utilisateur.id === p.hote_id;
      await ouvrirFlux(ctx, p.id, { hote: !!hote, joueur_id: j.id });
    });

    r.post('/api/table/:code/agir', { role: 'public' }, async (req, ctx) => {
      const p = await table(ctx);
      const j = await exigerMoi(ctx, p);
      if (p.statut !== 'en_cours') throw erreur(409, 'La partie n’a pas commencé.');
      await muter(p.id, E => M.agir(E, j.id, ctx.corps || {}, Date.now()));
      return { ok: true };
    });

    r.post('/api/table/:code/voter', { role: 'public' }, async (req, ctx) => {
      const p = await table(ctx);
      const j = await exigerMoi(ctx, p);
      if (p.statut !== 'en_cours') throw erreur(409, 'La partie n’a pas commencé.');
      await muter(p.id, E => M.voter(E, j.id, ctx.corps.cible, Date.now()));
      return { ok: true };
    });

    r.post('/api/table/:code/quitter', { role: 'public' }, async (req, ctx) => {
      const p = await table(ctx);
      const j = await moi(ctx, p);
      if (j && !j.compte_id) {
        if (p.statut === 'salon') { await base.requete('update joueurs_partie set exclu = true where id = $1', [j.id]); await diffuser(p.id); }
        else await muter(p.id, E => { if (E.j[j.id] && E.j[j.id].vivant && E.phase !== 'fin') M.commande(E, 'retirer', Date.now(), j.id); });
      }
      cookieJoueur(ctx, '');
      return { ok: true };
    });
  }
};

/* =====================================================================================================================
   Salles : flux en direct et minuteries en mémoire (un seul processus) ; l'état de chaque partie est en base.
   ===================================================================================================================== */
let BASE_ = null;
const salles = new Map();   // partie_id → { flux: Set<{ res, hote, joueur_id }>, minuterie, file: Promise }
const salleDe = id => { let s = salles.get(id); if (!s) { s = { flux: new Set(), minuterie: null, file: Promise.resolve() }; salles.set(id, s); } return s; };

/** Modifie l'état d'une partie en cours, l'une après l'autre (pas de modifications croisées), puis enregistre et diffuse. */
function muter(partieId, fn) {
  const s = salleDe(partieId);
  const travail = s.file.then(async () => {
    const p = await BASE_.une('select statut, etat from parties where id = $1', [partieId]);
    if (!p || p.statut !== 'en_cours' || !p.etat) throw Object.assign(new Error('La partie n’est pas en cours.'), { statut: 409 });
    const E = p.etat;
    const t = Date.now();
    M.avancer(E, t);
    await fn(E);
    M.avancer(E, Date.now());
    await enregistrer(partieId, E);
  });
  s.file = travail.catch(() => {});
  return travail.then(() => { planifier(partieId); return diffuser(partieId); });
}
async function enregistrer(partieId, E) {
  if (E.phase === 'fin') {
    const r = M.resume(E);
    await BASE_.requete(`update parties set etat = $2, statut = 'finie', finie_le = now(), camp_gagnant = $3, tours = $4, duree_s = $5 where id = $1`,
      [partieId, JSON.stringify(E), r.camp_gagnant, r.tours, r.duree_s]);
  } else await BASE_.requete('update parties set etat = $2 where id = $1', [partieId, JSON.stringify(E)]);
}
/** Programme le prochain passage du temps (fin de l'étape en cours). */
function planifier(partieId) {
  const s = salleDe(partieId);
  clearTimeout(s.minuterie);
  s.minuterie = null;
  (async () => {
    const p = await BASE_.une('select statut, etat from parties where id = $1', [partieId]);
    if (!p || p.statut !== 'en_cours' || !p.etat || p.etat.fin == null) return;
    const attente = Math.max(0, p.etat.fin - Date.now()) + 150;
    s.minuterie = setTimeout(() => {
      s.minuterie = null;
      muter(partieId, () => {}).catch(e => { if (e.statut !== 409) console.error('[meno] minuterie : ' + e.message); });
    }, Math.min(attente, 2 ** 31 - 1));
    s.minuterie.unref && s.minuterie.unref();
  })().catch(e => console.error('[meno] planifier : ' + e.message));
}

async function ouvrirFlux(ctx, partieId, qui) {
  const res = ctx.res;
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 2000\n\n');
  const s = salleDe(partieId);
  const client = Object.assign({ res }, qui);
  s.flux.add(client);
  const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) { /* fermé */ } }, 20000);
  const fin = () => { clearInterval(ping); s.flux.delete(client); };
  ctx.req.on('close', fin);
  res.on('error', fin);
  envoyer(client, 'etat', await vueSalon(partieId, client.joueur_id, client.hote));
}
function envoyer(client, evenement, donnees) {
  try { client.res.write(`event: ${evenement}\ndata: ${JSON.stringify(donnees)}\n\n`); } catch (e) { /* client parti */ }
}
function envoyerTous(partieId, evenement, donnees) { const s = salles.get(partieId); if (s) for (const c of s.flux) envoyer(c, evenement, donnees); }
function fermerJoueur(partieId, joueurId) {
  const s = salles.get(partieId);
  if (!s) return;
  for (const c of [...s.flux]) if (c.joueur_id === joueurId && !c.hote) { envoyer(c, 'exclu', {}); try { c.res.end(); } catch (e) { /* déjà fermé */ } s.flux.delete(c); }
}
function fermerSalle(partieId) {
  const s = salles.get(partieId);
  if (!s) return;
  clearTimeout(s.minuterie);
  for (const c of s.flux) { try { c.res.end(); } catch (e) { /* déjà fermé */ } }
  salles.delete(partieId);
}
async function diffuser(partieId) {
  const s = salles.get(partieId);
  if (!s || !s.flux.size) return;
  const p = await BASE_.une('select * from parties where id = $1', [partieId]);
  const joueurs = p && p.statut === 'salon' ? await joueursSalon(partieId) : null;
  for (const c of s.flux) envoyer(c, 'etat', await vueSalon(partieId, c.joueur_id, c.hote, p, joueurs));
}
const joueursSalon = id => BASE_.lignes('select id, prenom, emoji, place, compte_id is not null as hote from joueurs_partie where partie_id = $1 and not exclu order by place, cree_le', [id]);

/** Ce que voit un téléphone : le salon (avant la partie) ou la vue du moteur. */
async function vueSalon(partieId, joueurId, hote, partie, joueursL) {
  const p = partie || await BASE_.une('select * from parties where id = $1', [partieId]);
  if (!p) return { statut: 'introuvable' };
  const base = { id: hote ? p.id : undefined, code: p.code, statut: p.statut, joueurs_max: p.joueurs_max, moi_id: joueurId };
  if (p.statut === 'salon' || !p.etat) {
    const joueurs = joueursL || await joueursSalon(partieId);
    return Object.assign(base, { joueurs, composition: p.composition, options: { capitaine: p.options.capitaine, reveler: p.options.reveler, votePublic: p.options.votePublic, egalite: p.options.egalite, durees: p.options.durees },
      defs: p.options.defs || {}, hote: !!hote });
  }
  return Object.assign(base, { partie: M.vue(p.etat, joueurId, { hote, t: Date.now() }), defs: p.etat.defs || {} });
}
