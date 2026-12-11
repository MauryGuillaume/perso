/* app/app.js — Réplique : parler à voix haute dans une situation, l'IA répond, corrige et donne le vocabulaire utile.
   Kit « App complète » 1.6.0 : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.

   ⚠ PROTOTYPE NON FONCTIONNEL (27/11/2026) : aucune IA n'est branchée. Avec IA_MODE=simulation (défaut), les réponses,
   les corrections et le vocabulaire viennent d'un SIMULATEUR (textes écrits à l'avance + quelques règles simples) et sont
   marqués « simulé » partout dans l'app. Pour brancher un vrai modèle : voir README § « Brancher l'IA » — tout passe par
   la fonction repondre() ci-dessous, qui renvoie toujours la même forme { reponse, corrections[3], vocabulaire[], conso }. */
'use strict';

const NIVEAUX = ['A1', 'A2', 'B1', 'B2', 'C1'];
const HUMEURS = ['serein', 'timide', 'presse'];
const CATEGORIES = ['grammaire', 'vocabulaire', 'tournure', 'naturel'];
const ECHANGES_SI_PRESSE = 5;

/* ======================================================================== Simulateur (prototype) */
/* Répliques de l'IA écrites à l'avance, par situation (la 1re réplique est dans situations.ouverture). */
const SCENARIOS = {
  hotel: [
    'Perfect, I have found your booking. You are staying with us for two nights, is that right?',
    'Of course. Is there anything special you would like for your room?',
    'I understand. I can give you a room on the fifth floor, at the back of the hotel. It is much quieter there.',
    'Breakfast is served from seven to ten in the restaurant on the ground floor. Would you like me to book a table?',
    'Here is your key card. The lift is just on your left. Is there anything else I can do for you?',
    'You are very welcome. Enjoy your stay with us!'
  ],
  restaurant: [
    'Great choice. And what would you like to eat this evening?',
    'Thank you for telling me. The chef can prepare that dish without nuts. Would you like a side of vegetables or fries?',
    'Lovely. Your food will be ready in about fifteen minutes.',
    'How was everything? Can I get you a dessert or a coffee?',
    'Of course, here is the bill. You can pay by card or in cash.',
    'Thank you so much, have a wonderful evening!'
  ],
  entretien: [
    'That sounds interesting. What did you enjoy most in your last job?',
    'I see. Can you tell me about a difficult situation at work and how you handled it?',
    'Thank you, that is a good example. Why would you like to work with our team?',
    'Great. Do you have any questions about the position?',
    'Good question. The team is small, six people, and we work together every day. We will call you next week.',
    'It was a pleasure to meet you. Have a nice day!'
  ],
  aeroport: [
    'Thank you. Do you have any bags to check in today?',
    'Please put your suitcase on the scale. It is twenty-one kilos, that is fine. Would you prefer a window or an aisle seat?',
    'All right, you are in seat 14A. Boarding starts at ten forty.',
    'Your gate is B12. It is about a ten-minute walk after security.',
    'Here is your boarding pass. Do you need anything else?',
    'Have a pleasant flight!'
  ],
  chemin: [
    'The train station? Sure. Are you walking or taking the bus?',
    'On foot it takes about fifteen minutes. Go straight ahead and turn left at the church.',
    'Then cross the bridge, and you will see the station on your right.',
    'If you are in a hurry, the number 4 bus stops just over there. It takes five minutes.',
    'No problem at all. Do you want me to show you on your map?',
    'You are welcome. Have a good trip!'
  ],
  libre: [
    'I see. Can you tell me a bit more about that?',
    'That makes sense. What would you like to do next?',
    'Interesting! How do you feel about it?',
    'Good. Is there anything else you would like to ask me?',
    'All right. Let us continue whenever you are ready.',
    'It was nice talking with you!'
  ]
};
/* Vocabulaire utile proposé, par situation : [mot, traduction, exemple]. */
const MOTS = {
  hotel: [['booking', 'réservation', 'I have a booking under the name Martin.'], ['quiet room', 'chambre calme', 'Could I have a quiet room, please?'], ['key card', 'carte-clé', 'My key card does not work.'], ['check out', 'libérer la chambre', 'What time do I need to check out?'], ['lift', 'ascenseur (UK)', 'The lift is on your left.'], ['ground floor', 'rez-de-chaussée', 'Breakfast is on the ground floor.']],
  restaurant: [['to order', 'commander', 'Are you ready to order?'], ['allergic to', 'allergique à', 'I am allergic to nuts.'], ['side dish', 'accompagnement', 'Which side dish would you like?'], ['the bill', 'l’addition', 'Could we have the bill, please?'], ['still water', 'eau plate', 'A bottle of still water, please.'], ['to share', 'partager', 'Can we share a dessert?']],
  entretien: [['strength', 'point fort', 'My main strength is organisation.'], ['to handle', 'gérer', 'I handled a difficult client calmly.'], ['team', 'équipe', 'I enjoy working in a team.'], ['skills', 'compétences', 'I want to improve my skills.'], ['position', 'poste', 'What does the position involve?'], ['to apply for', 'postuler à', 'I applied for this job last month.']],
  aeroport: [['boarding pass', 'carte d’embarquement', 'Here is your boarding pass.'], ['to check in', 'enregistrer', 'I would like to check in this suitcase.'], ['aisle seat', 'place côté couloir', 'Could I have an aisle seat?'], ['gate', 'porte d’embarquement', 'Which gate is it?'], ['carry-on', 'bagage cabine', 'I only have a carry-on.'], ['delayed', 'retardé', 'Is the flight delayed?']],
  chemin: [['straight ahead', 'tout droit', 'Go straight ahead.'], ['to turn left', 'tourner à gauche', 'Turn left at the church.'], ['on foot', 'à pied', 'It is ten minutes on foot.'], ['bus stop', 'arrêt de bus', 'Where is the nearest bus stop?'], ['to cross', 'traverser', 'Cross the bridge.'], ['lost', 'perdu', 'Excuse me, I am lost.']],
  libre: [['to explain', 'expliquer', 'Let me explain.'], ['actually', 'en fait', 'Actually, I prefer tea.'], ['to look for', 'chercher', 'I am looking for a pharmacy.'], ['I wonder', 'je me demande', 'I wonder if it is open.'], ['by the way', 'au fait', 'By the way, thank you.'], ['to need', 'avoir besoin de', 'I need some help.']]
};
/* Fautes fréquentes des francophones : [motif, remplacement, explication, catégorie]. */
const FAUTES = [
  [/\bI have (\d+) years\b/i, 'I am $1 years old', 'Pour l’âge, on utilise « to be » : I am 30 years old.', 'grammaire'],
  [/\bI am agree\b/i, 'I agree', '« agree » est un verbe : pas de « am » devant.', 'grammaire'],
  [/\bdepends? of\b/i, 'depends on', 'On dit « depend on », pas « depend of ».', 'grammaire'],
  [/\binformations\b/i, 'information', '« information » ne prend jamais de « s » en anglais.', 'vocabulaire'],
  [/\badvices\b/i, 'advice', '« advice » est indénombrable : pas de « s ».', 'vocabulaire'],
  [/\bsince (\d+) (years|months|days|weeks)\b/i, 'for $1 $2', 'Pour une durée, on utilise « for » (since + point de départ).', 'grammaire'],
  [/\bI am (here|in \w+) since\b/i, 'I have been $1 since', 'Une action qui dure encore : present perfect (I have been).', 'grammaire'],
  [/\bactually\b(?=.*\bnow\b)/i, 'currently', '« actually » veut dire « en fait » ; « actuellement » se dit « currently ».', 'vocabulaire'],
  [/\bI want\b/i, 'I would like', 'Plus poli et plus naturel pour demander quelque chose : « I would like ».', 'tournure'],
  [/\bgive me\b/i, 'could I have', '« Give me » sonne brusque ; « Could I have… ? » est plus courtois.', 'tournure'],
  [/\bpeoples\b/i, 'people', '« people » est déjà au pluriel.', 'grammaire'],
  [/\bhe have\b/i, 'he has', 'À la 3e personne : he/she/it has.', 'grammaire'],
  [/\bshe have\b/i, 'she has', 'À la 3e personne : he/she/it has.', 'grammaire'],
  [/\bi\b/, 'I', '« I » (je) prend toujours une majuscule.', 'grammaire']
];
const CONSEILS = [
  ['Ajoute « please » à la fin d’une demande : c’est le réflexe le plus naturel en anglais.', 'please', 'tournure'],
  ['Commence par « Could you… ? » ou « Would it be possible to… ? » pour une demande polie.', 'Could you', 'tournure'],
  ['Relie tes idées avec « and », « but » ou « so » : la phrase coule mieux à l’oral.', 'so', 'naturel'],
  ['Remercie avec « Thank you, that’s very kind » : plus chaleureux qu’un simple « thanks ».', 'Thank you, that’s very kind', 'naturel'],
  ['Pour gagner du temps en réfléchissant, dis « Let me think… » plutôt que « euh ».', 'Let me think…', 'naturel']
];

function simuler({ situationCode, texte, numero, niveau, humeur }) {
  const script = SCENARIOS[situationCode] || SCENARIOS.libre;
  let reponse = script[Math.min(numero - 1, script.length - 1)];
  if (humeur === 'timide' || niveau === 'A1') reponse = reponse.split(/(?<=[.!?])\s/)[0];
  const corrections = [];
  let phrase = texte;
  for (const [re, rempl, explication, categorie] of FAUTES) {
    if (corrections.length >= 3) break;
    const m = re.exec(phrase);
    if (!m) continue;
    const corrige = phrase.replace(re, rempl);
    corrections.push({ original: phrase, corrige, explication, categorie });
    phrase = corrige;
  }
  const premiere = phrase.charAt(0);
  if (corrections.length < 3 && premiere && premiere !== premiere.toUpperCase()) {
    const corrige = premiere.toUpperCase() + phrase.slice(1);
    corrections.push({ original: phrase, corrige, explication: 'Une phrase commence par une majuscule.', categorie: 'grammaire' });
    phrase = corrige;
  }
  if (corrections.length < 3 && !/[.!?]$/.test(phrase)) {
    const corrige = phrase + (/^(can|could|would|do|does|is|are|where|what|when|how|why|which|who|may)\b/i.test(phrase) ? '?' : '.');
    corrections.push({ original: phrase, corrige, explication: 'À l’écrit, termine ta phrase par un point (ou « ? » pour une question).', categorie: 'grammaire' });
    phrase = corrige;
  }
  for (let i = 0; corrections.length < 3; i++) {
    const [explication, ajout, categorie] = CONSEILS[(numero + i) % CONSEILS.length];
    corrections.push({ original: texte, corrige: `${ajout} — ${phrase}`.slice(0, 500), explication, categorie });
  }
  const mots = MOTS[situationCode] || MOTS.libre;
  const vocabulaire = [mots[(numero * 2 - 2) % mots.length], mots[(numero * 2 - 1) % mots.length]]
    .map(([mot, traduction, exemple]) => ({ mot, traduction, exemple }));
  return { reponse, corrections: corrections.slice(0, 3), vocabulaire, conso: { entree: 0, sortie: 0 }, simule: true };
}

/* ======================================================================== Branchement d'une vraie IA (non testé) */
/* Écrit pour l'API Claude, JAMAIS appelé tant que IA_MODE=simulation. À tester avec une vraie clé avant toute mise en ligne. */
const SCHEMA = {
  type: 'object', additionalProperties: false, required: ['reponse', 'corrections', 'vocabulaire'],
  properties: {
    reponse: { type: 'string' },
    corrections: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['original', 'corrige', 'explication', 'categorie'],
      properties: { original: { type: 'string' }, corrige: { type: 'string' }, explication: { type: 'string' }, categorie: { type: 'string', enum: CATEGORIES } } } },
    vocabulaire: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['mot', 'traduction', 'exemple'],
      properties: { mot: { type: 'string' }, traduction: { type: 'string' }, exemple: { type: 'string' } } } }
  }
};
async function appelerClaude({ env, erreur, role, objectif, niveau, humeur, historique }) {
  const cle = env.get('ANTHROPIC_API_KEY');
  if (!cle) throw erreur(503, 'L’IA n’est pas encore branchée sur cette app.');
  const consigne = `You are ${role} in a spoken English practice app for French-speaking adults. Stay in character.
Learner level: ${niveau} (CEFR). ${humeur === 'timide' ? 'The learner is shy: use very simple sentences and encourage them.' : ''}
Learner goal (in French): ${objectif}.
Reply in English in at most 2 short sentences (60 words max) that keep the conversation going.
Then give exactly 3 corrections of the learner's LAST message (if it is already correct, suggest more natural phrasing, category "naturel"),
each with the original, the corrected version, and a one-sentence explanation in French using "tu".
Then give 2 useful words or expressions for this situation, with the French translation and a short English example.`;
  let rep, j;
  try {
    rep = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST', signal: AbortSignal.timeout(env.get('IA_DELAI_MS')),
      headers: { 'x-api-key': cle, 'anthropic-version': '2026-10-21', 'content-type': 'application/json' },
      body: JSON.stringify({ model: env.get('IA_MODELE'), max_tokens: env.get('IA_JETONS_MAX'), system: consigne,
        output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } },
        messages: historique.map(m => ({ role: m.de === 'ia' ? 'assistant' : 'user', content: m.texte })) })
    });
    j = await rep.json().catch(() => ({}));
  } catch (e) { throw erreur(504, 'L’IA ne répond pas, réessaie dans un instant.'); }
  if (!rep.ok) { console.error(`[ia] ${rep.status} ${(j.error && j.error.type) || ''}`); throw erreur(503, 'L’IA est indisponible pour le moment, réessaie plus tard.'); }
  if (j.stop_reason === 'refusal') throw erreur(422, 'L’IA n’a pas pu répondre à ce message.');
  let r;
  try { r = JSON.parse((j.content || []).find(b => b.type === 'text').text); } catch (e) { throw erreur(502, 'Réponse de l’IA incomplète, réessaie.'); }
  const u = j.usage || {};
  return { reponse: String(r.reponse || '').slice(0, 1000), corrections: r.corrections || [], vocabulaire: r.vocabulaire || [],
    conso: { entree: (u.input_tokens || 0) + (u.cache_read_input_tokens || 0), sortie: u.output_tokens || 0 }, simule: false };
}

/** Point unique de l'IA : simulateur (prototype) ou vrai modèle. Toujours la même forme de réponse. */
async function repondre(contexte) {
  const brut = contexte.env.get('IA_MODE') === 'claude' ? await appelerClaude(contexte) : simuler(contexte);
  const t = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  const corrections = (Array.isArray(brut.corrections) ? brut.corrections : []).slice(0, 3)
    .map(c => ({ original: t(c.original, 500) || t(contexte.texte, 500), corrige: t(c.corrige, 500) || t(contexte.texte, 500),
      explication: t(c.explication, 300) || 'Correction.', categorie: CATEGORIES.includes(c.categorie) ? c.categorie : 'naturel' }));
  const vocabulaire = (Array.isArray(brut.vocabulaire) ? brut.vocabulaire : []).slice(0, 3)
    .map(v => ({ mot: t(v.mot, 80), traduction: t(v.traduction, 160), exemple: t(v.exemple, 300) })).filter(v => v.mot && v.traduction);
  return { reponse: t(brut.reponse, 1000) || '…', corrections, vocabulaire, conso: brut.conso || { entree: 0, sortie: 0 }, simule: !!brut.simule };
}

/* ======================================================================== Déclaration */
module.exports = {
  nom: 'Réplique',
  version: '1.0.0',

  variables: [
    { cle: 'IA_MODE', type: 'choix', choix: ['simulation', 'claude'], defaut: 'simulation', role: 'PROTOTYPE : « simulation » = aucune IA, réponses et corrections simulées (défaut) ; « claude » = API Claude (branchement écrit mais jamais testé)' },
    { cle: 'ANTHROPIC_API_KEY', type: 'texte', secret: true, role: 'Clé de l’API Claude, utilisée seulement avec IA_MODE=claude' },
    { cle: 'IA_MODELE', type: 'texte', defaut: 'claude-opus-5-5', role: 'Modèle Claude (claude-haiku-5-5 coûte environ 40 fois moins cher) ; choix à faire avant de brancher l’IA' },
    { cle: 'IA_JETONS_MAX', type: 'entier', defaut: '1200', role: 'Plafond de jetons par réponse de l’IA (maîtrise du coût)' },
    { cle: 'IA_DELAI_MS', type: 'entier', defaut: '20000', role: 'Temps maximum d’attente de l’IA, en millisecondes' },
    { cle: 'IA_ECHANGES_JOUR_MAX', type: 'entier', defaut: '5000', role: 'Plafond global d’échanges par jour pour toute l’app (garde-fou du coût de l’IA)' },
    { cle: 'CONVERSATION_ECHANGES_MAX', type: 'entier', defaut: '20', role: 'Nombre maximum d’échanges dans une conversation (historique borné)' },
    { cle: 'FUSEAU', type: 'texte', defaut: 'Europe/Paris', role: 'Fuseau horaire du changement de jour des quotas' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { echanges_jour: 10, mots: 50, historique_jours: 7 },
        avantages: ['Les 5 situations prêtes', 'Corrections après chaque échange', 'Micro et réponses lues à voix haute'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 4.99, an: 34.99 }, essaiJours: 7, limites: { echanges_jour: 100 },
        avantages: ['Situations libres : décris la tienne', '100 échanges par jour', 'Carnet de vocabulaire illimité', 'Tout l’historique des corrections', 'Sans publicité'] }
    ]
  },

  tables: {
    profils: { libelle: 'Profils', affichage: 'niveau' },
    situations: { libelle: 'Situations', affichage: 'titre' },
    conversations: { libelle: 'Conversations', affichage: 'cree_le', colonnesLectureSeule: ['messages', 'echanges'] },
    corrections: { libelle: 'Corrections', affichage: 'corrige', lectureSeule: true },
    vocabulaire: { libelle: 'Vocabulaire', affichage: 'mot' },
    usage: { libelle: 'Usage et coût IA', affichage: 'jour', lectureSeule: true }
  },

  rgpd: [
    { table: 'profils', colonne: 'compte_id', action: 'supprimer', colonnes: ['langue', 'niveau', 'vitesse_voix', 'lecture_auto'], conservation: 'tant que le compte existe' },
    { table: 'conversations', colonne: 'compte_id', action: 'supprimer', colonnes: ['situation_libre', 'messages'], conservation: 'tant que le compte existe' },
    { table: 'corrections', colonne: 'compte_id', action: 'supprimer', colonnes: ['original', 'corrige', 'explication'], conservation: 'tant que le compte existe' },
    { table: 'vocabulaire', colonne: 'compte_id', action: 'supprimer', colonnes: ['mot', 'traduction', 'exemple'], conservation: 'tant que le compte existe' },
    { table: 'usage', colonne: 'compte_id', action: 'supprimer', colonnes: ['echanges', 'ia_entree', 'ia_sortie'], conservation: '13 mois' }
  ],

  reglages: [
    { cle: 'ia_active', libelle: 'Conversations ouvertes (interrupteur de l’IA)', type: 'booleen', defaut: true },
    { cle: 'message_accueil', libelle: 'Phrase sous la question du jour', type: 'texte', defaut: 'Prends ton temps : chaque réplique compte.' }
  ],

  /* Purge quotidienne de l'usage de plus de 13 mois (durée annoncée dans la politique de confidentialité). */
  async demarrage({ base }) {
    const purger = () => base.requete("delete from usage where jour < (now() - interval '13 months')::date").catch(e => console.error('[usage] purge : ' + e.message));
    await purger();
    setInterval(purger, 24 * 3600 * 1000).unref();
  },

  routes(r, { base, journal, env, erreur, offre }) {
    const texte = (v, max, nom, min = 1) => {
      const s = String(v == null ? '' : v).trim();
      if (s.length < min) throw erreur(400, min > 1 ? `${nom} : ${min} caractères minimum.` : `${nom} est obligatoire.`);
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères maximum.`);
      return s;
    };
    const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const id = v => { if (!UUID.test(String(v || ''))) throw erreur(404, 'Introuvable.'); return v; };
    const jour = async () => (await base.une('select (now() at time zone $1)::date::text as j', [env.get('FUSEAU')])).j;

    async function profilDe(ctx) {
      return base.une(`insert into profils (compte_id) values ($1) on conflict (compte_id) do update set compte_id = excluded.compte_id
        returning langue, niveau, vitesse_voix, lecture_auto`, [ctx.utilisateur.id]);
    }
    async function usageDe(ctx) {
      const j = await jour();
      const u = await base.une('select echanges from usage where compte_id = $1 and jour = $2', [ctx.utilisateur.id, j]);
      const limite = await offre.limiteDe(ctx, 'echanges_jour');
      const faits = u ? u.echanges : 0;
      return { jour: j, echanges: faits, limite: Number.isFinite(limite) ? limite : null, restant: Number.isFinite(limite) ? Math.max(0, limite - faits) : null };
    }
    async function iaOuverte() {
      const r = await base.une("select valeur from reglages where cle = 'ia_active'");
      return !r || r.valeur !== false;
    }
    async function conversationDe(ctx, cid) {
      const c = await base.une(`select c.*, s.code as situation_code, s.titre as situation_titre, s.objectif, s.role_ia, s.icone
        from conversations c left join situations s on s.id = c.situation_id where c.id = $1 and c.compte_id = $2 and c.archive_le is null`, [id(cid), ctx.utilisateur.id]);
      if (!c) throw erreur(404, 'Conversation introuvable.');
      return c;
    }
    const depuisHistorique = async ctx => {
      const jours = await offre.limiteDe(ctx, 'historique_jours');
      return Number.isFinite(jours) ? jours : 36500;
    };
    const maxEchanges = c => c.humeur === 'presse' ? Math.min(ECHANGES_SI_PRESSE, env.get('CONVERSATION_ECHANGES_MAX')) : env.get('CONVERSATION_ECHANGES_MAX');

    /* ---------- Profil ---------- */
    r.get('/api/profil', async (req, ctx) => ({ profil: await profilDe(ctx), simulation: env.get('IA_MODE') !== 'claude' }));
    r.put('/api/profil', async (req, ctx) => {
      await profilDe(ctx);
      const c = ctx.corps || {};
      if (c.niveau !== undefined && !NIVEAUX.includes(c.niveau)) throw erreur(400, 'Niveau inconnu.');
      const vitesse = c.vitesse_voix === undefined ? null : parseInt(c.vitesse_voix, 10);
      if (vitesse !== null && !(vitesse >= 50 && vitesse <= 150)) throw erreur(400, 'Vitesse de voix : entre 50 et 150 %.');
      const profil = await base.une(`update profils set niveau = coalesce($2, niveau), vitesse_voix = coalesce($3, vitesse_voix),
        lecture_auto = coalesce($4, lecture_auto) where compte_id = $1 returning langue, niveau, vitesse_voix, lecture_auto`,
      [ctx.utilisateur.id, c.niveau || null, vitesse, typeof c.lecture_auto === 'boolean' ? c.lecture_auto : null]);
      return { profil };
    });

    /* ---------- Situations ---------- */
    r.get('/api/situations', async (req, ctx) => ({
      situations: await base.lignes('select id, code, titre, description, objectif, icone from situations where actif order by ordre, titre'),
      libreAutorisee: await offre.exiger(ctx, 'premium').then(() => true, () => false)
    }));

    /* ---------- Quota ---------- */
    r.get('/api/usage', async (req, ctx) => {
      const m = await base.une("select valeur from reglages where cle = 'message_accueil'");
      const derniere = await base.une(`select c.id, coalesce(s.titre, 'Situation libre') as titre from conversations c left join situations s on s.id = c.situation_id
        where c.compte_id = $1 and c.archive_le is null and c.termine_le is null order by c.modifie_le desc limit 1`, [ctx.utilisateur.id]);
      return { usage: await usageDe(ctx), iaOuverte: await iaOuverte(), simulation: env.get('IA_MODE') !== 'claude', derniere,
        message: m && typeof m.valeur === 'string' ? m.valeur : 'Prends ton temps : chaque réplique compte.' };
    });

    /* ---------- Conversations ---------- */
    r.get('/api/conversations', async (req, ctx) => ({
      conversations: await base.lignes(`select c.id, c.cree_le, c.termine_le, c.echanges, c.niveau, coalesce(s.titre, 'Situation libre') as titre, coalesce(s.icone, 'libre') as icone,
          (select count(*)::int from corrections k where k.conversation_id = c.id) as corrections
        from conversations c left join situations s on s.id = c.situation_id
        where c.compte_id = $1 and c.archive_le is null and c.cree_le >= now() - make_interval(days => $2) order by c.cree_le desc limit 100`,
      [ctx.utilisateur.id, await depuisHistorique(ctx)])
    }));

    r.post('/api/conversations', async (req, ctx) => {
      const c = ctx.corps || {};
      const humeur = c.humeur ? String(c.humeur) : null;
      if (humeur && !HUMEURS.includes(humeur)) throw erreur(400, 'Humeur inconnue.');
      const profil = await profilDe(ctx);
      let situation = null, libre = null;
      if (c.situation_libre) {
        await offre.exiger(ctx, 'premium');
        libre = texte(c.situation_libre, 300, 'La situation', 10);
      } else {
        situation = await base.une('select id, ouverture from situations where id = $1 and actif', [id(c.situation_id)]);
        if (!situation) throw erreur(404, 'Situation introuvable.');
      }
      const ouverture = situation ? situation.ouverture : 'Hello! Tell me where we are and who I am, and let us start.';
      const messages = [{ de: 'ia', texte: ouverture, le: new Date().toISOString(), simule: false }];
      const conversation = await base.une(`insert into conversations (compte_id, situation_id, situation_libre, langue, niveau, humeur, messages)
        values ($1, $2, $3, $4, $5, $6, $7) returning id`, [ctx.utilisateur.id, situation && situation.id, libre, profil.langue, profil.niveau, humeur, JSON.stringify(messages)]);
      return { conversation };
    });

    r.get('/api/conversations/:id', async (req, ctx) => {
      const c = await conversationDe(ctx, ctx.params.id);
      const corrections = await base.lignes('select id, echange, original, corrige, explication, categorie, simulee from corrections where conversation_id = $1 order by echange, cree_le', [c.id]);
      return { conversation: { id: c.id, titre: c.situation_titre || 'Situation libre', situation_libre: c.situation_libre, objectif: c.objectif, icone: c.icone || 'libre',
        niveau: c.niveau, humeur: c.humeur, messages: c.messages, echanges: c.echanges, max: maxEchanges(c), termine_le: c.termine_le, cree_le: c.cree_le }, corrections,
      usage: await usageDe(ctx), simulation: env.get('IA_MODE') !== 'claude' };
    });

    r.delete('/api/conversations/:id', async (req, ctx) => {
      const c = await conversationDe(ctx, ctx.params.id);
      await base.requete('update conversations set archive_le = now() where id = $1', [c.id]);
      return { ok: true };
    });

    r.post('/api/conversations/:id/terminer', async (req, ctx) => {
      const c = await conversationDe(ctx, ctx.params.id);
      await base.requete('update conversations set termine_le = coalesce(termine_le, now()) where id = $1', [c.id]);
      return { ok: true };
    });

    /* Le relais vers l'IA : quota du compte, plafond global, interrupteur, puis repondre(). */
    r.post('/api/conversations/:id/messages', async (req, ctx) => {
      const c = await conversationDe(ctx, ctx.params.id);
      const phrase = texte(ctx.corps && ctx.corps.texte, 500, 'Ta réplique');
      if (c.termine_le) throw erreur(409, 'Cette conversation est terminée. Lance-en une nouvelle.');
      if (c.echanges >= maxEchanges(c)) throw erreur(409, 'Cette conversation est arrivée au bout. Regarde ton bilan, puis lance-en une nouvelle.');
      if (!(await iaOuverte())) throw erreur(503, 'Les conversations sont en pause pour le moment. Reviens un peu plus tard.');
      const j = await jour();
      const global = await base.une('select coalesce(sum(echanges), 0)::int as n from usage where jour = $1', [j]);
      if (global.n >= env.get('IA_ECHANGES_JOUR_MAX')) throw erreur(503, 'Réplique a beaucoup parlé aujourd’hui : reviens demain.');
      const u = await base.une('select echanges from usage where compte_id = $1 and jour = $2', [ctx.utilisateur.id, j]);
      await offre.limite(ctx, 'echanges_jour', u ? u.echanges : 0);

      const numero = c.echanges + 1;
      const historique = c.messages.concat([{ de: 'moi', texte: phrase }]);
      const res = await repondre({ env, erreur, texte: phrase, numero, niveau: c.niveau, humeur: c.humeur, situationCode: c.situation_code || 'libre',
        role: c.role_ia || `a friendly person in this situation: ${c.situation_libre}`, objectif: c.objectif || c.situation_libre, historique });

      const maintenant = new Date().toISOString();
      const nouveaux = [{ de: 'moi', texte: phrase, le: maintenant }, { de: 'ia', texte: res.reponse, le: maintenant, simule: res.simule, vocabulaire: res.vocabulaire }];
      const fin = numero >= maxEchanges(c);
      await base.transaction(async t => {
        await t.query(`update conversations set messages = messages || $2::jsonb, echanges = echanges + 1, termine_le = case when $3 then now() else termine_le end where id = $1`,
          [c.id, JSON.stringify(nouveaux), fin]);
        for (const k of res.corrections) {
          await t.query(`insert into corrections (conversation_id, compte_id, echange, original, corrige, explication, categorie, simulee) values ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [c.id, ctx.utilisateur.id, numero, k.original, k.corrige, k.explication, k.categorie, res.simule]);
        }
        await t.query(`insert into usage (compte_id, jour, echanges, ia_entree, ia_sortie) values ($1, $2, 1, $3, $4)
          on conflict (compte_id, jour) do update set echanges = usage.echanges + 1, ia_entree = usage.ia_entree + excluded.ia_entree, ia_sortie = usage.ia_sortie + excluded.ia_sortie`,
        [ctx.utilisateur.id, j, res.conso.entree, res.conso.sortie]);
      });
      return { reponse: res.reponse, simule: res.simule, echange: numero, termine: fin, corrections: res.corrections, vocabulaire: res.vocabulaire, usage: await usageDe(ctx) };
    });

    /* ---------- Corrections ---------- */
    r.get('/api/corrections', async (req, ctx) => {
      const cat = ctx.query.categorie && CATEGORIES.includes(ctx.query.categorie) ? ctx.query.categorie : null;
      return { corrections: await base.lignes(`select k.id, k.conversation_id, k.echange, k.original, k.corrige, k.explication, k.categorie, k.simulee, k.cree_le,
          coalesce(s.titre, 'Situation libre') as titre
        from corrections k join conversations c on c.id = k.conversation_id left join situations s on s.id = c.situation_id
        where k.compte_id = $1 and c.archive_le is null and k.cree_le >= now() - make_interval(days => $2) and ($3::text is null or k.categorie = $3)
        order by k.cree_le desc, k.echange limit 300`, [ctx.utilisateur.id, await depuisHistorique(ctx), cat]) };
    });

    /* ---------- Vocabulaire ---------- */
    r.get('/api/vocabulaire', async (req, ctx) => {
      const q = String(ctx.query.q || '').trim().slice(0, 80);
      const appris = ctx.query.appris === '1' ? true : ctx.query.appris === '0' ? false : null;
      return { mots: await base.lignes(`select id, mot, traduction, exemple, appris, cree_le from vocabulaire
        where compte_id = $1 and ($2 = '' or mot ilike '%' || $2 || '%' or traduction ilike '%' || $2 || '%') and ($3::boolean is null or appris = $3)
        order by appris, cree_le desc limit 500`, [ctx.utilisateur.id, q, appris]) };
    });
    r.post('/api/vocabulaire', async (req, ctx) => {
      const c = ctx.corps || {};
      const mot = texte(c.mot, 80, 'Le mot'), traduction = texte(c.traduction, 160, 'La traduction');
      const exemple = c.exemple ? texte(c.exemple, 300, 'L’exemple') : null;
      const existe = await base.une('select id from vocabulaire where compte_id = $1 and langue = $2 and lower(mot) = lower($3)', [ctx.utilisateur.id, 'en', mot]);
      if (existe) throw erreur(409, 'Ce mot est déjà dans ton carnet.');
      await offre.limite(ctx, 'mots', (await base.une('select count(*)::int as n from vocabulaire where compte_id = $1', [ctx.utilisateur.id])).n);
      let conversationId = null;
      if (c.conversation_id && UUID.test(String(c.conversation_id))) {
        const conv = await base.une('select id from conversations where id = $1 and compte_id = $2', [c.conversation_id, ctx.utilisateur.id]);
        conversationId = conv ? conv.id : null;
      }
      const ligne = await base.une(`insert into vocabulaire (compte_id, mot, traduction, exemple, conversation_id) values ($1, $2, $3, $4, $5)
        returning id, mot, traduction, exemple, appris, cree_le`, [ctx.utilisateur.id, mot, traduction, exemple, conversationId]);
      return { mot: ligne };
    });
    r.patch('/api/vocabulaire/:id', async (req, ctx) => {
      if (typeof (ctx.corps || {}).appris !== 'boolean') throw erreur(400, 'Indique si le mot est appris.');
      const ligne = await base.une('update vocabulaire set appris = $3 where id = $1 and compte_id = $2 returning id, appris', [id(ctx.params.id), ctx.utilisateur.id, ctx.corps.appris]);
      if (!ligne) throw erreur(404, 'Mot introuvable.');
      return { mot: ligne };
    });
    r.delete('/api/vocabulaire/:id', async (req, ctx) => {
      const ligne = await base.une('delete from vocabulaire where id = $1 and compte_id = $2 returning id', [id(ctx.params.id), ctx.utilisateur.id]);
      if (!ligne) throw erreur(404, 'Mot introuvable.');
      await journal(ctx, 'mot_retire', ligne.id);
      return { ok: true };
    });
  },

  /* Exposé pour les tests : le simulateur du prototype. */
  _outils: { simuler }
};
