/* app/app.js — Urbanio : jeux de piste sur carte (kit « App complète » 1.7.0, KIT.md).
   Cadrage validé le 10/12/2026 (CADRAGE.md). Le noyau lit cette déclaration ; ne jamais toucher à noyau/.

   Qui fait quoi :
   - un compte crée des parcours (étapes sur la carte, énigmes, indices), les partage par code, en cercle ou en public ;
   - il lance une partie : les équipes la rejoignent SANS COMPTE avec le code de la partie (un téléphone par équipe,
     jeton secret gardé par le téléphone, seule son empreinte est en base) ;
   - les routes /api/jeu/* sont donc en role 'public' : elles exigent ce jeton d'équipe (ou le code de la partie pour
     la rejoindre) — justifié dans le README (règle 13).
   Position : le téléphone envoie sa position pour valider une étape ; le serveur calcule la distance et ne garde que
   distance_m et precision_m (jamais de coordonnées d'équipe). */
'use strict';
const crypto = require('crypto');
const s3lib = require('./s3');

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sans I, O, 0, 1 (lisibles à voix haute)
const EMOJIS = ['🦊', '🐻', '🐼', '🦁', '🐯', '🐸', '🐙', '🦄', '🐝', '🦉', '🐬', '🐢', '🚀', '⭐', '🌈', '🔥'];
const MOTIFS = ['dangereux', 'inapproprie', 'prive', 'droits', 'autre'];
const ETAPES_MAX = 40;   // plafond technique, quel que soit le palier
const ZONE_M = 150;      // rayon de la zone affichée au joueur (affichage « zone »)

/* Modèle « anniversaire » : 6 étapes à placer autour du point choisi (énigmes pour 6–10 ans). */
const MODELE_ANNIVERSAIRE = [
  { titre: 'Le départ', enigme: 'Bienvenue, aventuriers ! Un pirate a caché un trésor dans le quartier. Pour trouver le premier indice, cherchez l’endroit où l’on attend le bus… ou un banc où l’on se repose. Combien de pieds a ce banc ?', reponse: '4', dx: 0, dy: 0 },
  { titre: 'L’arbre géant', enigme: 'Je suis grand, j’ai des feuilles et des racines, et les oiseaux habitent chez moi. Trouvez le plus grand arbre près d’ici et faites-lui un câlin d’équipe !', reponse: null, dx: 80, dy: 40 },
  { titre: 'La boîte aux lettres', enigme: 'Je suis jaune, j’ai une fente et je mange des lettres. Trouvez-moi ! Quelle couleur suis-je ?', reponse: 'jaune', dx: 140, dy: -30 },
  { titre: 'La fontaine', enigme: 'Plic, ploc… Allez là où l’eau coule ou là où l’on peut boire. Combien de doigts faut-il pour faire un V de victoire ?', reponse: '2', dx: 90, dy: -110 },
  { titre: 'Le passage secret', enigme: 'Le pirate passe toujours par un chemin étroit entre deux murs. Trouvez-le et comptez jusqu’à 10 en chuchotant !', reponse: null, dx: -20, dy: -150 },
  { titre: 'Le trésor', enigme: 'Bravo ! Le trésor est tout près. Cherchez autour de vous l’endroit le plus secret… et criez tous ensemble le mot magique : « Abracadabra » !', reponse: 'abracadabra', dx: -60, dy: -60 }
];

const code = n => Array.from({ length: n }, () => ALPHABET[crypto.randomInt(ALPHABET.length)]).join('');
const empreinte = j => crypto.createHash('sha256').update(String(j)).digest('hex');
const normaliser = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const uuid = v => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(v || ''));
/** Distance en mètres entre deux points (haversine). */
function distance(a1, o1, a2, o2) {
  const R = 6371000, rad = x => Number(x) * Math.PI / 180;
  const dA = rad(a2 - a1), dO = rad(o2 - o1);
  const h = Math.sin(dA / 2) ** 2 + Math.cos(rad(a1)) * Math.cos(rad(a2)) * Math.sin(dO / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}
/** Décale un point de dx mètres vers l'est et dy mètres vers le nord. */
const decaler = (lat, lng, dx, dy) => [Number(lat) + dy / 111320, Number(lng) + dx / (111320 * Math.cos(Number(lat) * Math.PI / 180))];
/** Centre de la zone montrée au joueur : décalé de façon stable (jusqu'à 60 % du rayon) pour ne pas trahir le lieu. */
function centreZone(etape) {
  const h = crypto.createHash('sha256').update('zone:' + etape.id).digest();
  const angle = h[0] / 255 * 2 * Math.PI, r = (0.2 + h[1] / 255 * 0.4) * ZONE_M;
  const [lat, lng] = decaler(etape.latitude, etape.longitude, Math.cos(angle) * r, Math.sin(angle) * r);
  return { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)), rayon: ZONE_M };
}

module.exports = {
  nom: 'Urbanio',
  version: '1.0.1',

  variables: [
    { cle: 'TUILES_URL', type: 'texte', defaut: 'https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}',
      role: 'Adresse des tuiles de la carte, avec {z}, {x} et {y} (par défaut : Plan IGN de la Géoplateforme, gratuit et sans clé). Son origine doit figurer dans CSP_MEDIAS' },
    { cle: 'TUILES_ATTRIBUTION', type: 'texte', defaut: '© IGN – Géoplateforme', role: 'Mention des sources affichée sur la carte' },
    { cle: 'TUILES_ZOOM_MAX', type: 'entier', defaut: '19', role: 'Zoom maximal de la carte (19 pour le Plan IGN)' },
    { cle: 'S3_ENDPOINT', type: 'url', role: 'Stockage des photos, compatible S3 (Cloudflare R2 : https://<compte>.r2.cloudflarestorage.com) ; vide = étapes photo indisponibles. Son origine doit figurer dans CSP_MEDIAS' },
    { cle: 'S3_REGION', type: 'texte', defaut: 'auto', role: 'Région du stockage (auto pour Cloudflare R2)' },
    { cle: 'S3_SEAU', type: 'texte', role: 'Nom du seau (bucket) des photos' },
    { cle: 'S3_CLE', type: 'texte', secret: true, role: 'Identifiant de la clé d’accès au stockage (Access Key ID)' },
    { cle: 'S3_SECRET', type: 'texte', secret: true, role: 'Clé secrète d’accès au stockage (Secret Access Key)' },
    { cle: 'PHOTO_MINUTES', type: 'entier', defaut: '15', role: 'Validité, en minutes, des adresses d’envoi et d’affichage des photos' },
    { cle: 'CLASSEMENT_RAFRAICHIR_S', type: 'entier', defaut: '10', role: 'Secondes entre deux rafraîchissements du jeu, du classement et du suivi (0 = jamais)' }
  ],

  roles: [
    { id: 'moderateur', libelle: 'Modérateur', description: 'Traite les signalements des parcours publics et retire un parcours public (décision motivée, DSA) ; aucun droit sur les comptes ni les réglages' }
  ],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { parcours: 3, etapes: 6, parties_en_cours: 1, equipes: 2, cercles: 1 },
        avantages: ['Éditeur d’étapes sur carte', 'Énigmes et indices en points', 'Validation par GPS', 'Partage par code', 'Parcours publics', 'Mode anniversaire'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 5, an: 45 }, essaiJours: 7, limites: { parties_en_cours: 5 },
        avantages: ['Parcours illimités, jusqu’à 40 étapes', 'Validation par photo', 'Jusqu’à 20 équipes par partie', '5 parties en même temps', 'Cercles illimités', 'Sans publicité'] }
    ],
    libellesLimites: {
      parcours: ['parcours', 'parcours'], etapes: ['étape par parcours', 'étapes par parcours'], parties_en_cours: ['partie à la fois', 'parties à la fois'],
      equipes: ['équipe par partie', 'équipes par partie'], cercles: ['cercle créé', 'cercles créés']
    }
  },

  tables: {
    groupes: { libelle: 'Cercles', affichage: 'nom' },
    membres: { libelle: 'Membres des cercles', affichage: 'role' },
    parcours: { libelle: 'Parcours', affichage: 'titre' },
    etapes: { libelle: 'Étapes', affichage: 'titre' },
    indices: { libelle: 'Indices', affichage: 'texte' },
    parties: { libelle: 'Parties', affichage: 'code' },
    equipes: { libelle: 'Équipes', affichage: 'nom', colonnesMasquees: ['jeton_empreinte'] },
    validations: { libelle: 'Validations', affichage: 'mode', colonnesLectureSeule: ['distance_m', 'precision_m', 'photo_cle'] },
    indices_utilises: { libelle: 'Indices achetés', affichage: 'cout_points' },
    notes: { libelle: 'Notes des parcours', affichage: 'etoiles' },
    signalements: { libelle: 'Signalements', affichage: 'motif' }
  },

  rgpd: [
    { table: 'membres', colonne: 'compte_id', action: 'supprimer', conservation: 'jusqu’à la sortie du cercle ou la suppression du compte' },
    { table: 'notes', colonne: 'compte_id', action: 'supprimer', conservation: 'jusqu’à la suppression du compte' },
    { table: 'parties', colonne: 'organisateur_id', action: 'supprimer', conservation: '12 mois après la partie (photos des équipes : 30 jours), réglables' },
    { table: 'groupes', colonne: 'proprietaire_id', action: 'anonymiser', colonnes: ['proprietaire_id'], conservation: 'tant que le cercle existe' },
    { table: 'parcours', colonne: 'auteur_id', action: 'anonymiser', colonnes: ['auteur_id', 'prenom_fete', 'age_fete'], conservation: 'parcours publics : tant qu’ils sont publiés, sans auteur ; parcours privés : effacés avec le compte' },
    { table: 'signalements', colonne: 'auteur_id', action: 'anonymiser', colonnes: ['auteur_id', 'detail'], conservation: '3 ans après la décision (obligation DSA)' }
  ],

  reglages: [
    { cle: 'precision_max_m', libelle: 'Précision GPS exigée pour valider (mètres)', type: 'entier', defaut: 50 },
    { cle: 'rayon_anniversaire_m', libelle: 'Rayon de validation du mode anniversaire (mètres)', type: 'entier', defaut: 40 },
    { cle: 'conservation_photos_jours', libelle: 'Photos des équipes effacées après (jours)', type: 'entier', defaut: 30 },
    { cle: 'conservation_parties_mois', libelle: 'Parties terminées effacées après (mois)', type: 'entier', defaut: 12 },
    { cle: 'publication', libelle: 'Parcours publics : directe, ou apres_moderation', type: 'texte', defaut: 'directe' }
  ],

  /** Purge quotidienne : parties oubliées, photos et parties anciennes, parcours privés sans auteur. */
  async demarrage({ base, env }) {
    const purger = async () => {
      try {
        const r = async (cle, d) => { const x = await base.une('select valeur from reglages where cle = $1', [cle]); return x && x.valeur != null && x.valeur !== '' ? x.valeur : d; };
        await base.requete(`update parties set statut = 'terminee', fin_le = now() where statut <> 'terminee' and cree_le < now() - interval '3 days'`);
        const jours = Math.max(1, parseInt(await r('conservation_photos_jours', 30), 10) || 30);
        const anciennes = await base.lignes(`select v.id, v.photo_cle from validations v join equipes e on e.id = v.equipe_id join parties p on p.id = e.partie_id
          where v.photo_cle is not null and p.fin_le < now() - make_interval(days => $1) limit 1000`, [jours]);
        const st = stockage(env);
        if (anciennes.length && st.pret) { await st.supprimer(anciennes.map(a => a.photo_cle)); }
        if (anciennes.length) await base.requete('update validations set photo_cle = null where id = any($1::uuid[])', [anciennes.map(a => a.id)]);
        const mois = Math.max(1, parseInt(await r('conservation_parties_mois', 12), 10) || 12);
        await base.requete(`delete from parties where statut = 'terminee' and fin_le < now() - make_interval(months => $1)`, [mois]);
        await base.requete(`delete from parcours p where p.auteur_id is null and p.groupe_id is null and p.statut <> 'public'
          and not exists (select 1 from parties x where x.parcours_id = p.id)`);
      } catch (e) { console.error('[urbanio] purge : ' + e.message); }
    };
    setTimeout(purger, 5000).unref();
    setInterval(purger, 24 * 3600e3).unref();
  },

  routes(r, { base, journal, env, erreur, offre }) {
    /* ---------- Contrôles ---------- */
    const texte = (v, max, nom, obligatoire = true) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (obligatoire) throw erreur(400, `${nom} : à remplir.`); return null; }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères au plus.`);
      return s;
    };
    const entier = (v, min, max, nom, defaut) => {
      if ((v === undefined || v === null || v === '') && defaut !== undefined) return defaut;
      const n = Number(v);
      if (!Number.isInteger(n) || n < min || n > max) throw erreur(400, `${nom} : un nombre entre ${min} et ${max}.`);
      return n;
    };
    const coord = (v, max, nom) => { const n = Number(v); if (v === '' || v == null || !Number.isFinite(n) || Math.abs(n) > max) throw erreur(400, `${nom} invalide.`); return Number(n.toFixed(6)); };
    const choix = (v, liste, nom, defaut) => { if ((v === undefined || v === '' || v === null) && defaut !== undefined) return defaut; if (!liste.includes(v)) throw erreur(400, `${nom} : valeur inconnue.`); return v; };
    const id = (v, nom = 'Identifiant') => { if (!uuid(v)) throw erreur(404, `${nom} introuvable.`); return v; };
    const reglage = async (cle, defaut) => { const x = await base.une('select valeur from reglages where cle = $1', [cle]); return x && x.valeur != null && x.valeur !== '' ? x.valeur : defaut; };
    const estAdmin = ctx => ctx.utilisateur && ctx.utilisateur.role === 'admin';
    const st = () => stockage(env);
    const lecturePhoto = cle => cle && st().pret ? st().presigner('GET', cle, { secondes: env.get('PHOTO_MINUTES') * 60 }) : null;

    /** Parcours et droits du compte : editeur (auteur ou animateur du cercle), membre (du cercle). */
    async function parcoursAvecDroits(ctx, pid) {
      id(pid, 'Parcours');
      const p = await base.une(`select p.*, (select count(*)::int from etapes e where e.parcours_id = p.id) as nb_etapes,
          g.nom as groupe_nom,
          coalesce(p.auteur_id = $2, false) as auteur,
          exists (select 1 from membres m where m.groupe_id = p.groupe_id and m.compte_id = $2 and m.role = 'animateur') as animateur,
          exists (select 1 from membres m where m.groupe_id = p.groupe_id and m.compte_id = $2) as membre
        from parcours p left join groupes g on g.id = p.groupe_id where p.id = $1`, [pid, ctx.utilisateur.id]);
      if (!p) throw erreur(404, 'Parcours introuvable.');
      p.editeur = !!(p.auteur || p.animateur || estAdmin(ctx));
      p.lanceur = p.editeur || p.membre;
      return p;
    }
    async function exigerEditeur(ctx, pid) {
      const p = await parcoursAvecDroits(ctx, pid);
      if (!p.editeur) throw erreur(403, 'Seuls l’auteur et les animateurs du cercle modifient ce parcours.');
      if (p.archive_le) throw erreur(409, 'Ce parcours est archivé.');
      return p;
    }
    /** Lancer ou copier : éditeur, membre du cercle, parcours public, ou code de partage connu. */
    const peutUtiliser = (p, codePartage) => p.lanceur || (p.statut === 'public') || (codePartage && String(codePartage).toUpperCase() === p.code_partage && p.statut !== 'brouillon' && p.statut !== 'retire');

    async function codeUnique(table, col, n, where = '') {
      for (let i = 0; i < 20; i++) { const c = code(n); if (!(await base.une(`select 1 from ${table} where ${col} = $1 ${where} limit 1`, [c]))) return c; }
      throw erreur(500, 'Impossible de tirer un code libre, réessaie.');
    }
    async function majDepart(pid, c) {
      const sql = `update parcours set depart_lat = e.latitude, depart_lng = e.longitude
        from (select latitude, longitude from etapes where parcours_id = $1 order by ordre limit 1) e where parcours.id = $1`;
      return c ? c.query(sql, [pid]) : base.requete(sql, [pid]);
    }
    const etapesDe = async pid => {
      const etapes = await base.lignes(`select id, ordre, titre, enigme, reponse, latitude::float8 as latitude, longitude::float8 as longitude, rayon_m, validation, consigne_photo, affichage, points
        from etapes where parcours_id = $1 order by ordre`, [pid]);
      const ind = etapes.length ? await base.lignes('select id, etape_id, ordre, texte, cout_points from indices where etape_id = any($1::uuid[]) order by ordre', [etapes.map(e => e.id)]) : [];
      etapes.forEach(e => { e.indices = ind.filter(i => i.etape_id === e.id).map(({ etape_id, ...i }) => i); });
      return etapes;
    };
    const champsEtape = async (ctx, p, corps, ancienne) => {
      const e = {
        titre: texte(corps.titre, 60, 'Le titre'),
        enigme: texte(corps.enigme, 1000, 'L’énigme'),
        reponse: texte(corps.reponse, 60, 'La réponse', false),
        latitude: coord(corps.latitude, 90, 'Latitude'), longitude: coord(corps.longitude, 180, 'Longitude'),
        rayon_m: entier(corps.rayon_m, 15, 200, 'Le rayon', p.mode === 'anniversaire' ? Number(await reglage('rayon_anniversaire_m', 40)) : 30),
        validation: choix(corps.validation, ['gps', 'photo'], 'La validation', 'gps'),
        consigne_photo: texte(corps.consigne_photo, 200, 'La consigne photo', false),
        affichage: choix(corps.affichage, ['point', 'zone', 'cache'], 'L’affichage', 'zone'),
        points: entier(corps.points, 0, 1000, 'Les points', 100)
      };
      if (e.reponse && !normaliser(e.reponse)) throw erreur(400, 'La réponse doit contenir des lettres ou des chiffres.');
      if (e.validation === 'photo' && (!ancienne || ancienne.validation !== 'photo')) await offre.exiger(ctx, 'premium');
      if (e.validation === 'photo' && !st().pret) throw erreur(409, 'Les photos ne sont pas encore configurées sur ce serveur (stockage S3).');
      return e;
    };

    /* ---------- Accueil ---------- */
    r.get('/api/accueil', async (req, ctx) => {
      const moi = ctx.utilisateur.id;
      const parcours = await base.lignes(`select p.id, p.titre, p.mode, p.statut, (select count(*)::int from etapes e where e.parcours_id = p.id) as nb_etapes
        from parcours p where p.archive_le is null and (p.auteur_id = $1 or p.groupe_id in (select groupe_id from membres where compte_id = $1))
        order by p.modifie_le desc limit 12`, [moi]);
      const parties = await base.lignes(`select x.id, x.code, x.statut, x.cree_le, p.titre, (select count(*)::int from equipes e where e.partie_id = x.id) as nb_equipes
        from parties x join parcours p on p.id = x.parcours_id where x.organisateur_id = $1 and x.statut <> 'terminee' order by x.cree_le desc`, [moi]);
      const photos = await base.lignes(`select v.photo_cle, e.nom as equipe, t.titre as etape from validations v join equipes e on e.id = v.equipe_id
        join parties x on x.id = e.partie_id join etapes t on t.id = v.etape_id
        where x.organisateur_id = $1 and v.photo_cle is not null and v.statut <> 'refusee' order by v.cree_le desc limit 5`, [moi]);
      const moderation = ['admin', 'moderateur'].includes(ctx.utilisateur.role)
        ? (await base.une("select count(*)::int as n from signalements where statut = 'ouvert'")).n : null;
      return { parcours, parties, photos: photos.map(f => ({ url: lecturePhoto(f.photo_cle), equipe: f.equipe, etape: f.etape })).filter(f => f.url), moderation };
    });

    /* ---------- Parcours ---------- */
    r.get('/api/parcours', async (req, ctx) => ({
      parcours: await base.lignes(`select p.id, p.titre, p.mode, p.statut, p.ville, p.code_partage, p.note_moyenne, p.nb_notes, p.modifie_le, g.nom as groupe_nom,
          (select count(*)::int from etapes e where e.parcours_id = p.id) as nb_etapes,
          (p.auteur_id = $1 or exists (select 1 from membres m where m.groupe_id = p.groupe_id and m.compte_id = $1 and m.role = 'animateur')) as editeur
        from parcours p left join groupes g on g.id = p.groupe_id
        where p.archive_le is null and (p.auteur_id = $1 or p.groupe_id in (select groupe_id from membres where compte_id = $1))
        order by p.modifie_le desc limit 200`, [ctx.utilisateur.id])
    }));

    r.post('/api/parcours', async (req, ctx) => {
      const c = ctx.corps;
      const titre = texte(c.titre, 80, 'Le titre');
      if (titre.length < 2) throw erreur(400, 'Le titre : 2 caractères au moins.');
      const mode = choix(c.mode, ['classique', 'anniversaire'], 'Le mode', 'classique');
      let groupe = null;
      if (c.groupe_id) {
        groupe = id(c.groupe_id, 'Cercle');
        if (!(await base.une("select 1 from membres where groupe_id = $1 and compte_id = $2 and role = 'animateur'", [groupe, ctx.utilisateur.id]))) throw erreur(403, 'Seuls les animateurs ajoutent des parcours au cercle.');
      }
      await offre.limite(ctx, 'parcours', (await base.une('select count(*)::int as n from parcours where auteur_id = $1 and archive_le is null', [ctx.utilisateur.id])).n);
      const lat = c.latitude != null && c.latitude !== '' ? coord(c.latitude, 90, 'Latitude') : null;
      const lng = c.longitude != null && c.longitude !== '' ? coord(c.longitude, 180, 'Longitude') : null;
      const codeP = await codeUnique('parcours', 'code_partage', 6);
      const p = await base.transaction(async t => {
        const { rows: [p] } = await t.query(`insert into parcours (groupe_id, auteur_id, titre, description, ville, mode, prenom_fete, age_fete, code_partage, duree_min)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning *`,
          [groupe, ctx.utilisateur.id, titre, texte(c.description, 1000, 'La description', false), texte(c.ville, 60, 'La ville', false), mode,
            mode === 'anniversaire' ? texte(c.prenom_fete, 30, 'Le prénom', false) : null, mode === 'anniversaire' && c.age_fete ? entier(c.age_fete, 3, 14, 'L’âge') : null, codeP,
            c.duree_min ? entier(c.duree_min, 10, 480, 'La durée') : (mode === 'anniversaire' ? 60 : null)]);
        if (mode === 'anniversaire' && lat !== null && lng !== null) {
          const rayon = Number(await reglage('rayon_anniversaire_m', 40));
          let n = 0;
          for (const m of MODELE_ANNIVERSAIRE) {
            const [a, o] = decaler(lat, lng, m.dx, m.dy);
            const { rows: [e] } = await t.query(`insert into etapes (parcours_id, ordre, titre, enigme, reponse, latitude, longitude, rayon_m, affichage, points)
              values ($1, $2, $3, $4, $5, $6, $7, $8, 'point', 100) returning id`, [p.id, ++n, m.titre, m.enigme, m.reponse, a.toFixed(6), o.toFixed(6), rayon]);
            await t.query('insert into indices (etape_id, ordre, texte, cout_points) values ($1, 1, $2, 0)', [e.id, 'Demandez de l’aide à un adulte : il connaît le chemin !']);
          }
          await majDepart(p.id, t);
        }
        return p;
      });
      await journal(ctx, 'parcours_cree', p.id, { mode });
      return { parcours: p };
    });

    r.get('/api/parcours/code/:code', async (req, ctx) => {
      const c = String(ctx.params.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const p = await base.une(`select p.id, p.titre, p.description, p.ville, p.mode, p.statut, p.duree_min, p.note_moyenne, p.nb_notes,
          (select count(*)::int from etapes e where e.parcours_id = p.id) as nb_etapes
        from parcours p where p.code_partage = $1 and p.archive_le is null and p.statut in ('pret', 'public')`, [c]);
      if (!p) throw erreur(404, 'Aucun parcours prêt avec ce code.');
      return { parcours: p, code: c };
    });

    r.get('/api/parcours/:id', async (req, ctx) => {
      const p = await parcoursAvecDroits(ctx, ctx.params.id);
      if (!peutUtiliser(p, ctx.query.code)) throw erreur(403, 'Ce parcours est privé.');
      const etapes = await etapesDe(p.id);
      if (!p.editeur) etapes.forEach(e => { delete e.reponse; e.indices.forEach(i => { delete i.texte; }); });
      const cercles = await base.lignes("select g.id, g.nom from groupes g join membres m on m.groupe_id = g.id where m.compte_id = $1 and m.role = 'animateur' and g.archive_le is null order by g.nom", [ctx.utilisateur.id]);
      const decision = p.statut === 'retire' ? await base.une("select motif, decision, traite_le from signalements where parcours_id = $1 and statut = 'retenu' order by traite_le desc limit 1", [p.id]) : null;
      const maNote = await base.une('select etoiles from notes where parcours_id = $1 and compte_id = $2', [p.id, ctx.utilisateur.id]);
      return { parcours: p, etapes, cercles, decision, maNote: maNote ? maNote.etoiles : null, photosPossibles: st().pret };
    });

    r.patch('/api/parcours/:id', async (req, ctx) => {
      const p = await exigerEditeur(ctx, ctx.params.id);
      const c = ctx.corps, maj = {};
      if (c.titre !== undefined) { maj.titre = texte(c.titre, 80, 'Le titre'); if (maj.titre.length < 2) throw erreur(400, 'Le titre : 2 caractères au moins.'); }
      if (c.description !== undefined) maj.description = texte(c.description, 1000, 'La description', false);
      if (c.ville !== undefined) maj.ville = texte(c.ville, 60, 'La ville', false);
      if (c.duree_min !== undefined) maj.duree_min = c.duree_min === '' || c.duree_min === null ? null : entier(c.duree_min, 10, 480, 'La durée');
      if (c.prenom_fete !== undefined) maj.prenom_fete = texte(c.prenom_fete, 30, 'Le prénom', false);
      if (c.age_fete !== undefined) maj.age_fete = c.age_fete === '' || c.age_fete === null ? null : entier(c.age_fete, 3, 14, 'L’âge');
      if (c.fin_diplome !== undefined) maj.fin_diplome = !!c.fin_diplome && c.fin_diplome !== '0' && c.fin_diplome !== 'false';
      if (c.fin_lot !== undefined) maj.fin_lot = texte(c.fin_lot, 200, 'Le lot', false);
      if (c.groupe_id !== undefined) {
        if (c.groupe_id) {
          if (!(await base.une("select 1 from membres where groupe_id = $1 and compte_id = $2 and role = 'animateur'", [id(c.groupe_id, 'Cercle'), ctx.utilisateur.id]))) throw erreur(403, 'Tu n’es pas animateur de ce cercle.');
          maj.groupe_id = c.groupe_id;
        } else maj.groupe_id = null;
      }
      if (c.statut !== undefined) {
        const s = choix(c.statut, ['brouillon', 'pret', 'public'], 'Le statut');
        if (p.statut === 'retire' && !['admin', 'moderateur'].includes(ctx.utilisateur.role)) throw erreur(403, 'Ce parcours a été retiré par la modération.');
        if (s !== 'brouillon' && !p.nb_etapes) throw erreur(400, 'Ajoute au moins une étape avant de le rendre jouable.');
        if (s === 'public' && p.mode === 'anniversaire' && ('prenom_fete' in maj ? maj.prenom_fete : p.prenom_fete)) throw erreur(400, 'Retire le prénom de l’enfant avant de publier ce parcours.');
        maj.statut = s;
        if (s === 'public' && p.statut !== 'public') maj.publie_le = new Date();
      }
      const cles = Object.keys(maj);
      if (!cles.length) return { parcours: p };
      const parcours = await base.une(`update parcours set ${cles.map((k, i) => `${base.ident(k)} = $${i + 2}`).join(', ')} where id = $1 returning *`, [p.id, ...cles.map(k => maj[k])]);
      if (maj.statut && maj.statut !== p.statut) await journal(ctx, 'parcours_statut', p.id, { de: p.statut, a: maj.statut });
      return { parcours };
    });

    r.delete('/api/parcours/:id', async (req, ctx) => {
      const p = await exigerEditeur(ctx, ctx.params.id);
      await base.requete("update parcours set archive_le = now(), statut = case when statut = 'public' then 'pret' else statut end where id = $1", [p.id]);
      await journal(ctx, 'parcours_archive', p.id);
      return { ok: true };
    });

    r.post('/api/parcours/:id/copier', async (req, ctx) => {
      const p = await parcoursAvecDroits(ctx, ctx.params.id);
      if (!peutUtiliser(p, ctx.corps.code)) throw erreur(403, 'Ce parcours est privé.');
      await offre.limite(ctx, 'parcours', (await base.une('select count(*)::int as n from parcours where auteur_id = $1 and archive_le is null', [ctx.utilisateur.id])).n);
      const etapes = await etapesDe(p.id);
      await offre.limite(ctx, 'etapes', etapes.length - 1);
      if (etapes.some(e => e.validation === 'photo')) await offre.exiger(ctx, 'premium');
      const codeP = await codeUnique('parcours', 'code_partage', 6);
      const copie = await base.transaction(async t => {
        const { rows: [n] } = await t.query(`insert into parcours (auteur_id, titre, description, ville, mode, fin_diplome, fin_lot, code_partage, duree_min, depart_lat, depart_lng)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning *`,
          [ctx.utilisateur.id, ('Copie de ' + p.titre).slice(0, 80), p.description, p.ville, p.mode, p.fin_diplome, p.fin_lot, codeP, p.duree_min, p.depart_lat, p.depart_lng]);
        for (const e of etapes) {
          const { rows: [x] } = await t.query(`insert into etapes (parcours_id, ordre, titre, enigme, reponse, latitude, longitude, rayon_m, validation, consigne_photo, affichage, points)
            values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning id`, [n.id, e.ordre, e.titre, e.enigme, e.reponse, e.latitude, e.longitude, e.rayon_m, e.validation, e.consigne_photo, e.affichage, e.points]);
          for (const i of e.indices) await t.query('insert into indices (etape_id, ordre, texte, cout_points) values ($1, $2, $3, $4)', [x.id, i.ordre, i.texte, i.cout_points]);
        }
        return n;
      });
      await journal(ctx, 'parcours_copie', copie.id, { source: p.id });
      return { parcours: copie };
    });

    /* ---------- Étapes et indices ---------- */
    r.post('/api/parcours/:id/etapes', async (req, ctx) => {
      const p = await exigerEditeur(ctx, ctx.params.id);
      if (p.nb_etapes >= ETAPES_MAX) throw erreur(400, `${ETAPES_MAX} étapes au plus par parcours.`);
      await offre.limite(ctx, 'etapes', p.nb_etapes);
      const e = await champsEtape(ctx, p, ctx.corps);
      const etape = await base.une(`insert into etapes (parcours_id, ordre, titre, enigme, reponse, latitude, longitude, rayon_m, validation, consigne_photo, affichage, points)
        values ($1, (select coalesce(max(ordre), 0) + 1 from etapes where parcours_id = $1), $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) returning id, ordre`,
        [p.id, e.titre, e.enigme, e.reponse, e.latitude, e.longitude, e.rayon_m, e.validation, e.consigne_photo, e.affichage, e.points]);
      if (p.mode === 'anniversaire') await base.requete('insert into indices (etape_id, ordre, texte, cout_points) values ($1, 1, $2, 0)', [etape.id, 'Demandez de l’aide à un adulte : il connaît le chemin !']);
      await majDepart(p.id);
      await base.requete('update parcours set modifie_le = now() where id = $1', [p.id]);
      return { etape };
    });

    r.patch('/api/parcours/:id/etapes/:etape', async (req, ctx) => {
      const p = await exigerEditeur(ctx, ctx.params.id);
      const ancienne = await base.une('select * from etapes where id = $1 and parcours_id = $2', [id(ctx.params.etape, 'Étape'), p.id]);
      if (!ancienne) throw erreur(404, 'Étape introuvable.');
      const e = await champsEtape(ctx, p, Object.assign({}, ancienne, ctx.corps), ancienne);
      await base.requete(`update etapes set titre = $2, enigme = $3, reponse = $4, latitude = $5, longitude = $6, rayon_m = $7, validation = $8, consigne_photo = $9, affichage = $10, points = $11 where id = $1`,
        [ancienne.id, e.titre, e.enigme, e.reponse, e.latitude, e.longitude, e.rayon_m, e.validation, e.consigne_photo, e.affichage, e.points]);
      await majDepart(p.id);
      await base.requete('update parcours set modifie_le = now() where id = $1', [p.id]);
      return { ok: true };
    });

    r.delete('/api/parcours/:id/etapes/:etape', async (req, ctx) => {
      const p = await exigerEditeur(ctx, ctx.params.id);
      const e = await base.une('select id, ordre from etapes where id = $1 and parcours_id = $2', [id(ctx.params.etape, 'Étape'), p.id]);
      if (!e) throw erreur(404, 'Étape introuvable.');
      if (await base.une('select 1 from validations where etape_id = $1 limit 1', [e.id])) throw erreur(409, 'Des équipes ont déjà validé cette étape : copie le parcours pour le modifier en profondeur.');
      await base.transaction(async t => {
        await t.query('delete from etapes where id = $1', [e.id]);
        await t.query('update etapes set ordre = ordre - 1 where parcours_id = $1 and ordre > $2', [p.id, e.ordre]);
      });
      await majDepart(p.id);
      return { ok: true };
    });

    r.post('/api/parcours/:id/etapes/ordre', async (req, ctx) => {
      const p = await exigerEditeur(ctx, ctx.params.id);
      const ids = Array.isArray(ctx.corps.ids) ? ctx.corps.ids.map(String) : [];
      const actuels = (await base.lignes('select id from etapes where parcours_id = $1', [p.id])).map(x => x.id);
      if (ids.length !== actuels.length || !actuels.every(x => ids.includes(x))) throw erreur(400, 'Liste des étapes incomplète.');
      if (await base.une("select 1 from parties where parcours_id = $1 and statut <> 'terminee' limit 1", [p.id])) throw erreur(409, 'Une partie est en cours sur ce parcours : l’ordre ne peut pas changer maintenant.');
      await base.transaction(async t => { for (let i = 0; i < ids.length; i++) await t.query('update etapes set ordre = $2 where id = $1', [ids[i], i + 1]); });
      await majDepart(p.id);
      return { ok: true };
    });

    r.put('/api/etapes/:id/indices', async (req, ctx) => {
      const e = await base.une('select id, parcours_id from etapes where id = $1', [id(ctx.params.id, 'Étape')]);
      if (!e) throw erreur(404, 'Étape introuvable.');
      const p = await exigerEditeur(ctx, e.parcours_id);
      const liste = (Array.isArray(ctx.corps.indices) ? ctx.corps.indices : []).filter(i => i && String(i.texte || '').trim());
      if (liste.length > 3) throw erreur(400, '3 indices au plus par étape.');
      const propres = liste.map((i, n) => ({ texte: texte(i.texte, 300, `L’indice ${n + 1}`), cout: p.mode === 'anniversaire' ? 0 : entier(i.cout_points, 0, 1000, `Le coût de l’indice ${n + 1}`, 20) }));
      await base.transaction(async t => {
        await t.query('delete from indices where etape_id = $1 and id not in (select indice_id from indices_utilises)', [e.id]);
        await t.query('update indices set ordre = ordre + 10 where etape_id = $1', [e.id]);
        const restants = (await t.query('select id from indices where etape_id = $1 order by ordre', [e.id])).rows;
        for (let n = 0; n < propres.length; n++) {
          if (restants[n]) await t.query('update indices set ordre = $2, texte = $3, cout_points = $4 where id = $1', [restants[n].id, n + 1, propres[n].texte, propres[n].cout]);
          else await t.query('insert into indices (etape_id, ordre, texte, cout_points) values ($1, $2, $3, $4)', [e.id, n + 1, propres[n].texte, propres[n].cout]);
        }
        for (const x of restants.slice(propres.length)) await t.query('delete from indices where id = $1', [x.id]);
      });
      return { ok: true };
    });

    /* ---------- Parcours publics : explorer, noter, signaler ---------- */
    r.get('/api/publics', async (req, ctx) => {
      const q = ctx.query, lat = Number(q.lat), lng = Number(q.lng);
      const proche = Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && q.lat !== '' && q.lng !== '';
      const tri = q.tri === 'proches' && proche ? 'distance_m nulls last' : q.tri === 'recents' ? 'p.publie_le desc nulls last' : 'p.note_moyenne desc, p.nb_notes desc';
      const ville = String(q.ville || '').trim().slice(0, 60);
      const parcours = await base.lignes(`select p.id, p.titre, p.description, p.ville, p.mode, p.duree_min, p.note_moyenne, p.nb_notes, p.publie_le,
          (select count(*)::int from etapes e where e.parcours_id = p.id) as nb_etapes,
          case when $1::boolean and p.depart_lat is not null then round(6371000 * 2 * asin(sqrt(power(sin(radians(p.depart_lat::float8 - $2) / 2), 2)
            + cos(radians($2)) * cos(radians(p.depart_lat::float8)) * power(sin(radians(p.depart_lng::float8 - $3) / 2), 2))))::int end as distance_m
        from parcours p where p.statut = 'public' and p.archive_le is null and ($4 = '' or lower(p.ville) like '%' || lower($4) || '%' or lower(p.titre) like '%' || lower($4) || '%')
        order by ${tri} limit 60`, [proche, proche ? lat : 0, proche ? lng : 0, ville]);
      return { parcours };
    });

    r.put('/api/parcours/:id/note', async (req, ctx) => {
      const p = await parcoursAvecDroits(ctx, ctx.params.id);
      if (p.statut !== 'public') throw erreur(409, 'Seuls les parcours publics se notent.');
      if (p.auteur) throw erreur(403, 'Tu ne peux pas noter ton propre parcours.');
      const etoiles = entier(ctx.corps.etoiles, 1, 5, 'La note');
      await base.transaction(async t => {
        await t.query(`insert into notes (parcours_id, compte_id, etoiles) values ($1, $2, $3) on conflict (parcours_id, compte_id) do update set etoiles = excluded.etoiles`, [p.id, ctx.utilisateur.id, etoiles]);
        await t.query(`update parcours set note_moyenne = coalesce((select round(avg(etoiles), 2) from notes where parcours_id = $1), 0), nb_notes = (select count(*) from notes where parcours_id = $1) where id = $1`, [p.id]);
      });
      return { ok: true };
    });

    r.post('/api/parcours/:id/signalement', async (req, ctx) => {
      const p = await parcoursAvecDroits(ctx, ctx.params.id);
      if (!peutUtiliser(p, ctx.corps.code)) throw erreur(403, 'Ce parcours est privé.');
      const motif = choix(ctx.corps.motif, MOTIFS, 'Le motif');
      const detail = texte(ctx.corps.detail, 500, 'Le détail', false);
      await base.requete(`insert into signalements (parcours_id, auteur_id, motif, detail) values ($1, $2, $3, $4)
        on conflict (parcours_id, auteur_id) do update set motif = excluded.motif, detail = excluded.detail, statut = 'ouvert', modifie_le = now()`, [p.id, ctx.utilisateur.id, motif, detail]);
      await journal(ctx, 'parcours_signale', p.id, { motif });
      return { ok: true };
    });

    /* ---------- Modération (DSA) ---------- */
    r.get('/api/moderation', { role: 'moderateur' }, async () => ({
      signalements: await base.lignes(`select s.id, s.motif, s.detail, s.statut, s.decision, s.cree_le, s.traite_le, p.id as parcours_id, p.titre, p.ville, p.statut as parcours_statut,
          (select count(*)::int from signalements x where x.parcours_id = p.id and x.statut = 'ouvert') as ouverts
        from signalements s join parcours p on p.id = s.parcours_id
        order by (s.statut = 'ouvert') desc, s.cree_le desc limit 200`)
    }));

    r.patch('/api/signalements/:id', { role: 'moderateur' }, async (req, ctx) => {
      const s = await base.une('select * from signalements where id = $1', [id(ctx.params.id, 'Signalement')]);
      if (!s) throw erreur(404, 'Signalement introuvable.');
      const statut = choix(ctx.corps.statut, ['retenu', 'rejete'], 'La décision');
      const decision = texte(ctx.corps.decision, 500, 'Le motif de la décision');
      await base.transaction(async t => {
        if (statut === 'retenu') {
          await t.query("update parcours set statut = 'retire' where id = $1", [s.parcours_id]);
          await t.query("update signalements set statut = 'retenu', decision = $2, traite_par = $3, traite_le = now() where parcours_id = $1 and statut = 'ouvert'", [s.parcours_id, decision, ctx.utilisateur.id]);
        }
        await t.query('update signalements set statut = $2, decision = $3, traite_par = $4, traite_le = now() where id = $1', [s.id, statut, decision, ctx.utilisateur.id]);
      });
      await journal(ctx, statut === 'retenu' ? 'parcours_retire' : 'signalement_rejete', s.parcours_id, { signalement: s.id, decision });
      return { ok: true };
    });

    /* ---------- Parties (organisateur) ---------- */
    const classementDe = async partieId => base.lignes(`select e.id, e.nom, e.emoji, e.points, e.etape_courante, e.termine_le, e.derniere_validation_le, e.cree_le,
        (select count(*)::int from validations v where v.equipe_id = e.id and v.statut <> 'refusee') as validees,
        (select count(*)::int from indices_utilises i where i.equipe_id = e.id) as indices
      from equipes e where e.partie_id = $1 order by e.points desc, e.termine_le asc nulls last, e.derniere_validation_le asc nulls last, e.cree_le`, [partieId]);

    r.get('/api/parties', async (req, ctx) => ({
      parties: await base.lignes(`select x.id, x.code, x.statut, x.cree_le, x.debut_le, x.fin_le, p.titre, p.mode,
          (select count(*)::int from equipes e where e.partie_id = x.id) as nb_equipes
        from parties x join parcours p on p.id = x.parcours_id where x.organisateur_id = $1 order by (x.statut = 'terminee'), x.cree_le desc limit 60`, [ctx.utilisateur.id])
    }));

    r.post('/api/parties', async (req, ctx) => {
      const p = await parcoursAvecDroits(ctx, ctx.corps.parcours_id);
      if (!peutUtiliser(p, ctx.corps.code)) throw erreur(403, 'Ce parcours est privé.');
      if (p.archive_le || p.statut === 'retire') throw erreur(409, 'Ce parcours n’est plus disponible.');
      if (!p.nb_etapes) throw erreur(400, 'Ce parcours n’a encore aucune étape.');
      if (p.editeur && p.statut === 'brouillon') await base.requete("update parcours set statut = 'pret' where id = $1", [p.id]);
      else if (p.statut === 'brouillon') throw erreur(409, 'Ce parcours est encore en brouillon.');
      const equipesMax = entier(ctx.corps.equipes_max, 1, 20, 'Le nombre d’équipes', 2);
      await offre.limite(ctx, 'parties_en_cours', (await base.une("select count(*)::int as n from parties where organisateur_id = $1 and statut <> 'terminee'", [ctx.utilisateur.id])).n);
      await offre.limite(ctx, 'equipes', equipesMax - 1);
      const codeX = await codeUnique('parties', 'code', 6, "and statut <> 'terminee'");
      const partie = await base.une(`insert into parties (parcours_id, organisateur_id, code, equipes_max, classement_visible) values ($1, $2, $3, $4, $5) returning *`,
        [p.id, ctx.utilisateur.id, codeX, equipesMax, p.mode !== 'anniversaire']);
      await journal(ctx, 'partie_lancee', partie.id, { parcours: p.id });
      return { partie };
    });

    async function partieOrganisee(ctx, pid) {
      const x = await base.une(`select x.*, p.titre, p.mode, p.prenom_fete, p.fin_diplome, p.fin_lot, (select count(*)::int from etapes e where e.parcours_id = p.id) as nb_etapes
        from parties x join parcours p on p.id = x.parcours_id where x.id = $1`, [id(pid, 'Partie')]);
      if (!x || (x.organisateur_id !== ctx.utilisateur.id && !estAdmin(ctx))) throw erreur(404, 'Partie introuvable.');
      return x;
    }

    r.get('/api/parties/:id', async (req, ctx) => {
      const x = await partieOrganisee(ctx, ctx.params.id);
      const etapes = await base.lignes('select id, ordre, titre, latitude::float8 as latitude, longitude::float8 as longitude, validation, points from etapes where parcours_id = $1 order by ordre', [x.parcours_id]);
      const equipes = await classementDe(x.id);
      const validations = await base.lignes(`select v.id, v.equipe_id, v.etape_id, v.mode, v.statut, v.points, v.distance_m, v.photo_cle, v.cree_le, t.ordre
        from validations v join etapes t on t.id = v.etape_id join equipes e on e.id = v.equipe_id where e.partie_id = $1 order by v.cree_le`, [x.id]);
      const photos = validations.filter(v => v.photo_cle).map(v => ({ id: v.id, equipe_id: v.equipe_id, ordre: v.ordre, statut: v.statut, url: lecturePhoto(v.photo_cle) })).filter(v => v.url);
      validations.forEach(v => { delete v.photo_cle; });
      return { partie: x, etapes, equipes, validations, photos, rafraichir: env.get('CLASSEMENT_RAFRAICHIR_S') };
    });

    r.patch('/api/parties/:id', async (req, ctx) => {
      const x = await partieOrganisee(ctx, ctx.params.id);
      const s = choix(ctx.corps.statut, ['en_cours', 'terminee'], 'Le statut');
      if (x.statut === 'terminee') throw erreur(409, 'Cette partie est déjà terminée.');
      if (s === 'en_cours') await base.requete("update parties set statut = 'en_cours', debut_le = coalesce(debut_le, now()) where id = $1", [x.id]);
      else await base.requete("update parties set statut = 'terminee', fin_le = now(), debut_le = coalesce(debut_le, now()) where id = $1", [x.id]);
      await journal(ctx, s === 'en_cours' ? 'partie_demarree' : 'partie_terminee', x.id);
      return { ok: true };
    });

    /** Recalcule les points d'une équipe (validations retenues − indices achetés). */
    const recalculer = (t, equipeId) => t.query(`update equipes set points = coalesce((select sum(points) from validations where equipe_id = $1 and statut <> 'refusee'), 0)
      - coalesce((select sum(cout_points) from indices_utilises where equipe_id = $1), 0) where id = $1`, [equipeId]);

    r.patch('/api/validations/:id', async (req, ctx) => {
      const v = await base.une('select v.*, e.partie_id from validations v join equipes e on e.id = v.equipe_id where v.id = $1', [id(ctx.params.id, 'Validation')]);
      if (!v) throw erreur(404, 'Validation introuvable.');
      await partieOrganisee(ctx, v.partie_id);
      const statut = choix(ctx.corps.statut, ['validee', 'refusee'], 'La décision');
      await base.transaction(async t => { await t.query('update validations set statut = $2 where id = $1', [v.id, statut]); await recalculer(t, v.equipe_id); });
      return { ok: true };
    });

    r.post('/api/parties/:id/equipes/:equipe/valider', async (req, ctx) => {
      const x = await partieOrganisee(ctx, ctx.params.id);
      const e = await base.une('select * from equipes where id = $1 and partie_id = $2', [id(ctx.params.equipe, 'Équipe'), x.id]);
      if (!e) throw erreur(404, 'Équipe introuvable.');
      if (e.termine_le) throw erreur(409, 'Cette équipe a déjà terminé.');
      const etape = await base.une('select * from etapes where parcours_id = $1 and ordre = $2', [x.parcours_id, e.etape_courante]);
      if (!etape) throw erreur(409, 'Étape introuvable.');
      await valider(e, etape, x.nb_etapes, { mode: 'organisateur' });
      await journal(ctx, 'etape_validee_a_la_main', e.id, { etape: etape.ordre });
      return { ok: true };
    });

    async function valider(equipe, etape, nbEtapes, { mode, distance_m = null, precision_m = null, photo_cle = null }) {
      return base.transaction(async t => {
        const { rowCount } = await t.query(`insert into validations (equipe_id, etape_id, mode, distance_m, precision_m, photo_cle, statut, points)
          values ($1, $2, $3, $4, $5, $6, 'validee', $7) on conflict (equipe_id, etape_id) do nothing`, [equipe.id, etape.id, mode, distance_m, precision_m, photo_cle, etape.points]);
        if (!rowCount) throw erreur(409, 'Étape déjà validée.');
        const fin = etape.ordre >= nbEtapes;
        await t.query(`update equipes set etape_courante = $2, derniere_validation_le = now(), termine_le = case when $3 then now() else termine_le end where id = $1`,
          [equipe.id, fin ? etape.ordre : etape.ordre + 1, fin]);
        await recalculer(t, equipe.id);
        return fin;
      });
    }

    /* ---------- Jeu : équipes sans compte (routes publiques, jeton d'équipe) ---------- */
    const PUBLIC = { role: 'public' };

    /** Réglages de la carte (tuiles, mention des sources) : publics, ils servent aussi aux équipes sans compte. */
    r.get('/api/carte', PUBLIC, async () => ({ tuiles: env.get('TUILES_URL'), attribution: env.get('TUILES_ATTRIBUTION'), zoomMax: env.get('TUILES_ZOOM_MAX') }));
    async function partieParCode(c) {
      const codeX = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!/^[A-HJ-NP-Z2-9]{6}$/.test(codeX)) throw erreur(404, 'Code de partie inconnu.');
      const x = await base.une(`select x.id, x.code, x.statut, x.equipes_max, x.classement_visible, x.parcours_id, p.titre, p.mode, p.description,
          (select count(*)::int from etapes e where e.parcours_id = p.id) as nb_etapes,
          (select count(*)::int from equipes e where e.partie_id = x.id) as nb_equipes
        from parties x join parcours p on p.id = x.parcours_id where x.code = $1 order by (x.statut = 'terminee'), x.cree_le desc limit 1`, [codeX]);
      if (!x) throw erreur(404, 'Code de partie inconnu.');
      return x;
    }
    async function equipeDuJeton(jeton) {
      if (typeof jeton !== 'string' || !/^[A-Za-z0-9_-]{30,60}$/.test(jeton)) throw erreur(401, 'Équipe inconnue : rejoins la partie avec son code.');
      const e = await base.une(`select e.*, x.statut as partie_statut, x.parcours_id, x.classement_visible, x.code, x.debut_le,
          p.titre, p.mode, p.prenom_fete, p.age_fete, p.fin_diplome, p.fin_lot, (select count(*)::int from etapes t where t.parcours_id = p.id) as nb_etapes
        from equipes e join parties x on x.id = e.partie_id join parcours p on p.id = x.parcours_id where e.jeton_empreinte = $1`, [empreinte(jeton)]);
      if (!e) throw erreur(401, 'Équipe inconnue : rejoins la partie avec son code.');
      return e;
    }

    r.get('/api/jeu/:code', PUBLIC, async (req, ctx) => {
      const x = await partieParCode(ctx.params.code);
      const pris = await base.lignes('select emoji from equipes where partie_id = $1', [x.id]);
      return { partie: { code: x.code, statut: x.statut, titre: x.titre, mode: x.mode, description: x.description, nb_etapes: x.nb_etapes, nb_equipes: x.nb_equipes, equipes_max: x.equipes_max },
        emojis: EMOJIS, pris: pris.map(p => p.emoji) };
    });

    r.post('/api/jeu/:code/equipes', PUBLIC, async (req, ctx) => {
      const x = await partieParCode(ctx.params.code);
      if (x.statut === 'terminee') throw erreur(409, 'Cette partie est terminée.');
      const nom = texte(ctx.corps.nom, 30, 'Le nom de l’équipe');
      const emoji = choix(ctx.corps.emoji, EMOJIS, 'L’emblème', EMOJIS[0]);
      const jeton = crypto.randomBytes(32).toString('base64url');
      const equipe = await base.transaction(async t => {
        await t.query('select id from parties where id = $1 for update', [x.id]);
        const { rows: [{ n }] } = await t.query('select count(*)::int as n from equipes where partie_id = $1', [x.id]);
        if (n >= x.equipes_max) throw erreur(409, `La partie est complète (${x.equipes_max} équipes).`);
        if ((await t.query('select 1 from equipes where partie_id = $1 and lower(nom) = lower($2)', [x.id, nom])).rowCount) throw erreur(409, 'Ce nom d’équipe est déjà pris.');
        const { rows: [e] } = await t.query('insert into equipes (partie_id, nom, emoji, jeton_empreinte) values ($1, $2, $3, $4) returning id, nom, emoji', [x.id, nom, emoji, empreinte(jeton)]);
        return e;
      });
      return { jeton, equipe, code: x.code };
    });

    /** État du jeu pour une équipe : étape courante, indices, distance (calculée, jamais gardée), classement. */
    r.post('/api/jeu/etat', PUBLIC, async (req, ctx) => {
      const e = await equipeDuJeton(ctx.corps.jeton);
      const etape = await base.une('select * from etapes where parcours_id = $1 and ordre = $2', [e.parcours_id, e.etape_courante]);
      const out = {
        partie: { statut: e.partie_statut, titre: e.titre, mode: e.mode, nb_etapes: e.nb_etapes, code: e.code, classement_visible: e.classement_visible, debut_le: e.debut_le },
        equipe: { id: e.id, nom: e.nom, emoji: e.emoji, points: e.points, etape_courante: e.etape_courante, termine: !!e.termine_le, termine_le: e.termine_le },
        rafraichir: env.get('CLASSEMENT_RAFRAICHIR_S'), precisionMax: Number(await reglage('precision_max_m', 50))
      };
      if (etape && !e.termine_le && e.partie_statut === 'en_cours') {
        const indices = await base.lignes(`select i.id, i.ordre, i.cout_points, case when u.id is not null then i.texte end as texte
          from indices i left join indices_utilises u on u.indice_id = i.id and u.equipe_id = $2 where i.etape_id = $1 order by i.ordre`, [etape.id, e.id]);
        const ici = ctx.corps.latitude != null && ctx.corps.longitude != null && Number.isFinite(Number(ctx.corps.latitude)) && Number.isFinite(Number(ctx.corps.longitude));
        out.etape = { ordre: etape.ordre, titre: etape.titre, enigme: etape.enigme, question: !!etape.reponse, validation: etape.validation, consigne_photo: etape.consigne_photo,
          affichage: etape.affichage, rayon_m: etape.rayon_m, indices,
          cible: etape.affichage === 'point' ? { lat: Number(etape.latitude), lng: Number(etape.longitude), rayon: etape.rayon_m } : etape.affichage === 'zone' ? centreZone(etape) : null,
          distance_m: ici ? distance(ctx.corps.latitude, ctx.corps.longitude, etape.latitude, etape.longitude) : null };
      }
      if (e.classement_visible || e.partie_statut === 'terminee') out.classement = (await classementDe(e.partie_id)).map(({ id: i, nom, emoji, points, validees, termine_le }) => ({ moi: i === e.id, nom, emoji, points, validees, termine: !!termine_le }));
      if (e.termine_le || e.partie_statut === 'terminee') {
        out.fin = { mode: e.mode, prenom_fete: e.prenom_fete, age_fete: e.age_fete, diplome: e.mode === 'anniversaire' && e.fin_diplome, lot: e.mode === 'anniversaire' ? e.fin_lot : null,
          validees: (await base.une("select count(*)::int as n from validations where equipe_id = $1 and statut <> 'refusee'", [e.id])).n };
      }
      return out;
    });

    r.post('/api/jeu/indice', PUBLIC, async (req, ctx) => {
      const e = await equipeDuJeton(ctx.corps.jeton);
      if (e.partie_statut !== 'en_cours') throw erreur(409, 'La partie n’est pas en cours.');
      const i = await base.une('select i.* from indices i join etapes t on t.id = i.etape_id where i.id = $1 and t.parcours_id = $2 and t.ordre = $3', [id(ctx.corps.indice_id, 'Indice'), e.parcours_id, e.etape_courante]);
      if (!i) throw erreur(404, 'Indice introuvable pour cette étape.');
      await base.transaction(async t => {
        await t.query('insert into indices_utilises (equipe_id, indice_id, cout_points) values ($1, $2, $3) on conflict (equipe_id, indice_id) do nothing', [e.id, i.id, i.cout_points]);
        await recalculer(t, e.id);
      });
      return { texte: i.texte, cout_points: i.cout_points };
    });

    r.post('/api/jeu/photo-url', PUBLIC, async (req, ctx) => {
      const e = await equipeDuJeton(ctx.corps.jeton);
      if (e.partie_statut !== 'en_cours') throw erreur(409, 'La partie n’est pas en cours.');
      const etape = await base.une('select id, validation from etapes where parcours_id = $1 and ordre = $2', [e.parcours_id, e.etape_courante]);
      if (!etape || etape.validation !== 'photo') throw erreur(409, 'Cette étape se valide sur place, sans photo.');
      if (!st().pret) throw erreur(503, 'Les photos ne sont pas disponibles sur ce serveur.');
      const cle = `parties/${e.partie_id}/${e.id}/${etape.id}-${crypto.randomBytes(6).toString('hex')}.jpg`;
      return { url: st().presigner('PUT', cle, { secondes: env.get('PHOTO_MINUTES') * 60 }), cle };
    });

    r.post('/api/jeu/valider', PUBLIC, async (req, ctx) => {
      const e = await equipeDuJeton(ctx.corps.jeton);
      if (e.partie_statut === 'attente') throw erreur(409, 'Patience : l’organisateur n’a pas encore donné le départ.');
      if (e.partie_statut !== 'en_cours') throw erreur(409, 'La partie est terminée.');
      if (e.termine_le) throw erreur(409, 'Votre équipe a déjà terminé le parcours.');
      const etape = await base.une('select * from etapes where parcours_id = $1 and ordre = $2', [e.parcours_id, e.etape_courante]);
      if (!etape) throw erreur(409, 'Étape introuvable.');
      if (etape.reponse && normaliser(ctx.corps.reponse) !== normaliser(etape.reponse)) throw erreur(400, 'Ce n’est pas la bonne réponse… cherchez encore !');
      let d = null, precision = null, photo = null, mode = etape.validation;
      if (etape.validation === 'gps') {
        const lat = Number(ctx.corps.latitude), lng = Number(ctx.corps.longitude);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || ctx.corps.latitude == null || ctx.corps.longitude == null) throw erreur(400, 'Position introuvable : autorise la localisation pour valider.');
        precision = Math.max(0, Math.round(Number(ctx.corps.precision) || 0));
        const max = Number(await reglage('precision_max_m', 50));
        if (precision > max) throw erreur(400, `GPS encore imprécis (${precision} m) : attends quelques secondes à découvert, puis réessaie.`);
        d = distance(lat, lng, etape.latitude, etape.longitude);
        if (d > etape.rayon_m) { const x = erreur(400, `Encore ${d - etape.rayon_m} m : vous n’êtes pas encore au bon endroit.`); x.distance = d; throw x; }
      } else {
        photo = String(ctx.corps.photo_cle || '');
        if (!photo.startsWith(`parties/${e.partie_id}/${e.id}/${etape.id}-`) || photo.length > 200) throw erreur(400, 'Prends d’abord la photo.');
      }
      const fin = await valider(e, etape, e.nb_etapes, { mode, distance_m: d, precision_m: precision, photo_cle: photo });
      return { ok: true, termine: fin, points: etape.points, distance_m: d };
    });

    /* ---------- Cercles (groupes et membres) ---------- */
    r.get('/api/cercles', async (req, ctx) => {
      const cercles = await base.lignes(`select g.id, g.nom, m.role, case when m.role = 'animateur' then g.code_invitation end as code_invitation,
          (select count(*)::int from membres x where x.groupe_id = g.id) as nb_membres,
          (select count(*)::int from parcours p where p.groupe_id = g.id and p.archive_le is null) as nb_parcours
        from groupes g join membres m on m.groupe_id = g.id where m.compte_id = $1 and g.archive_le is null order by g.nom`, [ctx.utilisateur.id]);
      return { cercles };
    });

    r.post('/api/cercles', async (req, ctx) => {
      const nom = texte(ctx.corps.nom, 60, 'Le nom du cercle');
      if (nom.length < 2) throw erreur(400, 'Le nom du cercle : 2 caractères au moins.');
      await offre.limite(ctx, 'cercles', (await base.une('select count(*)::int as n from groupes where proprietaire_id = $1 and archive_le is null', [ctx.utilisateur.id])).n);
      const c = await codeUnique('groupes', 'code_invitation', 8);
      const g = await base.transaction(async t => {
        const { rows: [g] } = await t.query('insert into groupes (nom, code_invitation, proprietaire_id) values ($1, $2, $3) returning *', [nom, c, ctx.utilisateur.id]);
        await t.query("insert into membres (groupe_id, compte_id, role) values ($1, $2, 'animateur')", [g.id, ctx.utilisateur.id]);
        return g;
      });
      await journal(ctx, 'cercle_cree', g.id);
      return { cercle: g };
    });

    r.post('/api/cercles/rejoindre', async (req, ctx) => {
      const c = String(ctx.corps.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const g = await base.une('select id, nom from groupes where code_invitation = $1 and archive_le is null', [c]);
      if (!g) throw erreur(404, 'Aucun cercle avec ce code.');
      await base.requete("insert into membres (groupe_id, compte_id, role) values ($1, $2, 'membre') on conflict (groupe_id, compte_id) do nothing", [g.id, ctx.utilisateur.id]);
      await journal(ctx, 'cercle_rejoint', g.id);
      return { cercle: g };
    });

    async function cercleDe(ctx, gid, animateur) {
      const g = await base.une(`select g.*, m.role from groupes g left join membres m on m.groupe_id = g.id and m.compte_id = $2 where g.id = $1 and g.archive_le is null`, [id(gid, 'Cercle'), ctx.utilisateur.id]);
      if (!g || (!g.role && !estAdmin(ctx))) throw erreur(404, 'Cercle introuvable.');
      if (animateur && g.role !== 'animateur' && !estAdmin(ctx)) throw erreur(403, 'Réservé aux animateurs du cercle.');
      return g;
    }

    r.get('/api/cercles/:id', async (req, ctx) => {
      const g = await cercleDe(ctx, ctx.params.id);
      const anim = g.role === 'animateur' || estAdmin(ctx);
      const membres = await base.lignes(`select u.id, coalesce(nullif(u.nom, ''), split_part(u.email, '@', 1)) as nom, m.role, (u.id = $2) as moi
        from membres m join utilisateurs u on u.id = m.compte_id where m.groupe_id = $1 order by m.role, 2`, [g.id, ctx.utilisateur.id]);
      const parcours = await base.lignes(`select id, titre, statut, mode, (select count(*)::int from etapes e where e.parcours_id = p.id) as nb_etapes
        from parcours p where p.groupe_id = $1 and p.archive_le is null order by titre`, [g.id]);
      return { cercle: { id: g.id, nom: g.nom, role: g.role, code_invitation: anim ? g.code_invitation : null }, membres, parcours };
    });

    r.patch('/api/cercles/:id', async (req, ctx) => {
      const g = await cercleDe(ctx, ctx.params.id, true);
      if (ctx.corps.nom !== undefined) { const nom = texte(ctx.corps.nom, 60, 'Le nom du cercle'); await base.requete('update groupes set nom = $2 where id = $1', [g.id, nom]); }
      if (ctx.corps.nouveau_code) await base.requete('update groupes set code_invitation = $2 where id = $1', [g.id, await codeUnique('groupes', 'code_invitation', 8)]);
      if (ctx.corps.archiver) { await base.requete('update groupes set archive_le = now() where id = $1', [g.id]); await journal(ctx, 'cercle_ferme', g.id); }
      return { ok: true };
    });

    r.patch('/api/cercles/:id/membres/:compte', async (req, ctx) => {
      const g = await cercleDe(ctx, ctx.params.id, true);
      const role = choix(ctx.corps.role, ['animateur', 'membre'], 'Le rôle');
      const m = await base.une('update membres set role = $3 where groupe_id = $1 and compte_id = $2 returning id', [g.id, id(ctx.params.compte, 'Membre'), role]);
      if (!m) throw erreur(404, 'Membre introuvable.');
      if (!(await base.une("select 1 from membres where groupe_id = $1 and role = 'animateur'", [g.id]))) {
        await base.requete("update membres set role = 'animateur' where id = $1", [m.id]);
        throw erreur(400, 'Le cercle doit garder au moins un animateur.');
      }
      await journal(ctx, 'cercle_role', g.id, { compte: ctx.params.compte, role });
      return { ok: true };
    });

    r.delete('/api/cercles/:id/membres/:compte', async (req, ctx) => {
      const soi = ctx.params.compte === ctx.utilisateur.id;
      const g = await cercleDe(ctx, ctx.params.id, !soi);
      const autresAnim = (await base.une("select count(*)::int as n from membres where groupe_id = $1 and role = 'animateur' and compte_id <> $2", [g.id, id(ctx.params.compte, 'Membre')])).n;
      const cible = await base.une('select role from membres where groupe_id = $1 and compte_id = $2', [g.id, ctx.params.compte]);
      if (!cible) throw erreur(404, 'Membre introuvable.');
      if (cible.role === 'animateur' && !autresAnim) throw erreur(400, 'Nomme d’abord un autre animateur : le cercle doit en garder un.');
      await base.requete('delete from membres where groupe_id = $1 and compte_id = $2', [g.id, ctx.params.compte]);
      await journal(ctx, soi ? 'cercle_quitte' : 'cercle_membre_retire', g.id, { compte: ctx.params.compte });
      return { ok: true };
    });
  }
};

/** Stockage des photos (Cloudflare R2 ou tout S3), configuré par les variables S3_*. */
let stockageCache = null;
function stockage(env) {
  if (!stockageCache) stockageCache = s3lib.creer({ endpoint: env.get('S3_ENDPOINT'), region: env.get('S3_REGION'), bucket: env.get('S3_SEAU'), cle: env.get('S3_CLE'), secret: env.get('S3_SECRET') });
  return stockageCache;
}
