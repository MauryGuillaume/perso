/* app/app.js — Mémoires : un proche pose des questions à un grand-parent, en direct ou par message ; les réponses
   (texte, note vocale importée ou enregistrement) deviennent un livre (PDF). Kit « App complète » 1.6.0 (KIT.md).
   Cadrage validé le 27/11/2026 : CADRAGE.md. Rien de public : tout passe par le compte du proche. */
'use strict';
const pdf = require('./pdf');

const DUREE_MAX_DEFAUT = 20;
const THEMES = ['enfance', 'jeunesse', 'amour', 'famille', 'travail', 'lieux', 'traditions', 'epoque', 'conseils'];
const MIMES_AUDIO = ['audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/mpeg', 'audio/wav'];
const EXTENSIONS = { 'audio/webm': 'webm', 'audio/mp4': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/wav': 'wav' };

/** Type réel d'un fichier d'après ses premiers octets (on ne croit pas le navigateur sur parole). */
function typeReel(b) {
  if (!b || b.length < 12) return null;
  if (b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) return 'image/jpeg';
  if (b.readUInt32BE(0) === 0x1A45DFA3) return 'audio/webm';
  if (b.toString('latin1', 0, 4) === 'OggS') return 'audio/ogg';
  if (b.toString('latin1', 4, 8) === 'ftyp') return 'audio/mp4';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WAVE') return 'audio/wav';
  if (b.toString('latin1', 0, 3) === 'ID3') return 'audio/mpeg';
  if (b[0] === 0xFF && (b[1] & 0xF6) === 0xF0) return 'audio/aac';
  if (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0) return 'audio/mpeg';
  return null;
}

module.exports = {
  nom: 'Mémoires',
  version: '1.0.0',

  variables: [
    { cle: 'FUSEAU', type: 'texte', defaut: 'Europe/Paris', role: 'Fuseau horaire de la « question de la semaine » et du calendrier' },
    { cle: 'AUDIO_MINUTES_MAX', type: 'entier', defaut: String(DUREE_MAX_DEFAUT), role: 'Durée maximale d’un audio importé ou enregistré, en minutes (taille maximale calculée à partir d’elle)' },
    { cle: 'TRANSCRIPTION_URL', type: 'url', role: 'Adresse d’une API de transcription au format Whisper (…/v1/audio/transcriptions : Mistral, Groq, OpenAI) ; vide = transcription automatique éteinte' },
    { cle: 'TRANSCRIPTION_CLE', type: 'texte', secret: true, role: 'Clé de l’API de transcription' },
    { cle: 'TRANSCRIPTION_MODELE', type: 'texte', defaut: 'voxtral-mini-latest', role: 'Modèle de transcription (voxtral-mini-latest chez Mistral, whisper-large-v3-turbo chez Groq, whisper-1 chez OpenAI)' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { livres: 1, transcriptions: 10, photos: 30 },
        avantages: ['Questions et réponses illimitées', 'Relecture et export PDF du livre'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 2.99, an: 24.99 }, essaiJours: 7, limites: {},
        avantages: ['Livres illimités', 'Transcription automatique illimitée', 'Photos illimitées', 'PDF sans la mention « Fait avec Mémoires »', 'Sans publicité'] }
    ]
  },

  tables: {
    livres: { libelle: 'Livres', affichage: 'titre' },
    banque_questions: { libelle: 'Banque de questions', affichage: 'texte' },
    questions: { libelle: 'Questions', affichage: 'texte' },
    reponses: { libelle: 'Réponses', affichage: 'transcription' },
    photos: { libelle: 'Photos', affichage: 'legende' },
    fichiers: { libelle: 'Fichiers (audio et photos)', affichage: 'mime', colonnesMasquees: ['contenu'], lectureSeule: true }
  },

  rgpd: [
    { table: 'livres', colonne: 'proprietaire_id', action: 'supprimer',
      conservation: 'tant que le livre existe ; un livre retiré est effacé 12 mois plus tard, avec ses questions, réponses, enregistrements et photos' }
  ],

  reglages: [
    { cle: 'transcription_active', libelle: 'Transcription automatique active (interrupteur général si le coût dérape)', type: 'booleen', defaut: true },
    { cle: 'livres_retires_mois', libelle: 'Mois avant l’effacement définitif d’un livre retiré', type: 'entier', defaut: 12 },
    { cle: 'message_accueil', libelle: 'Phrase affichée sous « Mes livres » (vide = aucune)', type: 'texte', defaut: '' }
  ],

  /** Effacement quotidien des livres retirés depuis plus de livres_retires_mois. */
  async demarrage({ base }) {
    const purger = async () => {
      try {
        const r = await base.une("select valeur from reglages where cle = 'livres_retires_mois'");
        const mois = Math.max(1, parseInt(r && r.valeur, 10) || 12);
        const res = await base.requete('delete from livres where archive_le is not null and archive_le < now() - make_interval(months => $1)', [mois]);
        if (res.rowCount) console.log(`[memoires] ${res.rowCount} livre(s) retiré(s) effacé(s)`);
      } catch (e) { console.error('[memoires] purge : ' + e.message); }
    };
    await purger();
    setInterval(purger, 24 * 3600e3).unref();
  },

  routes(r, { base, journal, env, erreur, offre }) {
    const texte = (v, max, nom, facultatif) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères maximum.`);
      return s;
    };
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const id = v => { if (!UUID.test(String(v || ''))) throw erreur(404, 'Introuvable.'); return String(v); };
    const reglage = async (cle, defaut) => { const x = await base.une('select valeur from reglages where cle = $1', [cle]); return x && x.valeur !== null ? x.valeur : defaut; };
    const aujourdhui = () => new Intl.DateTimeFormat('en-CA', { timeZone: env.get('FUSEAU') || 'Europe/Paris' }).format(new Date());

    /* ---------- Contrôles d'accès : chaque objet remonte à un livre du compte (sinon 404) ---------- */
    const livreDe = async (ctx, livreId) => {
      const l = await base.une('select * from livres where id = $1 and proprietaire_id = $2 and archive_le is null', [id(livreId), ctx.utilisateur.id]);
      if (!l) throw erreur(404, 'Livre introuvable.');
      return l;
    };
    const questionDe = async (ctx, qid) => {
      const q = await base.une(`select q.*, l.rythme, l.conteur_nom from questions q join livres l on l.id = q.livre_id
        where q.id = $1 and l.proprietaire_id = $2 and l.archive_le is null and q.archive_le is null`, [id(qid), ctx.utilisateur.id]);
      if (!q) throw erreur(404, 'Question introuvable.');
      return q;
    };
    const reponseDe = async (ctx, rid) => {
      const x = await base.une(`select rp.*, q.livre_id, q.texte as question, l.conteur_nom, l.titre as livre_titre from reponses rp
        join questions q on q.id = rp.question_id join livres l on l.id = q.livre_id
        where rp.id = $1 and l.proprietaire_id = $2 and l.archive_le is null and rp.archive_le is null`, [id(rid), ctx.utilisateur.id]);
      if (!x) throw erreur(404, 'Réponse introuvable.');
      return x;
    };
    const photoDe = async (ctx, pid) => {
      const p = await base.une(`select p.* from photos p join livres l on l.id = p.livre_id where p.id = $1 and l.proprietaire_id = $2 and l.archive_le is null`, [id(pid), ctx.utilisateur.id]);
      if (!p) throw erreur(404, 'Photo introuvable.');
      return p;
    };

    /* ---------- Calendrier : chaque question pas encore posée reçoit sa semaine, dans l'ordre ---------- */
    async function planifier(c, livre) {
      const pas = livre.rythme === 'hebdo' ? 7 : livre.rythme === 'quinzaine' ? 14 : 0;
      if (!pas) { await c.query('update questions set prevue_le = null where livre_id = $1 and posee_le is null and prevue_le is not null', [livre.id]); return; }
      await c.query(`with a as (select id, row_number() over (order by ordre, cree_le) - 1 as n from questions
          where livre_id = $1 and posee_le is null and archive_le is null)
        update questions q set prevue_le = greatest($2::date, $3::date) + (a.n * $4)::int from a where q.id = a.id and q.prevue_le is distinct from greatest($2::date, $3::date) + (a.n * $4)::int`,
        [livre.id, livre.debut_le, aujourdhui(), pas]);
    }

    /* ---------- Fichiers ---------- */
    function lireFichier(corps, types, maxOctets) {
      const b64 = String(corps.contenu || '').replace(/^data:[^,]*,/, '');
      if (!b64) throw erreur(400, 'Fichier manquant.');
      const buf = Buffer.from(b64, 'base64');
      if (!buf.length) throw erreur(400, 'Fichier vide.');
      if (buf.length > maxOctets) throw erreur(413, `Fichier trop volumineux (${Math.round(maxOctets / 1e6)} Mo maximum).`);
      const mime = typeReel(buf);
      if (!mime || !types.includes(mime)) throw erreur(400, types.includes('image/jpeg') ? 'Format non reconnu : une photo JPEG est attendue.' : 'Format audio non reconnu (formats acceptés : m4a, mp3, ogg, opus, webm, wav, aac).');
      return { buf, mime };
    }
    const minutesMax = () => Math.max(1, env.get('AUDIO_MINUTES_MAX') || DUREE_MAX_DEFAUT);
    const octetsAudioMax = () => minutesMax() * 60 * 16000;   // ≈ 128 kbit/s : large pour les notes vocales et dictaphones

    /* ---------- Transcription automatique (API au format Whisper, appel direct, sans dépendance) ---------- */
    const transcriptionPossible = async () => !!(env.get('TRANSCRIPTION_URL') && env.get('TRANSCRIPTION_CLE')) && (await reglage('transcription_active', true)) !== false;
    const transcriptionsDuLivre = async livreId => (await base.une(`select count(*)::int as n from reponses rp join questions q on q.id = rp.question_id
      where q.livre_id = $1 and rp.transcription_statut <> 'aucune'`, [livreId])).n;
    async function transcrire(reponseId) {
      const f = await base.une('select f.contenu, f.mime from reponses rp join fichiers f on f.id = rp.audio_id where rp.id = $1', [reponseId]);
      if (!f) return;
      try {
        const form = new FormData();
        form.append('file', new Blob([f.contenu], { type: f.mime }), 'reponse.' + (EXTENSIONS[f.mime] || 'audio'));
        form.append('model', env.get('TRANSCRIPTION_MODELE') || 'voxtral-mini-latest');
        form.append('language', 'fr');
        const res = await fetch(env.get('TRANSCRIPTION_URL'), { method: 'POST', headers: { Authorization: 'Bearer ' + env.get('TRANSCRIPTION_CLE') }, body: form, signal: AbortSignal.timeout(180e3) });
        const donnees = await res.json().catch(() => ({}));
        if (!res.ok || typeof donnees.text !== 'string') throw new Error(`réponse ${res.status} ${JSON.stringify(donnees).slice(0, 200)}`);
        await base.requete(`update reponses set transcription_statut = 'faite',
          transcription = case when coalesce(transcription, '') = '' then $2 else transcription || E'\\n\\n' || $2 end where id = $1`, [reponseId, donnees.text.trim().slice(0, 19000)]);
      } catch (e) {
        console.error(`[memoires] transcription ${reponseId} : ${e.message}`);
        await base.requete("update reponses set transcription_statut = 'echec' where id = $1", [reponseId]).catch(() => {});
      }
    }
    async function lancerTranscription(ctx, reponseId, livreId, imposee) {
      if (!(await transcriptionPossible())) { if (imposee) throw erreur(503, 'La transcription automatique n’est pas branchée. Tu peux taper ou dicter le texte en réécoutant.'); return false; }
      const deja = await transcriptionsDuLivre(livreId);
      if (imposee) await offre.limite(ctx, 'transcriptions', deja);
      else if (deja >= await offre.limiteDe(ctx, 'transcriptions')) return false;
      await base.requete("update reponses set transcription_statut = 'en_cours' where id = $1", [reponseId]);
      transcrire(reponseId);
      return true;
    }

    /* ---------- Livres ---------- */
    const RESUME_LIVRE = `select l.id, l.titre, l.conteur_nom, l.rythme, l.debut_le::text as debut_le, l.fin_prevue_le::text as fin_prevue_le, l.cree_le,
        (select count(*)::int from questions q where q.livre_id = l.id and q.archive_le is null) as questions,
        (select count(distinct q.id)::int from questions q join reponses rp on rp.question_id = q.id and rp.archive_le is null where q.livre_id = l.id and q.archive_le is null) as repondues,
        (select count(*)::int from reponses rp join questions q on q.id = rp.question_id where q.livre_id = l.id and q.archive_le is null and rp.archive_le is null and not rp.relue) as a_relire,
        (select count(*)::int from reponses rp join questions q on q.id = rp.question_id where q.livre_id = l.id and q.archive_le is null and rp.archive_le is null and rp.relue) as validees,
        (select count(*)::int from photos p where p.livre_id = l.id) as photos,
        (select p.id from photos p where p.livre_id = l.id order by p.ordre, p.cree_le limit 1) as photo_id,
        (select json_build_object('id', q.id, 'texte', q.texte, 'prevue_le', q.prevue_le) from questions q
          where q.livre_id = l.id and q.archive_le is null and q.posee_le is null order by q.ordre, q.cree_le limit 1) as prochaine
      from livres l`;

    r.get('/api/livres', async (req, ctx) => {
      const livres = await base.lignes(`${RESUME_LIVRE} where l.proprietaire_id = $1 and l.archive_le is null order by l.cree_le`, [ctx.utilisateur.id]);
      const photos = await base.lignes(`select p.id, p.legende, p.livre_id from photos p join livres l on l.id = p.livre_id
        where l.proprietaire_id = $1 and l.archive_le is null order by p.cree_le desc limit 3`, [ctx.utilisateur.id]);
      return { livres, photos, message: await reglage('message_accueil', ''), transcription: await transcriptionPossible(), audio_minutes_max: minutesMax() };
    });

    r.post('/api/livres', async (req, ctx) => {
      const c = ctx.corps;
      const titre = texte(c.titre, 100, 'Le titre');
      const conteur = texte(c.conteur_nom, 60, 'Le prénom du conteur');
      const rythme = ['hebdo', 'quinzaine', 'libre'].includes(c.rythme) ? c.rythme : 'hebdo';
      const nb = (await base.une('select count(*)::int as n from livres where proprietaire_id = $1 and archive_le is null', [ctx.utilisateur.id])).n;
      await offre.limite(ctx, 'livres', nb);
      const debut = aujourdhui();
      const livre = await base.une(`insert into livres (proprietaire_id, titre, conteur_nom, rythme, debut_le, fin_prevue_le)
        values ($1, $2, $3, $4, $5::date, ($5::date + interval '1 year')::date) returning *`, [ctx.utilisateur.id, titre, conteur, rythme, debut]);
      await journal(ctx, 'livre_cree', livre.id);
      return { livre };
    });

    r.get('/api/livres/:id', async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      return { livre: await base.une(`${RESUME_LIVRE} where l.id = $1`, [l.id]), transcription: await transcriptionPossible() };
    });

    r.patch('/api/livres/:id', async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      const c = ctx.corps;
      const titre = c.titre !== undefined ? texte(c.titre, 100, 'Le titre') : l.titre;
      const conteur = c.conteur_nom !== undefined ? texte(c.conteur_nom, 60, 'Le prénom du conteur') : l.conteur_nom;
      const rythme = c.rythme !== undefined ? (['hebdo', 'quinzaine', 'libre'].includes(c.rythme) ? c.rythme : l.rythme) : l.rythme;
      const fin = c.fin_prevue_le !== undefined ? (c.fin_prevue_le || null) : l.fin_prevue_le;
      const livre = await base.transaction(async t => {
        const x = (await t.query('update livres set titre = $2, conteur_nom = $3, rythme = $4, fin_prevue_le = $5 where id = $1 returning *', [l.id, titre, conteur, rythme, fin])).rows[0];
        await planifier(t, x);
        return x;
      });
      return { livre };
    });

    r.delete('/api/livres/:id', async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      await base.requete('update livres set archive_le = now() where id = $1', [l.id]);
      await journal(ctx, 'livre_retire', l.id);
      return { ok: true };
    });

    /* ---------- Banque de questions ---------- */
    r.get('/api/banque', async (req, ctx) => {
      const theme = THEMES.includes(ctx.query.theme) ? ctx.query.theme : '';
      const livreId = UUID.test(String(ctx.query.livre || '')) ? ctx.query.livre : null;
      if (livreId) await livreDe(ctx, livreId);
      return { themes: THEMES, questions: await base.lignes(`select b.id, b.theme, b.texte from banque_questions b
        where b.actif and ($1 = '' or b.theme = $1)
          and ($2::uuid is null or not exists (select 1 from questions q where q.livre_id = $2::uuid and q.banque_id = b.id and q.archive_le is null))
        order by array_position($3::text[], b.theme), b.ordre, b.texte`, [theme, livreId, THEMES]) };
    });

    /* ---------- Questions ---------- */
    r.get('/api/livres/:id/questions', async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      return { livre: { id: l.id, titre: l.titre, conteur_nom: l.conteur_nom, rythme: l.rythme }, questions: await base.lignes(`select q.id, q.texte, q.ordre, q.prevue_le::text as prevue_le, q.posee_le, q.canal,
          (select count(*)::int from reponses rp where rp.question_id = q.id and rp.archive_le is null) as reponses,
          (select count(*)::int from reponses rp where rp.question_id = q.id and rp.archive_le is null and rp.relue) as validees
        from questions q where q.livre_id = $1 and q.archive_le is null order by q.ordre, q.cree_le`, [l.id]) };
    });

    r.post('/api/livres/:id/questions', async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      const ids = Array.isArray(ctx.corps.banque_ids) ? ctx.corps.banque_ids.filter(x => UUID.test(String(x))).slice(0, 100) : [];
      const libre = ids.length ? null : texte(ctx.corps.texte, 300, 'La question');
      const ajoutees = await base.transaction(async t => {
        const depart = (await t.query('select coalesce(max(ordre), 0)::int as n from questions where livre_id = $1', [l.id])).rows[0].n;
        let rows;
        if (libre) rows = (await t.query('insert into questions (livre_id, texte, ordre) values ($1, $2, $3) returning id, texte', [l.id, libre, depart + 1])).rows;
        else rows = (await t.query(`insert into questions (livre_id, texte, banque_id, ordre)
            select $1, b.texte, b.id, $2 + row_number() over (order by array_position($3::uuid[], b.id))
            from banque_questions b where b.id = any($3::uuid[]) and b.actif
              and not exists (select 1 from questions q where q.livre_id = $1 and q.banque_id = b.id and q.archive_le is null)
            returning id, texte`, [l.id, depart, ids])).rows;
        await planifier(t, l);
        return rows;
      });
      return { questions: ajoutees };
    });

    r.patch('/api/questions/:id', async (req, ctx) => {
      const q = await questionDe(ctx, ctx.params.id);
      const c = ctx.corps;
      const txt = c.texte !== undefined ? texte(c.texte, 300, 'La question') : q.texte;
      const question = await base.transaction(async t => {
        if (c.deplacer === 'haut' || c.deplacer === 'bas') {
          const voisin = (await t.query(`select id, ordre from questions where livre_id = $1 and archive_le is null and id <> $2
            and (ordre, cree_le) ${c.deplacer === 'haut' ? '<' : '>'} ($3, $4) order by ordre ${c.deplacer === 'haut' ? 'desc' : 'asc'}, cree_le ${c.deplacer === 'haut' ? 'desc' : 'asc'} limit 1`,
            [q.livre_id, q.id, q.ordre, q.cree_le])).rows[0];
          if (voisin) {
            const o1 = voisin.ordre === q.ordre ? (c.deplacer === 'haut' ? q.ordre - 1 : q.ordre + 1) : voisin.ordre;
            await t.query('update questions set ordre = $2 where id = $1', [voisin.id, q.ordre]);
            await t.query('update questions set ordre = $2 where id = $1', [q.id, o1]);
          }
        }
        const x = (await t.query('update questions set texte = $2 where id = $1 returning *', [q.id, txt])).rows[0];
        await planifier(t, (await t.query('select * from livres where id = $1', [q.livre_id])).rows[0]);
        return x;
      });
      return { question };
    });

    r.delete('/api/questions/:id', async (req, ctx) => {
      const q = await questionDe(ctx, ctx.params.id);
      await base.transaction(async t => {
        await t.query('update questions set archive_le = now() where id = $1', [q.id]);
        await planifier(t, (await t.query('select * from livres where id = $1', [q.livre_id])).rows[0]);
      });
      return { ok: true };
    });

    r.get('/api/questions/:id', async (req, ctx) => {
      const q = await questionDe(ctx, ctx.params.id);
      return {
        question: { id: q.id, texte: q.texte, livre_id: q.livre_id, conteur_nom: q.conteur_nom, posee_le: q.posee_le, canal: q.canal },
        reponses: await base.lignes(`select id, source, duree_s, audio_id, transcription, transcription_statut, relue, cree_le from reponses
          where question_id = $1 and archive_le is null order by cree_le`, [q.id]),
        transcription: await transcriptionPossible(), audio_minutes_max: minutesMax()
      };
    });

    r.post('/api/questions/:id/posee', async (req, ctx) => {
      const q = await questionDe(ctx, ctx.params.id);
      const canal = ctx.corps.canal === 'message' ? 'message' : 'direct';
      await base.transaction(async t => {
        await t.query('update questions set posee_le = coalesce(posee_le, now()), canal = $2 where id = $1', [q.id, canal]);
        await planifier(t, (await t.query('select * from livres where id = $1', [q.livre_id])).rows[0]);
      });
      return { ok: true };
    });

    /* ---------- Réponses ---------- */
    r.post('/api/questions/:id/reponses', { limite: 32e6 }, async (req, ctx) => {
      const q = await questionDe(ctx, ctx.params.id);
      const c = ctx.corps;
      let reponse;
      if (c.contenu) {
        const { buf, mime } = lireFichier(c, MIMES_AUDIO, octetsAudioMax());
        const duree = Math.max(0, Math.min(minutesMax() * 60 + 30, Math.round(Number(c.duree_s) || 0)));
        if (Number(c.duree_s) > minutesMax() * 60 + 30) throw erreur(413, `Audio trop long : ${minutesMax()} minutes maximum.`);
        const source = c.source === 'enregistrement' ? 'enregistrement' : 'import';
        reponse = await base.transaction(async t => {
          const f = (await t.query('insert into fichiers (livre_id, type, mime, taille, contenu) values ($1, $2, $3, $4, $5) returning id', [q.livre_id, 'audio', mime, buf.length, buf])).rows[0];
          const x = (await t.query(`insert into reponses (question_id, source, audio_id, duree_s, transcription) values ($1, $2, $3, $4, $5)
            returning id, source, duree_s, audio_id, transcription, transcription_statut, relue, cree_le`, [q.id, source, f.id, duree, texte(c.texte, 20000, 'Le texte', true)])).rows[0];
          await t.query("update questions set posee_le = coalesce(posee_le, now()), canal = coalesce(canal, $2) where id = $1", [q.id, source === 'import' ? 'message' : 'direct']);
          return x;
        });
        reponse.transcription_lancee = await lancerTranscription(ctx, reponse.id, q.livre_id, false);
      } else {
        const t_ = texte(c.texte, 20000, 'La réponse');
        reponse = await base.transaction(async t => {
          const x = (await t.query(`insert into reponses (question_id, source, transcription, relue) values ($1, 'texte', $2, $3)
            returning id, source, duree_s, audio_id, transcription, transcription_statut, relue, cree_le`, [q.id, t_, !!c.relue])).rows[0];
          await t.query("update questions set posee_le = coalesce(posee_le, now()), canal = coalesce(canal, $2) where id = $1", [q.id, c.canal === 'message' ? 'message' : 'direct']);
          return x;
        });
      }
      await base.transaction(async t => planifier(t, (await t.query('select * from livres where id = $1', [q.livre_id])).rows[0]));
      return { reponse };
    });

    r.get('/api/reponses', async (req, ctx) => {
      const livreId = UUID.test(String(ctx.query.livre || '')) ? ctx.query.livre : null;
      return { reponses: await base.lignes(`select rp.id, rp.source, rp.duree_s, rp.transcription_statut, rp.relue, rp.cree_le,
          left(coalesce(rp.transcription, ''), 160) as extrait, q.id as question_id, q.texte as question, l.id as livre_id, l.conteur_nom, l.titre as livre_titre
        from reponses rp join questions q on q.id = rp.question_id join livres l on l.id = q.livre_id
        where l.proprietaire_id = $1 and l.archive_le is null and q.archive_le is null and rp.archive_le is null
          and ($2::uuid is null or l.id = $2::uuid) and ($3 = '' or not rp.relue)
        order by rp.relue, q.ordre, rp.cree_le limit 300`, [ctx.utilisateur.id, livreId, ctx.query.a_relire === '1' ? '1' : '']) };
    });

    r.get('/api/reponses/:id', async (req, ctx) => {
      const x = await reponseDe(ctx, ctx.params.id);
      const photos = await base.lignes('select id, legende from photos where question_id = $1 order by ordre, cree_le', [x.question_id]);
      return { reponse: x, photos, transcription: await transcriptionPossible() };
    });

    r.patch('/api/reponses/:id', async (req, ctx) => {
      const x = await reponseDe(ctx, ctx.params.id);
      const c = ctx.corps;
      const txt = c.transcription !== undefined ? texte(c.transcription, 20000, 'Le texte', true) : x.transcription;
      const relue = c.relue !== undefined ? !!c.relue : x.relue;
      if (relue && !txt) throw erreur(400, 'Écris le texte de l’histoire avant de la valider pour le livre.');
      const reponse = await base.une('update reponses set transcription = $2, relue = $3 where id = $1 returning id, transcription, relue, transcription_statut', [x.id, txt, relue]);
      return { reponse };
    });

    r.delete('/api/reponses/:id', async (req, ctx) => {
      const x = await reponseDe(ctx, ctx.params.id);
      await base.transaction(async t => {
        await t.query('update reponses set archive_le = now(), audio_id = null where id = $1', [x.id]);
        if (x.audio_id) await t.query('delete from fichiers where id = $1', [x.audio_id]);
      });
      await journal(ctx, 'reponse_ecartee', x.id);
      return { ok: true };
    });

    r.post('/api/reponses/:id/transcrire', async (req, ctx) => {
      const x = await reponseDe(ctx, ctx.params.id);
      if (!x.audio_id) throw erreur(400, 'Cette réponse n’a pas d’enregistrement audio.');
      if (x.transcription_statut === 'en_cours') return { statut: 'en_cours' };
      await lancerTranscription(ctx, x.id, x.livre_id, true);
      return { statut: 'en_cours' };
    });

    /* ---------- Fichiers (audio, photos) : lecture par le propriétaire seulement ---------- */
    r.get('/api/fichiers/:id', async (req, ctx) => {
      const f = await base.une(`select f.id, f.mime, f.taille from fichiers f join livres l on l.id = f.livre_id
        where f.id = $1 and l.proprietaire_id = $2`, [id(ctx.params.id), ctx.utilisateur.id]);
      if (!f) throw erreur(404, 'Fichier introuvable.');
      const plage = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
      let debut = 0, fin = f.taille - 1;
      if (plage) {
        if (plage[1] === '' && plage[2] !== '') debut = Math.max(0, f.taille - Number(plage[2]));
        else { debut = Number(plage[1] || 0); if (plage[2] !== '') fin = Math.min(fin, Number(plage[2])); }
        if (debut > fin || debut >= f.taille) { ctx.res.writeHead(416, { 'Content-Range': `bytes */${f.taille}` }); return ctx.res.end(); }
      }
      const morceau = (await base.une('select substring(contenu from $2 for $3) as b from fichiers where id = $1', [f.id, debut + 1, fin - debut + 1])).b;
      ctx.res.writeHead(plage ? 206 : 200, Object.assign({ 'Content-Type': f.mime, 'Content-Length': morceau.length, 'Accept-Ranges': 'bytes',
        'Cache-Control': 'private, max-age=86400', 'Content-Disposition': 'inline' }, plage ? { 'Content-Range': `bytes ${debut}-${fin}/${f.taille}` } : {}));
      ctx.res.end(morceau);
    });

    /* ---------- Photos ---------- */
    r.get('/api/livres/:id/photos', async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      return { photos: await base.lignes(`select p.id, p.legende, p.question_id, q.texte as question, p.ordre from photos p
          left join questions q on q.id = p.question_id where p.livre_id = $1 order by p.ordre, p.cree_le`, [l.id]),
        questions: await base.lignes('select id, texte from questions where livre_id = $1 and archive_le is null order by ordre, cree_le', [l.id]) };
    });

    r.post('/api/livres/:id/photos', { limite: 5e6 }, async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      const nb = (await base.une('select count(*)::int as n from photos where livre_id = $1', [l.id])).n;
      await offre.limite(ctx, 'photos', nb);
      const { buf, mime } = lireFichier(ctx.corps, ['image/jpeg'], 3.5e6);
      const legende = texte(ctx.corps.legende, 300, 'La légende', true);
      let questionId = null;
      if (ctx.corps.question_id) { const q = await questionDe(ctx, ctx.corps.question_id); if (q.livre_id !== l.id) throw erreur(400, 'Cette histoire n’est pas dans ce livre.'); questionId = q.id; }
      const photo = await base.transaction(async t => {
        const f = (await t.query('insert into fichiers (livre_id, type, mime, taille, contenu) values ($1, $2, $3, $4, $5) returning id', [l.id, 'photo', mime, buf.length, buf])).rows[0];
        return (await t.query('insert into photos (livre_id, fichier_id, legende, question_id, ordre) values ($1, $2, $3, $4, $5) returning id, legende, question_id',
          [l.id, f.id, legende, questionId, nb + 1])).rows[0];
      });
      return { photo };
    });

    r.get('/api/photos/:id/image', async (req, ctx) => {
      const p = await photoDe(ctx, ctx.params.id);
      const f = await base.une('select mime, contenu from fichiers where id = $1', [p.fichier_id]);
      ctx.res.writeHead(200, { 'Content-Type': f.mime, 'Content-Length': f.contenu.length, 'Cache-Control': 'private, max-age=86400' });
      ctx.res.end(f.contenu);
    });

    r.patch('/api/photos/:id', async (req, ctx) => {
      const p = await photoDe(ctx, ctx.params.id);
      const c = ctx.corps;
      const legende = c.legende !== undefined ? texte(c.legende, 300, 'La légende', true) : p.legende;
      let questionId = p.question_id;
      if (c.question_id !== undefined) {
        if (!c.question_id) questionId = null;
        else { const q = await questionDe(ctx, c.question_id); if (q.livre_id !== p.livre_id) throw erreur(400, 'Cette histoire n’est pas dans ce livre.'); questionId = q.id; }
      }
      return { photo: await base.une('update photos set legende = $2, question_id = $3 where id = $1 returning id, legende, question_id', [p.id, legende, questionId]) };
    });

    r.delete('/api/photos/:id', async (req, ctx) => {
      const p = await photoDe(ctx, ctx.params.id);
      await base.requete('delete from fichiers where id = $1', [p.fichier_id]);   // la photo suit (cascade)
      return { ok: true };
    });

    /* ---------- Le livre : contenu de l'aperçu et PDF ---------- */
    async function contenuLivre(l) {
      const histoires = await base.lignes(`select q.id, q.texte as question, string_agg(rp.transcription, E'\\n\\n' order by rp.cree_le) as texte
        from questions q join reponses rp on rp.question_id = q.id and rp.relue and rp.archive_le is null and coalesce(rp.transcription, '') <> ''
        where q.livre_id = $1 and q.archive_le is null group by q.id order by min(q.ordre), min(q.cree_le)`, [l.id]);
      const photos = await base.lignes('select id, fichier_id, legende, question_id from photos where livre_id = $1 order by ordre, cree_le', [l.id]);
      return { histoires, photos };
    }
    const avecMention = async ctx => { const p = (await offre.palierDe(ctx.utilisateur)).palier; return offre.rang(p.id) < offre.rang('premium'); };

    r.get('/api/livres/:id/apercu', async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      const { histoires, photos } = await contenuLivre(l);
      return { livre: { id: l.id, titre: l.titre, conteur_nom: l.conteur_nom }, auteur: ctx.utilisateur.nom || '', histoires,
        photos: photos.map(p => ({ id: p.id, legende: p.legende, question_id: p.question_id })), mention: await avecMention(ctx) };
    });

    r.post('/api/livres/:id/pdf', async (req, ctx) => {
      const l = await livreDe(ctx, ctx.params.id);
      const { histoires, photos } = await contenuLivre(l);
      if (!histoires.length && !photos.length) throw erreur(400, 'Le livre est encore vide : valide au moins une histoire pour le télécharger.');
      const images = {};
      for (const p of photos) images[p.id] = (await base.une('select contenu from fichiers where id = $1', [p.fichier_id])).contenu;
      const fichier = pdf.livre({ titre: l.titre, conteur: l.conteur_nom, auteur: ctx.utilisateur.nom || '', annee: new Date().getFullYear(),
        histoires, photos: photos.map(p => ({ id: p.id, legende: p.legende, question_id: p.question_id, jpeg: images[p.id] })), mention: await avecMention(ctx) });
      await journal(ctx, 'livre_pdf', l.id);
      const nom = (l.titre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'livre') + '.pdf';
      ctx.res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': fichier.length, 'Content-Disposition': `attachment; filename="${nom}"`, 'Cache-Control': 'no-store' });
      ctx.res.end(fichier);
    });
  }
};
