/* app/app.js — FlashEvent : l'organisateur crée un événement et imprime son QR code ; les invités envoient leurs photos et
   vidéos en qualité originale directement sur le stockage S3 (URL présignées, reprise après coupure) ; diaporama en
   direct, modération, livre d'or, album complet en ZIP préparé en tâche de fond.
   Kit « App complète » 1.6 : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.
   Fichiers de l'app : app/s3.js (signature S3 sans dépendance), app/zip.js (ZIP en flux). */
'use strict';
const crypto = require('crypto');
const S3 = require('./s3');
const ZIP = require('./zip');

const MO = 1024 * 1024;
const SEUIL_MULTIPART = 16 * MO;        // au-delà : envoi en morceaux (reprise possible)
const PARTIE_INVITE = 8 * MO;           // taille d'un morceau envoyé par le navigateur
const PARTIE_ZIP = 16 * MO;             // taille d'un morceau du ZIP envoyé par le serveur
const MIMES = {
  'image/jpeg': ['photo', 'jpg'], 'image/png': ['photo', 'png'], 'image/heic': ['photo', 'heic'], 'image/heif': ['photo', 'heif'],
  'image/webp': ['photo', 'webp'], 'image/gif': ['photo', 'gif'], 'image/avif': ['photo', 'avif'],
  'video/mp4': ['video', 'mp4'], 'video/quicktime': ['video', 'mov'], 'video/webm': ['video', 'webm'], 'video/3gpp': ['video', '3gp'], 'video/x-m4v': ['video', 'm4v']
};
const ALPHABET_CODE = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // sans 0/O ni 1/I : se lit sans hésiter sur une carte

let stockage = S3.creer({});
const s3 = () => stockage;

module.exports = {
  nom: 'FlashEvent',
  version: '1.0.0',

  variables: [
    { cle: 'S3_ENDPOINT', type: 'url', obligatoireEnProduction: true, role: 'Adresse du stockage S3 : https://s3.fr-par.scw.cloud (Scaleway), https://<compte>.r2.cloudflarestorage.com (Cloudflare R2)' },
    { cle: 'S3_REGION', type: 'texte', defaut: 'auto', role: 'Région du stockage S3 : auto pour Cloudflare R2 (conseillé, sans frais de sortie) ; fr-par, nl-ams… pour Scaleway' },
    { cle: 'S3_BUCKET', type: 'texte', obligatoireEnProduction: true, role: 'Nom du seau (bucket) qui reçoit les photos, vidéos et ZIP' },
    { cle: 'S3_CLE', type: 'texte', secret: true, obligatoireEnProduction: true, role: 'Identifiant de la clé d’accès S3 (access key id)' },
    { cle: 'S3_SECRET', type: 'texte', secret: true, obligatoireEnProduction: true, role: 'Clé secrète S3 (secret access key)' },
    { cle: 'S3_CHEMIN', type: 'booleen', defaut: '1', role: '1 : adresses « chemin » (endpoint/seau/fichier, Scaleway et R2) ; 0 : adresses « hôte virtuel » (seau.endpoint/fichier)' },
    { cle: 'ENVOI_MINUTES', type: 'entier', defaut: '60', role: 'Validité d’une adresse d’envoi présignée, en minutes' },
    { cle: 'LECTURE_MINUTES', type: 'entier', defaut: '120', role: 'Validité d’une adresse d’affichage ou de téléchargement présignée, en minutes' },
    { cle: 'PHOTO_MAX_MO', type: 'entier', defaut: '50', role: 'Taille maximale d’une photo, en Mo' },
    { cle: 'VIDEO_MAX_MO', type: 'entier', defaut: '2048', role: 'Taille maximale d’une vidéo, en Mo' },
    { cle: 'EXPORT_JOURS', type: 'entier', defaut: '7', role: 'Durée du lien de téléchargement de l’album en ZIP, en jours (le ZIP est effacé ensuite)' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { album_actif: 1, photos: 150, mois_de_conservation: 1 },
        avantages: ['Photos en qualité originale', 'Galerie et livre d’or', 'Album complet en ZIP', 'Modération des contenus'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 9.99, an: 74.99 }, limites: { mois_de_conservation: 12 },
        avantages: ['Événements et photos illimités', 'Vidéos', 'Diaporama en direct', 'Modération avant publication', 'Album gardé 12 mois', 'Sans publicité'] }
    ]
  },

  tables: {
    evenements: { libelle: 'Événements', affichage: 'titre', colonnesLectureSeule: ['slug'] },
    medias: { libelle: 'Photos et vidéos', affichage: 'chemin', colonnesLectureSeule: ['chemin', 'vignette', 'taille'] },
    messages: { libelle: 'Livre d’or', affichage: 'auteur' },
    signalements: { libelle: 'Signalements', affichage: 'motif' },
    exports: { libelle: 'Exports ZIP', affichage: 'statut', colonnesLectureSeule: ['chemin', 'taille', 'nb_fichiers'] }
  },

  rgpd: [
    { table: 'evenements', colonne: 'compte_id', action: 'supprimer', conservation: 'jusqu’à l’expiration de l’album (1 mois après l’événement en Gratuit, 12 mois en Premium) ; photos, vidéos, prénoms et messages des invités sont effacés avec lui' },
    { table: 'exports', colonne: 'demande_par', action: 'anonymiser', colonnes: ['demande_par'], conservation: `jusqu’à l’expiration de l’album` }
  ],

  reglages: [
    { cle: 'signalements_masque', libelle: 'Signalements qui masquent un contenu automatiquement', type: 'entier', defaut: 3 },
    { cle: 'accueil_defaut', libelle: 'Mot d’accueil proposé pour un nouvel événement', type: 'texte', defaut: 'Partagez vos plus belles photos de la journée !' }
  ],

  async demarrage({ base, env }) {
    stockage = S3.creer({ endpoint: env.get('S3_ENDPOINT'), region: env.get('S3_REGION'), bucket: env.get('S3_BUCKET'),
      cle: env.get('S3_CLE'), secret: env.get('S3_SECRET'), chemin: env.get('S3_CHEMIN') });
    if (!stockage.pret) console.warn('[flashevent] Stockage S3 non configuré (S3_ENDPOINT, S3_BUCKET, S3_CLE, S3_SECRET) : envois et ZIP indisponibles.');
    await base.requete("update exports set statut = 'attente' where statut = 'en_cours'");
    let occupe = false;
    const tache = async () => {
      if (occupe || !stockage.pret) return;
      occupe = true;
      try { while (await exporterSuivant(base, env)) { /* un ZIP après l'autre */ } }
      catch (e) { console.error('[flashevent] export : ' + e.message); }
      finally { occupe = false; }
    };
    setInterval(tache, 10e3).unref();
    const purge = () => purger(base).catch(e => console.error('[flashevent] purge : ' + e.message));
    setTimeout(purge, 30e3).unref();
    setInterval(purge, 6 * 3600e3).unref();
  },

  routes(r, { base, journal, env, erreur, offre }) {
    /* ---------- Outils ---------- */
    const texte = (v, max, nom, facultatif) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères maximum.`);
      return s;
    };
    const dateJour = v => { const s = String(v || ''); if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || isNaN(Date.parse(s))) throw erreur(400, 'Date invalide (jj/mm/aaaa).'); return s; };
    const uuid = v => { if (!/^[0-9a-f-]{36}$/i.test(String(v || ''))) throw erreur(404, 'Introuvable.'); return String(v); };
    const exigerS3 = () => { if (!s3().pret) throw erreur(503, 'Le stockage des photos n’est pas encore configuré. Préviens l’organisateur.'); };
    const minutes = cle => env.get(cle) * 60;
    const paletteDe = id => offre.catalogue().find(p => p.id === id) || offre.catalogue()[0];
    const limiteEvenement = (ev, cle) => { const l = paletteDe(ev.offre).limites[cle]; return Number.isInteger(l) ? l : Infinity; };
    const premium = ev => ev.offre !== 'gratuit';
    const refuserPalier = (message) => { const e = erreur(402, message); e.palier = 'premium'; return e; };
    const reglage = async (cle, defaut) => { const x = await base.une('select valeur from reglages where cle = $1', [cle]); return x && x.valeur != null ? x.valeur : defaut; };
    const tirerCode = () => Array.from(crypto.randomBytes(6), b => ALPHABET_CODE[b % ALPHABET_CODE.length]).join('');
    const slugDe = titre => (String(titre).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'album')
      + '-' + crypto.randomBytes(3).toString('hex');
    /** Fin de l'album : lendemain de (date de l'événement + N mois), en SQL. */
    const expiration = (dateSql, moisSql) => `((${dateSql}) + make_interval(months => ${moisSql}))::timestamptz + interval '1 day'`;
    const EV = `id, compte_id, titre, date_le::text as date_le, slug, code, expire_le, offre, accueil, moderation, galerie_invites, archive_le, cree_le, modifie_le`;

    /** Événement de l'organisateur connecté (l'admin voit tout). */
    async function monEvenement(ctx, id) {
      const ev = await base.une(`select ${EV} from evenements where id = $1`, [uuid(id)]);
      if (!ev || (ev.compte_id !== ctx.utilisateur.id && ctx.utilisateur.role !== 'admin')) throw erreur(404, 'Événement introuvable.');
      return ev;
    }

    /* Code des invités : comparaison à temps constant, 10 erreurs par adresse = 15 minutes d'attente. */
    const echecs = new Map();
    setInterval(() => { const t = Date.now(); for (const [k, v] of echecs) if (t - v.debut > 15 * 60e3) echecs.delete(k); }, 60e3).unref();
    const codeEgal = (a, b) => { const x = Buffer.from(String(a || '').toUpperCase().trim()), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

    /** Événement vu par un invité : code exigé (sauf organisateur et admin), album non expiré. */
    async function evenementInvite(ctx, { envoi = false } = {}) {
      const ev = await base.une(`select ${EV} from evenements where slug = $1`, [String(ctx.params.slug || '').toLowerCase()]);
      if (!ev) throw erreur(404, 'Événement introuvable. Vérifie le lien ou le QR code.');
      if (new Date(ev.expire_le) < new Date()) throw erreur(410, 'Cet album a expiré.');
      const organisateur = ctx.utilisateur && (ctx.utilisateur.id === ev.compte_id || ctx.utilisateur.role === 'admin');
      if (!organisateur) {
        const e = echecs.get(ctx.ip);
        if (e && e.n >= 10) throw erreur(429, 'Trop d’essais, réessaie dans 15 minutes.');
        const code = ctx.corps && ctx.corps.code !== undefined ? ctx.corps.code : ctx.query.code;
        if (!codeEgal(code, ev.code)) {
          const x = e || { n: 0, debut: Date.now() }; x.n++; echecs.set(ctx.ip, x);
          throw erreur(403, 'Code incorrect. Il est imprimé sous le QR code.');
        }
      }
      if (envoi && ev.archive_le) throw erreur(409, 'Les envois sont clos pour cet événement.');
      ev.organisateur = !!organisateur;
      return ev;
    }

    /** Médias avec leurs adresses présignées (affichage, vignette, téléchargement). */
    function avecAdresses(medias) {
      if (!s3().pret) return medias.map(m => Object.assign({}, m, { url: null, vignette_url: null, telecharger: null }));
      const duree = minutes('LECTURE_MINUTES');
      return medias.map(m => {
        const nom = `flashevent-${String(m.id).slice(0, 8)}.${(MIMES[m.mime] || [, 'bin'])[1]}`;
        return Object.assign({}, m, {
          url: s3().presigner('GET', m.chemin, { secondes: duree }),
          vignette_url: m.vignette ? s3().presigner('GET', m.vignette, { secondes: duree }) : null,
          telecharger: s3().presigner('GET', m.chemin, { secondes: duree, query: { 'response-content-disposition': `attachment; filename="${nom}"` } })
        });
      });
    }
    const COLONNES_MEDIA = 'id, invite_nom, type, mime, taille, largeur, hauteur, duree_s, masque, modere_le, cree_le, chemin, vignette, coalesce(modere_le, cree_le) as visible_le';
    const sansCles = m => { const { chemin, vignette, ...reste } = m; return reste; };

    async function effacerFichiersEvenement(id) {
      if (!s3().pret) return;
      const cles = await s3().lister(`e/${id}/`);
      if (cles.length) await s3().supprimer(cles);
    }

    /* ---------- Organisateur : événements ---------- */
    r.get('/api/evenements', async (req, ctx) => {
      const evenements = await base.lignes(`select e.id, e.titre, e.date_le::text as date_le, e.slug, e.offre, e.expire_le, e.archive_le, e.moderation, e.galerie_invites,
          (select count(*)::int from medias m where m.evenement_id = e.id) as nb_medias,
          (select count(*)::int from messages g where g.evenement_id = e.id) as nb_messages,
          (select count(*)::int from medias m where m.evenement_id = e.id and m.masque and m.modere_le is null) as nb_attente,
          (select count(*)::int from signalements s join medias m on m.id = s.media_id where m.evenement_id = e.id and s.traite_le is null)
          + (select count(*)::int from signalements s join messages g on g.id = s.message_id where g.evenement_id = e.id and s.traite_le is null) as nb_signalements
        from evenements e where e.compte_id = $1 order by e.date_le desc, e.cree_le desc limit 200`, [ctx.utilisateur.id]);
      /* Accueil (ambiance Famille) : les dernières photos visibles de mes albums, mises en avant. */
      const recentes = await base.lignes(`select m.id, m.evenement_id, m.invite_nom, m.type, m.mime, m.largeur, m.hauteur, m.cree_le, m.chemin, m.vignette
        from medias m join evenements e on e.id = m.evenement_id
        where e.compte_id = $1 and not m.masque and m.type = 'photo' and e.expire_le > now()
        order by m.cree_le desc limit 5`, [ctx.utilisateur.id]);
      const photos = avecAdresses(recentes).map(m => { const { chemin, vignette, telecharger, ...reste } = m; return reste; });
      return { evenements, photos };
    });

    r.post('/api/evenements', async (req, ctx) => {
      const titre = texte(ctx.corps.titre, 120, 'Le titre');
      const dateLe = dateJour(ctx.corps.date_le);
      const actifs = (await base.une('select count(*)::int as n from evenements where compte_id = $1 and archive_le is null and expire_le > now()', [ctx.utilisateur.id])).n;
      await offre.limite(ctx, 'album_actif', actifs);
      const palier = (await offre.palierDe(ctx.utilisateur)).palier.id;
      const moderation = ctx.corps.moderation === 'avant' ? 'avant' : 'apres';
      if (moderation === 'avant' && palier === 'gratuit') throw refuserPalier('La modération avant publication fait partie de l’offre Premium.');
      const mois = await offre.limiteDe(ctx, 'mois_de_conservation');
      const accueil = texte(ctx.corps.accueil, 500, 'Le mot d’accueil', true);
      const ev = await base.une(`insert into evenements (compte_id, titre, date_le, slug, code, expire_le, offre, accueil, moderation, galerie_invites)
        values ($1, $2, $3, $4, $5, ${expiration('$3::date', '$6')}, $7, $8, $9, $10) returning ${EV}`,
        [ctx.utilisateur.id, titre, dateLe, slugDe(titre), tirerCode(), Number.isFinite(mois) ? mois : 12, palier, accueil, moderation, ctx.corps.galerie_invites !== false]);
      await journal(ctx, 'evenement_cree', ev.id, { titre });
      return { evenement: ev };
    });

    r.get('/api/evenements/:id', async (req, ctx) => {
      const ev = await monEvenement(ctx, ctx.params.id);
      const stats = await base.une(`select (select count(*)::int from medias where evenement_id = $1 and type = 'photo') as photos,
        (select count(*)::int from medias where evenement_id = $1 and type = 'video') as videos,
        (select coalesce(sum(taille), 0)::bigint from medias where evenement_id = $1) as octets,
        (select count(*)::int from messages where evenement_id = $1) as messages,
        (select count(distinct invite_nom)::int from medias where evenement_id = $1 and invite_nom is not null) as invites`, [ev.id]);
      return { evenement: ev, stats, limites: { medias: limiteEvenement(ev, 'photos') === Infinity ? null : limiteEvenement(ev, 'photos') }, stockage: s3().pret };
    });

    r.patch('/api/evenements/:id', async (req, ctx) => {
      const ev = await monEvenement(ctx, ctx.params.id);
      const c = ctx.corps;
      const titre = c.titre !== undefined ? texte(c.titre, 120, 'Le titre') : ev.titre;
      const dateLe = c.date_le !== undefined ? dateJour(c.date_le) : null;
      const accueil = c.accueil !== undefined ? texte(c.accueil, 500, 'Le mot d’accueil', true) : ev.accueil;
      const moderation = c.moderation === undefined ? ev.moderation : c.moderation === 'avant' ? 'avant' : 'apres';
      if (moderation === 'avant' && !premium(ev)) throw refuserPalier('La modération avant publication fait partie de l’offre Premium.');
      const galerie = c.galerie_invites === undefined ? ev.galerie_invites : !!c.galerie_invites;
      const archive = c.clos === undefined ? ev.archive_le : c.clos ? (ev.archive_le || new Date()) : null;
      const mois = limiteEvenement(ev, 'mois_de_conservation');
      const maj = await base.une(`update evenements set titre = $2, accueil = $3, moderation = $4, galerie_invites = $5, archive_le = $6,
          code = case when $7 then $8 else code end,
          date_le = coalesce($9::date, date_le),
          expire_le = case when $9::date is null then expire_le else ${expiration('$9::date', '$10')} end
        where id = $1 returning ${EV}`, [ev.id, titre, accueil, moderation, galerie, archive, !!c.nouveau_code, tirerCode(), dateLe, Number.isFinite(mois) ? mois : 12]);
      if (c.nouveau_code) await journal(ctx, 'evenement_code_change', ev.id);
      return { evenement: maj };
    });

    r.delete('/api/evenements/:id', async (req, ctx) => {
      const ev = await monEvenement(ctx, ctx.params.id);
      await effacerFichiersEvenement(ev.id);
      await base.requete('delete from evenements where id = $1', [ev.id]);
      await journal(ctx, 'evenement_supprime', ev.id, { titre: ev.titre });
      return { ok: true };
    });

    /** Passe l'événement en Premium : il garde ses droits jusqu'à son expiration, même si l'abonnement s'arrête. */
    r.post('/api/evenements/:id/premium', { palier: 'premium' }, async (req, ctx) => {
      const ev = await monEvenement(ctx, ctx.params.id);
      const mois = await offre.limiteDe(ctx, 'mois_de_conservation');
      const maj = await base.une(`update evenements set offre = 'premium', expire_le = greatest(expire_le, ${expiration('date_le', '$2')}) where id = $1 returning ${EV}`,
        [ev.id, Number.isFinite(mois) ? mois : 12]);
      await journal(ctx, 'evenement_premium', ev.id);
      return { evenement: maj };
    });

    /* ---------- Organisateur : modération ---------- */
    r.get('/api/evenements/:id/moderation', async (req, ctx) => {
      const ev = await monEvenement(ctx, ctx.params.id);
      const filtre = ['attente', 'masques', 'signales', 'tout'].includes(ctx.query.filtre) ? ctx.query.filtre : 'tout';
      const condition = { tout: 'true', attente: 'm.masque and m.modere_le is null', masques: 'm.masque',
        signales: 'exists (select 1 from signalements s where s.media_id = m.id and s.traite_le is null)' }[filtre];
      const medias = await base.lignes(`select m.id, m.invite_nom, m.type, m.mime, m.taille, m.largeur, m.hauteur, m.duree_s, m.masque, m.modere_le, m.cree_le, m.chemin, m.vignette,
          (select count(*)::int from signalements s where s.media_id = m.id and s.traite_le is null) as signalements
        from medias m where m.evenement_id = $1 and ${condition} order by m.cree_le desc limit 500`, [ev.id]);
      const messages = await base.lignes(`select g.id, g.auteur, g.texte, g.masque, g.cree_le,
          (select count(*)::int from signalements s where s.message_id = g.id and s.traite_le is null) as signalements
        from messages g where g.evenement_id = $1 order by g.cree_le desc limit 500`, [ev.id]);
      return { evenement: { id: ev.id, titre: ev.titre, moderation: ev.moderation, offre: ev.offre }, filtre, medias: avecAdresses(medias).map(sansCles), messages };
    });

    async function mediaDeMonEvenement(ctx) {
      const m = await base.une('select m.*, e.compte_id, e.titre from medias m join evenements e on e.id = m.evenement_id where m.id = $1', [uuid(ctx.params.id)]);
      if (!m || (m.compte_id !== ctx.utilisateur.id && ctx.utilisateur.role !== 'admin')) throw erreur(404, 'Photo introuvable.');
      return m;
    }

    r.patch('/api/medias/:id', async (req, ctx) => {
      const m = await mediaDeMonEvenement(ctx);
      if (typeof ctx.corps.masque !== 'boolean') throw erreur(400, 'Indique masque : true ou false.');
      const maj = await base.une('update medias set masque = $2, modere_le = now() where id = $1 returning id, masque, modere_le', [m.id, ctx.corps.masque]);
      await base.requete('update signalements set traite_le = now() where media_id = $1 and traite_le is null', [m.id]);
      if (ctx.corps.masque) await journal(ctx, 'media_masque', m.id);
      return { media: maj };
    });

    r.delete('/api/medias/:id', async (req, ctx) => {
      const m = await mediaDeMonEvenement(ctx);
      if (s3().pret) await s3().supprimer([m.chemin].concat(m.vignette ? [m.vignette] : []));
      await base.requete('delete from medias where id = $1', [m.id]);
      await journal(ctx, 'media_supprime', m.id, { evenement: m.evenement_id });
      return { ok: true };
    });

    r.patch('/api/messages/:id', async (req, ctx) => {
      const g = await base.une('select g.id, e.compte_id from messages g join evenements e on e.id = g.evenement_id where g.id = $1', [uuid(ctx.params.id)]);
      if (!g || (g.compte_id !== ctx.utilisateur.id && ctx.utilisateur.role !== 'admin')) throw erreur(404, 'Message introuvable.');
      if (typeof ctx.corps.masque !== 'boolean') throw erreur(400, 'Indique masque : true ou false.');
      const maj = await base.une('update messages set masque = $2 where id = $1 returning id, masque', [g.id, ctx.corps.masque]);
      await base.requete('update signalements set traite_le = now() where message_id = $1 and traite_le is null', [g.id]);
      if (ctx.corps.masque) await journal(ctx, 'message_masque', g.id);
      return { message: maj };
    });

    /* ---------- Organisateur : diaporama (Premium) ---------- */
    r.get('/api/evenements/:id/diaporama', async (req, ctx) => {
      const ev = await monEvenement(ctx, ctx.params.id);
      if (!premium(ev)) throw refuserPalier('Le diaporama en direct fait partie de l’offre Premium.');
      const apres = ctx.query.apres && !isNaN(Date.parse(ctx.query.apres)) ? ctx.query.apres : '-infinity';
      const medias = await base.lignes(`select ${COLONNES_MEDIA} from medias where evenement_id = $1 and not masque
        and coalesce(modere_le, cree_le) > $2::timestamptz order by coalesce(modere_le, cree_le) limit 300`, [ev.id, apres]);
      return { evenement: { id: ev.id, titre: ev.titre, slug: ev.slug, code: ev.code }, medias: avecAdresses(medias).map(sansCles) };
    });

    /* ---------- Organisateur : album complet en ZIP ---------- */
    r.post('/api/evenements/:id/export', async (req, ctx) => {
      const ev = await monEvenement(ctx, ctx.params.id);
      exigerS3();
      const enCours = await base.une("select id from exports where evenement_id = $1 and statut in ('attente', 'en_cours')", [ev.id]);
      if (enCours) throw erreur(409, 'Un ZIP est déjà en préparation pour cet événement.');
      const n = (await base.une('select count(*)::int as n from medias where evenement_id = $1 and not masque', [ev.id])).n;
      if (!n) throw erreur(400, 'L’album est vide : aucune photo à mettre dans le ZIP.');
      const exp = await base.une('insert into exports (evenement_id, demande_par) values ($1, $2) returning id, statut, cree_le', [ev.id, ctx.utilisateur.id]);
      await journal(ctx, 'album_exporte', ev.id, { export: exp.id, fichiers: n });
      return { export: exp };
    });

    r.get('/api/evenements/:id/export', async (req, ctx) => {
      const ev = await monEvenement(ctx, ctx.params.id);
      const exp = await base.une('select id, statut, chemin, taille, nb_fichiers, erreur, fini_le, expire_le, cree_le from exports where evenement_id = $1 order by cree_le desc limit 1', [ev.id]);
      if (!exp) return { export: null };
      const valable = exp.statut === 'pret' && exp.chemin && new Date(exp.expire_le) > new Date() && s3().pret;
      const nom = `FlashEvent - ${ev.titre.replace(/[^\p{L}\p{N} _-]/gu, '').slice(0, 60)}.zip`;
      const url = valable ? s3().presigner('GET', exp.chemin, { secondes: minutes('LECTURE_MINUTES'),
        query: { 'response-content-disposition': `attachment; filename="flashevent.zip"; filename*=UTF-8''${S3.enc(nom)}` } }) : null;
      delete exp.chemin;
      return { export: Object.assign(exp, { url, expire: exp.statut === 'pret' && !valable }) };
    });

    /* ---------- Invités (sans compte, avec le code de l'événement) ----------
       Routes publiques : les invités d'un mariage n'ont pas de compte. Chaque appel exige le code imprimé sous le QR
       (comparaison à temps constant, 10 erreurs = 15 minutes d'attente, plus la limite de requêtes du socle). */
    r.get('/api/e/:slug', { role: 'public' }, async (req, ctx) => {
      const ev = await evenementInvite(ctx);
      return { evenement: { titre: ev.titre, date_le: ev.date_le, accueil: ev.accueil, galerie: ev.galerie_invites || ev.organisateur,
        videos: premium(ev), clos: !!ev.archive_le, moderation: ev.moderation, organisateur: ev.organisateur },
        limites: { photo_mo: env.get('PHOTO_MAX_MO'), video_mo: env.get('VIDEO_MAX_MO'), partie: PARTIE_INVITE } };
    });

    /** Contrôles avant un envoi : type, taille, droits du palier de l'événement, nombre de médias. */
    async function controlerEnvoi(ev, mime, taille) {
      const t = MIMES[mime];
      if (!t) throw erreur(400, 'Format non pris en charge : envoie une photo (JPEG, PNG, HEIC, WebP) ou une vidéo (MP4, MOV, WebM).');
      if (t[0] === 'video' && !premium(ev)) throw refuserPalier('Les vidéos font partie de l’offre Premium de l’organisateur.');
      const max = (t[0] === 'video' ? env.get('VIDEO_MAX_MO') : env.get('PHOTO_MAX_MO')) * MO;
      if (!(taille > 0)) throw erreur(400, 'Fichier vide.');
      if (taille > max) throw erreur(413, `Fichier trop lourd : ${Math.round(max / MO)} Mo maximum pour ${t[0] === 'video' ? 'une vidéo' : 'une photo'}.`);
      const limite = limiteEvenement(ev, 'photos');
      if (Number.isFinite(limite)) {
        const n = (await base.une('select count(*)::int as n from medias where evenement_id = $1', [ev.id])).n;
        if (n >= limite) throw refuserPalier(`L’album est plein (${limite} photos avec l’offre Gratuite de l’organisateur).`);
      }
      return t;
    }
    const cleValide = (ev, cle) => typeof cle === 'string' && cle.startsWith(`e/${ev.id}/m/`) && /^[\w/.-]+$/.test(cle) && !cle.includes('..');

    r.post('/api/e/:slug/upload-url', { role: 'public' }, async (req, ctx) => {
      const ev = await evenementInvite(ctx, { envoi: true });
      exigerS3();
      const mime = String(ctx.corps.mime || '').toLowerCase();
      const taille = Number(ctx.corps.taille);
      const [, ext] = await controlerEnvoi(ev, mime, taille);
      const id = crypto.randomUUID();
      const cle = `e/${ev.id}/m/${id}.${ext}`;
      const duree = minutes('ENVOI_MINUTES');
      const vignette = ctx.corps.vignette ? { cle: `e/${ev.id}/m/${id}.v.jpg`, url: s3().presigner('PUT', `e/${ev.id}/m/${id}.v.jpg`, { secondes: duree }) } : null;
      if (taille <= SEUIL_MULTIPART) return { mode: 'simple', cle, url: s3().presigner('PUT', cle, { secondes: duree }), vignette };
      const uploadId = await s3().debutMultipart(cle, mime);
      const n = Math.ceil(taille / PARTIE_INVITE);
      return { mode: 'multipart', cle, uploadId, partie: PARTIE_INVITE, vignette,
        urls: Array.from({ length: n }, (_, i) => s3().urlPartie(cle, uploadId, i + 1, duree)) };
    });

    /** Reprise après coupure : morceaux déjà reçus par le stockage et nouvelles adresses pour les autres. */
    r.post('/api/e/:slug/upload-reprise', { role: 'public' }, async (req, ctx) => {
      const ev = await evenementInvite(ctx, { envoi: true });
      exigerS3();
      const { cle, uploadId } = ctx.corps;
      const taille = Number(ctx.corps.taille);
      if (!cleValide(ev, cle) || !/^[\w.~=+/-]{1,1024}$/.test(String(uploadId || '')) || !(taille > 0)) throw erreur(400, 'Envoi à reprendre invalide.');
      const recues = await s3().parties(cle, uploadId);
      if (!recues) throw erreur(410, 'Cet envoi a expiré : il va recommencer depuis le début.');
      const n = Math.ceil(taille / PARTIE_INVITE);
      const faites = new Set(recues.filter(p => p.taille === PARTIE_INVITE || p.n === n).map(p => p.n));
      const duree = minutes('ENVOI_MINUTES');
      return { recues: recues.filter(p => faites.has(p.n)).map(p => ({ n: p.n, etag: p.etag })),
        urls: Object.fromEntries(Array.from({ length: n }, (_, i) => i + 1).filter(k => !faites.has(k)).map(k => [k, s3().urlPartie(cle, uploadId, k, duree)])) };
    });

    /** Enregistre un média après son envoi (termine l'envoi en morceaux, vérifie le fichier sur le stockage). */
    r.post('/api/e/:slug/medias', { role: 'public' }, async (req, ctx) => {
      const ev = await evenementInvite(ctx, { envoi: true });
      exigerS3();
      const c = ctx.corps;
      if (!cleValide(ev, c.cle)) throw erreur(400, 'Fichier inconnu.');
      const mime = String(c.mime || '').toLowerCase();
      const t = MIMES[mime];
      if (!t || !c.cle.endsWith('.' + t[1])) throw erreur(400, 'Format non pris en charge.');
      if (c.uploadId) {
        if (!Array.isArray(c.parties) || !c.parties.length || c.parties.length > 10000) throw erreur(400, 'Morceaux de l’envoi manquants.');
        const parties = c.parties.map(p => ({ n: parseInt(p.n, 10), etag: String(p.etag || '').slice(0, 200) }));
        if (parties.some(p => !(p.n >= 1 && p.n <= 10000) || !p.etag)) throw erreur(400, 'Morceaux de l’envoi invalides.');
        try { await s3().finMultipart(c.cle, String(c.uploadId), parties); }
        catch (e) { throw erreur(409, 'L’envoi n’est pas complet : il va être repris.'); }
      }
      const objet = await s3().tete(c.cle);
      if (!objet) throw erreur(409, 'Le fichier n’est pas arrivé sur le stockage : réessaie.');
      try { await controlerEnvoi(ev, mime, objet.taille); }
      catch (e) { await s3().supprimer([c.cle]).catch(() => {}); throw e; }
      const vignette = cleValide(ev, c.vignette) && c.vignette.startsWith(c.cle.replace(/\.\w+$/, '')) && await s3().tete(c.vignette) ? c.vignette : null;
      const entier = (v, max) => { const n = parseInt(v, 10); return n > 0 && n <= max ? n : null; };
      const media = await base.une(`insert into medias (evenement_id, invite_nom, chemin, vignette, type, mime, taille, largeur, hauteur, duree_s, masque)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) on conflict (chemin) do update set modifie_le = now()
        returning id, type, masque, cree_le`,
        [ev.id, texte(c.invite_nom, 60, 'Le prénom', true), c.cle, vignette, t[0], mime, objet.taille, entier(c.largeur, 100000), entier(c.hauteur, 100000),
          t[0] === 'video' ? entier(c.duree_s, 86400) : null, ev.moderation === 'avant' && !ev.organisateur]);
      return { media, attente: media.masque };
    });

    r.get('/api/e/:slug/medias', { role: 'public' }, async (req, ctx) => {
      const ev = await evenementInvite(ctx);
      if (!ev.galerie_invites && !ev.organisateur) throw erreur(403, 'Cet album est privé : seul l’organisateur voit la galerie.');
      const apres = ctx.query.apres && !isNaN(Date.parse(ctx.query.apres)) ? ctx.query.apres : '-infinity';
      const medias = await base.lignes(`select ${COLONNES_MEDIA} from medias where evenement_id = $1 and not masque
        and coalesce(modere_le, cree_le) > $2::timestamptz order by coalesce(modere_le, cree_le) limit 300`, [ev.id, apres]);
      return { medias: avecAdresses(medias).map(sansCles).map(m => { delete m.masque; delete m.modere_le; return m; }) };
    });

    r.get('/api/e/:slug/messages', { role: 'public' }, async (req, ctx) => {
      const ev = await evenementInvite(ctx);
      return { messages: await base.lignes('select id, auteur, texte, cree_le from messages where evenement_id = $1 and not masque order by cree_le desc limit 500', [ev.id]) };
    });

    r.post('/api/e/:slug/messages', { role: 'public' }, async (req, ctx) => {
      const ev = await evenementInvite(ctx, { envoi: true });
      const message = await base.une('insert into messages (evenement_id, auteur, texte) values ($1, $2, $3) returning id, auteur, texte, cree_le',
        [ev.id, texte(ctx.corps.auteur, 60, 'Ton nom'), texte(ctx.corps.texte, 1000, 'Le message')]);
      return { message };
    });

    r.post('/api/e/:slug/signalements', { role: 'public' }, async (req, ctx) => {
      const ev = await evenementInvite(ctx);
      const motif = ['choquant', 'prive', 'hors_sujet', 'autre'].includes(ctx.corps.motif) ? ctx.corps.motif : 'autre';
      const seuil = Math.max(1, parseInt(await reglage('signalements_masque', 3), 10) || 3);
      if (ctx.corps.media_id) {
        const m = await base.une('select id from medias where id = $1 and evenement_id = $2', [uuid(ctx.corps.media_id), ev.id]);
        if (!m) throw erreur(404, 'Photo introuvable.');
        await base.requete('insert into signalements (media_id, motif) values ($1, $2)', [m.id, motif]);
        await base.requete(`update medias set masque = true where id = $1 and modere_le is null
          and (select count(*) from signalements where media_id = $1 and traite_le is null) >= $2`, [m.id, seuil]);
      } else if (ctx.corps.message_id) {
        const g = await base.une('select id from messages where id = $1 and evenement_id = $2', [uuid(ctx.corps.message_id), ev.id]);
        if (!g) throw erreur(404, 'Message introuvable.');
        await base.requete('insert into signalements (message_id, motif) values ($1, $2)', [g.id, motif]);
        await base.requete(`update messages set masque = true where id = $1
          and (select count(*) from signalements where message_id = $1 and traite_le is null) >= $2`, [g.id, seuil]);
      } else throw erreur(400, 'Indique la photo ou le message à signaler.');
      return { ok: true, message: 'Merci, l’organisateur va regarder.' };
    });
  }
};

/* ---------- Tâches de fond ---------- */

/** Prépare le prochain ZIP en attente ; renvoie false s'il n'y en a pas. */
async function exporterSuivant(base, env) {
  const exp = await base.une(`update exports set statut = 'en_cours' where id = (select id from exports where statut = 'attente'
    order by cree_le limit 1 for update skip locked) returning *`);
  if (!exp) return false;
  const ev = await base.une('select id, titre from evenements where id = $1', [exp.evenement_id]);
  const cle = `e/${exp.evenement_id}/exports/${exp.id}.zip`;
  let uploadId = null;
  try {
    const medias = await base.lignes('select id, invite_nom, chemin, mime, taille, cree_le from medias where evenement_id = $1 and not masque order by cree_le', [exp.evenement_id]);
    const messages = await base.lignes('select auteur, texte, cree_le from messages where evenement_id = $1 and not masque order by cree_le', [exp.evenement_id]);
    uploadId = await stockage.debutMultipart(cle, 'application/zip');
    const parties = []; let tampon = []; let enTampon = 0;
    const vider = async () => {
      if (!enTampon) return;
      const corps = Buffer.concat(tampon); tampon = []; enTampon = 0;
      const n = parties.length + 1;
      parties.push({ n, etag: await stockage.envoyerPartie(cle, uploadId, n, corps) });
    };
    const zip = ZIP.creer(async b => { tampon.push(b); enTampon += b.length; if (enTampon >= PARTIE_ZIP) await vider(); });
    const propre = s => String(s || '').normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40);
    const dossier = propre(`${ev.titre}`) || 'FlashEvent';
    let i = 0;
    for (const m of medias) {
      i++;
      const ext = (MIMES[m.mime] || [, 'bin'])[1];
      const nom = `${dossier}/${String(i).padStart(4, '0')}${m.invite_nom ? ' - ' + propre(m.invite_nom) : ''}.${ext}`;
      const flux = await stockage.lire(m.chemin).catch(e => { if (e.statut === 404) return null; throw e; });
      if (!flux) continue;
      await zip.ajouter(nom, flux, { date: new Date(m.cree_le), tailleMax: Number(m.taille) });
    }
    if (messages.length) {
      const livre = messages.map(g => `${g.auteur} — ${new Date(g.cree_le).toLocaleString('fr-FR', { timeZone: 'Europe/Paris' })}\n${g.texte}\n`).join('\n');
      await zip.ajouter(`${dossier}/Livre d'or.txt`, Buffer.from('﻿' + livre, 'utf8'));
    }
    const taille = await zip.fin();
    await vider();
    await stockage.finMultipart(cle, uploadId, parties);
    await base.requete(`update exports set statut = 'pret', chemin = $2, taille = $3, nb_fichiers = $4, fini_le = now(),
      expire_le = now() + make_interval(days => $5) where id = $1`, [exp.id, cle, taille, i, env.get('EXPORT_JOURS')]);
  } catch (e) {
    console.error(`[flashevent] ZIP ${exp.id} : ${e.message}`);
    if (uploadId) await stockage.annulerMultipart(cle, uploadId).catch(() => {});
    await base.requete("update exports set statut = 'erreur', erreur = $2, fini_le = now() where id = $1", [exp.id, 'La préparation du ZIP a échoué : relance-la dans un instant.']);
  }
  return true;
}

/** Albums expirés : fichiers effacés du stockage puis lignes supprimées ; fichiers des événements supprimés ; ZIP échus effacés. */
async function purger(base) {
  if (!stockage.pret) return;
  const expires = await base.lignes('select id from evenements where expire_le < now() limit 100');
  for (const ev of expires) {
    const cles = await stockage.lister(`e/${ev.id}/`);
    if (cles.length) await stockage.supprimer(cles);
    await base.requete('delete from evenements where id = $1', [ev.id]);
    console.log(`[flashevent] album expiré effacé : ${ev.id} (${cles.length} fichiers)`);
  }
  // Albums dont l'événement n'existe plus (compte supprimé par son titulaire ou depuis l'Atelier) : fichiers orphelins effacés
  const dossiers = await stockage.dossiers('e/');
  const ids = dossiers.map(d => d.slice(2, -1)).filter(id => /^[0-9a-f-]{36}$/.test(id));
  if (ids.length) {
    const vivants = new Set((await base.lignes('select id from evenements where id = any($1::uuid[])', [ids])).map(x => x.id));
    for (const id of ids.filter(x => !vivants.has(x))) {
      const cles = await stockage.lister(`e/${id}/`);
      if (cles.length) await stockage.supprimer(cles);
      console.log(`[flashevent] fichiers d'un événement supprimé effacés : ${id} (${cles.length})`);
    }
  }
  const zips = await base.lignes("select id, chemin from exports where statut = 'pret' and chemin is not null and expire_le < now() limit 500");
  if (zips.length) {
    await stockage.supprimer(zips.map(z => z.chemin));
    await base.requete('update exports set chemin = null where id = any($1::uuid[])', [zips.map(z => z.id)]);
  }
}
