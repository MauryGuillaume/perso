/* app/app.js — Buzzup : quiz en direct entre amis et en famille. Kit « App complète » 1.6 (KIT.md).
   Un hôte (avec compte) ouvre un salon, les joueurs (sans compte) rejoignent avec un code à 4 chiffres sur /jouer.html,
   les questions arrivent en direct (flux SSE : le socle n'a pas de WebSocket), points selon la rapidité, classement,
   mode équipes, format buzzer. Les packs de questions sont chargés au démarrage depuis db/questions/*.json.
   Offre : Gratuit (3 thèmes, 10 questions par partie, échantillon fixe de 50 questions, sans pub) / Premium 4 €/semaine (tout).
   Routes publiques (/api/salons/…) : justifiées dans le README (joueurs sans compte, code + jeton de joueur). */
'use strict';
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const AVATARS = ['chat', 'chien', 'lapin', 'renard', 'ours', 'panda', 'koala', 'tigre', 'lion', 'grenouille', 'singe', 'chouette'];
const ICONES = ['etoile', 'coeur', 'cinema', 'musique', 'anime', 'mode', 'people', 'serie', 'sport', 'monde', 'manette', 'maison'];
const DIFFICULTES = ['facile', 'moyen', 'difficile'];
const EN_COURS = ['attente', 'question', 'correction'];
const EQUIPES = ['Les Renards', 'Les Chouettes', 'Les Loups', 'Les Hérissons'];
const BUZZ_MS = 5000;
const POINTS_BUZZ = 1000, MALUS_BUZZ = 250;
const COOKIE = 'buzzup_joueur';

module.exports = {
  nom: 'Buzzup',
  version: '1.1.0',

  variables: [
    { cle: 'ANTHROPIC_API_KEY', type: 'texte', secret: true, role: 'Clé de l’API Claude pour les brouillons de quiz ; vide = génération IA éteinte (coût nul)' },
    { cle: 'IA_MODELE', type: 'texte', defaut: 'claude-haiku-5-5', role: 'Modèle Claude des brouillons de quiz (claude-haiku-5-5 ≈ 0,1 centime par quiz ; claude-opus-5-5 plus juste, ≈ 4 centimes)' },
    { cle: 'IA_GENERATIONS_JOUR', type: 'entier', defaut: '5', role: 'Brouillons IA par compte et par jour' },
    { cle: 'IA_GENERATIONS_JOUR_MAX', type: 'entier', defaut: '200', role: 'Plafond de brouillons IA par jour pour toute l’app (garde-fou du coût)' },
    { cle: 'IA_DELAI_MS', type: 'entier', defaut: '45000', role: 'Attente maximale de l’IA, en millisecondes' },
    { cle: 'JOUEURS_MAX', type: 'entier', defaut: '20', role: 'Joueurs par salon, hôte compris' },
    { cle: 'PARTIES_JOURS', type: 'entier', defaut: '90', role: 'Conservation des parties terminées, en jours (puis effacées avec leurs joueurs)' },
    { cle: 'FUSEAU', type: 'texte', defaut: 'Europe/Paris', role: 'Fuseau du changement de jour des quotas IA' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: false, limites: { themes: 3, questions_par_partie: 10, questions: 50 },
        avantages: ['3 thèmes : Culture générale, Cinéma, Musique', 'Salon jusqu’à 20 joueurs, équipes et buzzer'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { semaine: 4 }, limites: {},
        avantages: ['Les 10 thèmes et leurs 3 000 questions', 'Jusqu’à 30 questions par partie', 'Tes propres quiz, sans limite', 'Nouvelles questions régulièrement'] }
    ],
    libellesLimites: { themes: ['thème', 'thèmes'], questions_par_partie: ['question par partie', 'questions par partie'], questions: ['question jouable', 'questions jouables'] }
  },

  tables: {
    quiz: { libelle: 'Quiz et packs', affichage: 'titre' },
    questions: { libelle: 'Questions', affichage: 'texte' },
    parties: { libelle: 'Parties', affichage: 'titre', colonnesLectureSeule: ['tirage'] },
    joueurs_partie: { libelle: 'Joueurs des parties', affichage: 'pseudo', colonnesMasquees: ['jeton_empreinte'] },
    reponses: { libelle: 'Réponses', affichage: 'cree_le', lectureSeule: true },
    usage_ia: { libelle: 'Consommation IA', affichage: 'jour', lectureSeule: true }
  },

  rgpd: [
    { table: 'quiz', colonne: 'auteur_id', action: 'supprimer', conservation: 'tant que le compte existe' },
    { table: 'parties', colonne: 'hote_id', action: 'supprimer', conservation: '90 jours après la partie (joueurs et réponses compris)' },
    { table: 'joueurs_partie', colonne: 'compte_id', action: 'anonymiser', colonnes: ['compte_id'], conservation: '90 jours après la partie' },
    { table: 'usage_ia', colonne: 'compte_id', action: 'supprimer', conservation: '13 mois' }
  ],

  reglages: [
    { cle: 'ia_active', libelle: 'Brouillons de quiz par l’IA (seulement si ANTHROPIC_API_KEY est définie)', type: 'booleen', defaut: true },
    { cle: 'message_accueil', libelle: 'Phrase sous le titre de l’accueil', type: 'texte', defaut: 'Lance une partie, tout le monde joue avec son téléphone.' }
  ],

  /* ---------- Démarrage : packs de questions, reprise des chronos, purges ---------- */
  async demarrage({ base, env }) {
    await chargerPacks(base);
    const enCours = await base.lignes(`select id, question_fin_le from parties where etat = 'question'`);
    for (const p of enCours) programmerFin(base, p.id, p.question_fin_le);
    const purger = async () => {
      try {
        await base.requete(`update parties set etat = 'abandonnee', termine_le = now() where etat in ('attente', 'question', 'correction') and modifie_le < now() - interval '2 hours'`);
        await base.requete(`delete from parties where etat in ('terminee', 'abandonnee') and coalesce(termine_le, modifie_le) < now() - make_interval(days => $1)`, [env.get('PARTIES_JOURS')]);
        await base.requete(`delete from usage_ia where jour < (now() - interval '13 months')::date`);
        for (const [id, s] of salons) if (!s.flux.size && !s.buzz) salons.delete(id);
      } catch (e) { console.error('[buzzup] purge : ' + e.message); }
    };
    await purger();
    setInterval(purger, 3600e3).unref();
  },

  routes(r, { base, journal, env, erreur, offre }) {
    const texte = (v, min, max, nom) => {
      const s = String(v == null ? '' : v).trim();
      if (s.length < min) throw erreur(400, min <= 1 ? `${nom} est obligatoire.` : `${nom} : ${min} caractères au moins.`);
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères au plus.`);
      return s;
    };
    const entier = (v, min, max, defaut) => { const n = parseInt(v, 10); return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : defaut; };
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const uuid = (v, quoi) => { if (!UUID.test(String(v || ''))) throw erreur(404, `${quoi} introuvable.`); return String(v); };

    /* ===== Packs (thèmes Buzzup) ===== */
    async function packs(ctx) {
      const lim = await offre.limiteDe(ctx, 'themes');
      const echantillon = Number.isFinite(await offre.limiteDe(ctx, 'questions'));
      const l = await base.lignes(`select q.id, q.code, q.titre, q.theme, q.description, q.icone, q.ordre,
          count(x.id)::int as total,
          count(x.id) filter (where x.echantillon)::int as echantillon,
          count(x.id) filter (where x.difficulte = 'facile')::int as facile,
          count(x.id) filter (where x.difficulte = 'moyen')::int as moyen,
          count(x.id) filter (where x.difficulte = 'difficile')::int as difficile
        from quiz q left join questions x on x.quiz_id = q.id and x.verifiee
        where q.sorte = 'pack' and q.statut = 'pret' and q.archive_le is null
        group by q.id order by q.ordre, q.titre`);
      return l.map((p, i) => Object.assign(p, { accessible: i < lim, jouables: echantillon ? p.echantillon : p.total }));
    }
    r.get('/api/packs', async (req, ctx) => ({ packs: await packs(ctx), echantillon: Number.isFinite(await offre.limiteDe(ctx, 'questions')) }));

    r.get('/api/packs/:id/apercu', async (req, ctx) => {
      const id = uuid(ctx.params.id, 'Thème');
      const p = (await packs(ctx)).find(x => x.id === id);
      if (!p) throw erreur(404, 'Thème introuvable.');
      const exemples = await base.lignes(`select texte, choix, difficulte from questions where quiz_id = $1 and verifiee
        and ($2::boolean is false or echantillon) order by md5(id::text || current_date::text) limit 3`, [id, !p.accessible || Number.isFinite(await offre.limiteDe(ctx, 'questions'))]);
      return { pack: p, exemples };
    });

    /* ===== Mes quiz (Premium) ===== */
    const monQuiz = async (ctx, id) => {
      const q = await base.une('select * from quiz where id = $1 and auteur_id = $2 and archive_le is null', [uuid(id, 'Quiz'), ctx.utilisateur.id]);
      if (!q) throw erreur(404, 'Quiz introuvable.');
      return q;
    };
    const majStatut = async quizId => base.requete(`update quiz set statut = case when (select count(*) from questions where quiz_id = $1) >= 5
        and not exists (select 1 from questions where quiz_id = $1 and not verifiee) then 'pret' else 'brouillon' end where id = $1`, [quizId]);
    const lireQuestion = c => {
      const choix = (Array.isArray(c.choix) ? c.choix : []).map(x => String(x == null ? '' : x).trim()).filter(Boolean);
      if (choix.length < 2 || choix.length > 4) throw erreur(400, 'Propose 2 à 4 réponses.');
      if (choix.some(x => x.length > 80)) throw erreur(400, 'Une réponse : 80 caractères au plus.');
      if (new Set(choix.map(x => x.toLowerCase())).size !== choix.length) throw erreur(400, 'Deux réponses sont identiques.');
      const bonne = parseInt(c.bonne, 10);
      if (!(bonne >= 0 && bonne < choix.length)) throw erreur(400, 'Indique la bonne réponse.');
      return { texte: texte(c.texte, 5, 220, 'La question'), choix, bonne,
        difficulte: DIFFICULTES.includes(c.difficulte) ? c.difficulte : 'moyen',
        explication: String(c.explication || '').trim().slice(0, 240) || null };
    };

    r.get('/api/quiz', async (req, ctx) => ({
      quiz: await base.lignes(`select q.id, q.titre, q.theme, q.icone, q.statut, q.origine, q.modifie_le,
          (select count(*)::int from questions x where x.quiz_id = q.id) as questions,
          (select count(*)::int from questions x where x.quiz_id = q.id and not x.verifiee) as a_relire
        from quiz q where q.auteur_id = $1 and q.archive_le is null order by q.modifie_le desc`, [ctx.utilisateur.id]),
      premium: await offre.exiger(ctx, 'premium').then(() => true, () => false)
    }));

    r.post('/api/quiz', { palier: 'premium' }, async (req, ctx) => {
      const quiz = await base.une(`insert into quiz (auteur_id, sorte, titre, theme, description, icone, origine)
        values ($1, 'perso', $2, $3, $4, $5, 'manuel') returning *`,
      [ctx.utilisateur.id, texte(ctx.corps.titre, 1, 80, 'Le titre'), texte(ctx.corps.theme || ctx.corps.titre, 1, 40, 'Le thème'),
        String(ctx.corps.description || '').trim().slice(0, 200) || null, ICONES.includes(ctx.corps.icone) ? ctx.corps.icone : 'etoile']);
      return { quiz };
    });

    r.get('/api/quiz/:id', async (req, ctx) => {
      const quiz = await monQuiz(ctx, ctx.params.id);
      quiz.questions = await base.lignes('select id, ordre, texte, choix, bonne, difficulte, explication, verifiee from questions where quiz_id = $1 order by ordre, cree_le', [quiz.id]);
      return { quiz };
    });

    r.put('/api/quiz/:id', { palier: 'premium' }, async (req, ctx) => {
      const q = await monQuiz(ctx, ctx.params.id);
      const quiz = await base.une(`update quiz set titre = $2, theme = $3, description = $4, icone = $5 where id = $1 returning *`,
        [q.id, texte(ctx.corps.titre, 1, 80, 'Le titre'), texte(ctx.corps.theme, 1, 40, 'Le thème'),
          String(ctx.corps.description || '').trim().slice(0, 200) || null, ICONES.includes(ctx.corps.icone) ? ctx.corps.icone : q.icone]);
      return { quiz };
    });

    r.delete('/api/quiz/:id', async (req, ctx) => {
      const q = await monQuiz(ctx, ctx.params.id);
      await base.requete('update quiz set archive_le = now() where id = $1', [q.id]);
      await journal(ctx, 'quiz_archive', q.id);
      return { ok: true };
    });

    r.post('/api/quiz/:id/questions', { palier: 'premium' }, async (req, ctx) => {
      const q = await monQuiz(ctx, ctx.params.id);
      const c = lireQuestion(ctx.corps);
      const n = await base.une('select count(*)::int as n, coalesce(max(ordre), 0) as m from questions where quiz_id = $1', [q.id]);
      if (n.n >= 100) throw erreur(400, '100 questions au plus par quiz.');
      const question = await base.une(`insert into questions (quiz_id, ordre, texte, choix, bonne, difficulte, explication, verifiee)
        values ($1, $2, $3, $4, $5, $6, $7, true) returning *`, [q.id, n.m + 1, c.texte, JSON.stringify(c.choix), c.bonne, c.difficulte, c.explication]);
      await majStatut(q.id);
      return { question };
    });

    const maQuestion = async (ctx, id) => {
      const x = await base.une(`select x.* from questions x join quiz q on q.id = x.quiz_id where x.id = $1 and q.auteur_id = $2 and q.archive_le is null`,
        [uuid(id, 'Question'), ctx.utilisateur.id]);
      if (!x) throw erreur(404, 'Question introuvable.');
      return x;
    };
    r.patch('/api/questions/:id', { palier: 'premium' }, async (req, ctx) => {
      const x = await maQuestion(ctx, ctx.params.id);
      const c = lireQuestion(Object.assign({ texte: x.texte, choix: x.choix, bonne: x.bonne, difficulte: x.difficulte, explication: x.explication }, ctx.corps));
      const question = await base.une(`update questions set texte = $2, choix = $3, bonne = $4, difficulte = $5, explication = $6,
          verifiee = verifiee or $7 where id = $1 returning *`,
      [x.id, c.texte, JSON.stringify(c.choix), c.bonne, c.difficulte, c.explication, ctx.corps.verifiee === true]);
      await majStatut(x.quiz_id);
      return { question };
    });
    r.delete('/api/questions/:id', async (req, ctx) => {
      const x = await maQuestion(ctx, ctx.params.id);
      await base.requete('delete from questions where id = $1', [x.id]);
      await majStatut(x.quiz_id);
      return { ok: true };
    });

    /* ===== Brouillons par l'IA (Premium, éteints sans clé) ===== */
    const reglage = async (cle, defaut) => { const x = await base.une('select valeur from reglages where cle = $1', [cle]); return x && x.valeur !== null ? x.valeur : defaut; };
    const iaAllumee = async () => !!env.get('ANTHROPIC_API_KEY') && (await reglage('ia_active', true)) !== false;
    const jour = () => new Intl.DateTimeFormat('en-CA', { timeZone: env.get('FUSEAU') || 'Europe/Paris' }).format(new Date());

    r.get('/api/ia', async (req, ctx) => {
      const u = await base.une('select generations from usage_ia where compte_id = $1 and jour = $2', [ctx.utilisateur.id, jour()]);
      return { disponible: await iaAllumee(), restant: Math.max(0, env.get('IA_GENERATIONS_JOUR') - (u ? u.generations : 0)) };
    });

    r.post('/api/quiz/generer', { palier: 'premium' }, async (req, ctx) => {
      if (!(await iaAllumee())) throw erreur(503, 'La génération par l’IA n’est pas encore ouverte. Écris tes questions à la main en attendant.');
      const theme = texte(ctx.corps.theme, 2, 60, 'Le thème');
      const difficulte = DIFFICULTES.includes(ctx.corps.difficulte) ? ctx.corps.difficulte : 'moyen';
      const nombre = entier(ctx.corps.nombre, 5, 20, 10);
      const j = jour();
      const total = await base.une('select coalesce(sum(generations), 0)::int as n from usage_ia where jour = $1', [j]);
      if (total.n >= env.get('IA_GENERATIONS_JOUR_MAX')) throw erreur(429, 'L’IA a beaucoup travaillé aujourd’hui : réessaie demain.');
      const compteur = await base.une(`insert into usage_ia (compte_id, jour, generations) values ($1, $2, 1)
        on conflict (compte_id, jour) do update set generations = usage_ia.generations + 1 returning generations`, [ctx.utilisateur.id, j]);
      if (compteur.generations > env.get('IA_GENERATIONS_JOUR')) {
        await base.requete('update usage_ia set generations = generations - 1 where compte_id = $1 and jour = $2', [ctx.utilisateur.id, j]);
        throw erreur(429, `${env.get('IA_GENERATIONS_JOUR')} brouillons par jour au plus : réessaie demain.`);
      }
      let res;
      try { res = await genererIA(env, theme, difficulte, nombre); }
      catch (e) {
        await base.requete('update usage_ia set generations = greatest(0, generations - 1) where compte_id = $1 and jour = $2', [ctx.utilisateur.id, j]);
        if (e.statut) throw erreur(e.statut, e.message);
        console.error('[buzzup] IA : ' + e.message);
        throw erreur(502, 'L’IA ne répond pas pour le moment, réessaie dans un instant.');
      }
      await base.requete('update usage_ia set ia_entree = ia_entree + $3, ia_sortie = ia_sortie + $4 where compte_id = $1 and jour = $2',
        [ctx.utilisateur.id, j, res.entree, res.sortie]);
      const quiz = await base.transaction(async c => {
        const q = (await c.query(`insert into quiz (auteur_id, sorte, titre, theme, icone, origine, statut) values ($1, 'perso', $2, $3, 'etoile', 'ia', 'brouillon') returning *`,
          [ctx.utilisateur.id, ('Quiz ' + theme).slice(0, 80), theme.slice(0, 40)])).rows[0];
        let ordre = 0;
        for (const x of res.questions) {
          try {
            const v = lireQuestion(x);
            await c.query(`insert into questions (quiz_id, ordre, texte, choix, bonne, difficulte, explication, verifiee) values ($1, $2, $3, $4, $5, $6, $7, false)`,
              [q.id, ++ordre, v.texte, JSON.stringify(v.choix), v.bonne, difficulte, v.explication]);
          } catch (e) { /* question mal formée : ignorée */ }
        }
        return q;
      });
      await journal(ctx, 'quiz_genere_ia', quiz.id, { theme, nombre });
      return { quiz };
    });

    /* ===== Parties : côté hôte ===== */
    const maPartie = async (ctx, id) => {
      const p = await base.une('select * from parties where id = $1 and hote_id = $2', [uuid(id, 'Partie'), ctx.utilisateur.id]);
      if (!p) throw erreur(404, 'Partie introuvable.');
      return p;
    };

    /* Tirage : un quiz ou plusieurs thèmes mélangés. Avec plusieurs thèmes, chacun fournit sa part (tour à tour),
       puis l'ordre est battu ; les questions de la partie précédente passent en dernier (Rejouer). */
    async function tirer(ctx, quizs, reglages, eviter) {
      const echantillon = quizs[0].sorte === 'pack' && Number.isFinite(await offre.limiteDe(ctx, 'questions'));
      const l = await base.lignes(`select id from (
          select id, row_number() over (partition by quiz_id order by (id = any($4::uuid[])), random()) as rang, (id = any($4::uuid[])) as deja
          from questions where quiz_id = any($1::uuid[]) and verifiee
            and ($2 = 'melange' or difficulte = $2) and ($3::boolean is false or echantillon)) x
        order by deja, rang, random() limit $5`, [quizs.map(q => q.id), reglages.difficulte, echantillon, eviter || [], reglages.nb_questions]);
      if (l.length < 3) throw erreur(409, 'Pas assez de questions pour cette difficulté : choisis « Mélange ».');
      const ids = l.map(x => x.id);
      for (let i = ids.length - 1; i > 0; i--) { const j = crypto.randomInt(0, i + 1); [ids[i], ids[j]] = [ids[j], ids[i]]; }
      return ids;
    }

    /* Quiz d'une partie : quiz_ids (1 à 10 thèmes à mélanger) ou quiz_id. Un mélange ne prend que des thèmes Buzzup. */
    async function quizDeLaPartie(ctx, corps) {
      const brut = Array.isArray(corps.quiz_ids) && corps.quiz_ids.length ? corps.quiz_ids : [corps.quiz_id];
      const ids = [...new Set(brut.map(v => uuid(v, 'Quiz')))];
      if (ids.length > 10) throw erreur(400, '10 thèmes au plus.');
      const l = await base.lignes('select * from quiz where id = any($1::uuid[]) and archive_le is null order by ordre, titre', [ids]);
      if (l.length !== ids.length) throw erreur(404, 'Quiz introuvable.');
      if (l.length > 1 && l.some(q => q.sorte !== 'pack')) throw erreur(400, 'Seuls les thèmes Buzzup se mélangent : un quiz à toi se joue seul.');
      for (const q of l) await verifierAcces(ctx, q);
      return l;
    }
    const titreDe = quizs => quizs.length === 1 ? quizs[0].titre : quizs.length > 3 ? `Mélange de ${quizs.length} thèmes`
      : ('Mélange : ' + quizs.slice(0, -1).map(q => q.titre).join(', ') + ' et ' + quizs[quizs.length - 1].titre).slice(0, 80);

    async function verifierAcces(ctx, quiz) {
      if (quiz.sorte === 'pack') {
        const rang = (await base.une(`select count(*)::int as n from quiz where sorte = 'pack' and statut = 'pret' and archive_le is null
          and (ordre, titre) < ($1, $2)`, [quiz.ordre, quiz.titre])).n;
        if (rang >= await offre.limiteDe(ctx, 'themes')) await offre.exiger(ctx, 'premium');
      } else {
        if (quiz.auteur_id !== ctx.utilisateur.id) throw erreur(404, 'Quiz introuvable.');
        if (quiz.statut !== 'pret') throw erreur(409, 'Ce quiz n’est pas prêt : 5 questions relues au moins.');
        await offre.exiger(ctx, 'premium');
      }
    }

    async function codeLibre() {
      for (let i = 0; i < 40; i++) {
        const code = String(crypto.randomInt(0, 10000)).padStart(4, '0');
        if (!(await base.une(`select 1 from parties where code = $1 and etat in ('attente', 'question', 'correction')`, [code]))) return code;
      }
      throw erreur(503, 'Trop de parties en cours, réessaie dans un instant.');
    }

    const empreinte = j => crypto.createHash('sha256').update(j).digest('hex');
    const jeton = () => crypto.randomBytes(24).toString('base64url');

    r.post('/api/parties', async (req, ctx) => {
      const quizs = await quizDeLaPartie(ctx, ctx.corps);
      const quiz = quizs[0], titre = titreDe(quizs), themes = quizs.length > 1 ? quizs.map(q => q.id) : [];
      const reg = {
        difficulte: ['facile', 'moyen', 'difficile', 'melange'].includes(ctx.corps.difficulte) ? ctx.corps.difficulte : 'melange',
        nb_questions: entier(ctx.corps.nb_questions, 3, 30, 10),
        duree_s: entier(ctx.corps.duree_s, 10, 60, 20),
        format: ctx.corps.format === 'buzzer' ? 'buzzer' : 'choix',
        nb_equipes: [2, 3, 4].includes(Number(ctx.corps.nb_equipes)) ? Number(ctx.corps.nb_equipes) : 0,
        hote_joue: ctx.corps.hote_joue !== false
      };
      await offre.limite(ctx, 'questions_par_partie', reg.nb_questions - 1);
      const tirage = await tirer(ctx, quizs, reg);
      const code = await codeLibre();
      const partie = await base.transaction(async c => {
        const p = (await c.query(`insert into parties (quiz_id, titre, hote_id, code, format, nb_equipes, difficulte, nb_questions, duree_s, tirage, hote_joue, themes)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning *`,
        [quiz.id, titre, ctx.utilisateur.id, code, reg.format, reg.nb_equipes, reg.difficulte, tirage.length, reg.duree_s, JSON.stringify(tirage), reg.hote_joue, themes])).rows[0];
        if (reg.hote_joue) {
          await c.query(`insert into joueurs_partie (partie_id, pseudo, avatar, equipe, compte_id, jeton_empreinte) values ($1, $2, 'chouette', $3, $4, $5)`,
            [p.id, String(ctx.utilisateur.nom || 'Hôte').trim().slice(0, 20) || 'Hôte', reg.nb_equipes ? 1 : null, ctx.utilisateur.id, empreinte(jeton())]);
        }
        return p;
      });
      await journal(ctx, 'partie_ouverte', partie.id, { code, quiz: titre });
      return { partie };
    });

    r.get('/api/parties', async (req, ctx) => ({
      parties: await base.lignes(`select p.id, p.titre, p.code, p.etat, p.nb_equipes, p.format, p.cree_le, p.termine_le,
          (select count(*)::int from joueurs_partie j where j.partie_id = p.id and not j.exclu) as joueurs,
          coalesce((select json_agg(x order by x.score desc) from (select j.pseudo, j.avatar, j.score from joueurs_partie j
            where j.partie_id = p.id and not j.exclu order by j.score desc, j.cree_le limit 3) x), '[]') as podium
        from parties p where p.hote_id = $1 and p.etat <> 'abandonnee' order by p.cree_le desc limit 20`, [ctx.utilisateur.id])
    }));

    r.get('/api/parties/:id', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      return await photo(base, p.id, { hote: true });
    });

    r.get('/api/parties/:id/flux', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      await ouvrirFlux(base, ctx, p.id, { hote: true, joueur_id: await joueurHote(base, p.id, ctx.utilisateur.id) });
    });

    const action = (chemin, fn) => r.post('/api/parties/:id/' + chemin, async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      await fn(p, ctx);
      await diffuser(base, p.id);
      return { ok: true };
    });
    action('demarrer', async p => {
      if (p.etat !== 'attente') throw erreur(409, 'La partie a déjà commencé.');
      const n = (await base.une('select count(*)::int as n from joueurs_partie where partie_id = $1 and not exclu', [p.id])).n;
      if (n < 1) throw erreur(409, 'Attends qu’au moins un joueur ait rejoint.');
      await poserQuestion(base, p.id, 1);
    });
    action('suivante', async p => {
      if (p.etat === 'question') return reveler(base, p.id);
      if (p.etat !== 'correction') throw erreur(409, 'Rien à faire pour le moment.');
      const tirage = p.tirage || [];
      if (p.question_num >= tirage.length) return terminer(base, p.id);
      await poserQuestion(base, p.id, p.question_num + 1);
    });
    action('arreter', async p => {
      if (!EN_COURS.includes(p.etat)) throw erreur(409, 'La partie est déjà finie.');
      await terminer(base, p.id);
    });
    action('exclure', async (p, ctx) => {
      const j = await base.une(`update joueurs_partie set exclu = true where id = $1 and partie_id = $2 and compte_id is distinct from $3 returning id`,
        [uuid(ctx.corps.joueur_id, 'Joueur'), p.id, ctx.utilisateur.id]);
      if (!j) throw erreur(404, 'Joueur introuvable.');
      fermerJoueur(p.id, j.id);
      await verifierTousRepondu(base, p.id);
    });
    action('equipe', async (p, ctx) => {
      if (!p.nb_equipes) throw erreur(409, 'Cette partie se joue chacun pour soi.');
      const e = entier(ctx.corps.equipe, 1, p.nb_equipes, 1);
      const j = await base.une('update joueurs_partie set equipe = $3 where id = $1 and partie_id = $2 returning id', [uuid(ctx.corps.joueur_id, 'Joueur'), p.id, e]);
      if (!j) throw erreur(404, 'Joueur introuvable.');
    });

    r.post('/api/parties/:id/rejouer', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      if (EN_COURS.includes(p.etat)) throw erreur(409, 'Termine d’abord la partie en cours.');
      const ids = p.themes && p.themes.length ? p.themes : (p.quiz_id ? [p.quiz_id] : []);
      if (!ids.length) throw erreur(409, 'Ce quiz n’existe plus.');
      let quizs;
      try { quizs = await quizDeLaPartie(ctx, { quiz_ids: ids }); }
      catch (e) { if (e.statut === 404) throw erreur(409, 'Ce quiz n’existe plus.'); throw e; }
      const quiz = quizs[0], titre = titreDe(quizs), themes = quizs.length > 1 ? quizs.map(q => q.id) : [];
      await offre.limite(ctx, 'questions_par_partie', p.nb_questions - 1);
      const tirage = await tirer(ctx, quizs, { difficulte: p.difficulte, nb_questions: p.nb_questions }, p.tirage);
      let code = p.code;
      if (await base.une(`select 1 from parties where code = $1 and etat in ('attente', 'question', 'correction')`, [code])) code = await codeLibre();
      const nouvelle = await base.transaction(async c => {
        const n = (await c.query(`insert into parties (quiz_id, titre, hote_id, code, format, nb_equipes, difficulte, nb_questions, duree_s, tirage, hote_joue, themes)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) returning *`,
        [quiz.id, titre, ctx.utilisateur.id, code, p.format, p.nb_equipes, p.difficulte, tirage.length, p.duree_s, JSON.stringify(tirage), p.hote_joue, themes])).rows[0];
        await c.query(`insert into joueurs_partie (partie_id, pseudo, avatar, equipe, compte_id, jeton_empreinte)
          select $1, pseudo, avatar, equipe, compte_id, jeton_empreinte from joueurs_partie where partie_id = $2 and not exclu`, [n.id, p.id]);
        return n;
      });
      envoyerTous(p.id, 'rejouer', { code: nouvelle.code, partie_id: nouvelle.id });
      await journal(ctx, 'partie_rejouee', nouvelle.id, { avant: p.id });
      return { partie: nouvelle };
    });

    // L'hôte qui joue répond depuis son écran
    r.post('/api/parties/:id/reponse', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      const jid = await joueurHote(base, p.id, ctx.utilisateur.id);
      if (!jid) throw erreur(409, 'Tu ne joues pas dans cette partie.');
      return repondre(base, erreur, p.id, jid, ctx.corps);
    });
    r.post('/api/parties/:id/buzz', async (req, ctx) => {
      const p = await maPartie(ctx, ctx.params.id);
      const jid = await joueurHote(base, p.id, ctx.utilisateur.id);
      if (!jid) throw erreur(409, 'Tu ne joues pas dans cette partie.');
      return buzzer(base, erreur, p.id, jid);
    });

    /* ===== Joueurs sans compte (routes publiques : code + jeton de joueur) ===== */
    const essais = new Map();
    setInterval(() => { const t = Date.now(); for (const [k, v] of essais) if (t - v.debut > 60000) essais.delete(k); }, 60000).unref();
    async function salon(ctx) {
      const code = String(ctx.params.code || '');
      const e = essais.get(ctx.ip) || { debut: Date.now(), n: 0 };
      if (e.n >= 10 && Date.now() - e.debut < 60000) throw erreur(429, 'Trop de codes essayés : attends une minute.');
      const p = /^[0-9]{4}$/.test(code) && await base.une(`select * from parties where code = $1 and etat in ('attente', 'question', 'correction')`, [code]);
      if (!p) {
        if (Date.now() - e.debut > 60000) { e.debut = Date.now(); e.n = 0; }
        e.n++; essais.set(ctx.ip, e);
        throw erreur(404, 'Aucune partie en cours avec ce code. Vérifie-le auprès de l’hôte.');
      }
      return p;
    }
    async function moi(ctx, p) {
      const j = ctx.cookies[COOKIE];
      if (!j || j.length > 64) return null;
      return base.une('select * from joueurs_partie where jeton_empreinte = $1 and partie_id = $2 and not exclu', [empreinte(j), p.id]);
    }
    const cookieJoueur = (ctx, valeur) => ctx.res.setHeader('Set-Cookie', `${COOKIE}=${valeur}; Path=/api/salons; HttpOnly; SameSite=Lax; Max-Age=${12 * 3600}`
      + (env.get('APP_ENV') === 'production' ? '; Secure' : ''));

    r.get('/api/salons/:code', { role: 'public' }, async (req, ctx) => {
      const p = await salon(ctx);
      const j = await moi(ctx, p);
      const n = (await base.une('select count(*)::int as n from joueurs_partie where partie_id = $1 and not exclu', [p.id])).n;
      return { salon: { code: p.code, titre: p.titre, etat: p.etat, joueurs: n, complet: n >= env.get('JOUEURS_MAX'), equipes: p.nb_equipes, format: p.format },
        moi: j ? { id: j.id, pseudo: j.pseudo, avatar: j.avatar } : null, avatars: AVATARS };
    });

    r.post('/api/salons/:code/rejoindre', { role: 'public' }, async (req, ctx) => {
      const p = await salon(ctx);
      const deja = await moi(ctx, p);
      if (deja) return { joueur: { id: deja.id, pseudo: deja.pseudo, avatar: deja.avatar } };
      const pseudo = texte(ctx.corps.pseudo, 1, 20, 'Ton pseudo').replace(/\s+/g, ' ');
      const avatar = AVATARS.includes(ctx.corps.avatar) ? ctx.corps.avatar : AVATARS[crypto.randomInt(0, AVATARS.length)];
      const t = ctx.cookies[COOKIE] && /^[\w-]{20,64}$/.test(ctx.cookies[COOKIE]) ? ctx.cookies[COOKIE] : jeton();
      const joueur = await base.transaction(async c => {
        await c.query('select id from parties where id = $1 for update', [p.id]);
        const n = (await c.query('select count(*)::int as n from joueurs_partie where partie_id = $1 and not exclu', [p.id])).rows[0].n;
        if (n >= env.get('JOUEURS_MAX')) throw erreur(409, `Le salon est complet (${env.get('JOUEURS_MAX')} joueurs).`);
        if ((await c.query('select 1 from joueurs_partie where partie_id = $1 and jeton_empreinte = $2 and exclu', [p.id, empreinte(t)])).rowCount) throw erreur(403, 'L’hôte t’a retiré de cette partie.');
        if ((await c.query('select 1 from joueurs_partie where partie_id = $1 and lower(pseudo) = lower($2)', [p.id, pseudo])).rowCount) throw erreur(409, 'Ce pseudo est déjà pris dans la partie : choisis-en un autre.');
        let equipe = null;
        if (p.nb_equipes) {
          const tailles = (await c.query('select equipe, count(*)::int as n from joueurs_partie where partie_id = $1 and not exclu group by equipe', [p.id])).rows;
          const taille = e => (tailles.find(x => x.equipe === e) || { n: 0 }).n;
          equipe = 1;
          for (let e = 2; e <= p.nb_equipes; e++) if (taille(e) < taille(equipe)) equipe = e;
        }
        return (await c.query(`insert into joueurs_partie (partie_id, pseudo, avatar, equipe, compte_id, jeton_empreinte) values ($1, $2, $3, $4, $5, $6) returning id, pseudo, avatar, equipe`,
          [p.id, pseudo, avatar, equipe, ctx.utilisateur ? ctx.utilisateur.id : null, empreinte(t)])).rows[0];
      });
      cookieJoueur(ctx, t);
      await diffuser(base, p.id);
      return { joueur };
    });

    r.get('/api/salons/:code/flux', { role: 'public' }, async (req, ctx) => {
      const p = await salon(ctx);
      const j = await moi(ctx, p);
      if (!j) throw erreur(401, 'Rejoins d’abord la partie avec ton pseudo.');
      await ouvrirFlux(base, ctx, p.id, { hote: false, joueur_id: j.id });
    });

    r.post('/api/salons/:code/reponse', { role: 'public' }, async (req, ctx) => {
      const p = await salon(ctx);
      const j = await moi(ctx, p);
      if (!j) throw erreur(401, 'Rejoins d’abord la partie avec ton pseudo.');
      return repondre(base, erreur, p.id, j.id, ctx.corps);
    });
    r.post('/api/salons/:code/buzz', { role: 'public' }, async (req, ctx) => {
      const p = await salon(ctx);
      const j = await moi(ctx, p);
      if (!j) throw erreur(401, 'Rejoins d’abord la partie avec ton pseudo.');
      return buzzer(base, erreur, p.id, j.id);
    });
    r.post('/api/salons/:code/quitter', { role: 'public' }, async (req, ctx) => {
      const p = await salon(ctx);
      const j = await moi(ctx, p);
      if (j) { await base.requete('update joueurs_partie set exclu = true where id = $1', [j.id]); fermerJoueur(p.id, j.id); await diffuser(base, p.id); }
      cookieJoueur(ctx, '');
      return { ok: true };
    });
  }
};

/* =====================================================================================================================
   Moteur des parties : état en base (survit à un redémarrage), flux en direct et chronos en mémoire (un seul processus).
   ===================================================================================================================== */
const salons = new Map();   // partie_id → { flux: Set<{ res, hote, joueur_id }>, minuterie, buzz: { joueur_id, fin, minuterie } | null }
const salonDe = id => { let s = salons.get(id); if (!s) { s = { flux: new Set(), minuterie: null, buzz: null }; salons.set(id, s); } return s; };

async function joueurHote(base, partieId, compteId) {
  const j = await base.une('select id from joueurs_partie where partie_id = $1 and compte_id = $2 and not exclu order by cree_le limit 1', [partieId, compteId]);
  return j ? j.id : null;
}

async function ouvrirFlux(base, ctx, partieId, qui) {
  const res = ctx.res;
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 2000\n\n');
  const s = salonDe(partieId);
  const client = Object.assign({ res }, qui);
  s.flux.add(client);
  const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) { /* fermé */ } }, 20000);
  const fin = () => { clearInterval(ping); s.flux.delete(client); };
  ctx.req.on('close', fin);
  res.on('error', fin);
  envoyer(client, 'etat', await photo(base, partieId, qui));
}
function envoyer(client, evenement, donnees) {
  try { client.res.write(`event: ${evenement}\ndata: ${JSON.stringify(donnees)}\n\n`); } catch (e) { /* client parti */ }
}
function envoyerTous(partieId, evenement, donnees) { const s = salons.get(partieId); if (s) for (const c of s.flux) envoyer(c, evenement, donnees); }
function fermerJoueur(partieId, joueurId) {
  const s = salons.get(partieId);
  if (!s) return;
  for (const c of [...s.flux]) if (!c.hote && c.joueur_id === joueurId) { envoyer(c, 'exclu', {}); try { c.res.end(); } catch (e) { /* déjà fermé */ } s.flux.delete(c); }
}
async function diffuser(base, partieId) {
  const s = salons.get(partieId);
  if (!s || !s.flux.size) return;
  const commun = await donnees(base, partieId);
  if (!commun) return;
  for (const c of s.flux) envoyer(c, 'etat', vuePour(commun, c));
}
async function photo(base, partieId, qui) {
  const commun = await donnees(base, partieId);
  if (!commun) throw Object.assign(new Error('Partie introuvable.'), { statut: 404 });
  return vuePour(commun, qui);
}

/** Tout ce qui se voit d'une partie, sans la bonne réponse tant que la question est ouverte. */
async function donnees(base, partieId) {
  const p = await base.une('select * from parties where id = $1', [partieId]);
  if (!p) return null;
  const joueurs = await base.lignes(`select id, pseudo, avatar, equipe, score, exclu, compte_id is not null and compte_id = $2 as hote
    from joueurs_partie where partie_id = $1 order by cree_le`, [partieId, p.hote_id]);
  const actifs = joueurs.filter(j => !j.exclu);
  const tirage = p.tirage || [];
  const s = salons.get(partieId);
  const d = {
    partie: { id: p.id, code: p.code, titre: p.titre, etat: p.etat, format: p.format, nb_equipes: p.nb_equipes, nb_questions: tirage.length,
      duree_s: p.duree_s, question_num: p.question_num, question_fin_le: p.question_fin_le, hote_joue: p.hote_joue, maintenant: new Date() },
    joueurs: actifs.map(j => ({ id: j.id, pseudo: j.pseudo, avatar: j.avatar, equipe: j.equipe, hote: j.hote })),
    equipes: p.nb_equipes ? EQUIPES.slice(0, p.nb_equipes).map((nom, i) => ({ num: i + 1, nom })) : [],
    buzz: null, question: null, repondu: [], correction: null, classement: null, resultats: {}
  };
  if (p.question_num > 0 && ['question', 'correction'].includes(p.etat)) {
    const qid = tirage[p.question_num - 1];
    const q = await base.une('select x.id, x.texte, x.choix, x.bonne, x.explication, x.difficulte, x.annee, z.titre as theme from questions x join quiz z on z.id = x.quiz_id where x.id = $1', [qid]);
    const reps = await base.lignes('select joueur_id, choix, correcte, points from reponses where partie_id = $1 and question_id = $2', [partieId, qid]);
    d.question = q ? { id: q.id, num: p.question_num, texte: q.texte, choix: q.choix, difficulte: q.difficulte, theme: p.themes && p.themes.length ? q.theme : null } : { id: qid, num: p.question_num, texte: 'Question retirée', choix: ['—', '—'] };
    d.repondu = reps.map(x => x.joueur_id);
    d.resultats = Object.fromEntries(reps.map(x => [x.joueur_id, { choix: x.choix, correcte: x.correcte, points: x.points }]));
    if (p.format === 'buzzer' && s && s.buzz) {
      const j = actifs.find(x => x.id === s.buzz.joueur_id);
      d.buzz = { joueur_id: s.buzz.joueur_id, pseudo: j ? j.pseudo : '', fin: new Date(s.buzz.fin) };
    }
    if (p.etat === 'correction' && q) d.correction = { bonne: q.bonne, explication: q.explication, annee: q.annee };
  }
  if (['correction', 'terminee', 'abandonnee'].includes(p.etat) || p.etat === 'attente') {
    // Classement : actuel, et rang avant la dernière question pour l'animation
    const avant = p.etat === 'correction' && d.question
      ? Object.fromEntries((await base.lignes('select joueur_id, points from reponses where partie_id = $1 and question_id = $2', [partieId, d.question.id])).map(x => [x.joueur_id, x.points]))
      : {};
    const tri = (a, b) => b.score - a.score || a.pseudo.localeCompare(b.pseudo, 'fr');
    const avantTri = actifs.map(j => ({ id: j.id, pseudo: j.pseudo, score: j.score - (avant[j.id] || 0) })).sort(tri);
    d.classement = actifs.map(j => ({ id: j.id, pseudo: j.pseudo, avatar: j.avatar, equipe: j.equipe, score: j.score, gain: avant[j.id] || 0 }))
      .sort(tri).map((j, i) => Object.assign(j, { rang: i + 1, rang_avant: avantTri.findIndex(x => x.id === j.id) + 1 }));
    if (p.nb_equipes) {
      d.equipes = d.equipes.map(e => {
        const m = actifs.filter(j => j.equipe === e.num);
        return Object.assign(e, { joueurs: m.length, score: m.length ? Math.round(m.reduce((t, j) => t + j.score, 0) / m.length) : 0 });
      }).sort((a, b) => b.score - a.score);
    }
  }
  return d;
}
function vuePour(d, qui) {
  const v = Object.assign({}, d, { moi: qui && qui.joueur_id ? qui.joueur_id : null, hote: !!(qui && qui.hote) });
  // Pendant la question, chacun ne voit que sa propre réponse
  if (d.partie.etat === 'question') v.resultats = qui && qui.joueur_id && d.resultats[qui.joueur_id] ? { [qui.joueur_id]: { choix: d.resultats[qui.joueur_id].choix } } : {};
  return v;
}

/* ---------- Déroulé ---------- */
function programmerFin(base, partieId, fin) {
  const s = salonDe(partieId);
  clearTimeout(s.minuterie);
  const attente = Math.max(0, new Date(fin).getTime() - Date.now());
  s.minuterie = setTimeout(() => {
    if (s.buzz) return;   // la fin attend la réponse du joueur qui a buzzé
    reveler(base, partieId).then(() => diffuser(base, partieId)).catch(e => console.error('[buzzup] chrono : ' + e.message));
  }, attente + 300);
  s.minuterie.unref && s.minuterie.unref();
}
async function poserQuestion(base, partieId, num) {
  const s = salonDe(partieId);
  if (s.buzz) { clearTimeout(s.buzz.minuterie); s.buzz = null; }
  const p = await base.une(`update parties set etat = 'question', question_num = $2, question_fin_le = now() + make_interval(secs => duree_s),
      demarre_le = coalesce(demarre_le, now()) where id = $1 returning question_fin_le`, [partieId, num]);
  programmerFin(base, partieId, p.question_fin_le);
}
async function reveler(base, partieId) {
  const s = salonDe(partieId);
  clearTimeout(s.minuterie);
  if (s.buzz) { clearTimeout(s.buzz.minuterie); s.buzz = null; }
  await base.requete(`update parties set etat = 'correction', question_fin_le = least(question_fin_le, now()) where id = $1 and etat = 'question'`, [partieId]);
}
async function terminer(base, partieId) {
  const s = salonDe(partieId);
  clearTimeout(s.minuterie);
  if (s.buzz) { clearTimeout(s.buzz.minuterie); s.buzz = null; }
  await base.requete(`update parties set etat = 'terminee', termine_le = now() where id = $1 and etat in ('attente', 'question', 'correction')`, [partieId]);
}
async function verifierTousRepondu(base, partieId) {
  const p = await base.une('select etat, format, tirage, question_num, question_fin_le from parties where id = $1', [partieId]);
  if (!p || p.etat !== 'question') return;
  const qid = p.tirage[p.question_num - 1];
  const x = await base.une(`select (select count(*)::int from joueurs_partie where partie_id = $1 and not exclu) as joueurs,
      (select count(*)::int from reponses r join joueurs_partie j on j.id = r.joueur_id where r.partie_id = $1 and r.question_id = $2 and not j.exclu) as reponses,
      (select count(*)::int from reponses where partie_id = $1 and question_id = $2 and correcte) as justes`, [partieId, qid]);
  const finie = p.format === 'buzzer' ? (x.justes > 0 || x.reponses >= x.joueurs || (new Date(p.question_fin_le) <= new Date() && !salonDe(partieId).buzz))
    : x.reponses >= x.joueurs;
  if (finie) await reveler(base, partieId);
}

async function questionOuverte(base, erreur, partieId) {
  const p = await base.une('select * from parties where id = $1', [partieId]);
  if (!p || p.etat !== 'question') throw erreur(409, 'Trop tard : la question est fermée.');
  return p;
}

async function repondre(base, erreur, partieId, joueurId, corps) {
  const p = await questionOuverte(base, erreur, partieId);
  const qid = p.tirage[p.question_num - 1];
  if (corps.question_id && corps.question_id !== qid) throw erreur(409, 'Trop tard : on est passé à la question suivante.');
  const q = await base.une('select bonne, choix from questions where id = $1', [qid]);
  if (!q) throw erreur(409, 'Question retirée.');
  const choix = parseInt(corps.choix, 10);
  if (!(choix >= 0 && choix < q.choix.length)) throw erreur(400, 'Choisis une réponse.');
  const s = salonDe(partieId);
  const maintenant = Date.now(), fin = new Date(p.question_fin_le).getTime();
  const debut = fin - p.duree_s * 1000;
  const correcte = choix === q.bonne;
  let points;
  if (p.format === 'buzzer') {
    if (!s.buzz || s.buzz.joueur_id !== joueurId) throw erreur(409, 'Buzze d’abord pour répondre.');
    clearTimeout(s.buzz.minuterie); s.buzz = null;
    points = correcte ? POINTS_BUZZ : -MALUS_BUZZ;
  } else {
    if (maintenant > fin + 500) throw erreur(409, 'Temps écoulé !');
    points = correcte ? 500 + Math.round(500 * Math.max(0, fin - maintenant) / (p.duree_s * 1000)) : 0;
  }
  try {
    await base.transaction(async c => {
      const r = (await c.query(`insert into reponses (joueur_id, partie_id, question_id, choix, correcte, temps_ms, points)
        values ($1, $2, $3, $4, $5, $6, $7) returning id`, [joueurId, partieId, qid, choix, correcte, Math.max(0, maintenant - debut), points])).rows[0];
      const j = (await c.query('update joueurs_partie set score = greatest(0, score + $2) where id = $1 returning score', [joueurId, points])).rows[0];
      return { r, j };
    });
  } catch (e) {
    if (e.code === '23505') throw erreur(409, 'Tu as déjà répondu à cette question.');
    throw e;
  }
  await verifierTousRepondu(base, partieId);
  if (p.format === 'buzzer' && Date.now() >= fin && !salonDe(partieId).buzz) await reveler(base, partieId);
  await diffuser(base, partieId);
  return { ok: true, enregistre: true };
}

async function buzzer(base, erreur, partieId, joueurId) {
  const p = await questionOuverte(base, erreur, partieId);
  if (p.format !== 'buzzer') throw erreur(409, 'Pas de buzzer dans cette partie.');
  if (new Date(p.question_fin_le) <= new Date()) throw erreur(409, 'Temps écoulé !');
  const s = salonDe(partieId);
  if (s.buzz) throw erreur(409, 'Quelqu’un a buzzé avant toi !');
  const qid = p.tirage[p.question_num - 1];
  if (await base.une('select 1 from reponses where joueur_id = $1 and question_id = $2', [joueurId, qid])) throw erreur(409, 'Tu as déjà tenté ta chance sur cette question.');
  const fin = Date.now() + BUZZ_MS;
  s.buzz = { joueur_id: joueurId, fin, minuterie: setTimeout(() => tropTard(base, partieId, joueurId, qid).catch(e => console.error('[buzzup] buzz : ' + e.message)), BUZZ_MS + 300) };
  await diffuser(base, partieId);
  return { ok: true, fin: new Date(fin) };
}
async function tropTard(base, partieId, joueurId, qid) {
  const s = salonDe(partieId);
  if (!s.buzz || s.buzz.joueur_id !== joueurId) return;
  s.buzz = null;
  await base.transaction(async c => {
    const r = await c.query(`insert into reponses (joueur_id, partie_id, question_id, choix, correcte, temps_ms, points) values ($1, $2, $3, null, false, $4, $5)
      on conflict (joueur_id, question_id) do nothing returning id`, [joueurId, partieId, qid, BUZZ_MS, -MALUS_BUZZ]);
    if (r.rowCount) await c.query('update joueurs_partie set score = greatest(0, score - $2) where id = $1', [joueurId, MALUS_BUZZ]);
  });
  const p = await base.une('select question_fin_le from parties where id = $1', [partieId]);
  await verifierTousRepondu(base, partieId);
  if (p && new Date(p.question_fin_le) <= new Date()) await reveler(base, partieId);
  await diffuser(base, partieId);
}

/* ---------- Packs : db/questions/*.json (un fichier par thème) ---------- */
async function chargerPacks(base) {
  const dossier = path.join(__dirname, '..', 'db', 'questions');
  if (!fs.existsSync(dossier)) return;
  const fichiers = fs.readdirSync(dossier).filter(f => f.endsWith('.json')).sort();
  let total = 0;
  for (const f of fichiers) {
    let pack;
    try { pack = JSON.parse(fs.readFileSync(path.join(dossier, f), 'utf8')); } catch (e) { console.error(`[buzzup] ${f} illisible : ${e.message}`); continue; }
    const qs = (pack.questions || []).filter(q => q && q.cle && q.texte && Array.isArray(q.choix) && Number.isInteger(q.bonne));
    await base.transaction(async c => {
      const quiz = (await c.query(`insert into quiz (code, sorte, titre, theme, description, icone, origine, statut, ordre)
        values ($1, 'pack', $2, $3, $4, $5, 'quizio', 'pret', $6)
        on conflict (code) do update set titre = excluded.titre, theme = excluded.theme, description = excluded.description, icone = excluded.icone, ordre = excluded.ordre
        returning id`, [pack.code, pack.titre, pack.theme, pack.description || null, ICONES.includes(pack.icone) ? pack.icone : 'etoile', pack.ordre || 0])).rows[0];
      await c.query(`insert into questions (quiz_id, cle, ordre, texte, choix, bonne, difficulte, explication, annee, echantillon, verifiee)
        select $1, x.cle, x.ordre, x.texte, x.choix, x.bonne, x.difficulte, x.explication, x.annee, coalesce(x.echantillon, false), true
        from jsonb_to_recordset($2::jsonb) as x(cle text, ordre int, texte text, choix jsonb, bonne smallint, difficulte text, explication text, annee smallint, echantillon boolean)
        on conflict (cle) do update set quiz_id = excluded.quiz_id, ordre = excluded.ordre, texte = excluded.texte, choix = excluded.choix, bonne = excluded.bonne,
          difficulte = excluded.difficulte, explication = excluded.explication, annee = excluded.annee, echantillon = excluded.echantillon
        where (questions.texte, questions.choix, questions.bonne, questions.difficulte, questions.explication, questions.annee, questions.echantillon, questions.ordre)
          is distinct from (excluded.texte, excluded.choix, excluded.bonne, excluded.difficulte, excluded.explication, excluded.annee, excluded.echantillon, excluded.ordre)`,
      [quiz.id, JSON.stringify(qs.map((q, i) => ({ cle: q.cle, ordre: i + 1, texte: q.texte, choix: q.choix, bonne: q.bonne,
        difficulte: DIFFICULTES.includes(q.difficulte) ? q.difficulte : 'moyen', explication: q.explication || null, annee: q.annee || null, echantillon: !!q.echantillon })))]);
      // Questions retirées du fichier : retirées du pack
      await c.query(`delete from questions where quiz_id = $1 and cle is not null and not (cle = any($2::text[]))`, [quiz.id, qs.map(q => q.cle)]);
    });
    total += qs.length;
  }
  if (fichiers.length) console.log(`[buzzup] ${fichiers.length} thèmes chargés, ${total} questions`);
}

/* ---------- Brouillon de quiz par l'API Claude (appel direct, sans dépendance) ---------- */
async function genererIA(env, theme, difficulte, nombre) {
  const schema = { type: 'object', additionalProperties: false, required: ['questions'], properties: { questions: { type: 'array', items: {
    type: 'object', additionalProperties: false, required: ['texte', 'choix', 'bonne', 'explication'],
    properties: { texte: { type: 'string' }, choix: { type: 'array', items: { type: 'string' } }, bonne: { type: 'integer' }, explication: { type: 'string' } } } } } };
  const consigne = `Écris ${nombre} questions de quiz en français sur le thème « ${theme} », difficulté ${difficulte}, pour une soirée entre amis ou en famille.
Chaque question : une phrase courte (moins de 200 caractères), exactement 4 réponses courtes (moins de 60 caractères) dont une seule juste,
le rang de la bonne réponse (0 à 3, varié d'une question à l'autre), et une explication d'une phrase. Uniquement des faits sûrs et vérifiables ;
pas de question piège, pas de sujet choquant. Si un fait dépend de l'année, précise l'année dans la question.`;
  const ctrl = new AbortController();
  const minuteur = setTimeout(() => ctrl.abort(), env.get('IA_DELAI_MS'));
  let r, j;
  try {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: ctrl.signal,
      headers: { 'content-type': 'application/json', 'x-api-key': env.get('ANTHROPIC_API_KEY'), 'anthropic-version': '2026-10-21' },
      body: JSON.stringify({ model: env.get('IA_MODELE'), max_tokens: 8000, output_config: { effort: 'low', format: { type: 'json_schema', schema } },
        messages: [{ role: 'user', content: consigne }] })
    });
    j = await r.json().catch(() => ({}));
  } finally { clearTimeout(minuteur); }
  if (!r.ok) {
    const m = (j.error && j.error.message) || r.status;
    if (r.status === 429 || r.status === 529) throw Object.assign(new Error('L’IA est très demandée : réessaie dans une minute.'), { statut: 503 });
    throw new Error('API Claude : ' + m);
  }
  if (j.stop_reason === 'refusal') throw Object.assign(new Error('L’IA n’a pas voulu écrire sur ce thème : essaie un autre thème.'), { statut: 422 });
  const bloc = (j.content || []).find(b => b.type === 'text');
  let res;
  try { res = JSON.parse(bloc ? bloc.text : ''); } catch (e) { throw new Error('réponse illisible'); }
  return { questions: (res.questions || []).slice(0, nombre), entree: (j.usage && j.usage.input_tokens) || 0, sortie: (j.usage && j.usage.output_tokens) || 0 };
}
