/* app/app.js — Baluchon : préparer un voyage à plusieurs. Invitations par lien, sondage de dates, propositions votées
   (logements, activités… collées ou partagées depuis une autre app), dépenses partagées et équilibrage.
   Kit « App complète » 1.6 : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.

   Organisateur / participant sont des rôles PAR VOYAGE (colonne membres.role), pas des rôles de compte : aucun rôle
   métier dans `roles`. Chaque route d'un voyage vérifie d'abord que le compte en est membre (sinon 404).
   Offre : Gratuit (avec pub) et Premium (sans pub), sans aucune autre différence (décision du 27/11/2026). */
'use strict';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const TYPES = ['logement', 'activite', 'restaurant', 'transport', 'autre'];
const CATEGORIES = ['logement', 'transport', 'repas', 'courses', 'activite', 'autre'];
const AVIS = ['oui', 'si_besoin', 'non'];

/* Sites connus : le type d'une proposition se devine d'après l'adresse collée ou partagée depuis une autre app. */
const SITES = [
  [/(^|\.)(airbnb|abritel|booking|vrbo|expedia|hotels|gites-de-france|leboncoin|homeexchange|campings?|huttopia|pierreetvacances|belambra|accor|hostelworld|agoda|trivago)\./i, 'logement'],
  [/(^|\.)(getyourguide|viator|civitatis|klook|musement|tiqets|funbooker|weekendesk)\./i, 'activite'],
  [/(^|\.)(thefork|lafourchette|tripadvisor|yelp|opentable|guide\.michelin)\./i, 'restaurant'],
  [/(^|\.)(sncf-connect|sncf|trainline|ouigo|blablacar|flixbus|ryanair|easyjet|airfrance|transavia|vueling|volotea|skyscanner|kayak|getaround|rentalcars|ferries|brittany-ferries|omio)\./i, 'transport']
];
const siteDe = lien => { try { return new URL(lien).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
const typeDuLien = lien => { const h = siteDe(lien); const s = SITES.find(([re]) => re.test(h + '.')); return s ? s[1] : null; };

const cents = x => Math.round(Number(x) * 100);
const euros = c => Math.round(c) / 100;

/** Plus petit nombre de virements pour ramener tous les soldes à zéro (en centimes). */
function virements(soldes) {
  const cred = soldes.filter(s => s.c > 0).map(s => ({ id: s.id, c: s.c })).sort((a, b) => b.c - a.c);
  const deb = soldes.filter(s => s.c < 0).map(s => ({ id: s.id, c: -s.c })).sort((a, b) => b.c - a.c);
  const res = [];
  let i = 0, j = 0;
  while (i < deb.length && j < cred.length) {
    const m = Math.min(deb[i].c, cred[j].c);
    if (m > 0) res.push({ de: deb[i].id, vers: cred[j].id, montant: euros(m) });
    deb[i].c -= m; cred[j].c -= m;
    if (!deb[i].c) i++;
    if (!cred[j].c) j++;
  }
  return res;
}

module.exports = {
  nom: 'Baluchon',
  version: '1.0.0',

  variables: [
    { cle: 'FUSEAU', type: 'texte', defaut: 'Europe/Paris', role: 'Fuseau horaire pour « voyage en cours / passé » et le compte à rebours du départ' },
    { cle: 'MEMBRES_MAX', type: 'entier', defaut: '50', role: 'Nombre maximum de membres dans un voyage (plafond technique, quel que soit le palier)' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: {},
        avantages: ['Voyages et membres illimités', 'Invitations par lien', 'Sondage de dates', 'Propositions et votes', 'Dépenses partagées et équilibrage', 'Export des dépenses'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 0.99, an: 7.99 }, essaiJours: 7, limites: {},
        avantages: ['Tout Baluchon', 'Sans publicité'] }
    ]
  },

  tables: {
    voyages: { libelle: 'Voyages', affichage: 'titre' },
    membres: { libelle: 'Membres', affichage: 'nom' },
    sondages: { libelle: 'Sondages de dates', affichage: 'question' },
    reponses: { libelle: 'Réponses aux sondages', affichage: 'membre_id' },
    propositions: { libelle: 'Propositions', affichage: 'titre', colonnesLectureSeule: ['votes'] },
    votes: { libelle: 'Votes', affichage: 'proposition_id', lectureSeule: true },
    depenses: { libelle: 'Dépenses', affichage: 'titre' }
  },

  rgpd: [
    { table: 'membres', colonne: 'compte_id', action: 'anonymiser', colonnes: ['nom', 'compte_id'], conservation: 'tant que le voyage existe ; à la suppression du compte, le nom devient « anonyme » pour que les comptes des autres restent justes' },
    { table: 'voyages', colonne: 'cree_par', action: 'anonymiser', colonnes: ['cree_par'], conservation: 'tant que le voyage existe (un organisateur peut le retirer)' }
  ],

  reglages: [
    { cle: 'invitations_actives', libelle: 'Les liens d’invitation permettent de rejoindre un voyage', type: 'booleen', defaut: true },
    { cle: 'message_accueil', libelle: 'Phrase affichée sous « Mes voyages » (vide : aucune)', type: 'texte', defaut: '' }
  ],

  routes(r, { base, journal, env, erreur }) {
    /* ---------- Outils ---------- */
    const texte = (v, max, nom, facultatif) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères maximum.`);
      return s;
    };
    const jour = (v, nom) => {
      if (v == null || v === '') return null;
      if (!JOUR.test(String(v)) || isNaN(new Date(v + 'T12:00:00Z'))) throw erreur(400, `${nom} : date invalide.`);
      return String(v);
    };
    const montant = (v, nom, zeroPermis) => {
      const n = typeof v === 'string' ? Number(v.replace(/\s/g, '').replace(',', '.')) : Number(v);
      if (!isFinite(n) || n < 0 || (!zeroPermis && n <= 0) || n >= 1e6) throw erreur(400, `${nom} : montant invalide.`);
      return euros(cents(n));
    };
    const id = (v, quoi) => { if (!UUID.test(String(v || ''))) throw erreur(404, `${quoi || 'Élément'} introuvable.`); return String(v); };
    const reglage = async (cle, defaut) => { const l = await base.une('select valeur from reglages where cle = $1', [cle]); return l ? l.valeur : defaut; };
    const lienValide = v => {
      const s = texte(v, 1000, 'Le lien', true);
      if (!s) return null;
      let u; try { u = new URL(s); } catch (e) { throw erreur(400, 'Le lien doit être une adresse web (https://…).'); }
      if (!/^https?:$/.test(u.protocol)) throw erreur(400, 'Le lien doit être une adresse web (https://…).');
      return u.toString();
    };

    /** Membre actif du compte dans ce voyage (404 sinon), avec `orga` calculé. */
    async function membreDe(ctx, voyageId) {
      id(voyageId, 'Voyage');
      const m = await base.une(`select m.*, v.titre as voyage_titre from membres m join voyages v on v.id = m.voyage_id
        where m.voyage_id = $1 and m.compte_id = $2 and m.parti_le is null and v.archive_le is null`, [voyageId, ctx.utilisateur.id]);
      if (!m) throw erreur(404, 'Voyage introuvable.');
      m.orga = await estOrga(m);
      return m;
    }
    /** Organisateur : rôle organisateur ; si plus aucun organisateur n'a de compte actif, le plus ancien membre avec compte. */
    async function estOrga(m) {
      if (m.role === 'organisateur') return true;
      const o = await base.une(`select count(*)::int as n from membres where voyage_id = $1 and role = 'organisateur' and compte_id is not null and parti_le is null`, [m.voyage_id]);
      if (o.n > 0) return false;
      const premier = await base.une(`select id from membres where voyage_id = $1 and compte_id is not null and parti_le is null order by cree_le, id limit 1`, [m.voyage_id]);
      return !!premier && premier.id === m.id;
    }
    const exigerOrga = m => { if (!m.orga) throw erreur(403, 'Seul un organisateur du voyage peut faire cela.'); };
    const membresActifs = voyageId => base.lignes(`select id, nom, role, compte_id is not null as a_compte, parti_le, cree_le from membres
      where voyage_id = $1 order by parti_le nulls first, role desc, cree_le`, [voyageId]);

    /** Soldes et virements d'un voyage (calculés, rien n'est stocké). */
    async function equilibre(voyageId) {
      const membres = await membresActifs(voyageId);
      const paye = await base.lignes('select payeur_id as id, sum(montant) as s from depenses where voyage_id = $1 group by payeur_id', [voyageId]);
      const du = await base.lignes(`select x->>'membre_id' as id, sum((x->>'montant')::numeric) as s
        from depenses d cross join lateral jsonb_array_elements(d.parts) x where d.voyage_id = $1 group by 1`, [voyageId]);
      const total = await base.une(`select coalesce(sum(montant), 0) as s from depenses where voyage_id = $1 and type = 'depense'`, [voyageId]);
      const soldes = membres.map(m => {
        const p = cents((paye.find(x => x.id === m.id) || { s: 0 }).s), d = cents((du.find(x => x.id === m.id) || { s: 0 }).s);
        return { id: m.id, nom: m.nom, a_compte: m.a_compte, parti: !!m.parti_le, paye: euros(p), du: euros(d), c: p - d };
      });
      const v = virements(soldes);
      return { total: Number(total.s), soldes: soldes.map(s => ({ id: s.id, nom: s.nom, a_compte: s.a_compte, parti: s.parti, paye: s.paye, du: s.du, solde: euros(s.c) })), virements: v };
    }

    /** Parts d'une dépense : { mode: 'egal', membres: [ids] } ou { mode: 'montants', parts: [{ membre_id, montant }] }. */
    function calculerParts(corps, total, payeurId, idsDuVoyage) {
      const connu = x => { if (!idsDuVoyage.has(String(x))) throw erreur(400, 'Une part concerne une personne qui n’est pas dans le voyage.'); return String(x); };
      if (corps.mode === 'montants') {
        const parts = (Array.isArray(corps.parts) ? corps.parts : []).map(p => ({ membre_id: connu(p.membre_id), montant: montant(p.montant || 0, 'Une part', true) })).filter(p => p.montant > 0);
        if (!parts.length) throw erreur(400, 'Indiquez au moins une part.');
        if (new Set(parts.map(p => p.membre_id)).size !== parts.length) throw erreur(400, 'Une personne apparaît deux fois dans les parts.');
        const somme = parts.reduce((s, p) => s + cents(p.montant), 0);
        if (somme !== cents(total)) throw erreur(400, `La somme des parts (${euros(somme).toFixed(2).replace('.', ',')} €) doit égaler le montant (${total.toFixed(2).replace('.', ',')} €).`);
        return parts;
      }
      const ids = [...new Set((Array.isArray(corps.membres) ? corps.membres : []).map(connu))];
      if (!ids.length) throw erreur(400, 'Choisissez au moins une personne pour partager la dépense.');
      const c = cents(total), base_ = Math.floor(c / ids.length);
      let reste = c - base_ * ids.length;
      // Les centimes restants vont d'abord au payeur (s'il partage), puis aux suivants
      const ordre = ids.includes(payeurId) ? [payeurId, ...ids.filter(x => x !== payeurId)] : ids;
      const plus = new Set(ordre.slice(0, reste));
      return ids.map(x => ({ membre_id: x, montant: euros(base_ + (plus.has(x) ? 1 : 0)) }));
    }

    /* ---------- Voyages ---------- */
    r.get('/api/voyages', async (req, ctx) => {
      const voyages = await base.lignes(`select v.id, v.titre, v.destination, v.debut::text as debut, v.fin::text as fin, m.id as membre_id, m.role,
          (select count(*)::int from membres x where x.voyage_id = v.id and x.parti_le is null) as nb_membres,
          (select count(*)::int from propositions p where p.voyage_id = v.id and p.statut <> 'ecartee') as nb_propositions,
          (select count(*)::int from sondages s where s.voyage_id = v.id and s.clos_le is null
             and not exists (select 1 from reponses rp where rp.sondage_id = s.id and rp.membre_id = m.id)) as sondages_a_repondre,
          coalesce((select sum(d.montant) from depenses d where d.payeur_id = m.id), 0)
            - coalesce((select sum((x->>'montant')::numeric) from depenses d cross join lateral jsonb_array_elements(d.parts) x
                where d.voyage_id = v.id and x->>'membre_id' = m.id::text), 0) as solde
        from membres m join voyages v on v.id = m.voyage_id
        where m.compte_id = $1 and m.parti_le is null and v.archive_le is null
        order by (v.fin is not null and v.fin < (now() at time zone $2)::date), v.debut nulls first, v.cree_le desc`, [ctx.utilisateur.id, env.get('FUSEAU')]);
      const auj = await base.une('select (now() at time zone $1)::date::text as j', [env.get('FUSEAU')]);
      return { voyages: voyages.map(v => Object.assign(v, { solde: Number(v.solde) })), aujourdhui: auj.j, message: await reglage('message_accueil', '') };
    });

    r.post('/api/voyages', async (req, ctx) => {
      const c = ctx.corps;
      const titre = texte(c.titre, 80, 'Le titre'), destination = texte(c.destination, 120, 'La destination');
      const description = texte(c.description, 500, 'La description', true);
      const debut = jour(c.debut, 'Début'), fin = jour(c.fin, 'Fin');
      if ((debut && !fin) || (!debut && fin)) throw erreur(400, 'Indiquez les deux dates, ou aucune (vous ferez un sondage).');
      if (debut && fin < debut) throw erreur(400, 'La fin doit venir après le début.');
      const nom = texte(c.nom || ctx.utilisateur.nom || String(ctx.utilisateur.email).split('@')[0], 60, 'Votre nom');
      const voyage = await base.transaction(async t => {
        const v = (await t.query(`insert into voyages (titre, destination, description, debut, fin, cree_par) values ($1, $2, $3, $4, $5, $6) returning id, titre`,
          [titre, destination, description, debut, fin, ctx.utilisateur.id])).rows[0];
        const m = (await t.query(`insert into membres (voyage_id, compte_id, nom, role) values ($1, $2, $3, 'organisateur') returning id`, [v.id, ctx.utilisateur.id, nom])).rows[0];
        return Object.assign(v, { membre_id: m.id });
      });
      await journal(ctx, 'voyage_cree', voyage.id);
      return { voyage };
    });

    r.get('/api/voyages/:id', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id);
      const voyage = await base.une(`select id, titre, destination, description, debut::text as debut, fin::text as fin, jeton_invitation, invitation_active, cree_le from voyages where id = $1`, [m.voyage_id]);
      const membres = await membresActifs(m.voyage_id);
      const sondage = await base.une(`select s.id, s.question, s.options, s.clos_le, s.option_retenue,
          (select count(*)::int from reponses r where r.sondage_id = s.id) as nb_reponses,
          exists (select 1 from reponses r where r.sondage_id = s.id and r.membre_id = $2) as repondu
        from sondages s where s.voyage_id = $1 order by s.clos_le nulls first, s.cree_le desc limit 1`, [m.voyage_id, m.id]);
      const propositions = await base.lignes(`select id, type, titre, prix, unite_prix, votes, statut from propositions
        where voyage_id = $1 and statut <> 'ecartee' order by statut = 'retenue' desc, votes desc, cree_le limit 3`, [m.voyage_id]);
      const eq = await equilibre(m.voyage_id);
      const auj = await base.une('select (now() at time zone $1)::date::text as j', [env.get('FUSEAU')]);
      return {
        voyage, moi: { id: m.id, nom: m.nom, role: m.role, orga: m.orga }, membres, sondage, propositions, aujourdhui: auj.j,
        depenses: { total: eq.total, solde: (eq.soldes.find(s => s.id === m.id) || { solde: 0 }).solde },
        invitations: await reglage('invitations_actives', true) !== false
      };
    });

    r.patch('/api/voyages/:id', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id); exigerOrga(m);
      const c = ctx.corps, v = await base.une('select titre, destination, description, debut::text as debut, fin::text as fin from voyages where id = $1', [m.voyage_id]);
      const titre = c.titre !== undefined ? texte(c.titre, 80, 'Le titre') : v.titre;
      const destination = c.destination !== undefined ? texte(c.destination, 120, 'La destination') : v.destination;
      const description = c.description !== undefined ? texte(c.description, 500, 'La description', true) : v.description;
      const debut = c.debut !== undefined ? jour(c.debut, 'Début') : v.debut, fin = c.fin !== undefined ? jour(c.fin, 'Fin') : v.fin;
      const d = debut || null, f = fin || null;
      if ((d && !f) || (!d && f)) throw erreur(400, 'Indiquez les deux dates, ou aucune.');
      if (d && f < d) throw erreur(400, 'La fin doit venir après le début.');
      const voyage = await base.une(`update voyages set titre = $2, destination = $3, description = $4, debut = $5, fin = $6 where id = $1
        returning id, titre, destination, description, debut::text as debut, fin::text as fin`, [m.voyage_id, titre, destination, description, d, f]);
      return { voyage };
    });

    r.delete('/api/voyages/:id', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id); exigerOrga(m);
      await base.requete('update voyages set archive_le = now() where id = $1', [m.voyage_id]);
      await journal(ctx, 'voyage_retire', m.voyage_id);
      return { ok: true };
    });

    r.post('/api/voyages/:id/invitation', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id); exigerOrga(m);
      const action = ctx.corps.action;
      if (!['renouveler', 'ouvrir', 'fermer'].includes(action)) throw erreur(400, 'Action inconnue.');
      const voyage = await base.une(`update voyages set
          jeton_invitation = case when $2 = 'renouveler' then replace(gen_random_uuid()::text, '-', '') else jeton_invitation end,
          invitation_active = case when $2 = 'fermer' then false else true end
        where id = $1 returning jeton_invitation, invitation_active`, [m.voyage_id, action]);
      await journal(ctx, 'invitation_' + action, m.voyage_id);
      return { voyage };
    });

    /* ---------- Invitations (compte requis : l'aperçu n'est visible qu'une fois connecté) ---------- */
    async function voyageDuJeton(jeton) {
      if (!/^[0-9a-f]{24,64}$/i.test(String(jeton || ''))) throw erreur(404, 'Ce lien d’invitation n’existe pas.');
      const v = await base.une('select id, titre, destination, description, debut::text as debut, fin::text as fin, invitation_active from voyages where jeton_invitation = $1 and archive_le is null', [jeton]);
      if (!v) throw erreur(404, 'Ce lien d’invitation n’existe pas ou a été renouvelé. Demandez le nouveau lien à l’organisateur.');
      return v;
    }
    r.get('/api/invitations/:jeton', async (req, ctx) => {
      const v = await voyageDuJeton(ctx.params.jeton);
      const deja = await base.une('select id from membres where voyage_id = $1 and compte_id = $2 and parti_le is null', [v.id, ctx.utilisateur.id]);
      const membres = await base.lignes('select id, nom, role, compte_id is not null as a_compte from membres where voyage_id = $1 and parti_le is null order by role desc, cree_le', [v.id]);
      const ouverte = v.invitation_active && await reglage('invitations_actives', true) !== false;
      return {
        voyage: { id: v.id, titre: v.titre, destination: v.destination, description: v.description, debut: v.debut, fin: v.fin },
        ouverte, deja_membre: !!deja,
        organisateurs: membres.filter(x => x.role === 'organisateur').map(x => x.nom),
        nb_membres: membres.length,
        places: membres.filter(x => !x.a_compte).map(x => ({ id: x.id, nom: x.nom })),
        nom_propose: ctx.utilisateur.nom || ''
      };
    });

    r.post('/api/invitations/:jeton', async (req, ctx) => {
      const v = await voyageDuJeton(ctx.params.jeton);
      if (!v.invitation_active || await reglage('invitations_actives', true) === false) throw erreur(410, 'Ce lien d’invitation est fermé. Demandez à l’organisateur de le rouvrir.');
      const deja = await base.une('select id, parti_le from membres where voyage_id = $1 and compte_id = $2', [v.id, ctx.utilisateur.id]);
      if (deja && !deja.parti_le) return { voyage: { id: v.id }, deja: true };
      const nb = await base.une('select count(*)::int as n from membres where voyage_id = $1 and parti_le is null', [v.id]);
      const place = ctx.corps.membre_id ? id(ctx.corps.membre_id, 'Place') : null;
      if (!place && !deja && nb.n >= env.get('MEMBRES_MAX')) throw erreur(409, `Ce voyage est complet (${env.get('MEMBRES_MAX')} membres).`);
      const nom = texte(ctx.corps.nom || ctx.utilisateur.nom, 60, 'Votre nom');
      await base.transaction(async t => {
        if (place) {
          const p = (await t.query('select id from membres where id = $1 and voyage_id = $2 and compte_id is null and parti_le is null for update', [place, v.id])).rows[0];
          if (!p) throw erreur(409, 'Cette place a déjà été reprise par quelqu’un d’autre.');
          if (deja) { // revenu après avoir quitté : on garde la place choisie, l'ancienne fiche passe sur elle
            await fusionner(t, deja.id, p.id);
          }
          await t.query('update membres set compte_id = $2, nom = $3 where id = $1', [p.id, ctx.utilisateur.id, nom]);
        } else if (deja) {
          await t.query('update membres set parti_le = null, nom = $2 where id = $1', [deja.id, nom]);
        } else {
          await t.query('insert into membres (voyage_id, compte_id, nom) values ($1, $2, $3)', [v.id, ctx.utilisateur.id, nom]);
        }
      });
      await journal(ctx, 'voyage_rejoint', v.id, { place: !!place });
      return { voyage: { id: v.id } };
    });

    /** Fait passer tout ce qui appartient au membre `de` sur le membre `vers`, puis efface `de` (même voyage). */
    async function fusionner(t, de, vers) {
      await t.query('update depenses set payeur_id = $2 where payeur_id = $1', [de, vers]);
      await t.query('update depenses set cree_par = $2 where cree_par = $1', [de, vers]);
      // Parts : si les deux avaient une part dans la même dépense, elles s'additionnent
      const ds = (await t.query(`select id, parts from depenses where parts @> $1::jsonb`, [JSON.stringify([{ membre_id: de }])])).rows;
      for (const d of ds) {
        const m = new Map();
        for (const p of d.parts) { const k = p.membre_id === de ? vers : p.membre_id; m.set(k, (m.get(k) || 0) + cents(p.montant)); }
        await t.query('update depenses set parts = $2 where id = $1', [d.id, JSON.stringify([...m].map(([k, c]) => ({ membre_id: k, montant: euros(c) })))]);
      }
      // Votes : on garde un seul vote par proposition
      await t.query('delete from votes v where v.membre_id = $1 and exists (select 1 from votes w where w.proposition_id = v.proposition_id and w.membre_id = $2)', [de, vers]);
      await t.query('update votes set membre_id = $2 where membre_id = $1', [de, vers]);
      await t.query('update propositions p set votes = (select count(*) from votes v where v.proposition_id = p.id) where p.voyage_id = (select voyage_id from membres where id = $1)', [vers]);
      // Réponses aux sondages : celle du membre qui reste l'emporte
      await t.query('delete from reponses r where r.membre_id = $1 and exists (select 1 from reponses s where s.sondage_id = r.sondage_id and s.membre_id = $2)', [de, vers]);
      await t.query('update reponses set membre_id = $2 where membre_id = $1', [de, vers]);
      await t.query('update propositions set membre_id = $2 where membre_id = $1', [de, vers]);
      await t.query('update sondages set cree_par = $2 where cree_par = $1', [de, vers]);
      await t.query('delete from membres where id = $1', [de]);
    }

    /* ---------- Membres ---------- */
    async function membreDuVoyage(ctx, membreId) {
      id(membreId, 'Membre');
      const cible = await base.une('select * from membres where id = $1', [membreId]);
      if (!cible) throw erreur(404, 'Membre introuvable.');
      const moi = await membreDe(ctx, cible.voyage_id);
      return { cible, moi };
    }

    r.post('/api/voyages/:id/membres', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id); exigerOrga(m);
      const nb = await base.une('select count(*)::int as n from membres where voyage_id = $1 and parti_le is null', [m.voyage_id]);
      if (nb.n >= env.get('MEMBRES_MAX')) throw erreur(409, `Ce voyage est complet (${env.get('MEMBRES_MAX')} membres).`);
      const membre = await base.une(`insert into membres (voyage_id, nom) values ($1, $2) returning id, nom, role`, [m.voyage_id, texte(ctx.corps.nom, 60, 'Le nom')]);
      return { membre };
    });

    r.patch('/api/membres/:id', async (req, ctx) => {
      const { cible, moi } = await membreDuVoyage(ctx, ctx.params.id);
      const soi = cible.id === moi.id;
      if (!soi) exigerOrga(moi);
      const nom = ctx.corps.nom !== undefined ? texte(ctx.corps.nom, 60, 'Le nom') : cible.nom;
      let role = cible.role;
      if (ctx.corps.role !== undefined) {
        exigerOrga(moi);
        if (!['organisateur', 'participant'].includes(ctx.corps.role)) throw erreur(400, 'Rôle inconnu.');
        if (!cible.compte_id) throw erreur(400, 'Un membre sans compte ne peut pas organiser.');
        role = ctx.corps.role;
        if (role === 'participant' && cible.role === 'organisateur') {
          const o = await base.une(`select count(*)::int as n from membres where voyage_id = $1 and role = 'organisateur' and compte_id is not null and parti_le is null and id <> $2`, [cible.voyage_id, cible.id]);
          if (!o.n) throw erreur(400, 'Il faut au moins un organisateur : nommez-en un autre d’abord.');
        }
      }
      const membre = await base.une('update membres set nom = $2, role = $3 where id = $1 returning id, nom, role', [cible.id, nom, role]);
      if (role !== cible.role) await journal(ctx, 'membre_role', cible.id, { role });
      return { membre };
    });

    r.post('/api/membres/:id/relier', async (req, ctx) => {
      const { cible, moi } = await membreDuVoyage(ctx, ctx.params.id); exigerOrga(moi);
      if (cible.compte_id) throw erreur(400, 'Ce membre a déjà un compte.');
      const vers = await base.une('select id, compte_id from membres where id = $1 and voyage_id = $2 and parti_le is null', [id(ctx.corps.membre_id, 'Membre'), cible.voyage_id]);
      if (!vers || !vers.compte_id) throw erreur(400, 'Choisissez un membre du voyage qui a un compte.');
      await base.transaction(t => fusionner(t, cible.id, vers.id));
      await journal(ctx, 'membre_relie', cible.voyage_id, { de: cible.id, vers: vers.id });
      return { ok: true };
    });

    r.delete('/api/membres/:id', async (req, ctx) => {
      const { cible, moi } = await membreDuVoyage(ctx, ctx.params.id);
      if (cible.id !== moi.id) exigerOrga(moi);
      if (cible.role === 'organisateur' && cible.compte_id) {
        const o = await base.une(`select count(*)::int as n from membres where voyage_id = $1 and role = 'organisateur' and compte_id is not null and parti_le is null and id <> $2`, [cible.voyage_id, cible.id]);
        if (!o.n) throw erreur(400, 'Vous êtes le seul organisateur : nommez-en un autre avant de partir.');
      }
      const traces = await base.une(`select exists (select 1 from depenses where payeur_id = $1 or parts @> $2::jsonb) as t`, [cible.id, JSON.stringify([{ membre_id: cible.id }])]);
      if (!cible.compte_id && !traces.t) await base.requete('delete from membres where id = $1', [cible.id]);
      else await base.requete(`update membres set parti_le = now(), role = 'participant' where id = $1`, [cible.id]);
      await journal(ctx, cible.id === moi.id ? 'voyage_quitte' : 'membre_retire', cible.voyage_id, { membre: cible.id });
      return { ok: true };
    });

    /* ---------- Sondage de dates ---------- */
    async function sondageDe(ctx, sondageId) {
      id(sondageId, 'Sondage');
      const s = await base.une('select * from sondages where id = $1', [sondageId]);
      if (!s) throw erreur(404, 'Sondage introuvable.');
      return { s, m: await membreDe(ctx, s.voyage_id) };
    }

    r.get('/api/voyages/:id/sondages', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id);
      const sondages = await base.lignes('select id, question, options, clos_le, option_retenue, cree_le from sondages where voyage_id = $1 order by clos_le nulls first, cree_le desc', [m.voyage_id]);
      const reponses = await base.lignes(`select r.sondage_id, r.membre_id, r.choix, m.nom from reponses r join membres m on m.id = r.membre_id
        join sondages s on s.id = r.sondage_id where s.voyage_id = $1 order by m.nom`, [m.voyage_id]);
      const membres = (await membresActifs(m.voyage_id)).filter(x => !x.parti_le);
      return {
        moi: { id: m.id, orga: m.orga },
        membres: membres.map(x => ({ id: x.id, nom: x.nom })),
        sondages: sondages.map(s => {
          const rs = reponses.filter(x => x.sondage_id === s.id);
          return Object.assign(s, {
            mes_choix: (rs.find(x => x.membre_id === m.id) || { choix: {} }).choix,
            nb_reponses: rs.length,
            options: s.options.map(o => ({ id: o.id, debut: o.debut, fin: o.fin,
              oui: rs.filter(x => x.choix[o.id] === 'oui').map(x => x.nom),
              si_besoin: rs.filter(x => x.choix[o.id] === 'si_besoin').map(x => x.nom),
              non: rs.filter(x => x.choix[o.id] === 'non').map(x => x.nom) })),
            sans_reponse: membres.filter(x => !rs.some(y => y.membre_id === x.id)).map(x => x.nom)
          });
        })
      };
    });

    r.post('/api/voyages/:id/sondages', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id); exigerOrga(m);
      const brut = Array.isArray(ctx.corps.options) ? ctx.corps.options : [];
      const options = brut.map((o, i) => {
        const debut = jour(o && o.debut, `Option ${i + 1}, début`), fin = jour(o && o.fin, `Option ${i + 1}, fin`) || debut;
        if (!debut) throw erreur(400, `Option ${i + 1} : indiquez la date de début.`);
        if (fin < debut) throw erreur(400, `Option ${i + 1} : la fin doit venir après le début.`);
        return { id: 'o' + (i + 1), debut, fin };
      });
      if (options.length < 2 || options.length > 12) throw erreur(400, 'Proposez entre 2 et 12 options de dates.');
      const question = texte(ctx.corps.question || 'Quelles dates vous arrangent ?', 120, 'La question');
      const sondage = await base.une('insert into sondages (voyage_id, question, options, cree_par) values ($1, $2, $3, $4) returning id',
        [m.voyage_id, question, JSON.stringify(options), m.id]);
      return { sondage };
    });

    r.put('/api/sondages/:id/reponse', async (req, ctx) => {
      const { s, m } = await sondageDe(ctx, ctx.params.id);
      if (s.clos_le) throw erreur(409, 'Ce sondage est clos.');
      const choix = {};
      for (const o of s.options) { const a = (ctx.corps.choix || {})[o.id]; if (a !== undefined && a !== null && a !== '') { if (!AVIS.includes(a)) throw erreur(400, 'Réponse inconnue.'); choix[o.id] = a; } }
      await base.requete(`insert into reponses (sondage_id, membre_id, choix) values ($1, $2, $3)
        on conflict (sondage_id, membre_id) do update set choix = excluded.choix`, [s.id, m.id, JSON.stringify(choix)]);
      return { ok: true };
    });

    r.post('/api/sondages/:id/clore', async (req, ctx) => {
      const { s, m } = await sondageDe(ctx, ctx.params.id); exigerOrga(m);
      const o = s.options.find(x => x.id === ctx.corps.option);
      if (!o) throw erreur(400, 'Choisissez l’option retenue.');
      await base.transaction(async t => {
        await t.query('update sondages set clos_le = now(), option_retenue = $2 where id = $1', [s.id, o.id]);
        await t.query('update voyages set debut = $2, fin = $3 where id = $1', [s.voyage_id, o.debut, o.fin]);
      });
      await journal(ctx, 'sondage_clos', s.voyage_id, { option: o });
      return { ok: true, debut: o.debut, fin: o.fin };
    });

    r.post('/api/sondages/:id/rouvrir', async (req, ctx) => {
      const { s, m } = await sondageDe(ctx, ctx.params.id); exigerOrga(m);
      await base.requete('update sondages set clos_le = null, option_retenue = null where id = $1', [s.id]);
      return { ok: true };
    });

    /* ---------- Propositions et votes ---------- */
    async function propositionDe(ctx, pid) {
      id(pid, 'Proposition');
      const p = await base.une('select * from propositions where id = $1', [pid]);
      if (!p) throw erreur(404, 'Proposition introuvable.');
      return { p, m: await membreDe(ctx, p.voyage_id) };
    }
    const champsProposition = (c, avant) => {
      const lien = c.lien !== undefined ? lienValide(c.lien) : avant.lien;
      const type = c.type !== undefined ? c.type : (avant.type || typeDuLien(lien) || 'activite');
      if (!TYPES.includes(type)) throw erreur(400, 'Type inconnu.');
      const prix = c.prix !== undefined ? (c.prix === '' || c.prix === null ? null : montant(c.prix, 'Le prix', true)) : avant.prix;
      const unitePrix = c.unite_prix !== undefined ? c.unite_prix : (avant.unite_prix || 'total');
      if (!['total', 'personne', 'nuit'].includes(unitePrix)) throw erreur(400, 'Unité de prix inconnue.');
      return {
        type, lien, prix, unite_prix: unitePrix,
        titre: c.titre !== undefined ? texte(c.titre, 120, 'Le titre') : avant.titre,
        description: c.description !== undefined ? texte(c.description, 500, 'La description', true) : avant.description
      };
    };

    r.get('/api/voyages/:id/propositions', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id);
      const type = TYPES.includes(ctx.query.type) ? ctx.query.type : '';
      const propositions = await base.lignes(`select p.id, p.type, p.titre, p.lien, p.prix, p.unite_prix, p.description, p.votes, p.statut, p.cree_le,
          p.membre_id, a.nom as auteur,
          coalesce((select json_agg(json_build_object('id', mb.id, 'nom', mb.nom) order by v.cree_le) from votes v join membres mb on mb.id = v.membre_id where v.proposition_id = p.id), '[]') as votants
        from propositions p left join membres a on a.id = p.membre_id
        where p.voyage_id = $1 and ($2 = '' or p.type = $2)
        order by case p.statut when 'retenue' then 0 when 'ouverte' then 1 else 2 end, p.votes desc, p.cree_le desc`, [m.voyage_id, type]);
      const nb = await base.une('select count(*)::int as n from membres where voyage_id = $1 and parti_le is null', [m.voyage_id]);
      return {
        moi: { id: m.id, orga: m.orga }, nb_membres: nb.n,
        propositions: propositions.map(p => Object.assign(p, { prix: p.prix === null ? null : Number(p.prix), site: p.lien ? siteDe(p.lien) : '', j_ai_vote: p.votants.some(v => v.id === m.id) }))
      };
    });

    r.post('/api/voyages/:id/propositions', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id);
      const c = champsProposition(ctx.corps, {});
      const proposition = await base.une(`insert into propositions (voyage_id, type, titre, lien, prix, unite_prix, description, membre_id)
        values ($1, $2, $3, $4, $5, $6, $7, $8) returning id, type, titre`, [m.voyage_id, c.type, c.titre, c.lien, c.prix, c.unite_prix, c.description, m.id]);
      return { proposition };
    });

    r.patch('/api/propositions/:id', async (req, ctx) => {
      const { p, m } = await propositionDe(ctx, ctx.params.id);
      const auteur = p.membre_id === m.id;
      let statut = p.statut;
      if (ctx.corps.statut !== undefined) {
        exigerOrga(m);
        if (!['ouverte', 'retenue', 'ecartee'].includes(ctx.corps.statut)) throw erreur(400, 'Statut inconnu.');
        statut = ctx.corps.statut;
      }
      const modifie = ['titre', 'lien', 'type', 'prix', 'unite_prix', 'description'].some(k => ctx.corps[k] !== undefined);
      if (modifie && !auteur && !m.orga) throw erreur(403, 'Seuls l’auteur et les organisateurs peuvent modifier cette proposition.');
      const c = champsProposition(modifie ? ctx.corps : {}, p);
      const proposition = await base.une(`update propositions set type = $2, titre = $3, lien = $4, prix = $5, unite_prix = $6, description = $7, statut = $8
        where id = $1 returning id, statut`, [p.id, c.type, c.titre, c.lien, c.prix, c.unite_prix, c.description, statut]);
      return { proposition };
    });

    r.delete('/api/propositions/:id', async (req, ctx) => {
      const { p, m } = await propositionDe(ctx, ctx.params.id);
      if (p.membre_id !== m.id && !m.orga) throw erreur(403, 'Seuls l’auteur et les organisateurs peuvent retirer cette proposition.');
      await base.requete('delete from propositions where id = $1', [p.id]);
      await journal(ctx, 'proposition_retiree', p.voyage_id, { titre: p.titre });
      return { ok: true };
    });

    const compterVotes = (t, pid) => t.query('update propositions set votes = (select count(*) from votes where proposition_id = $1) where id = $1 returning votes', [pid]);
    r.post('/api/propositions/:id/votes', async (req, ctx) => {
      const { p, m } = await propositionDe(ctx, ctx.params.id);
      if (p.statut === 'ecartee') throw erreur(409, 'Cette proposition a été écartée.');
      const n = await base.transaction(async t => {
        await t.query('insert into votes (proposition_id, membre_id) values ($1, $2) on conflict do nothing', [p.id, m.id]);
        return (await compterVotes(t, p.id)).rows[0].votes;
      });
      return { votes: n, j_ai_vote: true };
    });
    r.delete('/api/propositions/:id/votes', async (req, ctx) => {
      const { p, m } = await propositionDe(ctx, ctx.params.id);
      const n = await base.transaction(async t => {
        await t.query('delete from votes where proposition_id = $1 and membre_id = $2', [p.id, m.id]);
        return (await compterVotes(t, p.id)).rows[0].votes;
      });
      return { votes: n, j_ai_vote: false };
    });

    /* ---------- Dépenses ---------- */
    async function depenseDe(ctx, did) {
      id(did, 'Dépense');
      const d = await base.une('select *, date_le::text as date_le from depenses where id = $1', [did]);
      if (!d) throw erreur(404, 'Dépense introuvable.');
      const m = await membreDe(ctx, d.voyage_id);
      if (d.cree_par !== m.id && d.payeur_id !== m.id && !m.orga) throw erreur(403, 'Seuls la personne qui l’a saisie, celle qui a payé et les organisateurs peuvent modifier cette dépense.');
      return { d, m };
    }
    async function champsDepense(c, m, avant) {
      const ids = new Set((await base.lignes('select id from membres where voyage_id = $1', [m.voyage_id])).map(x => x.id));
      const type = c.type !== undefined ? c.type : (avant.type || 'depense');
      if (!['depense', 'remboursement'].includes(type)) throw erreur(400, 'Type inconnu.');
      const payeur = c.payeur_id !== undefined ? String(c.payeur_id) : avant.payeur_id;
      if (!ids.has(payeur)) throw erreur(400, 'Choisissez qui a payé.');
      const total = c.montant !== undefined ? montant(c.montant, 'Le montant') : Number(avant.montant);
      const categorie = c.categorie !== undefined ? c.categorie : (avant.categorie || 'autre');
      if (!CATEGORIES.includes(categorie)) throw erreur(400, 'Catégorie inconnue.');
      let parts = avant.parts;
      if (type === 'remboursement') {
        const vers = String(c.vers_id || (avant.parts && avant.parts[0] && avant.parts[0].membre_id) || '');
        if (!ids.has(vers)) throw erreur(400, 'Choisissez qui reçoit le remboursement.');
        if (vers === payeur) throw erreur(400, 'On ne se rembourse pas soi-même.');
        parts = [{ membre_id: vers, montant: total }];
      } else if (c.mode !== undefined || c.membres !== undefined || c.parts !== undefined || c.montant !== undefined || !parts) {
        parts = calculerParts(c.mode !== undefined || c.membres !== undefined || c.parts !== undefined ? c : { mode: 'egal', membres: avant.parts.map(p => p.membre_id) }, total, payeur, ids);
      }
      return {
        type, payeur, total, categorie, parts,
        titre: c.titre !== undefined || !avant.titre ? texte(c.titre || (type === 'remboursement' ? 'Remboursement' : ''), 120, 'Le titre') : avant.titre,
        date_le: c.date_le !== undefined ? (jour(c.date_le, 'La date') || null) : avant.date_le
      };
    }

    r.get('/api/voyages/:id/depenses', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id);
      const depenses = await base.lignes(`select d.id, d.titre, d.montant, d.date_le::text as date_le, d.categorie, d.parts, d.type, d.payeur_id, d.cree_par, p.nom as payeur
        from depenses d join membres p on p.id = d.payeur_id where d.voyage_id = $1 order by d.date_le desc, d.cree_le desc`, [m.voyage_id]);
      const membres = await membresActifs(m.voyage_id);
      const eq = await equilibre(m.voyage_id);
      return {
        moi: { id: m.id, orga: m.orga },
        membres: membres.map(x => ({ id: x.id, nom: x.nom, a_compte: x.a_compte, parti: !!x.parti_le })),
        total: eq.total, solde: (eq.soldes.find(s => s.id === m.id) || { solde: 0 }).solde,
        par_categorie: CATEGORIES.map(c => ({ categorie: c, total: euros(depenses.filter(d => d.type === 'depense' && d.categorie === c).reduce((s, d) => s + cents(d.montant), 0)) })).filter(x => x.total > 0),
        depenses: depenses.map(d => Object.assign(d, { montant: Number(d.montant), modifiable: d.cree_par === m.id || d.payeur_id === m.id || m.orga,
          ma_part: Number((d.parts.find(p => p.membre_id === m.id) || { montant: 0 }).montant) }))
      };
    });

    r.post('/api/voyages/:id/depenses', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id);
      const c = await champsDepense(ctx.corps, m, {});
      const depense = await base.une(`insert into depenses (voyage_id, payeur_id, titre, montant, date_le, categorie, parts, type, cree_par)
        values ($1, $2, $3, $4, coalesce($5::date, (now() at time zone $10)::date), $6, $7, $8, $9) returning id`,
        [m.voyage_id, c.payeur, c.titre, c.total, c.date_le, c.categorie, JSON.stringify(c.parts), c.type, m.id, env.get('FUSEAU')]);
      return { depense };
    });

    r.patch('/api/depenses/:id', async (req, ctx) => {
      const { d, m } = await depenseDe(ctx, ctx.params.id);
      const c = await champsDepense(ctx.corps, m, d);
      await base.requete(`update depenses set payeur_id = $2, titre = $3, montant = $4, date_le = coalesce($5::date, date_le), categorie = $6, parts = $7, type = $8 where id = $1`,
        [d.id, c.payeur, c.titre, c.total, c.date_le, c.categorie, JSON.stringify(c.parts), c.type]);
      return { ok: true };
    });

    r.delete('/api/depenses/:id', async (req, ctx) => {
      const { d } = await depenseDe(ctx, ctx.params.id);
      await base.requete('delete from depenses where id = $1', [d.id]);
      await journal(ctx, 'depense_supprimee', d.voyage_id, { titre: d.titre, montant: Number(d.montant) });
      return { ok: true };
    });

    r.get('/api/voyages/:id/equilibre', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id);
      const eq = await equilibre(m.voyage_id);
      const nom = x => (eq.soldes.find(s => s.id === x) || {}).nom || '';
      return { moi: { id: m.id }, total: eq.total, soldes: eq.soldes, virements: eq.virements.map(v => Object.assign(v, { de_nom: nom(v.de), vers_nom: nom(v.vers) })) };
    });

    r.get('/api/voyages/:id/depenses.csv', async (req, ctx) => {
      const m = await membreDe(ctx, ctx.params.id);
      const membres = await base.lignes('select id, nom from membres where voyage_id = $1 order by cree_le', [m.voyage_id]);
      const depenses = await base.lignes(`select d.date_le::text as date_le, d.titre, d.categorie, d.type, d.montant, d.parts, p.nom as payeur
        from depenses d join membres p on p.id = d.payeur_id where d.voyage_id = $1 order by d.date_le, d.cree_le`, [m.voyage_id]);
      const cel = v => { const s = String(v == null ? '' : v); const sur = /^[=+\-@\t\r]/.test(s) ? "'" + s : s; return /[";\n]/.test(sur) ? '"' + sur.replace(/"/g, '""') + '"' : sur; };
      const num = n => Number(n).toFixed(2).replace('.', ',');
      const lignes = [['Date', 'Titre', 'Catégorie', 'Type', 'Payé par', 'Montant (€)', ...membres.map(x => 'Part ' + x.nom)].map(cel).join(';')];
      for (const d of depenses) lignes.push([d.date_le, d.titre, d.categorie, d.type === 'remboursement' ? 'remboursement' : 'dépense', d.payeur, num(d.montant),
        ...membres.map(x => { const p = d.parts.find(y => y.membre_id === x.id); return p ? num(p.montant) : ''; })].map(cel).join(';'));
      await journal(ctx, 'depenses_exportees', m.voyage_id);
      const nomFichier = 'depenses-' + String(m.voyage_titre).normalize('NFD').replace(/[^\w-]+/g, '-').replace(/-+/g, '-').toLowerCase().slice(0, 40) + '.csv';
      ctx.res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${nomFichier}"`, 'Cache-Control': 'no-store' });
      ctx.res.end('﻿' + lignes.join('\r\n') + '\r\n');
    });

    /* ---------- À faire : sur tous mes voyages ---------- */
    r.get('/api/a-faire', async (req, ctx) => {
      const mes = await base.lignes(`select m.id, m.voyage_id, v.titre from membres m join voyages v on v.id = m.voyage_id
        where m.compte_id = $1 and m.parti_le is null and v.archive_le is null and (v.fin is null or v.fin >= (now() at time zone $2)::date - 60)`, [ctx.utilisateur.id, env.get('FUSEAU')]);
      const sondages = [], votes = [], rembourser = [], recevoir = [];
      for (const m of mes) {
        const s = await base.lignes(`select s.id, s.question from sondages s where s.voyage_id = $1 and s.clos_le is null
          and not exists (select 1 from reponses r where r.sondage_id = s.id and r.membre_id = $2)`, [m.voyage_id, m.id]);
        s.forEach(x => sondages.push({ voyage_id: m.voyage_id, voyage: m.titre, question: x.question }));
        const p = await base.une(`select count(*)::int as n from propositions p where p.voyage_id = $1 and p.statut = 'ouverte'
          and not exists (select 1 from votes v where v.proposition_id = p.id and v.membre_id = $2)`, [m.voyage_id, m.id]);
        if (p.n) votes.push({ voyage_id: m.voyage_id, voyage: m.titre, nb: p.n });
        const eq = await equilibre(m.voyage_id);
        const nom = x => (eq.soldes.find(s => s.id === x) || {}).nom || '';
        eq.virements.filter(v => v.de === m.id).forEach(v => rembourser.push({ voyage_id: m.voyage_id, voyage: m.titre, vers: nom(v.vers), montant: v.montant }));
        eq.virements.filter(v => v.vers === m.id).forEach(v => recevoir.push({ voyage_id: m.voyage_id, voyage: m.titre, de: nom(v.de), montant: v.montant }));
      }
      return { sondages, votes, rembourser, recevoir };
    });
  }
};

