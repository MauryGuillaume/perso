/* app/app.js — Animauz : carnet de santé des animaux (soins avec rappels, poids, documents, fiche à partager au gardien).
   Kit « App complète » : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.

   nom, version      identité (le nom affiché peut être changé par APP_NOM ou le réglage partagé app_nom)
   variables         Brevo (rappels par e-mail), clés VAPID (notifications web push), heure des rappels, tailles
   roles             aucun rôle métier : admin, vip et utilisateur du socle suffisent (le gardien n'a pas de compte)
   offre             Gratuit (pub, 2 animaux, 3 documents, 6 mois de courbe) / Premium (illimité, fiche à partager)
   tables, rgpd      pour l'Atelier : libellés, colonnes d'affichage et masquées ; données personnelles et conservation
   reglages          paramètres partagés (Atelier › Réglages)
   routes(r, ctx)    API métier (KIT.md § 7)
   demarrage(ctx)    tâche quotidienne : rappels des soins (e-mail Brevo + notification), liens expirés purgés

   Animauz ne donne aucun conseil médical : l'app enregistre ce que le vétérinaire a prescrit et rappelle la date. */
'use strict';
const crypto = require('crypto');

const ESPECES = ['chien', 'chat', 'lapin', 'rongeur', 'furet', 'oiseau', 'reptile', 'autre'];
const SEXES = ['male', 'femelle', 'inconnu'];
const TYPES_SOIN = ['vaccin', 'vermifuge', 'antiparasitaire', 'traitement', 'visite', 'autre'];
const TYPES_DOC = ['ordonnance', 'facture', 'analyse', 'certificat', 'autre'];
const MIMES = { 'application/pdf': [0x25, 0x50, 0x44, 0x46], 'image/jpeg': [0xFF, 0xD8, 0xFF], 'image/png': [0x89, 0x50, 0x4E, 0x47], 'image/webp': [0x52, 0x49, 0x46, 0x46] };
const AUJOURDHUI = `(now() at time zone 'Europe/Paris')::date`;
const MENTION = 'Animauz rappelle, votre vétérinaire prescrit.';
const COL_ANIMAL = `a.id, a.nom, a.espece, a.race, a.sexe, a.sterilise, a.naissance::text as naissance, a.puce, a.veterinaire, a.notes, a.archive_le, a.cree_le`;
const COL_SOIN = `s.id, s.animal_id, s.type, s.produit, s.date_le::text as date_le, s.periodicite_jours, s.prochain_le::text as prochain_le, s.rappel_jours, s.note, s.fait_le`;

module.exports = {
  nom: 'Animauz',
  version: '1.1.0',

  variables: [
    { cle: 'BREVO_API_KEY', type: 'texte', secret: true, obligatoireEnProduction: true, role: 'Clé de l’API transactionnelle Brevo (rappels par e-mail) ; absente en développement = e-mails écrits dans le journal du serveur' },
    { cle: 'EMAIL_EXPEDITEUR', type: 'texte', obligatoireEnProduction: true, role: 'Adresse d’expédition des rappels, validée chez Brevo (ex. rappels@animauz.fr)' },
    { cle: 'EMAIL_EXPEDITEUR_NOM', type: 'texte', defaut: 'Animauz', role: 'Nom affiché de l’expéditeur des rappels' },
    { cle: 'VAPID_PUBLIQUE', type: 'texte', role: 'Clé publique VAPID des notifications web push (npm run vapid) ; vide = notifications désactivées' },
    { cle: 'VAPID_PRIVEE', type: 'texte', secret: true, role: 'Clé privée VAPID des notifications web push (npm run vapid)' },
    { cle: 'VAPID_CONTACT', type: 'texte', defaut: 'mailto:contact@animauz.fr', role: 'Contact exigé par les services de notification (mailto:… ou https://…)' },
    { cle: 'RAPPEL_HEURE', type: 'entier', defaut: '8', role: 'Heure (Paris, 0 à 23) à partir de laquelle la tâche quotidienne envoie les rappels' },
    { cle: 'RAPPELS_ACTIFS', type: 'booleen', defaut: '1', role: '1 : tâche quotidienne des rappels active ; 0 : aucun rappel envoyé (tests, préproduction)' },
    { cle: 'DOCUMENT_MO', type: 'entier', defaut: '5', role: 'Taille maximale d’un document envoyé (ordonnance, facture), en Mo (20 au plus)' },
    { cle: 'PARTAGE_JOURS_MAX', type: 'entier', defaut: '30', role: 'Durée maximale d’un lien de partage vers la fiche d’un animal, en jours' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { animaux: 2, documents: 3, historique_mois: 6 },
        avantages: ['Fiche de chaque animal', 'Vaccins et traitements avec rappels par e-mail et notification', 'Suivi du poids sur 6 mois', '3 documents'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 1.99, an: 14.99 }, essaiJours: 7, limites: {},
        avantages: ['Animaux illimités', 'Documents illimités (ordonnances, factures)', 'Fiche à partager avec la pension ou le pet-sitter', 'Historique complet du poids', 'Sans publicité'] }
    ]
  },

  tables: {
    animaux: { libelle: 'Animaux', affichage: 'nom' },
    soins: { libelle: 'Soins', affichage: 'produit' },
    pesees: { libelle: 'Pesées', affichage: 'date_le' },
    documents: { libelle: 'Documents', affichage: 'titre', colonnesMasquees: ['contenu'], colonnesLectureSeule: ['nom_fichier', 'mime', 'taille'] },
    partages: { libelle: 'Liens de partage', affichage: 'destinataire', colonnesMasquees: ['jeton'], colonnesLectureSeule: ['vues', 'vu_le'] },
    rappels_envoyes: { libelle: 'Rappels envoyés', affichage: 'echeance', lectureSeule: true },
    appareils_push: { libelle: 'Appareils (notifications)', affichage: 'libelle', colonnesMasquees: ['endpoint', 'cle_p256dh', 'cle_auth'], lectureSeule: true },
    preferences: { libelle: 'Préférences de rappel', affichage: 'compte_id', colonnesMasquees: ['jeton_arret'] }
  },

  rgpd: [
    { table: 'animaux', colonne: 'compte_id', action: 'supprimer', colonnes: ['nom', 'race', 'naissance', 'puce', 'veterinaire', 'notes'], conservation: 'tant que le compte existe ; supprimés avec le compte (soins, pesées, documents et liens compris)' },
    { table: 'appareils_push', colonne: 'compte_id', action: 'supprimer', colonnes: ['endpoint', 'libelle'], conservation: 'tant que les notifications sont activées sur l’appareil' },
    { table: 'preferences', colonne: 'compte_id', action: 'supprimer', colonnes: ['rappels_email', 'rappels_push'], conservation: 'tant que le compte existe' }
  ],

  reglages: [
    { cle: 'rappel_jours_defaut', libelle: 'Jours avant un soin pour le rappel (valeur proposée)', type: 'entier', defaut: 3 },
    { cle: 'partage_jours_defaut', libelle: 'Durée proposée d’un lien de partage (jours)', type: 'entier', defaut: 14 }
  ],

  routes(r, { base, journal, env, erreur, offre }) {
    outils = { base, journal, env, erreur };
    const texte = (v, max, nom, facultatif) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères maximum.`);
      return s;
    };
    const uuid = (v, nom) => { if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''))) throw erreur(404, `${nom} introuvable.`); return String(v); };
    const date = (v, nom, facultatif) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s + 'T00:00:00Z'))) throw erreur(400, `${nom} : date invalide (aaaa-mm-jj).`);
      if (s < '1950-01-01' || s > '2100-12-31') throw erreur(400, `${nom} : date hors limites.`);
      return s;
    };
    const entier = (v, min, max, nom, facultatif) => {
      if (v === undefined || v === null || v === '') { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      const n = Number(v);
      if (!Number.isInteger(n) || n < min || n > max) throw erreur(400, `${nom} : nombre entier de ${min} à ${max}.`);
      return n;
    };
    const choix = (v, liste, defaut, nom) => { const s = v == null || v === '' ? defaut : String(v); if (!liste.includes(s)) throw erreur(400, `${nom} invalide.`); return s; };
    const booleen = v => v === true || v === 'true' || v === '1' || v === 1 || v === 'on' ? true : v === false || v === 'false' || v === '0' || v === 0 || v === '' ? false : null;
    const moi = ctx => ctx.utilisateur.id;

    /** L'animal du compte connecté (404 sinon : un compte ne voit jamais les animaux d'un autre). */
    async function animalDe(ctx, id, actifSeulement) {
      const a = await base.une(`select ${COL_ANIMAL} from animaux a where a.id = $1 and a.compte_id = $2`, [uuid(id, 'Animal'), moi(ctx)]);
      if (!a || (actifSeulement && a.archive_le)) throw erreur(404, 'Animal introuvable.');
      return a;
    }
    const nbAnimaux = async ctx => (await base.une('select count(*)::int as n from animaux where compte_id = $1 and archive_le is null', [moi(ctx)])).n;

    function lireAnimal(c, existant) {
      const d = {};
      if (c.nom !== undefined || !existant) d.nom = texte(c.nom, 60, 'Le nom');
      if (c.espece !== undefined || !existant) d.espece = choix(c.espece, ESPECES, null, 'Espèce');
      if (c.race !== undefined) d.race = texte(c.race, 80, 'La race', true);
      if (c.sexe !== undefined) d.sexe = choix(c.sexe, SEXES, 'inconnu', 'Sexe');
      if (c.sterilise !== undefined) d.sterilise = c.sterilise === '' || c.sterilise === null ? null : booleen(c.sterilise);
      if (c.naissance !== undefined) {
        d.naissance = date(c.naissance, 'La date de naissance', true);
        if (d.naissance && d.naissance > new Date().toISOString().slice(0, 10)) throw erreur(400, 'La date de naissance est dans le futur.');
      }
      if (c.puce !== undefined) d.puce = texte(c.puce, 30, 'L’identification', true);
      if (c.veterinaire !== undefined) d.veterinaire = texte(c.veterinaire, 160, 'Le vétérinaire', true);
      if (c.notes !== undefined) d.notes = texte(c.notes, 1000, 'Les notes', true);
      return d;
    }

    /* ---------- Animaux ---------- */
    r.get('/api/animaux', async (req, ctx) => {
      const archives = ctx.query.archives === '1';
      const animaux = await base.lignes(`select ${COL_ANIMAL},
          (select row_to_json(x) from (select s.id, s.type, s.produit, s.prochain_le::text as prochain_le from soins s
             where s.animal_id = a.id and s.fait_le is null and s.prochain_le is not null order by s.prochain_le limit 1) x) as prochain_soin,
          (select row_to_json(x) from (select p.poids_g, p.date_le::text as date_le from pesees p where p.animal_id = a.id order by p.date_le desc limit 1) x) as dernier_poids
        from animaux a where a.compte_id = $1 and (a.archive_le is ${archives ? 'not null' : 'null'}) order by lower(a.nom) limit 500`, [moi(ctx)]);
      return { animaux, limite: await offre.limiteDe(ctx, 'animaux') === Infinity ? null : await offre.limiteDe(ctx, 'animaux') };
    });

    r.post('/api/animaux', async (req, ctx) => {
      await offre.limite(ctx, 'animaux', await nbAnimaux(ctx));
      const d = lireAnimal(ctx.corps || {}, null);
      const cols = Object.keys(d);
      const a = await base.une(`insert into animaux (compte_id, ${cols.join(', ')}) values ($1, ${cols.map((_, i) => '$' + (i + 2)).join(', ')}) returning id`,
        [moi(ctx), ...cols.map(k => d[k])]);
      return { animal: await animalDe(ctx, a.id) };
    });

    r.get('/api/animaux/:id', async (req, ctx) => {
      const animal = await animalDe(ctx, ctx.params.id);
      const [soins, pesees, docs, partages] = await Promise.all([
        base.lignes(`select ${COL_SOIN} from soins s where s.animal_id = $1 order by s.date_le desc, s.cree_le desc limit 300`, [animal.id]),
        base.lignes(`select id, date_le::text as date_le, poids_g from pesees where animal_id = $1 order by date_le desc limit 2`, [animal.id]),
        base.une(`select count(*)::int as n from documents where animal_id = $1`, [animal.id]),
        base.une(`select count(*)::int as n from partages where animal_id = $1 and revoque_le is null and expire_le > now()`, [animal.id])
      ]);
      return { animal, soins, pesees, documents: docs.n, partages: partages.n, mention: MENTION };
    });

    r.put('/api/animaux/:id', async (req, ctx) => {
      const avant = await animalDe(ctx, ctx.params.id);
      const c = ctx.corps || {};
      const d = lireAnimal(c, avant);
      if (c.archive !== undefined) {
        const archiver = booleen(c.archive);
        if (!archiver && avant.archive_le) await offre.limite(ctx, 'animaux', await nbAnimaux(ctx));
        d.archive_le = archiver ? (avant.archive_le || new Date()) : null;
      }
      const cols = Object.keys(d);
      if (cols.length) await base.requete(`update animaux set ${cols.map((k, i) => `${k} = $${i + 3}`).join(', ')} where id = $1 and compte_id = $2`,
        [avant.id, moi(ctx), ...cols.map(k => d[k])]);
      if (c.archive !== undefined) await journal(ctx, d.archive_le ? 'animal_archive' : 'animal_desarchive', avant.id);
      return { animal: await animalDe(ctx, avant.id) };
    });

    /** Archivage (on n'efface pas l'historique de santé) ; ?definitif=1 sur un animal déjà archivé l'efface pour de bon. */
    r.delete('/api/animaux/:id', async (req, ctx) => {
      const a = await animalDe(ctx, ctx.params.id);
      if (ctx.query.definitif === '1') {
        if (!a.archive_le) throw erreur(409, 'Archive d’abord l’animal avant de l’effacer définitivement.');
        await base.requete('delete from animaux where id = $1 and compte_id = $2', [a.id, moi(ctx)]);
        await journal(ctx, 'animal_efface', a.id);
        return { ok: true, efface: true };
      }
      await base.requete('update animaux set archive_le = coalesce(archive_le, now()) where id = $1 and compte_id = $2', [a.id, moi(ctx)]);
      await journal(ctx, 'animal_archive', a.id);
      return { ok: true };
    });

    /* ---------- Soins ---------- */
    async function soinDe(ctx, id) {
      const s = await base.une(`select ${COL_SOIN} from soins s join animaux a on a.id = s.animal_id where s.id = $1 and a.compte_id = $2`, [uuid(id, 'Soin'), moi(ctx)]);
      if (!s) throw erreur(404, 'Soin introuvable.');
      return s;
    }
    function lireSoin(c, existant) {
      const d = {};
      if (c.type !== undefined || !existant) d.type = choix(c.type, TYPES_SOIN, null, 'Type de soin');
      if (c.produit !== undefined || !existant) d.produit = texte(c.produit, 120, 'Le produit ou la visite');
      if (c.date_le !== undefined || !existant) d.date_le = date(c.date_le || new Date().toISOString().slice(0, 10), 'La date');
      if (c.periodicite_jours !== undefined) d.periodicite_jours = entier(c.periodicite_jours, 1, 3650, 'La périodicité (jours)', true);
      if (c.prochain_le !== undefined) d.prochain_le = date(c.prochain_le, 'La date du prochain soin', true);
      if (c.rappel_jours !== undefined && c.rappel_jours !== '' && c.rappel_jours !== null) d.rappel_jours = entier(c.rappel_jours, 0, 30, 'Le délai de rappel');
      if (c.note !== undefined) d.note = texte(c.note, 500, 'La note', true);
      // prochain soin : donné, sinon calculé avec la périodicité
      const dateLe = d.date_le || (existant && existant.date_le);
      const perio = d.periodicite_jours !== undefined ? d.periodicite_jours : existant && existant.periodicite_jours;
      if (!d.prochain_le && (c.prochain_le === undefined || c.prochain_le === '' || c.prochain_le === null) && perio && (!existant || d.periodicite_jours !== undefined || d.date_le)) {
        const x = new Date(dateLe + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + perio); d.prochain_le = x.toISOString().slice(0, 10);
      }
      if (d.prochain_le && dateLe && d.prochain_le < dateLe) throw erreur(400, 'Le prochain soin doit venir après la date du soin.');
      return d;
    }

    r.get('/api/soins', async (req, ctx) => {
      const a = await animalDe(ctx, ctx.query.animal);
      return { soins: await base.lignes(`select ${COL_SOIN} from soins s where s.animal_id = $1 order by s.date_le desc, s.cree_le desc limit 500`, [a.id]) };
    });

    r.get('/api/soins/:id', async (req, ctx) => ({ soin: await soinDe(ctx, ctx.params.id) }));

    r.post('/api/soins', async (req, ctx) => {
      const c = ctx.corps || {};
      const a = await animalDe(ctx, c.animal_id, true);
      const d = lireSoin(c, null);
      if (d.rappel_jours === undefined) d.rappel_jours = await reglage('rappel_jours_defaut', 0, 30);
      const s = await base.transaction(async t => {
        // Le nouveau soin remplace le rappel du précédent identique (même type et même produit) encore en attente
        if (c.remplace_id) await t.query(`update soins set fait_le = now() where id = $1 and animal_id = $2 and fait_le is null`, [uuid(c.remplace_id, 'Soin'), a.id]);
        await t.query(`update soins set fait_le = now() where animal_id = $1 and type = $2 and lower(produit) = lower($3) and fait_le is null and prochain_le is not null and date_le <= $4`,
          [a.id, d.type, d.produit, d.date_le]);
        const cols = Object.keys(d);
        return (await t.query(`insert into soins (animal_id, ${cols.join(', ')}) values ($1, ${cols.map((_, i) => '$' + (i + 2)).join(', ')}) returning id`, [a.id, ...cols.map(k => d[k])])).rows[0];
      });
      return { soin: await soinDe(ctx, s.id) };
    });

    r.put('/api/soins/:id', async (req, ctx) => {
      const avant = await soinDe(ctx, ctx.params.id);
      const c = ctx.corps || {};
      const d = lireSoin(c, avant);
      if (c.fait !== undefined) d.fait_le = booleen(c.fait) ? new Date() : null;
      const cols = Object.keys(d);
      if (cols.length) await base.requete(`update soins set ${cols.map((k, i) => `${k} = $${i + 2}`).join(', ')} where id = $1`, [avant.id, ...cols.map(k => d[k])]);
      return { soin: await soinDe(ctx, avant.id) };
    });

    r.delete('/api/soins/:id', async (req, ctx) => {
      const s = await soinDe(ctx, ctx.params.id);
      await base.requete('delete from soins where id = $1', [s.id]);
      await journal(ctx, 'soin_supprime', s.id);
      return { ok: true };
    });

    /** Soins à venir et en retard, tous animaux actifs du compte. */
    r.get('/api/rappels', async (req, ctx) => {
      const soins = await base.lignes(`select ${COL_SOIN}, a.nom as animal_nom, a.espece, (s.prochain_le - ${AUJOURDHUI}) as dans_jours
        from soins s join animaux a on a.id = s.animal_id
        where a.compte_id = $1 and a.archive_le is null and s.fait_le is null and s.prochain_le is not null
        order by s.prochain_le, lower(a.nom) limit 300`, [moi(ctx)]);
      return { soins, mention: MENTION };
    });

    /* ---------- Pesées ---------- */
    async function peseeDe(ctx, id) {
      const p = await base.une(`select p.id, p.animal_id, p.date_le::text as date_le, p.poids_g from pesees p join animaux a on a.id = p.animal_id where p.id = $1 and a.compte_id = $2`,
        [uuid(id, 'Pesée'), moi(ctx)]);
      if (!p) throw erreur(404, 'Pesée introuvable.');
      return p;
    }
    const grammes = c => {
      if (c.poids_g !== undefined && c.poids_g !== '') return entier(c.poids_g, 1, 2000000, 'Le poids (g)');
      const n = Number(String(c.poids_kg == null ? '' : c.poids_kg).replace(/\s/g, '').replace(',', '.'));
      if (c.poids_kg === undefined || c.poids_kg === '' || !Number.isFinite(n) || n <= 0 || n > 2000) throw erreur(400, 'Poids invalide (en kg, ex. 4,2).');
      return Math.max(1, Math.round(n * 1000));
    };

    r.get('/api/pesees', async (req, ctx) => {
      const a = await animalDe(ctx, ctx.query.animal);
      const mois = await offre.limiteDe(ctx, 'historique_mois');
      const pesees = await base.lignes(`select id, date_le::text as date_le, poids_g from pesees where animal_id = $1
        and ($2::int is null or date_le >= ${AUJOURDHUI} - make_interval(months => $2::int)) order by date_le limit 2000`, [a.id, mois === Infinity ? null : mois]);
      const masquees = mois === Infinity ? 0 : (await base.une(`select count(*)::int as n from pesees where animal_id = $1 and date_le < ${AUJOURDHUI} - make_interval(months => $2::int)`, [a.id, mois])).n;
      return { animal: { id: a.id, nom: a.nom, espece: a.espece }, pesees, historique_mois: mois === Infinity ? null : mois, masquees };
    });

    r.post('/api/pesees', async (req, ctx) => {
      const c = ctx.corps || {};
      const a = await animalDe(ctx, c.animal_id, true);
      const jour = date(c.date_le || new Date().toISOString().slice(0, 10), 'La date');
      if (jour > new Date(Date.now() + 864e5).toISOString().slice(0, 10)) throw erreur(400, 'La date de pesée est dans le futur.');
      const p = await base.une(`insert into pesees (animal_id, date_le, poids_g) values ($1, $2, $3)
        on conflict (animal_id, date_le) do update set poids_g = excluded.poids_g returning id`, [a.id, jour, grammes(c)]);
      return { pesee: await peseeDe(ctx, p.id) };
    });

    r.put('/api/pesees/:id', async (req, ctx) => {
      const p = await peseeDe(ctx, ctx.params.id);
      const c = ctx.corps || {};
      const jour = c.date_le ? date(c.date_le, 'La date') : p.date_le;
      const g = c.poids_g !== undefined || c.poids_kg !== undefined ? grammes(c) : p.poids_g;
      await base.requete('update pesees set date_le = $2, poids_g = $3 where id = $1', [p.id, jour, g]);
      return { pesee: await peseeDe(ctx, p.id) };
    });

    r.delete('/api/pesees/:id', async (req, ctx) => {
      const p = await peseeDe(ctx, ctx.params.id);
      await base.requete('delete from pesees where id = $1', [p.id]);
      return { ok: true };
    });

    /* ---------- Documents (fichier gardé dans la base, 5 Mo par défaut) ---------- */
    const COL_DOC = `d.id, d.animal_id, d.type, d.titre, d.date_le::text as date_le, d.nom_fichier, d.mime, d.taille, d.partage, d.cree_le`;
    async function documentDe(ctx, id) {
      const d = await base.une(`select ${COL_DOC} from documents d join animaux a on a.id = d.animal_id where d.id = $1 and a.compte_id = $2`, [uuid(id, 'Document'), moi(ctx)]);
      if (!d) throw erreur(404, 'Document introuvable.');
      return d;
    }
    const moMax = () => Math.min(20, Math.max(1, env.get('DOCUMENT_MO')));

    r.get('/api/animaux/:id/documents', async (req, ctx) => {
      const a = await animalDe(ctx, ctx.params.id);
      const [documents, total, max] = await Promise.all([
        base.lignes(`select ${COL_DOC} from documents d where d.animal_id = $1 order by d.date_le desc, d.cree_le desc limit 500`, [a.id]),
        base.une('select count(*)::int as n from documents d join animaux a on a.id = d.animal_id where a.compte_id = $1', [moi(ctx)]),
        offre.limiteDe(ctx, 'documents')
      ]);
      return { animal: { id: a.id, nom: a.nom, espece: a.espece }, documents, total: total.n, limite: max === Infinity ? null : max, taille_max_mo: moMax() };
    });

    r.post('/api/animaux/:id/documents', { limite: Math.ceil(20 * 1.4e6) + 2e5 }, async (req, ctx) => {
      const a = await animalDe(ctx, ctx.params.id, true);
      const total = (await base.une('select count(*)::int as n from documents d join animaux a on a.id = d.animal_id where a.compte_id = $1', [moi(ctx)])).n;
      await offre.limite(ctx, 'documents', total);
      const c = ctx.corps || {};
      const mime = choix(c.mime, Object.keys(MIMES), null, 'Format (PDF, JPEG, PNG ou WebP)');
      const b64 = String(c.contenu || '').replace(/^data:[^,]*,/, '');
      if (!b64 || !/^[A-Za-z0-9+/=\s]+$/.test(b64)) throw erreur(400, 'Fichier manquant ou illisible.');
      const contenu = Buffer.from(b64, 'base64');
      if (!contenu.length) throw erreur(400, 'Fichier vide.');
      if (contenu.length > moMax() * 1048576) throw erreur(413, `Fichier trop lourd : ${moMax()} Mo au plus.`);
      if (!MIMES[mime].every((o, i) => contenu[i] === o) || (mime === 'image/webp' && contenu.slice(8, 12).toString() !== 'WEBP')) throw erreur(400, 'Le contenu du fichier ne correspond pas à son format.');
      const nomFichier = texte(String(c.nom_fichier || 'document').replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_'), 160, 'Le nom du fichier');
      const d = await base.une(`insert into documents (animal_id, type, titre, date_le, nom_fichier, mime, taille, contenu, partage)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id`,
        [a.id, choix(c.type, TYPES_DOC, 'autre', 'Type de document'), texte(c.titre || nomFichier.replace(/\.[a-z0-9]+$/i, ''), 120, 'Le titre'),
          date(c.date_le || new Date().toISOString().slice(0, 10), 'La date'), nomFichier, mime, contenu.length, contenu, booleen(c.partage) === true]);
      await journal(ctx, 'document_ajoute', d.id, { taille: contenu.length });
      return { document: await documentDe(ctx, d.id) };
    });

    /** Le fichier lui-même, envoyé tel quel (ouvert dans le navigateur ; ?telecharger=1 pour l'enregistrer). */
    const envoyerFichier = (ctx, doc, telecharger) => {
      ctx.res.writeHead(200, { 'Content-Type': doc.mime, 'Content-Length': doc.contenu.length, 'Cache-Control': 'private, no-store',
        'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
        'Content-Disposition': `${telecharger ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(doc.nom_fichier)}` });
      ctx.res.end(doc.contenu);
    };
    r.get('/api/documents/:id', async (req, ctx) => {
      const d = await documentDe(ctx, ctx.params.id);
      if (ctx.query.infos === '1') return { document: d };
      envoyerFichier(ctx, await base.une('select nom_fichier, mime, contenu from documents where id = $1', [d.id]), ctx.query.telecharger === '1');
    });

    r.patch('/api/documents/:id', async (req, ctx) => {
      const d = await documentDe(ctx, ctx.params.id);
      const c = ctx.corps || {};
      const m = {};
      if (c.titre !== undefined) m.titre = texte(c.titre, 120, 'Le titre');
      if (c.type !== undefined) m.type = choix(c.type, TYPES_DOC, 'autre', 'Type de document');
      if (c.date_le !== undefined) m.date_le = date(c.date_le, 'La date');
      if (c.partage !== undefined) m.partage = booleen(c.partage) === true;
      const cols = Object.keys(m);
      if (cols.length) await base.requete(`update documents set ${cols.map((k, i) => `${k} = $${i + 2}`).join(', ')} where id = $1`, [d.id, ...cols.map(k => m[k])]);
      return { document: await documentDe(ctx, d.id) };
    });

    r.delete('/api/documents/:id', async (req, ctx) => {
      const d = await documentDe(ctx, ctx.params.id);
      await base.requete('delete from documents where id = $1', [d.id]);
      await journal(ctx, 'document_supprime', d.id);
      return { ok: true };
    });

    /* ---------- Partage temporaire (pension, pet-sitter) ---------- */
    const COL_PARTAGE = `p.id, p.jeton, p.destinataire, p.expire_le, p.revoque_le, p.vues, p.vu_le, p.cree_le`;
    const lien = jeton => `${(env.get('APP_URL') || '').replace(/\/+$/, '')}/fiche.html#${jeton}`;

    r.get('/api/animaux/:id/partage', async (req, ctx) => {
      const a = await animalDe(ctx, ctx.params.id);
      const partages = await base.lignes(`select ${COL_PARTAGE}, (p.revoque_le is null and p.expire_le > now()) as actif from partages p
        where p.animal_id = $1 order by actif desc, p.cree_le desc limit 50`, [a.id]);
      const docs = await base.une('select count(*)::int as n, count(*) filter (where partage)::int as partages from documents where animal_id = $1', [a.id]);
      return { animal: { id: a.id, nom: a.nom, espece: a.espece }, partages: partages.map(p => Object.assign(p, { lien: lien(p.jeton) })),
        documents: docs.n, documents_partages: docs.partages, jours_max: env.get('PARTAGE_JOURS_MAX'), jours_defaut: await reglage('partage_jours_defaut', 1, 365) };
    });

    r.post('/api/animaux/:id/partage', { palier: 'premium' }, async (req, ctx) => {
      const a = await animalDe(ctx, ctx.params.id, true);
      const c = ctx.corps || {};
      const max = Math.max(1, env.get('PARTAGE_JOURS_MAX'));
      let expire;
      if (c.expire_le) {
        const j = date(c.expire_le, 'La date de fin');
        expire = new Date(j + 'T23:59:59+01:00');
      } else expire = new Date(Date.now() + entier(c.jours || 14, 1, max, 'La durée (jours)') * 864e5);
      if (expire <= new Date()) throw erreur(400, 'La date de fin est déjà passée.');
      if (expire > new Date(Date.now() + (max + 1) * 864e5)) throw erreur(400, `Un lien dure ${max} jours au plus.`);
      const jeton = crypto.randomBytes(32).toString('base64url');
      const p = await base.une(`insert into partages (animal_id, jeton, destinataire, expire_le) values ($1, $2, $3, $4) returning ${COL_PARTAGE.replace(/p\./g, '')}`,
        [a.id, jeton, texte(c.destinataire, 80, 'Le destinataire', true), expire]);
      await journal(ctx, 'partage_cree', p.id, { animal: a.id, expire_le: expire });
      return { partage: Object.assign(p, { actif: true, lien: lien(jeton) }) };
    });

    r.delete('/api/partages/:id', async (req, ctx) => {
      const p = await base.une(`select p.id from partages p join animaux a on a.id = p.animal_id where p.id = $1 and a.compte_id = $2`, [uuid(ctx.params.id, 'Lien'), moi(ctx)]);
      if (!p) throw erreur(404, 'Lien introuvable.');
      await base.requete('update partages set revoque_le = coalesce(revoque_le, now()) where id = $1', [p.id]);
      await journal(ctx, 'partage_coupe', p.id);
      return { ok: true };
    });

    /** Fiche du gardien — PUBLIQUE (sans compte) : le jeton aléatoire de 256 bits est la seule clé ; lien expiré ou coupé = 404.
        Seulement ce dont le gardien a besoin : identité de l'animal, consignes, vétérinaire, soins à venir, dernier poids, documents cochés. */
    async function partageValide(jeton) {
      if (!/^[A-Za-z0-9_-]{32,64}$/.test(String(jeton || ''))) throw erreur(404, 'Ce lien n’existe pas ou a expiré.');
      const p = await base.une(`select p.id, p.animal_id, p.destinataire, p.expire_le from partages p join animaux a on a.id = p.animal_id
        where p.jeton = $1 and p.revoque_le is null and p.expire_le > now() and a.archive_le is null`, [jeton]);
      if (!p) throw erreur(404, 'Ce lien n’existe pas ou a expiré.');
      return p;
    }
    r.get('/api/partages/:jeton', { role: 'public' }, async (req, ctx) => {
      const p = await partageValide(ctx.params.jeton);
      const [animal, soins, poids, documents] = await Promise.all([
        base.une(`select a.nom, a.espece, a.race, a.sexe, a.sterilise, a.naissance::text as naissance, a.puce, a.veterinaire, a.notes from animaux a where a.id = $1`, [p.animal_id]),
        base.lignes(`select s.type, s.produit, s.date_le::text as date_le, s.prochain_le::text as prochain_le, s.note from soins s where s.animal_id = $1
          and ((s.fait_le is null and s.prochain_le is not null) or s.date_le >= ${AUJOURDHUI} - 365) order by coalesce(s.prochain_le, s.date_le) desc limit 40`, [p.animal_id]),
        base.une(`select poids_g, date_le::text as date_le from pesees where animal_id = $1 order by date_le desc limit 1`, [p.animal_id]),
        base.lignes(`select id, type, titre, date_le::text as date_le, mime from documents where animal_id = $1 and partage order by date_le desc limit 50`, [p.animal_id])
      ]);
      await base.requete('update partages set vues = vues + 1, vu_le = now() where id = $1', [p.id]);
      return { animal, soins, poids, documents, destinataire: p.destinataire, expire_le: p.expire_le, mention: MENTION, app: (await reglageTexte('app_nom')) || module.exports.nom };
    });
    r.get('/api/partages/:jeton/documents/:doc', { role: 'public' }, async (req, ctx) => {
      const p = await partageValide(ctx.params.jeton);
      const d = await base.une('select nom_fichier, mime, contenu from documents where id = $1 and animal_id = $2 and partage', [uuid(ctx.params.doc, 'Document'), p.animal_id]);
      if (!d) throw erreur(404, 'Document introuvable.');
      envoyerFichier(ctx, d, ctx.query.telecharger === '1');
    });

    /* ---------- Préférences de rappel et notifications ---------- */
    const preferences = async compteId => (await base.une(`insert into preferences (compte_id) values ($1)
      on conflict (compte_id) do update set compte_id = excluded.compte_id returning rappels_email, rappels_push`, [compteId]));

    r.get('/api/preferences', async (req, ctx) => {
      const p = await preferences(moi(ctx));
      const appareils = await base.lignes('select id, libelle, cree_le from appareils_push where compte_id = $1 order by cree_le desc', [moi(ctx)]);
      return { preferences: p, appareils, push: { disponible: pushPret(), cle: env.get('VAPID_PUBLIQUE') || null }, email: moi(ctx) && ctx.utilisateur.email };
    });
    r.put('/api/preferences', async (req, ctx) => {
      const c = ctx.corps || {};
      await preferences(moi(ctx));
      const e = booleen(c.rappels_email), p = booleen(c.rappels_push);
      await base.requete('update preferences set rappels_email = coalesce($2, rappels_email), rappels_push = coalesce($3, rappels_push) where compte_id = $1', [moi(ctx), e, p]);
      return { preferences: await preferences(moi(ctx)) };
    });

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
      await preferences(moi(ctx));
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
      const n = await notifierCompte(moi(ctx), { title: 'Animauz', body: 'Les notifications de rappel sont bien activées sur cet appareil.', url: '/#/rappels', tag: 'essai' });
      if (!n) throw erreur(409, 'Aucun appareil n’a reçu la notification : active-les à nouveau sur cet appareil.');
      return { ok: true, appareils: n };
    });

    /** Désinscription des e-mails en un clic depuis le lien de chaque rappel — PUBLIQUE : le jeton aléatoire du compte (preferences.jeton_arret) est la clé. */
    r.post('/api/rappels/arret', { role: 'public' }, async (req, ctx) => {
      const j = String((ctx.corps || {}).jeton || '');
      if (!/^[a-f0-9]{48,64}$/.test(j)) throw erreur(404, 'Lien de désinscription invalide.');
      const p = await base.une('update preferences set rappels_email = false where jeton_arret = $1 returning compte_id', [j]);
      if (!p) throw erreur(404, 'Lien de désinscription invalide.');
      await journal(Object.assign({}, ctx, { utilisateur: { id: p.compte_id, email: 'lien de désinscription' } }), 'rappels_email_arretes', p.compte_id);
      return { ok: true };
    });
  },

  async demarrage({ env }) {
    if (!env.get('RAPPELS_ACTIFS')) return;
    const lancer = () => tacheQuotidienne().catch(e => console.error('[animauz] tâche quotidienne : ' + e.message));
    setTimeout(lancer, 10000).unref();
    setInterval(lancer, 3600 * 1000).unref();   // toutes les heures ; ne travaille qu'une fois par jour, à partir de RAPPEL_HEURE
  },

  // Pour les tests (sans serveur)
  tacheQuotidienne: forcer => tacheQuotidienne(forcer),
  chiffrerPush: (abonnement, texte) => chiffrerPush(abonnement, Buffer.from(texte)),
  clesVapid: () => clesVapid()
};

let outils = null;   // { base, journal, env, erreur } reçus du socle par routes()

/** Réglage partagé (table reglages du socle), sinon la valeur par défaut déclarée. */
async function reglage(cle, min, max) {
  const decl = module.exports.reglages.find(x => x.cle === cle);
  const r = await outils.base.une('select valeur from reglages where cle = $1', [cle]);
  const v = r && r.valeur != null && r.valeur !== '' ? Number(r.valeur) : NaN;
  return Number.isFinite(v) && v >= min && v <= max ? Math.floor(v) : decl.defaut;
}
async function reglageTexte(cle) {
  const r = await outils.base.une('select valeur from reglages where cle = $1', [cle]).catch(() => null);
  return r && r.valeur ? String(r.valeur).replace(/^"|"$/g, '') : '';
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
  const donnees = `${b64({ typ: 'JWT', alg: 'ES256' })}.${b64({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.get('VAPID_CONTACT') })}`;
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
    headers: { Authorization: enteteVapid(appareil.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'normal' } });
  if (res.status === 404 || res.status === 410) { await outils.base.requete('delete from appareils_push where id = $1', [appareil.id]); return false; }
  if (!res.ok) throw new Error(`push ${res.status}`);
  return true;
}
async function notifierCompte(compteId, contenu) {
  if (!pushPret()) return 0;
  let n = 0;
  for (const a of await outils.base.lignes('select id, endpoint, cle_p256dh, cle_auth from appareils_push where compte_id = $1', [compteId])) {
    try { if (await envoyerPush(a, contenu)) n++; } catch (e) { console.error('[animauz] notification : ' + e.message); }
  }
  return n;
}

/* ======================= Rappels par e-mail (Brevo) ======================= */

const echapperHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dateFr = iso => { const [a, m, j] = String(iso).slice(0, 10).split('-'); return `${j}/${m}/${a}`; };
const TYPES_LIBELLES = { vaccin: 'Vaccin', vermifuge: 'Vermifuge', antiparasitaire: 'Antiparasitaire', traitement: 'Traitement', visite: 'Visite', autre: 'Soin' };
const quand = j => j < 0 ? `en retard de ${-j} jour${j < -1 ? 's' : ''}` : j === 0 ? 'aujourd’hui' : j === 1 ? 'demain' : `dans ${j} jours`;

/** E-mail sortant par l'API transactionnelle Brevo. Sans clé hors production : écrit dans le journal du serveur. */
async function envoyerEmail({ a, objet, texte }) {
  const { env } = outils;
  const cle = env.get('BREVO_API_KEY');
  if (!cle) {
    if (env.get('APP_ENV') === 'production') throw new Error('BREVO_API_KEY absente');
    console.log(`[email] (non envoyé, BREVO_API_KEY absente) à ${a} — ${objet}\n${texte}`);
    return 'dev-' + crypto.randomUUID();
  }
  const corps = { sender: { email: env.get('EMAIL_EXPEDITEUR'), name: env.get('EMAIL_EXPEDITEUR_NOM') }, to: [{ email: a }], subject: objet,
    textContent: texte, htmlContent: `<div>${echapperHtml(texte).replace(/\n/g, '<br>')}</div>` };
  const res = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': cle, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(corps), signal: AbortSignal.timeout(30000) });
  const rep = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Brevo ${res.status} : ${rep.message || rep.code || 'refus'}`);
  return rep.messageId || '';
}

let dernierJour = '';
/** Une fois par jour, à partir de RAPPEL_HEURE (Paris) : les soins dont la date approche (prochain_le − rappel_jours) sont rappelés
    une seule fois par échéance et par canal (table rappels_envoyes) ; un e-mail et une notification par compte, qui listent tous ses soins.
    Les liens de partage expirés depuis plus de 90 jours sont effacés. */
async function tacheQuotidienne(forcer) {
  if (!outils) return null;
  const { base, journal, env } = outils;
  const maintenant = await base.une(`select ${AUJOURDHUI}::text as jour, extract(hour from now() at time zone 'Europe/Paris')::int as heure`);
  if (!forcer && (maintenant.jour === dernierJour || maintenant.heure < env.get('RAPPEL_HEURE'))) return null;
  dernierJour = maintenant.jour;
  const url = (env.get('APP_URL') || '').replace(/\/+$/, '');
  const bilan = { comptes: 0, emails: 0, notifications: 0, echecs: 0 };
  const dus = await base.lignes(`
    select s.id, s.type, s.produit, s.prochain_le::text as echeance, (s.prochain_le - ${AUJOURDHUI}) as dans_jours, a.nom as animal,
           u.id as compte_id, u.email, coalesce(p.rappels_email, true) as par_email, coalesce(p.rappels_push, true) as par_push
      from soins s join animaux a on a.id = s.animal_id join utilisateurs u on u.id = a.compte_id left join preferences p on p.compte_id = u.id
     where s.fait_le is null and s.prochain_le is not null and a.archive_le is null and u.actif
       and s.prochain_le - s.rappel_jours <= ${AUJOURDHUI} and s.prochain_le >= ${AUJOURDHUI} - 30
     order by u.id, s.prochain_le limit 20000`);
  const parCompte = new Map();
  for (const d of dus) { if (!parCompte.has(d.compte_id)) parCompte.set(d.compte_id, []); parCompte.get(d.compte_id).push(d); }
  for (const [compteId, soins] of parCompte) {
    const premier = soins[0];
    // E-mail : un seul par compte, avec les soins pas encore rappelés par e-mail
    if (premier.par_email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(premier.email)) {
      const nouveaux = [];
      for (const s of soins) if (await base.une(`insert into rappels_envoyes (soin_id, echeance, canal) values ($1, $2, 'email') on conflict do nothing returning id`, [s.id, s.echeance])) nouveaux.push(s);
      if (nouveaux.length) {
        const pref = await base.une(`insert into preferences (compte_id) values ($1) on conflict (compte_id) do update set compte_id = excluded.compte_id returning jeton_arret`, [compteId]);
        const objet = (nouveaux.length === 1 ? `${nouveaux[0].animal} : ${TYPES_LIBELLES[nouveaux[0].type].toLowerCase()} ${quand(nouveaux[0].dans_jours)}` : `${nouveaux.length} soins à prévoir pour vos animaux`).slice(0, 200);
        const texte = `Bonjour,\n\nPetit rappel d’Animauz :\n\n` + nouveaux.map(s => `• ${s.animal} — ${TYPES_LIBELLES[s.type]} « ${s.produit} » : le ${dateFr(s.echeance)} (${quand(s.dans_jours)})`).join('\n') +
          `\n\nPensez à prendre rendez-vous chez votre vétérinaire si besoin. ${MENTION}\n\nVos rappels : ${url}/#/rappels\n\nNe plus recevoir ces e-mails : ${url}/fiche.html#arret=${pref.jeton_arret}`;
        try { await envoyerEmail({ a: premier.email, objet, texte }); bilan.emails++; }
        catch (e) { bilan.echecs++; console.error('[animauz] rappel e-mail : ' + e.message); for (const s of nouveaux) await base.requete(`update rappels_envoyes set statut = 'echec' where soin_id = $1 and echeance = $2 and canal = 'email'`, [s.id, s.echeance]); }
      }
    }
    // Notification : une par compte et par jour, sur chaque appareil abonné
    if (premier.par_push && pushPret()) {
      const nouveaux = [];
      for (const s of soins) if (await base.une(`insert into rappels_envoyes (soin_id, echeance, canal) values ($1, $2, 'push') on conflict do nothing returning id`, [s.id, s.echeance])) nouveaux.push(s);
      if (nouveaux.length) {
        const s = nouveaux[0];
        const n = await notifierCompte(compteId, { title: nouveaux.length === 1 ? `${s.animal} : ${TYPES_LIBELLES[s.type].toLowerCase()} ${quand(s.dans_jours)}` : `${nouveaux.length} soins à prévoir`,
          body: nouveaux.slice(0, 4).map(x => `${x.animal} · ${x.produit} · ${dateFr(x.echeance)}`).join('\n'), url: '/#/rappels', tag: 'rappels-' + maintenant.jour });
        if (n) bilan.notifications += n; else for (const x of nouveaux) await base.requete(`update rappels_envoyes set statut = 'echec' where soin_id = $1 and echeance = $2 and canal = 'push'`, [x.id, x.echeance]);
      }
    }
    bilan.comptes++;
  }
  await base.requete(`delete from partages where expire_le < now() - interval '90 days'`);
  if (bilan.emails || bilan.notifications || bilan.echecs) await journal({ utilisateur: null, ip: 'tâche' }, 'rappels_envoyes', maintenant.jour, bilan).catch(() => {});
  return bilan;
}

// npm run vapid : affiche une paire de clés VAPID à copier dans les variables de l'hébergeur
if (require.main === module && process.argv.includes('--vapid')) {
  const c = clesVapid();
  console.log(`VAPID_PUBLIQUE=${c.publique}\nVAPID_PRIVEE=${c.privee}`);
}
