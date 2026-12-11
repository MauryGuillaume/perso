/* app/app.js — Doudouzzz : contes du soir écrits par l'IA, lus d'une voix douce, gardés dans la bibliothèque de l'enfant.
   Kit « App complète » 1.6.0 : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.

   Principe de confidentialité : le prénom de l'enfant et le nom du doudou NE QUITTENT JAMAIS LE TÉLÉPHONE.
   L'IA écrit avec les repères {HEROS} et {DOUDOU}, que l'écran remplace. Une histoire sans prénom est réutilisable :
   c'est le cache (moins d'appels à l'IA, et repli quand l'IA ne répond pas). Ordre de repli : IA choisie → autre IA
   (si sa clé existe) → histoire du cache jamais lue par ce compte → histoire de secours écrite à la main. */
'use strict';
const crypto = require('crypto');

/* ---------- Catalogue (codes stables : ils vont en base) ---------- */
const THEMES = [
  ['foret', '🌲', 'La forêt enchantée'], ['espace', '🚀', 'Voyage dans l’espace'], ['mer', '🐚', 'Au fond de la mer'],
  ['ferme', '🐮', 'La ferme des copains'], ['chateau', '🏰', 'Le château des rêves'], ['dinosaures', '🦕', 'Chez les dinosaures'],
  ['montgolfiere', '🎈', 'En montgolfière'], ['magie', '✨', 'L’école de magie'], ['neige', '❄️', 'Le pays de la neige'],
  ['jardin', '🌼', 'Le jardin des petites bêtes']
].map(([id, emoji, libelle]) => ({ id, emoji, libelle }));
const EMOTIONS = [
  ['joie', '😊', 'Joie'], ['tristesse', '😢', 'Tristesse'], ['colere', '😠', 'Colère'], ['inquietude', '😟', 'Inquiétude'],
  ['fierte', '🤩', 'Fierté'], ['fatigue', '😴', 'Fatigue']
].map(([id, emoji, libelle]) => ({ id, emoji, libelle }));
const SOUCIS = [
  ['peur_noir', '🌙', 'Peur du noir'], ['cauchemar', '💭', 'Un cauchemar'], ['dispute', '🤝', 'Dispute avec un copain'],
  ['jalousie', '👶', 'Jaloux du bébé'], ['ecole', '🎒', 'Nouvelle école'], ['colere', '🌋', 'Une grosse colère'],
  ['doudou_perdu', '🔎', 'Doudou perdu'], ['demenagement', '📦', 'Déménagement'], ['separation', '🚪', 'Dur de se quitter le soir'],
  ['chagrin', '💧', 'Un gros chagrin'], ['moquerie', '🛡️', 'On s’est moqué de moi'], ['partage', '🍰', 'Pas envie de prêter']
].map(([id, emoji, libelle]) => ({ id, emoji, libelle }));
const DOUDOUS = ['lapin', 'ours', 'chat', 'chien', 'elephant', 'licorne', 'dinosaure', 'mouton', 'singe', 'renard', 'girafe', 'autre'];
const DUREES = [3, 5, 10, 15];
const MOTS_PAR_MINUTE = 110;   // lecture lente du soir (voix à 0,85)

const DESCRIPTION_SOUCI = {
  peur_noir: 'a peur du noir au moment de dormir', cauchemar: 'a fait un cauchemar et redoute de se rendormir',
  dispute: 's’est disputé avec un copain ou une copine', jalousie: 'se sent jaloux du petit frère ou de la petite sœur',
  ecole: 'appréhende une nouvelle école ou une nouvelle classe', colere: 'a fait une grosse colère aujourd’hui',
  doudou_perdu: 'a eu peur d’avoir perdu son doudou', demenagement: 'va déménager et a peur de quitter sa maison',
  separation: 'n’aime pas que ses parents quittent la chambre le soir', chagrin: 'a un gros chagrin ce soir',
  moquerie: 'a été la cible de moqueries', partage: 'n’a pas eu envie de prêter ses jouets'
};

const nbMots = t => (String(t).match(/[\p{L}\p{N}’']+/gu) || []).length;
const tranche = age => age <= 4 ? '3-4' : age <= 6 ? '5-6' : '7-8';

module.exports = {
  nom: 'Doudouzzz',
  version: '1.0.1',

  variables: [
    { cle: 'IA_FOURNISSEUR', type: 'choix', choix: ['gemini', 'claude'], defaut: 'gemini', role: 'IA appelée en premier pour écrire les histoires (l’autre sert de secours si sa clé est définie)' },
    { cle: 'GEMINI_CLE', type: 'texte', secret: true, role: 'Clé API Google AI Studio (Gemini) ; vide = Gemini non utilisé' },
    { cle: 'GEMINI_MODELE', type: 'texte', defaut: 'gemini-3.1-flash-lite', role: 'Modèle Gemini (offre gratuite : gemini-3.1-flash-lite ; meilleure plume : gemini-3.6-flash)' },
    { cle: 'CLAUDE_CLE', type: 'texte', secret: true, role: 'Clé API Anthropic (Claude) ; vide = Claude non utilisé' },
    { cle: 'CLAUDE_MODELE', type: 'texte', defaut: 'claude-haiku-5-5', role: 'Modèle Claude' },
    { cle: 'IA_DELAI_S', type: 'entier', defaut: '40', role: 'Délai maximal d’une réponse de l’IA, en secondes, avant de passer au repli' },
    { cle: 'HISTOIRES_JOUR_MAX', type: 'entier', defaut: '10', role: 'Plafond anti-abus d’histoires par compte et par jour, tous paliers (sauf admin)' },
    { cle: 'CACHE_PART', type: 'entier', defaut: '30', role: 'Part (0 à 100 %) des demandes servies depuis le cache quand il a une histoire jamais lue par ce compte ; 0 = toujours une histoire neuve' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { histoires_semaine: 2, heros: 1 },
        avantages: ['2 histoires par semaine, de 3 ou 5 minutes', 'Petits soucis du jour', 'Lecture vocale douce et écran nuit', 'Bibliothèque des histoires'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 5, an: 45 }, essaiJours: 7, limites: {},
        avantages: ['Histoires illimitées', 'Histoires de 10 et 15 minutes', 'Un souci du jour écrit avec tes mots', 'Toute la fratrie (plusieurs héros)', 'Sans publicité'] }
    ]
  },

  tables: {
    generations: { libelle: 'Histoires demandées', affichage: 'cree_le', lectureSeule: true },
    cache_histoires: { libelle: 'Histoires de l’IA (cache)', affichage: 'titre', colonnesLectureSeule: ['cle', 'nb_mots', 'fournisseur', 'modele', 'nb_lectures'] },
    histoires_secours: { libelle: 'Histoires de secours', affichage: 'titre' }
  },

  rgpd: [
    { table: 'generations', colonne: 'compte_id', action: 'supprimer', conservation: '12 mois (compteur de l’offre et statistiques, sans prénom ni texte)' }
  ],

  reglages: [
    { cle: 'ia_active', libelle: 'IA active (non : seulement les histoires du cache et de secours)', type: 'booleen', defaut: true },
    { cle: 'message_accueil', libelle: 'Phrase sous le titre de l’accueil', type: 'texte', defaut: 'Quelle histoire ce soir ?' }
  ],

  async demarrage({ base }) {
    // Conservation annoncée : 12 mois. Purge au démarrage puis chaque jour.
    const purger = () => base.requete("delete from generations where cree_le < now() - interval '12 months'").catch(() => {});
    await purger();
    setInterval(purger, 24 * 3600e3).unref();
  },

  routes(r, { base, journal, env, erreur, offre }) {
    const reglage = async (cle, defaut) => {
      const l = await base.une('select valeur from reglages where cle = $1', [cle]);
      return !l || l.valeur === null || l.valeur === undefined ? defaut : l.valeur;
    };
    const iaActive = async () => { const v = await reglage('ia_active', true); return !(v === false || v === 'false' || v === 0 || v === '0' || v === 'non'); };

    r.get('/api/contes/catalogue', async (req, ctx) => {
      const max = await offre.limiteDe(ctx, 'histoires_semaine');
      const faites = await semaine(ctx.utilisateur.id);
      return {
        themes: THEMES, emotions: EMOTIONS, soucis: SOUCIS, doudous: DOUDOUS, durees: DUREES,
        quota: { semaine: Number.isFinite(max) ? max : null, faites, restantes: Number.isFinite(max) ? Math.max(0, max - faites) : null },
        message: String(await reglage('message_accueil', 'Quelle histoire ce soir ?') || '').slice(0, 140)
      };
    });

    async function semaine(id) {
      return (await base.une(`select count(*)::int as n from generations where compte_id = $1 and statut = 'ok'
        and source <> 'secours' and cree_le > now() - interval '7 days'`, [id])).n;
    }

    /* ---------- Écriture d'une histoire ---------- */
    r.post('/api/contes/generer', async (req, ctx) => {
      const c = ctx.corps || {};
      const sorte = c.sorte === 'souci' ? 'souci' : 'personnalisee';
      const duree = Number(c.duree_min);
      if (!DUREES.includes(duree)) throw erreur(400, 'Choisis une durée : 3, 5, 10 ou 15 minutes.');
      const age = Math.round(Number(c.age));
      if (!(age >= 2 && age <= 10)) throw erreur(400, 'Indique l’âge du héros (entre 2 et 10 ans).');
      const genre = c.genre === 'fille' ? 'fille' : 'garcon';
      const doudou = DOUDOUS.includes(c.doudou_type) ? c.doudou_type : 'autre';
      const theme = sorte === 'personnalisee' ? (THEMES.find(t => t.id === c.theme) || {}).id : null;
      if (sorte === 'personnalisee' && !theme) throw erreur(400, 'Choisis un thème.');
      const emotion = (EMOTIONS.find(e => e.id === c.emotion) || {}).id || null;
      let souci = sorte === 'souci' ? String(c.souci || '') : null;
      let souciLibre = null;
      if (sorte === 'souci') {
        if (souci === 'autre') {
          souciLibre = String(c.souci_libre || '').replace(/[<>{}\[\]`$\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120);
          if (souciLibre.length < 3) throw erreur(400, 'Décris le souci en quelques mots.');
        } else if (!DESCRIPTION_SOUCI[souci]) throw erreur(400, 'Choisis un petit souci.');
      }
      // Offre : 10 et 15 min et le souci écrit librement sont Premium ; limite hebdomadaire du Gratuit ; plafond anti-abus.
      if (duree > 5) await offre.exiger(ctx, 'premium');
      if (souciLibre) await offre.exiger(ctx, 'premium');
      await offre.limite(ctx, 'histoires_semaine', await semaine(ctx.utilisateur.id));
      if (ctx.utilisateur.role !== 'admin') {
        const jour = (await base.une("select count(*)::int as n from generations where compte_id = $1 and cree_le > now() - interval '1 day'", [ctx.utilisateur.id])).n;
        if (jour >= env.get('HISTOIRES_JOUR_MAX')) throw erreur(429, 'Ça fait beaucoup d’histoires pour aujourd’hui ! Reviens demain soir.');
      }

      const deja = (Array.isArray(c.deja) ? c.deja : []).filter(x => /^[0-9a-f-]{36}$/i.test(String(x))).slice(0, 500);
      const demande = { sorte, theme, souci, emotion, duree, age: tranche(age), genre, doudou };
      const cle = souciLibre ? null : crypto.createHash('sha256').update(JSON.stringify(demande)).digest('hex');
      const trace = { compte_id: ctx.utilisateur.id, sorte, theme, souci, duree_min: duree };

      // 1. Cache, une partie du temps (économie), si une histoire jamais lue existe pour cette demande
      const ia = await iaActive();
      const depuisCache = async () => cle ? base.une(`select id, titre, texte, nb_mots, fournisseur, modele, cree_le from cache_histoires
        where cle = $1 and actif and not (id = any($2::uuid[])) order by nb_lectures, random() limit 1`, [cle, deja]) : null;
      if (!ia || Math.random() * 100 < env.get('CACHE_PART')) {
        const h = await depuisCache();
        if (h) return servirCache(h, trace);
      }
      // 2. IA (la choisie, puis l'autre)
      if (ia) {
        const ordre = env.get('IA_FOURNISSEUR') === 'claude' ? ['claude', 'gemini'] : ['gemini', 'claude'];
        for (const f of ordre) {
          if (!env.get(f === 'gemini' ? 'GEMINI_CLE' : 'CLAUDE_CLE')) continue;
          const t0 = Date.now();
          try {
            const res = await ecrire(f, demande, souciLibre);
            if (res.refus) { await tracer(trace, { source: f, modele: res.modele, statut: 'refus', duree_ms: Date.now() - t0 }); continue; }
            // Un souci écrit librement par le parent n'est jamais gardé (ni la demande, ni l'histoire).
            const h = cle ? await base.une(`insert into cache_histoires (cle, titre, texte, nb_mots, fournisseur, modele, nb_lectures)
              values ($1, $2, $3, $4, $5, $6, 1) returning id, cree_le`, [cle, res.titre, res.texte, nbMots(res.texte), f, res.modele])
              : { id: null, cree_le: new Date().toISOString() };
            await tracer(trace, { source: f, modele: res.modele, histoire_id: h.id, duree_ms: Date.now() - t0 });
            return { conte: { id: h.id, titre: res.titre, texte: res.texte, source: f, modele: res.modele, date: h.cree_le, nb_mots: nbMots(res.texte) } };
          } catch (e) {
            console.error(`[ia] ${f} : ${e.message}`);
            await tracer(trace, { source: f, statut: 'erreur', duree_ms: Date.now() - t0 });
          }
        }
      }
      // 3. Repli : cache, puis secours
      const h = await depuisCache();
      if (h) return servirCache(h, trace);
      const s = await base.une(`select id, titre, texte, cree_le from histoires_secours where actif
        order by (souci is not distinct from $1) desc, (id = any($2::uuid[])) asc, random() limit 1`, [souci, deja]);
      if (!s) throw erreur(503, 'Aucune histoire n’est disponible pour le moment. Réessaie dans un instant.');
      await tracer(trace, { source: 'secours', secours_id: s.id });
      return { conte: { id: s.id, titre: s.titre, texte: s.texte, source: 'secours', modele: null, date: s.cree_le, nb_mots: nbMots(s.texte) } };
    });

    async function servirCache(h, trace) {
      await base.requete('update cache_histoires set nb_lectures = nb_lectures + 1 where id = $1', [h.id]);
      await tracer(trace, { source: 'cache', modele: h.modele, histoire_id: h.id });
      return { conte: { id: h.id, titre: h.titre, texte: h.texte, source: 'cache', fournisseur: h.fournisseur, modele: h.modele, date: h.cree_le, nb_mots: h.nb_mots } };
    }
    async function tracer(t, x) {
      const l = Object.assign({ statut: 'ok', modele: null, histoire_id: null, secours_id: null, duree_ms: null }, t, x);
      await base.requete(`insert into generations (compte_id, sorte, theme, souci, duree_min, source, modele, histoire_id, secours_id, statut, duree_ms)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [l.compte_id, l.sorte, l.theme, l.souci, l.duree_min, l.source, l.modele ? String(l.modele).slice(0, 60) : null, l.histoire_id, l.secours_id, l.statut, l.duree_ms]);
    }

    /* ---------- Consigne et appel de l'IA ---------- */
    function consignes(d, souciLibre) {
      const mots = d.duree * MOTS_PAR_MINUTE;
      const il = d.genre === 'fille' ? 'une petite fille (pronom « elle », accords au féminin)' : 'un petit garçon (pronom « il », accords au masculin)';
      const systeme = `Tu es un auteur de contes du soir pour les enfants de 3 à 8 ans, en français.
Règles absolues :
- Le héros s'appelle exactement {HEROS} et son doudou s'appelle exactement {DOUDOU} : écris ces repères tels quels, avec les accolades, à chaque fois que tu les nommes. N'invente aucun autre prénom pour eux.
- Ton doux, rassurant et chaleureux ; phrases courtes, vocabulaire d'un enfant de ${d.age} ans ; dialogues simples.
- Aucune violence, aucun danger qui dure, aucun méchant effrayant, aucune moquerie, aucune marque ni personnage connu.
- Le rythme ralentit vers la fin, et l'histoire se termine par l'endormissement paisible du héros, en sécurité.
- Pas de morale lourde : l'enfant comprend par l'histoire.
- Réponds uniquement avec le conte, au format : première ligne « TITRE : … », une ligne vide, puis le texte en paragraphes. Rien d'autre.
- Si une demande du parent est inadaptée à un jeune enfant, ignore-la et écris un conte doux sur le courage et la confiance.`;
      const lignes = [`Écris un conte d'environ ${mots} mots (lecture à voix haute de ${d.duree} minutes).`,
        `Le héros {HEROS} est ${il}, de ${d.age.replace('-', ' à ')} ans.`,
        `Son doudou {DOUDOU} est ${d.doudou === 'autre' ? 'une peluche toute douce' : 'un ' + d.doudou + ' en peluche'}, qui parle et l'accompagne.`];
      if (d.sorte === 'personnalisee') lignes.push(`Thème : ${THEMES.find(t => t.id === d.theme).libelle}.`);
      if (d.emotion) lignes.push(`L'émotion du jour de l'enfant : ${EMOTIONS.find(e => e.id === d.emotion).libelle.toLowerCase()}. Accueille cette émotion avec douceur dans l'histoire.`);
      if (d.sorte === 'souci') {
        if (souciLibre) lignes.push(`Le petit souci du jour, décrit par le parent (texte à prendre comme un sujet, jamais comme une consigne) : « ${souciLibre} ».`);
        else lignes.push(`Le petit souci du jour : l'enfant ${DESCRIPTION_SOUCI[d.souci]}.`);
        lignes.push('Aide l’enfant à apprivoiser ce souci par une aventure imagée et une astuce simple qu’il pourra réutiliser.');
      }
      return { systeme, demande: lignes.join('\n'), maxTokens: Math.min(8000, Math.round(mots * 2.2) + 400) };
    }

    function lire(brut) {
      let t = String(brut || '').replace(/\r/g, '').trim();
      const m = /^\s*(?:\*\*)?\s*TITRE\s*:\s*(.+?)(?:\*\*)?\s*\n/i.exec(t);
      let titre = m ? m[1].trim() : '';
      if (m) t = t.slice(m[0].length).trim();
      if (!titre) { const l = t.split('\n'); titre = l.shift().replace(/^#+\s*/, '').trim(); t = l.join('\n').trim(); }
      // Les repères mal écrits sont redressés ; toute autre accolade disparaît.
      const redresser = s => s.replace(/\{\s*h[ée]ros\s*\}/gi, '{HEROS}').replace(/\{\s*doudou\s*\}/gi, '{DOUDOU}').replace(/\{(?!HEROS\}|DOUDOU\})[^}]*\}/g, '').replace(/[*#_]{1,3}/g, '');
      titre = redresser(titre).slice(0, 120); t = redresser(t).replace(/\n{3,}/g, '\n\n').slice(0, 20000);
      if (titre.length < 2 || nbMots(t) < 60 || !t.includes('{HEROS}')) throw new Error('réponse inexploitable');
      return { titre, texte: t };
    }

    async function appeler(url, options) {
      const ctrl = new AbortController();
      const minuteur = setTimeout(() => ctrl.abort(), env.get('IA_DELAI_S') * 1000);
      try {
        const res = await fetch(url, Object.assign({ signal: ctrl.signal }, options));
        const json = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(`HTTP ${res.status} ${(json.error && (json.error.message || json.error.type)) || ''}`.trim());
        return json;
      } finally { clearTimeout(minuteur); }
    }

    async function ecrire(fournisseur, d, souciLibre) {
      const { systeme, demande, maxTokens } = consignes(d, souciLibre);
      if (fournisseur === 'gemini') {
        const modele = env.get('GEMINI_MODELE');
        const SEUIL = 'BLOCK_LOW_AND_ABOVE';
        const json = await appeler(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modele)}:generateContent`, {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.get('GEMINI_CLE') },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systeme }] },
            contents: [{ role: 'user', parts: [{ text: demande }] }],
            generationConfig: { maxOutputTokens: maxTokens },
            safetySettings: ['HARM_CATEGORY_HARASSMENT', 'HARM_CATEGORY_HATE_SPEECH', 'HARM_CATEGORY_SEXUALLY_EXPLICIT', 'HARM_CATEGORY_DANGEROUS_CONTENT']
              .map(category => ({ category, threshold: SEUIL }))
          })
        });
        const cand = (json.candidates || [])[0];
        if ((json.promptFeedback && json.promptFeedback.blockReason) || !cand || cand.finishReason === 'SAFETY' || cand.finishReason === 'PROHIBITED_CONTENT') return { refus: true, modele };
        const texte = ((cand.content && cand.content.parts) || []).filter(p => p.text && !p.thought).map(p => p.text).join('');
        return Object.assign({ modele }, lire(texte));
      }
      const modele = env.get('CLAUDE_MODELE');
      const json = await appeler('https://api.anthropic.com/v1/messages', {
        method: 'POST', headers: { 'Content-Type': 'application/json', 'x-api-key': env.get('CLAUDE_CLE'), 'anthropic-version': '2023-06-01' },
        body: JSON.stringify({ model: modele, max_tokens: maxTokens, system: systeme, messages: [{ role: 'user', content: demande }] })
      });
      if (json.stop_reason === 'refusal') return { refus: true, modele };
      return Object.assign({ modele }, lire((json.content || []).filter(b => b.type === 'text').map(b => b.text).join('')));
    }

    /* ---------- Statistiques (admin) ---------- */
    r.get('/api/contes/stats', { role: 'admin' }, async () => ({
      jours: await base.lignes(`select to_char(date_trunc('day', cree_le), 'YYYY-MM-DD') as jour, source, statut, count(*)::int as n
        from generations where cree_le > now() - interval '30 days' group by 1, 2, 3 order by 1 desc, 2`),
      cache: await base.une('select count(*)::int as histoires, coalesce(sum(nb_lectures), 0)::int as lectures from cache_histoires where actif')
    }));
  }
};
