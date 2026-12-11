/* app/app.js — Invento : inventaire du logement pour l'assurance (pièces, objets, photos, factures, PDF horodaté, ZIP).
   Kit « App complète » 1.6.0 : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.

   nom, version      identité (le nom affiché peut être changé par APP_NOM ou le réglage partagé app_nom)
   variables         chiffrement (CHIFFREMENT_CLE), stockage S3 des photos et factures, relance annuelle (Brevo)
   roles             aucun rôle métier : chaque compte gère ses logements (admin, vip, utilisateur viennent du socle)
   offre             Gratuit (pub, 1 logement, 20 objets, 1 photo par objet) puis Premium (illimité, factures, ZIP)
   tables, rgpd      pour l'Atelier : libellés, colonnes masquées, données personnelles et durée de conservation
   reglages          mention en bas du PDF
   routes(r, ctx)    API métier (KIT.md § 7) : logements, pièces, objets, fichiers, PDF, ZIP, synchronisation hors ligne
   demarrage(ctx)    tâche quotidienne : fichiers effacés du stockage S3, relance annuelle par e-mail

   Sans dépendance (seul pg est permis) : chiffrement AES-256-GCM, signature S3 (SigV4), PDF et ZIP sont écrits ici
   avec les modules de Node (crypto, zlib). */
'use strict';
const crypto = require('crypto');
const zlib = require('zlib');

/* ======================= Catégories et vétusté ======================= */

/** Taux de vétusté annuel et plancher (part de la valeur à neuf qui reste au minimum), par catégorie. Indicatif. */
const CATEGORIES = [
  { id: 'high_tech', libelle: 'High-tech', taux: 0.20, plancher: 0.20 },
  { id: 'electromenager', libelle: 'Électroménager', taux: 0.10, plancher: 0.20 },
  { id: 'mobilier', libelle: 'Mobilier', taux: 0.10, plancher: 0.20 },
  { id: 'cuisine', libelle: 'Cuisine et vaisselle', taux: 0.10, plancher: 0.20 },
  { id: 'linge', libelle: 'Linge de maison', taux: 0.15, plancher: 0.10 },
  { id: 'vetements', libelle: 'Vêtements', taux: 0.25, plancher: 0.10 },
  { id: 'sport_loisirs', libelle: 'Sport et loisirs', taux: 0.15, plancher: 0.20 },
  { id: 'outillage', libelle: 'Outillage et jardin', taux: 0.10, plancher: 0.20 },
  { id: 'instruments', libelle: 'Instruments de musique', taux: 0.05, plancher: 0.40 },
  { id: 'bijoux', libelle: 'Bijoux et montres', taux: 0, plancher: 1 },
  { id: 'art', libelle: 'Art et collection', taux: 0, plancher: 1 },
  { id: 'autre', libelle: 'Autre', taux: 0.10, plancher: 0.20 }
];
const CAT = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
const STATUTS = { locataire: 'Locataire', proprietaire: 'Propriétaire', autre: 'Autre' };

/** Valeur estimée après vétusté (centimes, pour la quantité) : valeur × max(plancher, 1 − taux × années). */
function valeurEstimee(o, maintenant = new Date()) {
  const neuf = (o.valeur_cts || 0) * (o.quantite || 1);
  const c = CAT[o.categorie] || CAT.autre;
  if (!o.date_achat || !c.taux) return neuf;
  const iso = o.date_achat instanceof Date ? o.date_achat.toISOString().slice(0, 10) : String(o.date_achat).slice(0, 10);
  const annees = Math.max(0, (maintenant - new Date(iso + 'T00:00:00Z')) / (365.25 * 864e5));
  return Math.round(neuf * Math.max(c.plancher, 1 - c.taux * annees));
}

module.exports = {
  nom: 'Invento',
  version: '1.0.0',

  variables: [
    { cle: 'CHIFFREMENT_CLE', type: 'texte', secret: true, role: 'Clé de chiffrement AES-256, 32 octets en base64 (44 caractères) : adresses, numéros de contrat, photos et factures. Facultative mais conseillée ; perdue = données chiffrées illisibles (voir README)' },
    { cle: 'S3_POINT', type: 'url', role: 'Adresse du stockage objet S3 (ex. https://s3.fr-par.scw.cloud, https://s3.gra.io.cloud.ovh.net) ; vide = photos et factures gardées dans PostgreSQL' },
    { cle: 'S3_REGION', type: 'texte', defaut: 'fr-par', role: 'Région du stockage S3 (Scaleway : fr-par, nl-ams ; OVHcloud : gra, sbg…)' },
    { cle: 'S3_SEAU', type: 'texte', role: 'Nom du bucket S3 (privé)' },
    { cle: 'S3_CLE_ACCES', type: 'texte', role: 'Identifiant de la clé d’accès S3 (access key)' },
    { cle: 'S3_CLE_SECRETE', type: 'texte', secret: true, role: 'Clé secrète S3 (secret key)' },
    { cle: 'FICHIER_MO', type: 'entier', defaut: '10', role: 'Taille maximale d’une facture, en Mo (les photos sont réduites dans le navigateur)' },
    { cle: 'BREVO_CLE', type: 'texte', secret: true, role: 'Clé de l’API Brevo pour la relance annuelle par e-mail ; vide = relance seulement dans l’app' },
    { cle: 'EMAIL_EXPEDITEUR', type: 'texte', role: 'Adresse d’envoi des e-mails, validée dans Brevo (ex. bonjour@invento.fr)' },
    { cle: 'EMAIL_EXPEDITEUR_NOM', type: 'texte', defaut: 'Invento', role: 'Nom affiché de l’expéditeur des e-mails' },
    { cle: 'RELANCE_MOIS', type: 'entier', defaut: '12', role: 'Mois sans mise à jour d’un inventaire avant la relance « mets à jour ton inventaire »' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { logements: 1, objets: 20, photos: 1 },
        avantages: ['Pièces et objets avec photo', 'Totaux et vétusté', 'PDF d’inventaire horodaté', 'Mode hors ligne'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 1.99, an: 14.99 }, essaiJours: 7, limites: { photos: 6 },
        avantages: ['Logements et objets illimités', '6 photos par objet', 'Factures et justificatifs', 'Export ZIP pour l’assureur', 'Sans publicité'] }
    ]
  },

  tables: {
    logements: { libelle: 'Logements', affichage: 'nom', colonnesLectureSeule: ['adresse', 'numero_contrat'] },
    pieces: { libelle: 'Pièces', affichage: 'nom' },
    objets: { libelle: 'Objets', affichage: 'nom' },
    fichiers: { libelle: 'Photos et factures', affichage: 'nom_fichier', colonnesMasquees: ['contenu', 'miniature'], colonnesLectureSeule: ['chemin', 'chemin_miniature', 'taille', 'mime'] },
    fichiers_a_purger: { libelle: 'Fichiers à effacer du stockage', affichage: 'chemin', lectureSeule: true },
    exports: { libelle: 'Exports (PDF, ZIP)', affichage: 'empreinte', lectureSeule: true },
    preferences: { libelle: 'Préférences', affichage: 'compte_id', colonnesMasquees: ['jeton_arret'] }
  },

  rgpd: [
    { table: 'logements', colonne: 'compte_id', action: 'supprimer', conservation: 'tant que le compte existe (pièces, objets, photos, factures et exports effacés avec le logement)' },
    { table: 'preferences', colonne: 'compte_id', action: 'supprimer', conservation: 'tant que le compte existe' }
  ],

  reglages: [
    { cle: 'mention_pdf', libelle: 'Mention en bas du PDF d’inventaire', type: 'texte', defaut: 'Inventaire établi et certifié sincère par l’assuré.' }
  ],

  routes(r, outilsDuSocle) {
    outils = outilsDuSocle;
    const { base, journal, env, erreur, offre } = outilsDuSocle;
    const moi = ctx => ctx.utilisateur.id;
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const uuid = (v, nom) => { const s = String(v || ''); if (!UUID.test(s)) throw erreur(404, `${nom} introuvable.`); return s.toLowerCase(); };
    const idFourni = v => (v && UUID.test(String(v)) ? String(v).toLowerCase() : null);
    const texte = (v, max, nom, oblig) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (oblig) throw erreur(400, `${nom} : à remplir.`); return null; }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères au plus.`);
      return s;
    };
    const entier = (v, min, max, nom, defaut) => {
      if (v === '' || v == null) return defaut;
      const n = Number(v);
      if (!Number.isInteger(n) || n < min || n > max) throw erreur(400, `${nom} : nombre entre ${min} et ${max} attendu.`);
      return n;
    };
    const date = (v, nom) => {
      if (v === '' || v == null) return null;
      if (v instanceof Date) return isoJour(v);
      const s = String(v).slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(new Date(s + 'T00:00:00Z'))) throw erreur(400, `${nom} : date invalide.`);
      if (s > new Date(Date.now() + 864e5).toISOString().slice(0, 10)) throw erreur(400, `${nom} : la date ne peut pas être dans le futur.`);
      return s;
    };
    const choix = (v, liste, nom, defaut) => { const s = v == null || v === '' ? defaut : String(v); if (!liste.includes(s)) throw erreur(400, `${nom} : valeur inconnue.`); return s; };

    /* ----- Propriété : chaque compte ne voit que ses logements ----- */
    const logementDe = async (ctx, id) => {
      const l = await base.une('select * from logements where id = $1 and compte_id = $2', [uuid(id, 'Logement'), moi(ctx)]);
      if (!l) throw erreur(404, 'Logement introuvable.');
      return l;
    };
    const pieceDe = async (ctx, id) => {
      const p = await base.une('select p.* from pieces p join logements l on l.id = p.logement_id where p.id = $1 and l.compte_id = $2', [uuid(id, 'Pièce'), moi(ctx)]);
      if (!p) throw erreur(404, 'Pièce introuvable.');
      return p;
    };
    const objetDe = async (ctx, id) => {
      const o = await base.une(`select o.*, p.logement_id from objets o join pieces p on p.id = o.piece_id join logements l on l.id = p.logement_id
        where o.id = $1 and l.compte_id = $2`, [uuid(id, 'Objet'), moi(ctx)]);
      if (!o) throw erreur(404, 'Objet introuvable.');
      return o;
    };
    const fichierDe = async (ctx, id) => {
      const f = await base.une(`select f.* from fichiers f join objets o on o.id = f.objet_id join pieces p on p.id = o.piece_id join logements l on l.id = p.logement_id
        where f.id = $1 and l.compte_id = $2`, [uuid(id, 'Fichier'), moi(ctx)]);
      if (!f) throw erreur(404, 'Fichier introuvable.');
      return f;
    };
    /** Identifiant fourni par l'appareil (hors ligne) déjà en base : renvoie la ligne si elle est au compte (envoi rejoué), sinon refuse. */
    const dejaLa = async (table, id, ctx, verifier) => {
      if (!id) return null;
      if (!await base.une(`select id from ${base.ident(table)} where id = $1`, [id])) return null;
      try { return await verifier(ctx, id); } catch (e) { throw erreur(409, 'Cet identifiant est déjà utilisé.'); }
    };

    const logementPublic = l => ({ id: l.id, nom: l.nom, adresse: dechiffrerTexte(l.adresse), statut: l.statut, assureur: l.assureur,
      numero_contrat: dechiffrerTexte(l.numero_contrat), cree_le: l.cree_le, modifie_le: l.modifie_le });
    const objetPublic = o => ({ id: o.id, piece_id: o.piece_id, nom: o.nom, categorie: o.categorie, valeur_cts: o.valeur_cts, quantite: o.quantite,
      date_achat: o.date_achat ? isoJour(o.date_achat) : null, numero_serie: o.numero_serie, description: o.description, cree_le: o.cree_le, modifie_le: o.modifie_le,
      valeur_estimee_cts: valeurEstimee(o) });
    const FICHIER_COLS = 'f.id, f.objet_id, f.type, f.mime, f.nom_fichier, f.taille, f.ordre, f.cree_le';

    /* ----- Synchronisation (mode hors ligne) : tout l'inventaire du compte, sans le contenu des fichiers ----- */
    r.get('/api/synchro', async (req, ctx) => {
      const id = moi(ctx);
      const [logements, pieces, objets, fichiers, exports, pref] = await Promise.all([
        base.lignes(`select l.*, greatest(l.modifie_le, (select max(p.modifie_le) from pieces p where p.logement_id = l.id),
            (select max(o.modifie_le) from objets o join pieces p on p.id = o.piece_id where p.logement_id = l.id)) as derniere_maj
          from logements l where l.compte_id = $1 order by l.cree_le`, [id]),
        base.lignes('select p.id, p.logement_id, p.nom, p.ordre, p.cree_le, p.modifie_le from pieces p join logements l on l.id = p.logement_id where l.compte_id = $1 order by p.ordre, p.cree_le', [id]),
        base.lignes('select o.* from objets o join pieces p on p.id = o.piece_id join logements l on l.id = p.logement_id where l.compte_id = $1 order by o.cree_le', [id]),
        base.lignes(`select ${FICHIER_COLS} from fichiers f join objets o on o.id = f.objet_id join pieces p on p.id = o.piece_id join logements l on l.id = p.logement_id
          where l.compte_id = $1 order by f.type, f.ordre, f.cree_le`, [id]),
        base.lignes('select e.id, e.logement_id, e.type, e.empreinte, e.nb_objets, e.total_cts, e.cree_le from exports e join logements l on l.id = e.logement_id where l.compte_id = $1 order by e.cree_le desc limit 200', [id]),
        base.une('select relance_email from preferences where compte_id = $1', [id])
      ]);
      return {
        logements: logements.map(l => Object.assign(logementPublic(l), { derniere_maj: l.derniere_maj })),
        pieces, objets: objets.map(objetPublic), fichiers, exports: exports.map(e => Object.assign(e, { total_cts: Number(e.total_cts) })),
        preferences: { relance_email: pref ? pref.relance_email : true },
        categories: CATEGORIES, statuts: STATUTS,
        chiffrement: !!cleChiffrement(), stockage: s3Pret() ? 's3' : 'base', relance_mois: env.get('RELANCE_MOIS'),
        relance_email_possible: !!(env.get('BREVO_CLE') && env.get('EMAIL_EXPEDITEUR')), fichier_mo: env.get('FICHIER_MO'), maintenant: new Date()
      };
    });

    /* ----- Logements ----- */
    r.get('/api/logements', async (req, ctx) => {
      const ls = await base.lignes(`select l.*, count(o.id)::int as nb_objets, coalesce(sum(o.valeur_cts::bigint * o.quantite), 0)::bigint as total_cts
        from logements l left join pieces p on p.logement_id = l.id left join objets o on o.piece_id = p.id
        where l.compte_id = $1 group by l.id order by l.cree_le`, [moi(ctx)]);
      return { logements: ls.map(l => Object.assign(logementPublic(l), { nb_objets: l.nb_objets, total_cts: Number(l.total_cts) })) };
    });

    r.post('/api/logements', async (req, ctx) => {
      const c = ctx.corps || {};
      const id = idFourni(c.id);
      const existant = await dejaLa('logements', id, ctx, logementDe);
      if (existant) return { logement: logementPublic(existant) };
      const nom = texte(c.nom, 80, 'Le nom', true);
      await offre.limite(ctx, 'logements', (await base.une('select count(*)::int as n from logements where compte_id = $1', [moi(ctx)])).n);
      const pieces = (Array.isArray(c.pieces) ? c.pieces : []).slice(0, 30).map(p => (typeof p === 'string' ? { nom: p } : p || {}));
      const valeurs = [id, moi(ctx), nom, chiffrerTexte(texte(c.adresse, 600, 'L’adresse')), choix(c.statut, Object.keys(STATUTS), 'Le statut', 'locataire'),
        texte(c.assureur, 120, 'L’assureur'), chiffrerTexte(texte(c.numero_contrat, 60, 'Le numéro de contrat'))];
      const nomsPieces = pieces.map(p => ({ id: idFourni(p.id), nom: texte(p.nom, 60, 'Le nom de la pièce') })).filter(p => p.nom);
      const l = await base.transaction(async t => {
        const l = (await t.query(`insert into logements (id, compte_id, nom, adresse, statut, assureur, numero_contrat)
          values (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4, $5, $6, $7) returning *`, valeurs)).rows[0];
        let i = 0;
        for (const p of nomsPieces) await t.query('insert into pieces (id, logement_id, nom, ordre) values (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4)', [p.id, l.id, p.nom, i++]);
        return l;
      });
      await journal(ctx, 'logement_cree', l.id);
      return { logement: logementPublic(l) };
    });

    r.get('/api/logements/:id', async (req, ctx) => {
      const l = await logementDe(ctx, ctx.params.id);
      const pieces = await base.lignes('select id, nom, ordre from pieces where logement_id = $1 order by ordre, cree_le', [l.id]);
      const objets = await base.lignes('select o.* from objets o join pieces p on p.id = o.piece_id where p.logement_id = $1', [l.id]);
      const tot = liste => liste.reduce((a, o) => ({ neuf_cts: a.neuf_cts + (o.valeur_cts || 0) * o.quantite, estime_cts: a.estime_cts + valeurEstimee(o), objets: a.objets + 1 }), { neuf_cts: 0, estime_cts: 0, objets: 0 });
      return { logement: logementPublic(l), total: tot(objets),
        pieces: pieces.map(p => Object.assign(p, { total: tot(objets.filter(o => o.piece_id === p.id)) })) };
    });

    r.put('/api/logements/:id', async (req, ctx) => {
      const l = await logementDe(ctx, ctx.params.id);
      const c = ctx.corps || {};
      const maj = await base.une(`update logements set nom = $2, adresse = $3, statut = $4, assureur = $5, numero_contrat = $6 where id = $1 returning *`, [l.id,
        c.nom !== undefined ? texte(c.nom, 80, 'Le nom', true) : l.nom,
        c.adresse !== undefined ? chiffrerTexte(texte(c.adresse, 600, 'L’adresse')) : l.adresse,
        c.statut !== undefined ? choix(c.statut, Object.keys(STATUTS), 'Le statut', 'locataire') : l.statut,
        c.assureur !== undefined ? texte(c.assureur, 120, 'L’assureur') : l.assureur,
        c.numero_contrat !== undefined ? chiffrerTexte(texte(c.numero_contrat, 60, 'Le numéro de contrat')) : l.numero_contrat]);
      return { logement: logementPublic(maj) };
    });

    r.delete('/api/logements/:id', async (req, ctx) => {
      const l = await logementDe(ctx, ctx.params.id);
      await base.requete('delete from logements where id = $1', [l.id]);
      await journal(ctx, 'logement_supprime', l.id, { nom: l.nom });
      return { ok: true };
    });

    /* ----- Pièces ----- */
    r.get('/api/pieces', async (req, ctx) => {
      const l = await logementDe(ctx, ctx.query.logement);
      const pieces = await base.lignes(`select p.id, p.logement_id, p.nom, p.ordre, count(o.id)::int as nb_objets, coalesce(sum(o.valeur_cts::bigint * o.quantite), 0)::bigint as total_cts
        from pieces p left join objets o on o.piece_id = p.id where p.logement_id = $1 group by p.id order by p.ordre, p.cree_le`, [l.id]);
      return { pieces: pieces.map(p => Object.assign(p, { total_cts: Number(p.total_cts) })) };
    });

    r.post('/api/pieces', async (req, ctx) => {
      const c = ctx.corps || {};
      const id = idFourni(c.id);
      const existant = await dejaLa('pieces', id, ctx, pieceDe);
      if (existant) return { piece: existant };
      const l = await logementDe(ctx, c.logement_id);
      const nom = texte(c.nom, 60, 'Le nom de la pièce', true);
      const ordre = c.ordre != null && c.ordre !== '' ? entier(c.ordre, 0, 10000, 'L’ordre', 0)
        : (await base.une('select coalesce(max(ordre) + 1, 0)::int as n from pieces where logement_id = $1', [l.id])).n;
      const piece = await base.une('insert into pieces (id, logement_id, nom, ordre) values (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4) returning id, logement_id, nom, ordre, cree_le, modifie_le',
        [id, l.id, nom, ordre]);
      return { piece };
    });

    r.put('/api/pieces/:id', async (req, ctx) => {
      const p = await pieceDe(ctx, ctx.params.id);
      const c = ctx.corps || {};
      const piece = await base.une('update pieces set nom = $2, ordre = $3 where id = $1 returning id, logement_id, nom, ordre, cree_le, modifie_le',
        [p.id, c.nom !== undefined ? texte(c.nom, 60, 'Le nom de la pièce', true) : p.nom, c.ordre !== undefined ? entier(c.ordre, 0, 10000, 'L’ordre', p.ordre) : p.ordre]);
      return { piece };
    });

    r.delete('/api/pieces/:id', async (req, ctx) => {
      const p = await pieceDe(ctx, ctx.params.id);
      const n = await base.une('select count(*)::int as n from objets where piece_id = $1', [p.id]);
      await base.requete('delete from pieces where id = $1', [p.id]);
      await journal(ctx, 'piece_supprimee', p.id, { nom: p.nom, objets: n.n });
      return { ok: true };
    });

    /* ----- Objets ----- */
    const champsObjet = (c, avant) => {
      const a = avant || {};
      const pris = k => (c[k] !== undefined ? c[k] : a[k]);
      const valeur = pris('valeur_cts');
      return {
        nom: texte(pris('nom'), 120, 'Le nom', true),
        categorie: choix(pris('categorie'), CATEGORIES.map(x => x.id), 'La catégorie', 'autre'),
        valeur_cts: valeur === '' || valeur == null ? null : entier(Math.round(Number(valeur)), 0, 1e9, 'La valeur', null),
        quantite: entier(pris('quantite'), 1, 999, 'La quantité', 1),
        date_achat: date(pris('date_achat'), 'La date d’achat'),
        numero_serie: texte(pris('numero_serie'), 80, 'Le numéro de série'),
        description: texte(pris('description'), 500, 'La description')
      };
    };
    const nbObjets = async ctx => (await base.une('select count(*)::int as n from objets o join pieces p on p.id = o.piece_id join logements l on l.id = p.logement_id where l.compte_id = $1', [moi(ctx)])).n;

    r.get('/api/objets', async (req, ctx) => {
      const p = await pieceDe(ctx, ctx.query.piece);
      const objets = await base.lignes(`select o.*, (select f.id from fichiers f where f.objet_id = o.id and f.type = 'photo' order by f.ordre, f.cree_le limit 1) as photo_id
        from objets o where o.piece_id = $1 order by o.cree_le`, [p.id]);
      return { piece: { id: p.id, nom: p.nom, logement_id: p.logement_id }, objets: objets.map(o => Object.assign(objetPublic(o), { photo_id: o.photo_id })) };
    });

    r.post('/api/objets', async (req, ctx) => {
      const c = ctx.corps || {};
      const id = idFourni(c.id);
      const existant = await dejaLa('objets', id, ctx, objetDe);
      if (existant) return { objet: objetPublic(existant) };
      const p = await pieceDe(ctx, c.piece_id);
      const d = champsObjet(c);
      await offre.limite(ctx, 'objets', await nbObjets(ctx));
      const o = await base.une(`insert into objets (id, piece_id, nom, categorie, valeur_cts, quantite, date_achat, numero_serie, description)
        values (coalesce($1::uuid, gen_random_uuid()), $2, $3, $4, $5, $6, $7, $8, $9) returning *`, [id, p.id, d.nom, d.categorie, d.valeur_cts, d.quantite, d.date_achat, d.numero_serie, d.description]);
      return { objet: objetPublic(o) };
    });

    r.get('/api/objets/:id', async (req, ctx) => {
      const o = await objetDe(ctx, ctx.params.id);
      const fichiers = await base.lignes(`select ${FICHIER_COLS} from fichiers f where f.objet_id = $1 order by f.type, f.ordre, f.cree_le`, [o.id]);
      return { objet: objetPublic(o), fichiers };
    });

    r.put('/api/objets/:id', async (req, ctx) => {
      const o = await objetDe(ctx, ctx.params.id);
      const c = ctx.corps || {};
      const d = champsObjet(c, o);
      let pieceId = o.piece_id;
      if (c.piece_id && c.piece_id !== o.piece_id) pieceId = (await pieceDe(ctx, c.piece_id)).id;
      const maj = await base.une(`update objets set piece_id = $2, nom = $3, categorie = $4, valeur_cts = $5, quantite = $6, date_achat = $7, numero_serie = $8, description = $9
        where id = $1 returning *`, [o.id, pieceId, d.nom, d.categorie, d.valeur_cts, d.quantite, d.date_achat, d.numero_serie, d.description]);
      return { objet: objetPublic(maj) };
    });

    r.delete('/api/objets/:id', async (req, ctx) => {
      const o = await objetDe(ctx, ctx.params.id);
      await base.requete('delete from objets where id = $1', [o.id]);
      await journal(ctx, 'objet_supprime', o.id, { nom: o.nom });
      return { ok: true };
    });

    /* ----- Fichiers : photo (réduite dans le navigateur, avec sa miniature) ou facture (Premium) ----- */
    const PHOTO_MO = 8;
    r.post('/api/objets/:id/fichiers', { limite: Math.ceil(Math.max(env.get('FICHIER_MO'), PHOTO_MO + 1) * 1048576 * 1.4) + 65536 }, async (req, ctx) => {
      const c = ctx.corps || {};
      const id = idFourni(c.id);
      if (id && await base.une('select id from fichiers where id = $1', [id])) {
        let f;
        try { f = await fichierDe(ctx, id); } catch (e) { throw erreur(409, 'Cet identifiant est déjà utilisé.'); }
        return { fichier: { id: f.id, objet_id: f.objet_id, type: f.type, mime: f.mime, nom_fichier: f.nom_fichier, taille: f.taille, ordre: f.ordre, cree_le: f.cree_le } };
      }
      const o = await objetDe(ctx, ctx.params.id);
      const type = choix(c.type, ['photo', 'facture'], 'Le type', 'photo');
      if (type === 'facture') await offre.exiger(ctx, 'premium');
      const lire = b => Buffer.from(String(b || '').replace(/^data:[^,]*,/, ''), 'base64');
      const contenu = lire(c.contenu);
      if (!contenu.length) throw erreur(400, 'Fichier vide.');
      const mime = mimeDe(contenu);
      if (!mime) throw erreur(400, 'Format refusé : JPEG, PNG ou PDF seulement.');
      if (type === 'photo' && mime === 'application/pdf') throw erreur(400, 'Une photo doit être une image (JPEG ou PNG).');
      const max = type === 'photo' ? PHOTO_MO : env.get('FICHIER_MO');
      if (contenu.length > max * 1048576) throw erreur(413, `Fichier trop lourd : ${max} Mo au plus.`);
      let miniature = type === 'photo' && c.miniature ? lire(c.miniature) : null;
      if (miniature && (!miniature.length || mimeDe(miniature) !== 'image/jpeg' || miniature.length > 1048576)) miniature = null;
      const nb = await base.une('select count(*)::int as n, coalesce(max(ordre) + 1, 0)::int as suivant from fichiers where objet_id = $1 and type = $2', [o.id, type]);
      if (type === 'photo') await offre.limite(ctx, 'photos', nb.n);
      else if (nb.n >= 20) throw erreur(400, '20 factures au plus par objet.');
      const fid = id || crypto.randomUUID();
      let chemin = null, cheminMini = null;
      if (s3Pret()) {
        chemin = `invento/${moi(ctx)}/${fid}`;
        await s3('PUT', chemin, chiffrerOctets(contenu));
        if (miniature) { cheminMini = chemin + '-mini'; await s3('PUT', cheminMini, chiffrerOctets(miniature)); }
      }
      const f = await base.une(`insert into fichiers (id, objet_id, type, chemin, chemin_miniature, taille, mime, nom_fichier, ordre, contenu, miniature)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id, objet_id, type, mime, nom_fichier, taille, ordre, cree_le`,
        [fid, o.id, type, chemin, cheminMini, contenu.length, mime, texte(c.nom_fichier, 160, 'Le nom du fichier'), nb.suivant,
          chemin ? null : chiffrerOctets(contenu), chemin || !miniature ? null : chiffrerOctets(miniature)]);
      await base.requete('update objets set modifie_le = now() where id = $1', [o.id]);
      await journal(ctx, type === 'photo' ? 'photo_ajoutee' : 'facture_ajoutee', f.id, { taille: contenu.length });
      return { fichier: f };
    });

    r.get('/api/fichiers/:id', async (req, ctx) => {
      const f = await fichierDe(ctx, ctx.params.id);
      const mini = ctx.query.miniature === '1' && f.type === 'photo';
      const donnees = await contenuDe(f, mini);
      const type = mimeDe(donnees) || f.mime;
      const nom = (f.nom_fichier || (f.type === 'photo' ? 'photo' : 'facture') + extension(type)).replace(/[^\w.\- ]+/g, '_');
      ctx.res.writeHead(200, { 'Content-Type': type, 'Content-Length': donnees.length, 'Cache-Control': 'private, no-store',
        'Content-Disposition': `${ctx.query.telecharger === '1' ? 'attachment' : 'inline'}; filename="${nom}"` });
      ctx.res.end(donnees);
    });

    r.delete('/api/fichiers/:id', async (req, ctx) => {
      const f = await fichierDe(ctx, ctx.params.id);
      await base.requete('delete from fichiers where id = $1', [f.id]);
      await base.requete('update objets set modifie_le = now() where id = $1', [f.objet_id]);
      await journal(ctx, f.type === 'photo' ? 'photo_supprimee' : 'facture_supprimee', f.id);
      return { ok: true };
    });

    /* ----- PDF d'inventaire horodaté et export ZIP ----- */
    const inventaire = async (ctx, l, avecFactures) => {
      const pieces = await base.lignes('select id, nom from pieces where logement_id = $1 order by ordre, cree_le', [l.id]);
      const objets = await base.lignes('select o.* from objets o join pieces p on p.id = o.piece_id where p.logement_id = $1 order by o.cree_le', [l.id]);
      const fichiers = await base.lignes(`select f.id, f.objet_id, f.type, f.chemin, f.chemin_miniature, f.mime, f.nom_fichier, f.ordre from fichiers f
        join objets o on o.id = f.objet_id join pieces p on p.id = o.piece_id
        where p.logement_id = $1 ${avecFactures ? '' : "and f.type = 'photo'"} order by f.type, f.ordre, f.cree_le`, [l.id]);
      const nbFactures = await base.lignes(`select f.objet_id, count(*)::int as n from fichiers f join objets o on o.id = f.objet_id join pieces p on p.id = o.piece_id
        where p.logement_id = $1 and f.type = 'facture' group by f.objet_id`, [l.id]);
      const compte = await base.une('select email, nom from utilisateurs where id = $1', [moi(ctx)]);
      return { logement: logementPublic(l), pieces, objets, fichiers, compte, mention: await reglageTexte('mention_pdf'),
        factures: Object.fromEntries(nbFactures.map(x => [x.objet_id, x.n])), exportId: crypto.randomUUID() };
    };
    const enregistrerExport = async (ctx, l, type, empreinte, inv) => {
      const total = inv.objets.reduce((a, o) => a + (o.valeur_cts || 0) * o.quantite, 0);
      await base.requete('insert into exports (id, logement_id, type, empreinte, nb_objets, total_cts) values ($1, $2, $3, $4, $5, $6)', [inv.exportId, l.id, type, empreinte, inv.objets.length, total]);
      await journal(ctx, type === 'pdf' ? 'inventaire_pdf' : 'inventaire_zip', l.id, { empreinte, objets: inv.objets.length });
    };
    const nomExport = (l, ext) => `inventaire-${String(l.nom).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'logement'}-${new Date().toISOString().slice(0, 10)}.${ext}`;

    r.get('/api/logements/:id/inventaire.pdf', async (req, ctx) => {
      const l = await logementDe(ctx, ctx.params.id);
      const inv = await inventaire(ctx, l, false);
      inv.photos = ctx.query.photos !== '0';
      const pdf = await creerPdf(inv);
      const empreinte = crypto.createHash('sha256').update(pdf).digest('hex');
      await enregistrerExport(ctx, l, 'pdf', empreinte, inv);
      ctx.res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': pdf.length, 'Cache-Control': 'private, no-store',
        'Content-Disposition': `${ctx.query.telecharger === '0' ? 'inline' : 'attachment'}; filename="${nomExport(l, 'pdf')}"`, 'X-Empreinte': empreinte });
      ctx.res.end(pdf);
    });

    r.get('/api/logements/:id/export.zip', { palier: 'premium' }, async (req, ctx) => {
      const l = await logementDe(ctx, ctx.params.id);
      const inv = await inventaire(ctx, l, true);
      inv.photos = true;
      const pdf = await creerPdf(inv);
      // Les fichiers sont lus avant d'écrire la réponse : une panne du stockage donne une erreur claire, pas un ZIP coupé
      const objetDeId = Object.fromEntries(inv.objets.map(o => [o.id, o]));
      const pieceDeId = Object.fromEntries(inv.pieces.map(p => [p.id, p]));
      const propre = s => String(s || '').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '-').trim().slice(0, 60) || 'sans-nom';
      const vus = new Set(), entrees = [];
      for (const f of inv.fichiers) {
        const o = objetDeId[f.objet_id] || {}, p = pieceDeId[o.piece_id] || {};
        const racine = `${f.type === 'photo' ? 'photos' : 'factures'}/${propre(p.nom)}/${propre(o.nom)}${f.type === 'photo' ? '' : ' - ' + propre((f.nom_fichier || 'facture').replace(/\.[a-z0-9]+$/i, ''))}`;
        let nom = racine + extension(f.mime), i = 2;
        while (vus.has(nom)) nom = `${racine} (${i++})${extension(f.mime)}`;
        vus.add(nom);
        entrees.push({ nom, f });
      }
      const contenus = [];
      for (const e of entrees) contenus.push({ nom: e.nom, donnees: await contenuDe(e.f, false) });
      const hash = crypto.createHash('sha256');
      ctx.res.writeHead(200, { 'Content-Type': 'application/zip', 'Cache-Control': 'private, no-store', 'Content-Disposition': `attachment; filename="${nomExport(l, 'zip')}"` });
      const zip = new Zip(b => { hash.update(b); ctx.res.write(b); });
      zip.ajouter('inventaire.pdf', pdf);
      for (const c of contenus) zip.ajouter(c.nom, c.donnees);
      zip.finir();
      await enregistrerExport(ctx, l, 'zip', hash.digest('hex'), inv);
      ctx.res.end();
    });

    r.get('/api/logements/:id/exports', async (req, ctx) => {
      const l = await logementDe(ctx, ctx.params.id);
      const ex = await base.lignes('select id, type, empreinte, nb_objets, total_cts, cree_le from exports where logement_id = $1 order by cree_le desc limit 100', [l.id]);
      return { exports: ex.map(e => Object.assign(e, { total_cts: Number(e.total_cts) })) };
    });

    /* ----- Préférences et relance annuelle ----- */
    r.get('/api/preferences', async (req, ctx) => {
      const p = await base.une('select relance_email from preferences where compte_id = $1', [moi(ctx)]);
      return { preferences: { relance_email: p ? p.relance_email : true }, relance_email_possible: !!(env.get('BREVO_CLE') && env.get('EMAIL_EXPEDITEUR')) };
    });
    r.put('/api/preferences', async (req, ctx) => {
      const v = (ctx.corps || {}).relance_email;
      if (typeof v !== 'boolean') throw erreur(400, 'relance_email : vrai ou faux attendu.');
      const p = await base.une(`insert into preferences (compte_id, relance_email) values ($1, $2) on conflict (compte_id) do update set relance_email = excluded.relance_email returning relance_email`, [moi(ctx), v]);
      return { preferences: p };
    });

    /** Arrêt de la relance par e-mail en un clic, depuis le lien de l'e-mail — PUBLIQUE : le jeton aléatoire du compte (preferences.jeton_arret, 192 bits) est la clé. */
    r.post('/api/relance/arret', { role: 'public', limite: 4096 }, async (req, ctx) => {
      const j = String((ctx.corps || {}).jeton || '');
      if (!/^[a-f0-9]{48}$/.test(j)) throw erreur(404, 'Lien invalide.');
      const p = await base.une('update preferences set relance_email = false where jeton_arret = $1 returning compte_id', [j]);
      if (!p) throw erreur(404, 'Lien invalide.');
      await journal(Object.assign({}, ctx, { utilisateur: { id: p.compte_id, email: 'lien de désinscription' } }), 'relance_email_arretee', p.compte_id);
      return { ok: true };
    });
  },

  async demarrage({ env }) {
    if (!cleChiffrement()) console.warn('[invento] ⚠ CHIFFREMENT_CLE absente : adresses, numéros de contrat, photos et factures sont gardés EN CLAIR. Voir README › Chiffrement.');
    else console.log('[invento] chiffrement actif (AES-256-GCM) : adresses, contrats, photos et factures.');
    console.log(`[invento] photos et factures : ${s3Pret() ? 'stockage S3 « ' + env.get('S3_SEAU') + ' »' : 'dans PostgreSQL (S3 non configuré)'}`);
    const lancer = () => tacheQuotidienne().catch(e => console.error('[invento] tâche quotidienne : ' + e.message));
    setTimeout(lancer, 15000).unref();
    setInterval(lancer, 3600 * 1000).unref();   // toutes les heures ; ne travaille qu'une fois par jour, à partir de 10 h (Paris)
  },

  // Pour les tests (sans serveur)
  valeurEstimee, CATEGORIES,
  tacheQuotidienne: forcer => tacheQuotidienne(forcer),
  signatureS3: (...a) => signatureS3(...a),
  creerPdf: inv => creerPdf(inv),
  Zip: ecrire => new Zip(ecrire),
  chiffrerTexte: s => chiffrerTexte(s), dechiffrerTexte: s => dechiffrerTexte(s)
};

let outils = null;   // { base, journal, env, erreur, offre } reçus du socle par routes()
const env_ = k => require('../noyau/env').get(k);
const isoJour = d => (d instanceof Date ? new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : String(d).slice(0, 10));

async function reglageTexte(cle) {
  const decl = module.exports.reglages.find(x => x.cle === cle);
  const r = await outils.base.une('select valeur from reglages where cle = $1', [cle]).catch(() => null);
  const v = r && r.valeur != null ? (typeof r.valeur === 'string' ? r.valeur : JSON.stringify(r.valeur)).replace(/^"|"$/g, '') : '';
  return v || (decl ? decl.defaut : '');
}

/* ======================= Chiffrement (AES-256-GCM, clé CHIFFREMENT_CLE) ======================= */

let cleCache = { brut: null, cle: null };
function cleChiffrement() {
  const brut = env_('CHIFFREMENT_CLE') || '';
  if (brut === cleCache.brut) return cleCache.cle;
  let cle = null;
  if (brut) {
    cle = Buffer.from(brut, 'base64');
    if (cle.length !== 32) throw new Error('CHIFFREMENT_CLE doit faire 32 octets en base64 (44 caractères)');
  }
  cleCache = { brut, cle };
  return cle;
}
const MAGIE = Buffer.from('INV1');
function chiffrerOctets(donnees) {
  const cle = cleChiffrement();
  if (!cle) return donnees;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', cle, iv);
  const ct = Buffer.concat([c.update(donnees), c.final()]);
  return Buffer.concat([MAGIE, iv, c.getAuthTag(), ct]);
}
function dechiffrerOctets(donnees) {
  if (!donnees || donnees.length < 32 || !donnees.subarray(0, 4).equals(MAGIE)) return donnees;
  const cle = cleChiffrement();
  if (!cle) throw new Error('fichier chiffré mais CHIFFREMENT_CLE absente');
  const d = crypto.createDecipheriv('aes-256-gcm', cle, donnees.subarray(4, 16));
  d.setAuthTag(donnees.subarray(16, 32));
  return Buffer.concat([d.update(donnees.subarray(32)), d.final()]);
}
function chiffrerTexte(s) {
  if (s == null || s === '') return null;
  return cleChiffrement() ? 'v1:' + chiffrerOctets(Buffer.from(String(s), 'utf8')).subarray(4).toString('base64') : String(s);
}
function dechiffrerTexte(s) {
  if (s == null) return null;
  if (!String(s).startsWith('v1:')) return s;
  try { return dechiffrerOctets(Buffer.concat([MAGIE, Buffer.from(String(s).slice(3), 'base64')])).toString('utf8'); }
  catch (e) { return '🔒 (illisible : clé de chiffrement absente ou changée)'; }
}

/* ======================= Fichiers : formats, stockage S3 (SigV4) ou base ======================= */

function mimeDe(b) {
  if (!b || b.length < 8) return null;
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))) return 'image/png';
  if (b.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  return null;
}
const extension = mime => ({ 'image/jpeg': '.jpg', 'image/png': '.png', 'application/pdf': '.pdf' }[mime] || '');

const s3Pret = () => !!(env_('S3_POINT') && env_('S3_SEAU') && env_('S3_CLE_ACCES') && env_('S3_CLE_SECRETE'));
const sha256 = d => crypto.createHash('sha256').update(d).digest('hex');
const hmac = (k, d) => crypto.createHmac('sha256', k).update(d).digest();

/** Signature AWS SigV4 d'une requête S3 ; renvoie l'en-tête Authorization. entetes doit contenir x-amz-date et x-amz-content-sha256. */
function signatureS3({ methode, hote, chemin, requete = '', entetes, region, acces, secret }) {
  const valeurs = Object.fromEntries(Object.entries(entetes).map(([k, v]) => [k.toLowerCase(), String(v).trim()]));
  valeurs.host = hote;
  const noms = Object.keys(valeurs).sort();
  const signes = noms.join(';');
  const date = valeurs['x-amz-date'];
  const canonique = [methode, chemin, requete, noms.map(n => `${n}:${valeurs[n]}\n`).join(''), signes, valeurs['x-amz-content-sha256']].join('\n');
  const jour = date.slice(0, 8);
  const portee = `${jour}/${region}/s3/aws4_request`;
  const aSigner = ['AWS4-HMAC-SHA256', date, portee, sha256(canonique)].join('\n');
  const cle = hmac(hmac(hmac(hmac('AWS4' + secret, jour), region), 's3'), 'aws4_request');
  return `AWS4-HMAC-SHA256 Credential=${acces}/${portee},SignedHeaders=${signes},Signature=${crypto.createHmac('sha256', cle).update(aSigner).digest('hex')}`;
}

/** Requête S3 (style chemin : https://point/seau/cle), compatible Scaleway, OVHcloud, MinIO, AWS. */
async function s3(methode, cle, corps) {
  const point = new URL(env_('S3_POINT'));
  const chemin = `${point.pathname.replace(/\/+$/, '')}/${encodeURIComponent(env_('S3_SEAU'))}/${cle.split('/').map(encodeURIComponent).join('/')}`;
  const entetes = { 'x-amz-content-sha256': sha256(corps || ''), 'x-amz-date': new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '') };
  if (corps) entetes['content-type'] = 'application/octet-stream';
  entetes.authorization = signatureS3({ methode, hote: point.host, chemin, entetes, region: env_('S3_REGION'), acces: env_('S3_CLE_ACCES'), secret: env_('S3_CLE_SECRETE') });
  let res;
  try { res = await fetch(point.origin + chemin, { method: methode, headers: entetes, body: corps || undefined, signal: AbortSignal.timeout(60000) }); }
  catch (e) { console.error(`[invento] S3 ${methode} : ${e.message}`); throw erreurStockage(); }
  if (methode === 'DELETE' && (res.ok || res.status === 404)) return null;
  if (!res.ok) { const t = await res.text().catch(() => ''); console.error(`[invento] S3 ${methode} ${res.status} ${t.slice(0, 300)}`); throw erreurStockage(); }
  return methode === 'GET' ? Buffer.from(await res.arrayBuffer()) : null;
}
function erreurStockage() { const e = new Error('Le stockage des fichiers ne répond pas, réessaie dans un instant.'); e.statut = 502; return e; }

/** Contenu déchiffré d'un fichier (ou de sa miniature), depuis S3 ou la base. */
async function contenuDe(f, miniature) {
  let brut = null;
  if (miniature && f.chemin_miniature) brut = await s3('GET', f.chemin_miniature);
  if (!brut && f.chemin) brut = await s3('GET', f.chemin);
  if (!brut && !f.chemin) {
    const l = await outils.base.une('select contenu, miniature from fichiers where id = $1', [f.id]);
    brut = l && (miniature && l.miniature ? l.miniature : l.contenu);
  }
  if (!brut) { const e = new Error('Fichier introuvable.'); e.statut = 404; throw e; }
  return dechiffrerOctets(brut);
}

/* ======================= PDF (A4, Helvetica, miniatures JPEG), sans dépendance ======================= */

const LARGEURS = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556,
  1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556,
  333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const WIN = { '€': 0x80, '‚': 0x82, '„': 0x84, '…': 0x85, '‘': 0x91, '’': 0x92, '“': 0x93, '”': 0x94, '•': 0x95, '–': 0x96, '—': 0x97, 'œ': 0x9C, 'Œ': 0x8C, 'Ÿ': 0x9F, ' ': 0x20, ' ': 0x20 };
/** Texte → octets WinAnsi (Latin-1 + €, guillemets, tirets) ; le reste devient « ? ». */
function winAnsi(s) {
  const out = [];
  for (const ch of String(s)) {
    if (WIN[ch] !== undefined) out.push(WIN[ch]);
    else { const c = ch.codePointAt(0); out.push((c >= 32 && c <= 126) || (c >= 160 && c <= 255) ? c : 63); }
  }
  return Buffer.from(out);
}
function largeur(s, taille, gras) {
  let l = 0;
  for (const b of winAnsi(s)) {
    let c = b >= 32 && b <= 126 ? b : b >= 0xC0 ? String.fromCharCode(b).normalize('NFD').charCodeAt(0) : b === 0x80 ? 0x24 : 0x61;
    if (c < 32 || c > 126) c = 0x61;
    l += LARGEURS[c - 32];
  }
  return l * taille / 1000 * (gras ? 1.06 : 1);
}
function couper(s, max, taille, gras) {
  const lignes = [];
  for (const para of String(s || '').split(/\n/)) {
    let ligne = '';
    for (const mot of para.split(/\s+/).filter(Boolean)) {
      const essai = ligne ? ligne + ' ' + mot : mot;
      if (largeur(essai, taille, gras) <= max) { ligne = essai; continue; }
      if (ligne) lignes.push(ligne);
      ligne = mot;
      while (largeur(ligne, taille, gras) > max && ligne.length > 1) {
        let i = ligne.length - 1;
        while (i > 1 && largeur(ligne.slice(0, i), taille, gras) > max) i--;
        lignes.push(ligne.slice(0, i)); ligne = ligne.slice(i);
      }
    }
    lignes.push(ligne);
  }
  return lignes;
}
const chainePdf = s => '(' + [...winAnsi(s)].map(b => (b === 0x28 || b === 0x29 || b === 0x5C ? '\\' + String.fromCharCode(b) : b < 32 || b > 126 ? '\\' + b.toString(8).padStart(3, '0') : String.fromCharCode(b))).join('') + ')';
const eurosPdf = cts => (cts / 100).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/[  ]/g, ' ') + ' €';
const datePdf = d => { if (!d) return ''; const [a, m, j] = isoJour(d).split('-'); return `${j}/${m}/${a}`; };
const heureParis = d => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'long', timeStyle: 'short' }).format(d).replace(/[  ]/g, ' ');

/** Dimensions et composantes d'un JPEG (marqueur SOF). */
function infosJpeg(b) {
  let i = 2;
  while (i < b.length - 9) {
    if (b[i] !== 0xFF) { i++; continue; }
    const m = b[i + 1];
    if (m === 0xFF) { i++; continue; }
    if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    if ([0xC0, 0xC1, 0xC2].includes(m)) return { hauteur: b.readUInt16BE(i + 5), largeur: b.readUInt16BE(i + 7), composantes: b[i + 9] };
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

/** Inventaire → PDF (Buffer). inv = { logement, pieces, objets, fichiers, factures, compte, mention, exportId, photos }. */
async function creerPdf(inv) {
  const L = 595.28, H = 841.89, M = 40, maintenant = new Date();
  const C = { primaire: '0.055 0.282 0.337', doux: '0.353 0.427 0.447', texte: '0.059 0.114 0.129', teinte: '0.937 0.976 0.988', trait: '0.824 0.882 0.902', blanc: '1 1 1', clair: '0.85 0.93 0.95' };
  const ref = inv.exportId.slice(0, 8).toUpperCase();
  const pages = [];
  const images = [];
  let ops = null, y = 0;
  const nouvellePage = () => { ops = []; pages.push(ops); y = H - M; };
  const texte = (x, yy, s, taille = 10, gras = false, couleur = C.texte) => ops.push(`BT /${gras ? 'F2' : 'F1'} ${taille} Tf ${couleur} rg ${x.toFixed(2)} ${yy.toFixed(2)} Td ${chainePdf(s)} Tj ET`);
  const droite = (xd, yy, s, taille = 10, gras = false, couleur = C.texte) => texte(xd - largeur(s, taille, gras), yy, s, taille, gras, couleur);
  const rect = (x, yy, l, h, couleur) => ops.push(`${couleur} rg ${x.toFixed(2)} ${yy.toFixed(2)} ${l.toFixed(2)} ${h.toFixed(2)} re f`);
  const trait = (yy, couleur = C.trait) => ops.push(`${couleur} RG 0.6 w ${M} ${yy.toFixed(2)} m ${(L - M).toFixed(2)} ${yy.toFixed(2)} l S`);
  const place = h => { if (y - h < M + 24) { nouvellePage(); return true; } return false; };
  const totalDe = objets => objets.reduce((a, o) => ({ neuf: a.neuf + (o.valeur_cts || 0) * o.quantite, estime: a.estime + valeurEstimee(o, maintenant) }), { neuf: 0, estime: 0 });

  const l = inv.logement;
  const total = totalDe(inv.objets);
  const photoDe = {};
  for (const f of inv.fichiers) if (f.type === 'photo' && !photoDe[f.objet_id]) photoDe[f.objet_id] = f;

  // En-tête
  nouvellePage();
  rect(0, H - 118, L, 118, C.primaire);
  texte(M, H - 52, 'Inventaire du logement', 22, true, C.blanc);
  texte(M, H - 76, l.nom, 14, false, C.blanc);
  texte(M, H - 98, `Créé le ${heureParis(maintenant)} (heure de Paris) · réf. ${ref}`, 9.5, false, C.clair);
  y = H - 146;
  const infos = [
    ['Titulaire', [inv.compte && inv.compte.nom, inv.compte && inv.compte.email].filter(Boolean).join(' · ') || '—'],
    ['Adresse', l.adresse || '—'], ['Occupation', STATUTS[l.statut] || l.statut],
    ['Assureur', l.assureur || '—'], ['N° de contrat', l.numero_contrat || '—']
  ];
  for (const [k, v] of infos) {
    const lignes = couper(v, L - 2 * M - 110, 10);
    place(14 * lignes.length);
    texte(M, y, k, 9.5, true, C.doux);
    lignes.forEach((t, i) => texte(M + 110, y - i * 13, t, 10));
    y -= 13 * lignes.length + 4;
  }
  y -= 6;
  const tuiles = [['Pièces', String(inv.pieces.length)], ['Objets', String(inv.objets.reduce((a, o) => a + o.quantite, 0))], ['Valeur à neuf', eurosPdf(total.neuf)], ['Valeur estimée*', eurosPdf(total.estime)]];
  const lt = (L - 2 * M - 3 * 8) / 4;
  tuiles.forEach(([k, v], i) => { const x = M + i * (lt + 8); rect(x, y - 46, lt, 46, C.teinte); texte(x + 10, y - 17, k, 8.5, false, C.doux); texte(x + 10, y - 36, v, 13, true, C.primaire); });
  y -= 66;

  // Pièces et objets
  const COL = { photo: M, nom: M + (inv.photos ? 54 : 0), date: L - M - 196, qte: L - M - 164, neuf: L - M - 80, estime: L - M };   // bords droits
  const largeurNom = COL.date - 54 - COL.nom;
  for (const p of inv.pieces) {
    const objets = inv.objets.filter(o => o.piece_id === p.id);
    const tp = totalDe(objets);
    place(70);
    rect(M, y - 24, L - 2 * M, 24, C.primaire);
    texte(M + 10, y - 16, p.nom, 11.5, true, C.blanc);
    droite(L - M - 10, y - 16, `${objets.length} objet${objets.length > 1 ? 's' : ''} · ${eurosPdf(tp.neuf)}`, 10, true, C.blanc);
    y -= 38;
    if (!objets.length) { texte(M + 10, y, 'Aucun objet dans cette pièce.', 9.5, false, C.doux); y -= 18; continue; }
    texte(COL.nom, y, 'Objet', 8, true, C.doux); droite(COL.date, y, 'Achat', 8, true, C.doux); droite(COL.qte, y, 'Qté', 8, true, C.doux);
    droite(COL.neuf, y, 'Valeur à neuf', 8, true, C.doux); droite(COL.estime, y, 'Estimée*', 8, true, C.doux);
    y -= 8;
    for (const o of objets) {
      const nf = (inv.factures || {})[o.id];
      const sous = [(CAT[o.categorie] || CAT.autre).libelle, o.numero_serie ? 'N° série ' + o.numero_serie : '', nf ? `${nf} facture${nf > 1 ? 's' : ''}` : ''].filter(Boolean).join(' · ');
      const lignesNom = couper(o.nom, largeurNom, 10, true).slice(0, 2);
      const lignesDesc = o.description ? couper(o.description, largeurNom, 8.5).slice(0, 3) : [];
      const h = Math.max(inv.photos ? 50 : 0, 13 * lignesNom.length + 11 * (1 + lignesDesc.length) + 8);
      place(h + 6);
      trait(y);
      const haut = y - 5;
      if (inv.photos) {
        const f = photoDe[o.id];
        let img = null;
        if (f) {
          try {
            const d = await contenuDe(f, true);
            const inf = mimeDe(d) === 'image/jpeg' && infosJpeg(d);
            if (inf && [1, 3].includes(inf.composantes)) { img = { nom: 'Im' + images.length, donnees: d, infos: inf }; images.push(img); }
          } catch (e) { /* photo illisible : cadre vide */ }
        }
        if (img) {
          const ech = 44 / Math.max(img.infos.largeur, img.infos.hauteur);
          const lw = img.infos.largeur * ech, hh = img.infos.hauteur * ech;
          ops.push(`q ${lw.toFixed(2)} 0 0 ${hh.toFixed(2)} ${(COL.photo + (44 - lw) / 2).toFixed(2)} ${(haut - 44 + (44 - hh) / 2).toFixed(2)} cm /${img.nom} Do Q`);
        } else rect(COL.photo, haut - 44, 44, 44, C.teinte);
      }
      let ty = haut - 10;
      lignesNom.forEach(t => { texte(COL.nom, ty, t, 10, true); ty -= 13; });
      texte(COL.nom, ty, sous, 8.5, false, C.doux); ty -= 11;
      lignesDesc.forEach(t => { texte(COL.nom, ty, t, 8.5, false, C.doux); ty -= 11; });
      droite(COL.date, haut - 10, datePdf(o.date_achat) || '—', 9);
      droite(COL.qte, haut - 10, String(o.quantite), 9);
      droite(COL.neuf, haut - 10, o.valeur_cts == null ? '—' : eurosPdf(o.valeur_cts * o.quantite), 9.5, true);
      droite(COL.estime, haut - 10, o.valeur_cts == null ? '—' : eurosPdf(valeurEstimee(o, maintenant)), 9.5, false, C.doux);
      y -= h + 4;
    }
    y -= 10;
  }
  if (!inv.pieces.length) { texte(M, y, 'Aucune pièce dans ce logement.', 10, false, C.doux); y -= 20; }

  // Total et mentions
  place(130);
  trait(y, C.primaire);
  y -= 20;
  texte(M, y, 'Total du logement', 12, true, C.primaire);
  droite(COL.neuf, y, eurosPdf(total.neuf), 12, true, C.primaire);
  droite(COL.estime, y, eurosPdf(total.estime), 10, false, C.doux);
  y -= 26;
  const notes = [
    '* Valeur estimée : vétusté indicative par catégorie (taux annuel depuis la date d’achat, avec un plancher). Ton contrat d’assurance fixe la vraie grille de vétusté.',
    'Valeurs déclarées par le titulaire. Les photos et factures sont dans l’export ZIP et dans l’app Invento.',
    `Horodatage : document créé le ${heureParis(maintenant)} (heure de Paris), réf. ${ref}. Son empreinte SHA-256 est enregistrée par Invento au même instant : l’écran Export de l’app vérifie qu’un fichier est bien celui-ci, sans modification.`,
    inv.mention || ''
  ].filter(Boolean);
  for (const n of notes) { const ls = couper(n, L - 2 * M, 8.5); place(11 * ls.length + 4); ls.forEach(t => { texte(M, y, t, 8.5, false, C.doux); y -= 11; }); y -= 4; }

  // Pieds de page
  pages.forEach((p, i) => {
    p.push(`BT /F1 8 Tf ${C.doux} rg ${M} 22 Td ${chainePdf(`Invento · ${l.nom} · réf. ${ref} · ${datePdf(maintenant)}`)} Tj ET`);
    const s = `Page ${i + 1} / ${pages.length}`;
    p.push(`BT /F1 8 Tf ${C.doux} rg ${(L - M - largeur(s, 8)).toFixed(2)} 22 Td ${chainePdf(s)} Tj ET`);
  });

  // Assemblage
  const objs = [];
  const ajouter = contenu => { objs.push(contenu); return objs.length; };
  const catalogue = ajouter(null), arbre = ajouter(null);
  const f1 = ajouter(Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'));
  const f2 = ajouter(Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'));
  const imgObj = {};
  for (const im of images) imgObj[im.nom] = ajouter(Buffer.concat([Buffer.from(`<< /Type /XObject /Subtype /Image /Width ${im.infos.largeur} /Height ${im.infos.hauteur} /ColorSpace /${im.infos.composantes === 1 ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.donnees.length} >>\nstream\n`), im.donnees, Buffer.from('\nendstream')]));
  const xobj = images.length ? `/XObject << ${images.map(im => `/${im.nom} ${imgObj[im.nom]} 0 R`).join(' ')} >>` : '';
  const kids = [];
  for (const p of pages) {
    const flux = zlib.deflateSync(Buffer.from(p.join('\n'), 'latin1'));
    const contenu = ajouter(Buffer.concat([Buffer.from(`<< /Length ${flux.length} /Filter /FlateDecode >>\nstream\n`), flux, Buffer.from('\nendstream')]));
    kids.push(ajouter(Buffer.from(`<< /Type /Page /Parent ${arbre} 0 R /MediaBox [0 0 ${L} ${H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> ${xobj} >> /Contents ${contenu} 0 R >>`)));
  }
  const infoObj = ajouter(Buffer.from(`<< /Title ${chainePdf('Inventaire ' + l.nom)} /Producer (Invento) /CreationDate (D:${maintenant.toISOString().replace(/[-:T]/g, '').slice(0, 14)}Z) >>`, 'latin1'));
  objs[catalogue - 1] = Buffer.from(`<< /Type /Catalog /Pages ${arbre} 0 R >>`);
  objs[arbre - 1] = Buffer.from(`<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`);
  const morceaux = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  let pos = morceaux[0].length;
  const positions = [];
  objs.forEach((o, i) => { positions.push(pos); const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), o, Buffer.from('\nendobj\n')]); morceaux.push(b); pos += b.length; });
  const id = inv.exportId.replace(/-/g, '');
  morceaux.push(Buffer.from(`xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + positions.map(p => String(p).padStart(10, '0') + ' 00000 n \n').join('') +
    `trailer\n<< /Size ${objs.length + 1} /Root ${catalogue} 0 R /Info ${infoObj} 0 R /ID [<${id}> <${id}>] >>\nstartxref\n${pos}\n%%EOF\n`));
  return Buffer.concat(morceaux);
}

/* ======================= ZIP (méthode « stocké » : photos et PDF sont déjà compressés), écrit au fil de l'eau ======================= */

const TABLE_CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
const crc32 = b => { let c = -1; for (let i = 0; i < b.length; i++) c = TABLE_CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ -1) >>> 0; };
class Zip {
  constructor(ecrire) { this.ecrire = ecrire; this.pos = 0; this.central = []; }
  sortir(b) { this.ecrire(b); this.pos += b.length; }
  ajouter(nom, donnees) {
    const n = Buffer.from(nom, 'utf8'), crc = crc32(donnees), d = new Date();
    const heure = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), jour = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0, 8); h.writeUInt16LE(heure, 10); h.writeUInt16LE(jour, 12);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(donnees.length, 18); h.writeUInt32LE(donnees.length, 22); h.writeUInt16LE(n.length, 26); h.writeUInt16LE(0, 28);
    const debut = this.pos;
    this.sortir(Buffer.concat([h, n])); this.sortir(donnees);
    const c = Buffer.alloc(46);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); c.writeUInt16LE(20, 6); c.writeUInt16LE(0x0800, 8); c.writeUInt16LE(0, 10); c.writeUInt16LE(heure, 12); c.writeUInt16LE(jour, 14);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(donnees.length, 20); c.writeUInt32LE(donnees.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(debut, 42);
    this.central.push(Buffer.concat([c, n]));
  }
  finir() {
    const debut = this.pos, cd = Buffer.concat(this.central);
    this.sortir(cd);
    const f = Buffer.alloc(22);
    f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(this.central.length, 8); f.writeUInt16LE(this.central.length, 10); f.writeUInt32LE(cd.length, 12); f.writeUInt32LE(debut, 16);
    this.sortir(f);
  }
}

/* ======================= Tâche quotidienne : purge S3, relance annuelle (Brevo) ======================= */

const echapperHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
async function envoyerEmail({ a, objet, texte }) {
  const corps = { sender: { email: env_('EMAIL_EXPEDITEUR'), name: env_('EMAIL_EXPEDITEUR_NOM') }, to: [{ email: a }], subject: objet,
    textContent: texte, htmlContent: `<div>${echapperHtml(texte).replace(/\n/g, '<br>')}</div>` };
  const res = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': env_('BREVO_CLE'), 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(corps), signal: AbortSignal.timeout(30000) });
  const rep = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Brevo ${res.status} : ${rep.message || rep.code || 'refus'}`);
  return rep.messageId || '';
}

let dernierJour = '';
async function tacheQuotidienne(forcer) {
  if (!outils) return null;
  const { base, journal, env } = outils;
  const t = await base.une(`select (now() at time zone 'Europe/Paris')::date::text as jour, extract(hour from now() at time zone 'Europe/Paris')::int as heure`);
  if (!forcer && (t.jour === dernierJour || t.heure < 10)) return null;
  dernierJour = t.jour;
  const bilan = { purges: 0, relances: 0, echecs: 0 };
  // 1. Fichiers supprimés (objet, pièce, logement ou compte) : effacés du stockage S3
  if (s3Pret()) {
    for (const f of await base.lignes('select id, chemin from fichiers_a_purger order by cree_le limit 2000')) {
      try { await s3('DELETE', f.chemin); await base.requete('delete from fichiers_a_purger where id = $1', [f.id]); bilan.purges++; }
      catch (e) { bilan.echecs++; }
    }
  }
  // 2. Relance annuelle : inventaires non mis à jour depuis RELANCE_MOIS mois, une fois par période et par logement
  if (env.get('BREVO_CLE') && env.get('EMAIL_EXPEDITEUR')) {
    const mois = env.get('RELANCE_MOIS');
    const url = (env.get('APP_URL') || '').replace(/\/+$/, '');
    const dus = await base.lignes(`
      select l.id, l.nom, u.id as compte_id, u.email, x.derniere, x.nb
        from logements l join utilisateurs u on u.id = l.compte_id left join preferences pr on pr.compte_id = u.id
        cross join lateral (select greatest(l.modifie_le, max(o.modifie_le)) as derniere, count(o.id)::int as nb
                              from pieces p left join objets o on o.piece_id = p.id where p.logement_id = l.id) x
       where u.actif and coalesce(pr.relance_email, true) and x.nb > 0
         and x.derniere < now() - make_interval(months => $1) and (l.relance_le is null or l.relance_le < now() - make_interval(months => $1))
       limit 500`, [mois]);
    for (const d of dus) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) continue;
      const pref = await base.une('insert into preferences (compte_id) values ($1) on conflict (compte_id) do update set compte_id = excluded.compte_id returning jeton_arret', [d.compte_id]);
      const texte = `Bonjour,\n\nTon inventaire « ${d.nom} » (${d.nb} objet${d.nb > 1 ? 's' : ''}) n’a pas bougé depuis le ${datePdf(d.derniere)}.\n\n` +
        'Un nouvel achat, un cadeau, un déménagement ? Prends cinq minutes pour le mettre à jour : le jour d’un sinistre, ton assureur te demandera la liste de tes biens, avec photos et factures.\n\n' +
        `Ouvrir Invento : ${url}/#/accueil\n\nNe plus recevoir ce rappel : ${url}/arret.html#${pref.jeton_arret}`;
      try {
        await envoyerEmail({ a: d.email, objet: `Ton inventaire « ${d.nom} » a un an : mets-le à jour`.slice(0, 200), texte });
        await base.requete('update logements set relance_le = now() where id = $1', [d.id]);
        bilan.relances++;
      } catch (e) { bilan.echecs++; console.error('[invento] relance : ' + e.message); }
    }
  }
  if (bilan.purges || bilan.relances || bilan.echecs) await journal({ utilisateur: null, ip: 'tâche' }, 'tache_quotidienne', t.jour, bilan).catch(() => {});
  return bilan;
}
