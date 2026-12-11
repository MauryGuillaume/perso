/* app/moteur.js — moteur d'une partie de Meno, sans base ni réseau : un état JSON (E) que app.js garde en base,
   des fonctions pures qui le font avancer. Le serveur décide de tout ; chaque téléphone ne reçoit que sa vue (vue()).
   creer() distribue les rôles ; agir() enregistre un choix ; voter() un vote ; tic() avance quand le temps est écoulé ;
   commande() reçoit les ordres de l'hôte (pause, passer, prolonger, retirer). Les étapes de nuit durent toujours le
   même temps, que le rôle soit vivant ou non : personne ne peut deviner qui agit. */
'use strict';
const { ROLES, roleMaison } = require('../public/roles.js');

const DUREES = { revelation: 120, nuit: 20, matin: 15, debat: 180, vote: 60, election: 60, resultat: 12, interruption: 30 };
const PASSABLES = ['revelation', 'matin', 'debat', 'vote', 'election', 'resultat'];
const POUVOIRS_COMEDIEN = ['voyante', 'protecteur', 'corbeau', 'enqueteur', 'renard'];
const FAUX_IVROGNE = ['voyante', 'enqueteur', 'renard', 'empathe', 'fossoyeur'];
const MAX_TOURS = 40;

const erreur = (statut, m) => Object.assign(new Error(m), { statut });
const melanger = (t, h) => { for (let i = t.length - 1; i > 0; i--) { const k = Math.floor(h() * (i + 1)); [t[i], t[k]] = [t[k], t[i]]; } return t; };

/* ------------------------------------------------------------------ outils sur l'état */
const def = (E, roleId) => ROLES[roleId] || (E.defs && E.defs[roleId]) || { id: roleId, nom: roleId, camp: 'village', emoji: '❔' };
const J = (E, id) => E.j[id];
const vivants = E => E.ordre.filter(id => E.j[id].vivant);
const autres = (E, id) => vivants(E).filter(x => x !== id);
const nom = (E, id) => (E.j[id] ? E.j[id].prenom : '?');
const noms = (E, ids) => { const n = ids.map(id => nom(E, id)); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' et ' + n[n.length - 1]; };
const roleNom = (E, roleId) => def(E, roleId).nom;
const aLeRole = (E, id, roleId) => E.j[id] && E.j[id].vivant && E.j[id].role === roleId;
const parRole = (E, roleId) => vivants(E).filter(id => E.j[id].role === roleId);
const meute = E => vivants(E).filter(id => E.j[id].meute);
const pouvoirActif = (E, id) => { const j = E.j[id]; return j && j.vivant && !(E.pouvoirsPerdus && j.camp === 'village' && !j.meute); };
const bloque = (E, id) => E.nuit && E.nuit.bloques.includes(id);
function info(E, id, texte) { (E.infos[id] = E.infos[id] || []).push({ tour: E.tour, texte }); }
function recit(E, texte, secret) { E.recit.push({ tour: E.tour, phase: E.phase, texte, secret: !!secret }); }
function annonce(E, texte) { E.annonces.push(texte); }
function voisins(E, id, vivantsSeuls = true) {
  const tour = E.ordre.filter(x => !vivantsSeuls || E.j[x].vivant || x === id);
  const i = tour.indexOf(id), n = tour.length;
  if (n < 2) return [];
  const g = tour[(i - 1 + n) % n], d = tour[(i + 1) % n];
  return g === d ? [g] : [g, d];
}
const gauche = (E, id) => voisins(E, id)[0];
/** Ce que voit la Voyante : un rôle peut paraître autre chose. */
const roleVu = (E, id) => def(E, E.j[id].role).vu || E.j[id].role;
const campVu = (E, id) => { const j = E.j[id]; const d = def(E, j.role); if (d.vuCamp) return d.vuCamp; return j.meute && j.role !== 'loup_blanc' ? 'loups' : j.camp; };
const estLoup = (E, id) => !!E.j[id].meute;

/* ------------------------------------------------------------------ création */
/**
 * joueurs : [{ id, prenom, emoji, place }] ; composition : { roleId: nombre } ; defs : rôles maison { 'maison_x': def } ;
 * options : { durees, reveler: role|camp|rien, capitaine, votePublic, egalite: revote|personne }.
 */
function creer({ joueurs, composition, defs, options }, t, hasard = Math.random) {
  const o = Object.assign({ reveler: 'role', capitaine: true, votePublic: true, egalite: 'revote', mortsVoient: true }, options || {});
  o.durees = Object.assign({}, DUREES, (options && options.durees) || {});
  o.durees.roles = Object.assign({}, (options && options.durees && options.durees.roles) || {});
  const E = {
    v: 1, options: o, defs: defs || {}, composition: Object.assign({}, composition), compoPublique: Object.assign({}, composition),
    ordre: joueurs.slice().sort((a, b) => a.place - b.place).map(x => x.id), j: {},
    phase: 'revelation', tour: 0, fin: t + o.durees.revelation * 1000, pause: null, debut: t,
    etapes: [], etape: -1, nuit: null, jour: null, file: [], suite: null, annonces: [], narration: null,
    infos: {}, recit: [], pouvoirsPerdus: false, capitaine: null, amoureux: null, charmes: [], asperges: [],
    groupes: {}, fini: null, coGagnants: [], extras: [], differes: [], malades: 0, double: 0, loupMort: false,
    prets: [], premierVote: true, envoutes: {}, votesRetires: [], votesDoubles: [], silences: [], corbeau: null, votants: null,
    soupcons: {}, seq: 0
  };
  const cartes = [];
  for (const [r, n] of Object.entries(composition)) for (let i = 0; i < n; i++) cartes.push(r);
  melanger(cartes, hasard);
  E.ordre.forEach((id, i) => {
    const x = joueurs.find(y => y.id === id);
    const r = cartes[i];
    E.j[id] = { id, prenom: x.prenom, emoji: x.emoji || '🙂', place: i, role: r, roleInitial: r, camp: def(E, r).camp, meute: !!def(E, r).meute,
      vivant: true, mort: null, cause: null, revele: false, m: {} };
  });
  E.extras = cartes.slice(E.ordre.length);
  installer(E, hasard);
  narrer(E, 'revelation', 'Bienvenue dans Meno. Chacun découvre son rôle en secret sur son téléphone. Touchez « J’ai compris » quand vous êtes prêt.');
  recit(E, `La partie commence avec ${E.ordre.length} joueurs.`);
  return E;
}

function installer(E, hasard) {
  const ids = E.ordre;
  const dans = r => ids.filter(id => E.j[id].role === r);
  // Ivrogne : un faux rôle du village, absent de la composition ; la composition affichée le montre à sa place.
  for (const id of dans('ivrogne')) {
    const choix = FAUX_IVROGNE.filter(r => !E.composition[r]);
    const faux = (choix.length ? choix : FAUX_IVROGNE)[Math.floor(hasard() * (choix.length || FAUX_IVROGNE.length))];
    E.j[id].m.faux = faux;
    E.compoPublique.ivrogne = (E.compoPublique.ivrogne || 1) - 1;
    if (!E.compoPublique.ivrogne) delete E.compoPublique.ivrogne;
    E.compoPublique[faux] = (E.compoPublique[faux] || 0) + 1;
  }
  for (const id of dans('honnete')) E.j[id].revele = true;
  for (const id of dans('rancunier')) {
    const c = ids.filter(x => x !== id);
    E.j[id].m.cible = c[Math.floor(hasard() * c.length)];
    info(E, id, `Votre cible est ${nom(E, E.j[id].m.cible)} : faites-la éliminer par le vote.`);
  }
  for (const id of dans('comedien')) {
    E.j[id].m.pouvoirs = melanger(POUVOIRS_COMEDIEN.slice(), hasard).slice(0, 3);
    info(E, id, `Vos trois pouvoirs : ${E.j[id].m.pouvoirs.map(r => roleNom(E, r)).join(', ')}.`);
  }
  if (dans('gourou').length) {
    const moitie = Math.ceil(ids.length / 2);
    ids.forEach((id, i) => { E.groupes[id] = i < moitie ? 'soleil' : 'lune'; });
  }
  for (const r of ['soeurs', 'freres', 'confrerie']) {
    const g = dans(r);
    for (const id of g) info(E, id, g.length > 1 ? `${def(E, r).nom} : vous êtes avec ${noms(E, g.filter(x => x !== id))}.` : 'Vous êtes seul de votre groupe.');
  }
  const m = ids.filter(id => E.j[id].meute);
  for (const id of m) info(E, id, m.length > 1 ? `La meute : ${noms(E, m.filter(x => x !== id))}.` : 'Vous êtes le seul loup.');
  for (const id of [...dans('complice'), ...dans('empoisonneuse')]) info(E, id, `Les loups sont ${noms(E, m)}. Ils ne vous connaissent pas.`);
}

/* ------------------------------------------------------------------ narration */
function narrer(E, cle, texte) { E.seq++; E.narration = { id: `${E.seq}-${cle}`, texte }; }

/* ------------------------------------------------------------------ étapes de nuit */
const present = (E, ...roles) => roles.some(r => E.compoPublique[r] > 0 || E.composition[r] > 0);
const presentMeute = E => Object.keys(E.composition).some(r => def(E, r).meute);
const impaire = E => E.tour % 2 === 1;

/** Toutes les étapes possibles, dans l'ordre. inclure(E) : l'étape figure-t-elle dans cette nuit (selon la composition
 *  et le numéro de nuit, jamais selon qui est vivant) ; acteurs(E) : qui joue ; choix(E, id) : ce qu'il peut faire. */
const ETAPES = [
  { id: 'voleur', nom: 'le Voleur', inclure: E => E.tour === 1 && present(E, 'voleur'), roles: ['voleur'],
    choix: (E, id) => ({ consigne: 'Échangez votre rôle contre l’un des deux restés sur la table.', champs: [{ cle: 'carte', type: 'options', min: E.extras.every(r => def(E, r).meute) ? 1 : 0,
      options: [...E.extras.map((r, i) => ({ val: String(i), libelle: `Prendre ${roleNom(E, r)}` })), ...(E.extras.every(r => def(E, r).meute) ? [] : [{ val: 'garder', libelle: 'Garder mon rôle' }])] }] }) },
  { id: 'cupidon', nom: 'Cupidon', inclure: E => E.tour === 1 && present(E, 'cupidon'), roles: ['cupidon'],
    choix: E => ({ consigne: 'Choisissez les deux amoureux.', champs: [{ cle: 'cibles', type: 'cibles', nb: 2, min: 2, cibles: vivants(E) }] }) },
  { id: 'enfant_bois', nom: 'l’Enfant des bois', inclure: E => E.tour === 1 && present(E, 'enfant_bois'), roles: ['enfant_bois'],
    choix: (E, id) => ({ consigne: 'Choisissez votre modèle.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 1, cibles: autres(E, id) }] }) },
  { id: 'chien_loup', nom: 'le Chien-loup', inclure: E => E.tour === 1 && present(E, 'chien_loup'), roles: ['chien_loup'],
    choix: () => ({ consigne: 'Choisissez votre camp.', champs: [{ cle: 'camp', type: 'options', min: 1, options: [{ val: 'village', libelle: 'Rester fidèle au village' }, { val: 'loups', libelle: 'Rejoindre la meute' }] }] }) },
  { id: 'empoisonneuse', nom: 'l’Empoisonneuse', inclure: E => present(E, 'empoisonneuse'), roles: ['empoisonneuse'],
    choix: (E, id) => ({ consigne: 'Empoisonnez un joueur : son pouvoir échoue cette nuit.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'matriarche', nom: 'la Matriarche', inclure: E => present(E, 'matriarche'), roles: ['matriarche'],
    choix: (E, id) => ({ consigne: 'Annulez le pouvoir d’un joueur jusqu’au matin.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'comedien', nom: 'le Comédien', inclure: E => present(E, 'comedien'), roles: ['comedien'],
    choix: (E, id) => {
      const p = E.j[id].m.pouvoirs || [];
      if (!p.length) return null;
      return { consigne: 'Empruntez un pouvoir pour cette nuit, puis choisissez un joueur.', champs: [
        { cle: 'pouvoir', type: 'options', min: 0, options: p.map(r => ({ val: r, libelle: roleNom(E, r) })) },
        { cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: vivants(E) }] };
    }, immediat: true },
  { id: 'rebouteuse', nom: 'la Rebouteuse', inclure: E => present(E, 'rebouteuse'), roles: ['rebouteuse'],
    choix: (E, id) => ({ consigne: 'Condamnez un joueur au silence pendant le débat de demain.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'corbeau', nom: 'le Corbeau', inclure: E => present(E, 'corbeau'), roles: ['corbeau'],
    choix: (E, id) => ({ consigne: 'Désignez un suspect : il aura 2 voix contre lui demain.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'licorne', nom: 'la Licorne', inclure: E => present(E, 'licorne'), roles: ['licorne'],
    choix: (E, id) => ({ consigne: 'Doublez la voix d’un joueur demain' + (E.j[id].m.sauve ? '.' : ', et protégez quelqu’un des loups (une fois).'), champs: [
      { cle: 'double', libelle: 'Voix doublée', type: 'cibles', nb: 1, min: 0, cibles: vivants(E) },
      ...(E.j[id].m.sauve ? [] : [{ cle: 'sauver', libelle: 'Protéger (une seule fois)', type: 'cibles', nb: 1, min: 0, cibles: vivants(E) }])] }) },
  { id: 'pegase', nom: 'Pégase', inclure: E => present(E, 'pegase'), roles: ['pegase'],
    choix: (E, id) => ({ consigne: 'Privez un joueur de vote demain' + (E.j[id].m.tue ? '.' : ', et éliminez quelqu’un (une fois).'), champs: [
      { cle: 'retirer', libelle: 'Sans vote demain', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) },
      ...(E.j[id].m.tue ? [] : [{ cle: 'tuer', libelle: 'Éliminer (une seule fois)', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }])] }) },
  { id: 'sirene', nom: 'la Sirène', inclure: E => present(E, 'sirene'), roles: ['sirene'],
    choix: (E, id) => ({ consigne: 'Envoûtez un joueur : demain, sa voix suivra la vôtre.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'protecteur', nom: 'le Protecteur', inclure: E => present(E, 'protecteur'), roles: ['protecteur'],
    choix: (E, id) => ({ consigne: 'Protégez un joueur des loups (pas le même que la nuit dernière).', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: vivants(E).filter(x => x !== E.j[id].m.dernier) }] }) },
  { id: 'garde_corps', nom: 'le Garde du corps', inclure: E => present(E, 'garde_corps'), roles: ['garde_corps'],
    choix: (E, id) => ({ consigne: 'Protégez un joueur : s’il est attaqué, vous mourez à sa place.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'survivant', nom: 'le Survivant', inclure: E => present(E, 'survivant'), roles: ['survivant'],
    choix: (E, id) => (E.j[id].m.gilets ?? 2) > 0 ? { consigne: `Vous protéger cette nuit ? (encore ${E.j[id].m.gilets ?? 2} fois)`, champs: [{ cle: 'gilet', type: 'options', min: 0, options: [{ val: 'oui', libelle: 'Me protéger' }] }] } : null },
  { id: 'voyante', nom: 'la Voyante', inclure: E => present(E, 'voyante', 'apprentie'), roles: ['voyante'], faux: 'voyante',
    choix: (E, id) => ({ consigne: 'Découvrez le rôle d’un joueur.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }), immediat: true },
  { id: 'enqueteur', nom: 'l’Enquêteur', inclure: E => present(E, 'enqueteur'), roles: ['enqueteur'], faux: 'enqueteur',
    choix: (E, id) => ({ consigne: 'Découvrez le camp d’un joueur.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }), immediat: true },
  { id: 'louve_chamane', nom: 'la Louve chamane', inclure: E => present(E, 'louve_chamane'), roles: ['louve_chamane'],
    choix: (E, id) => ({ consigne: 'Découvrez si un joueur a un pouvoir.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }), immediat: true },
  { id: 'renard', nom: 'le Renard', inclure: E => present(E, 'renard'), roles: ['renard'], faux: 'renard',
    choix: (E, id) => E.j[id].m.sansFlair ? null : { consigne: 'Flairez un joueur et ses deux voisins.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: vivants(E) }] }, immediat: true },
  { id: 'singe', nom: 'le Singe curieux', inclure: E => present(E, 'singe'), roles: ['singe'],
    choix: (E, id) => E.j[id].m.fait ? null : { consigne: 'Cette nuit ? Touchez les joueurs dans l’ordre où vous voulez voir leur rôle. Au premier loup, vous mourrez au matin.', champs: [{ cle: 'cibles', type: 'cibles', ordre: true, nb: 30, min: 0, cibles: autres(E, id) }] }, immediat: true },
  { id: 'medium', nom: 'le Médium', inclure: E => present(E, 'medium') && E.tour > 1, roles: ['medium'],
    choix: E => {
      const morts = E.ordre.filter(id => !E.j[id].vivant);
      if (!morts.length) return null;
      return { consigne: 'Posez une question oui / non à un mort. Il répondra avant le matin.', champs: [
        { cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: morts },
        { cle: 'question', type: 'texte', max: 90, suggestions: ['Est-ce que ce joueur est un loup : ', 'Faut-il se méfier de ', 'Mon voisin de gauche est-il innocent ?'] }] };
    } },
  { id: 'soeurs', nom: 'les deux sœurs', inclure: E => present(E, 'soeurs') && impaire(E), roles: ['soeurs'], groupe: true,
    choix: (E, id) => ({ consigne: 'Désignez votre suspect : vos sœurs verront votre choix.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'freres', nom: 'les trois frères', inclure: E => present(E, 'freres') && impaire(E), roles: ['freres'], groupe: true,
    choix: (E, id) => ({ consigne: 'Désignez votre suspect : vos frères verront votre choix.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'maison_info', nom: 'les rôles maison', inclure: E => maisons(E, ['voir_role', 'voir_camp', 'proteger', 'corbeau']).length > 0, maison: ['voir_role', 'voir_camp', 'proteger', 'corbeau'],
    choix: (E, id) => ({ consigne: def(E, E.j[id].role).pouvoir === 'proteger' ? 'Protégez un joueur des loups.' : def(E, E.j[id].role).pouvoir === 'corbeau' ? 'Désignez un suspect (+2 voix demain).' : 'Découvrez un joueur.',
      champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }), immediat: true },
  { id: 'loups', nom: 'les loups', inclure: E => presentMeute(E), meute: true, roles: [],
    choix: (E, id) => {
      if (!E.j[id].meute) return null;
      if (E.malades === E.tour) return { consigne: 'La meute est malade : pas de victime cette nuit.', champs: [] };
      const n = E.double === E.tour ? 2 : 1;
      return { consigne: n > 1 ? 'Le louveteau est mort : choisissez deux victimes ensemble.' : 'Choisissez ensemble votre victime.', commun: true,
        champs: [{ cle: 'cibles', type: 'cibles', nb: n, min: 0, cibles: vivants(E).filter(x => !E.j[x].meute) }] };
    } },
  { id: 'grand_loup', nom: 'le Grand loup', inclure: E => present(E, 'grand_loup'), roles: ['grand_loup'],
    choix: (E, id) => E.loupMort ? null : { consigne: 'Dévorez une seconde victime.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: vivants(E).filter(x => !E.j[x].meute && !(E.nuit.victimesLoups || []).includes(x)) }] } },
  { id: 'loup_blanc', nom: 'le Loup blanc', inclure: E => present(E, 'loup_blanc') && E.tour % 2 === 0, roles: ['loup_blanc'],
    choix: (E, id) => ({ consigne: 'Vous pouvez dévorer un loup.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: meute(E).filter(x => x !== id) }] }) },
  { id: 'pere_loups', nom: 'le Père des loups', inclure: E => present(E, 'pere_loups'), roles: ['pere_loups'],
    choix: (E, id) => {
      const v = (E.nuit.victimesLoups || [])[0];
      if (E.j[id].m.fait || !v) return null;
      return { consigne: `Transformer ${nom(E, v)} en loup au lieu de le tuer ? (une seule fois)`, champs: [{ cle: 'infecter', type: 'options', min: 0, options: [{ val: 'oui', libelle: 'Transformer' }] }] };
    } },
  { id: 'sorciere', nom: 'la Sorcière', inclure: E => present(E, 'sorciere'), roles: ['sorciere'],
    choix: (E, id) => {
      const m = E.j[id].m, victimes = (E.nuit.victimesLoups || []).filter(x => E.j[x].vivant);
      const champs = [];
      if (!m.vieUtilisee && victimes.length) champs.push({ cle: 'sauver', libelle: 'Potion de vie', type: 'cibles', nb: 1, min: 0, cibles: victimes });
      if (!m.mortUtilisee) champs.push({ cle: 'tuer', libelle: 'Potion de mort', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) });
      if (!champs.length) return null;
      return { consigne: victimes.length ? `Les loups ont attaqué ${noms(E, victimes)}.` : 'Les loups n’ont attaqué personne.', champs };
    } },
  { id: 'justicier', nom: 'le Justicier', inclure: E => present(E, 'justicier'), roles: ['justicier'],
    choix: (E, id) => (E.j[id].m.balles ?? 2) > 0 ? { consigne: `Éliminer quelqu’un cette nuit ? (encore ${E.j[id].m.balles ?? 2} fois)`, champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] } : null },
  { id: 'tueur', nom: 'le Tueur solitaire', inclure: E => present(E, 'tueur'), roles: ['tueur'],
    choix: (E, id) => ({ consigne: 'Choisissez votre victime.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] }) },
  { id: 'incendiaire', nom: 'l’Incendiaire', inclure: E => present(E, 'incendiaire'), roles: ['incendiaire'],
    choix: (E, id) => ({ consigne: `Aspergez un joueur, ou embrasez les ${E.asperges.filter(x => E.j[x].vivant).length} joueurs aspergés.`, champs: [
      { cle: 'cibles', libelle: 'Asperger', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id).filter(x => !E.asperges.includes(x)) },
      { cle: 'embraser', type: 'options', min: 0, options: [{ val: 'oui', libelle: 'Tout embraser' }] }] }) },
  { id: 'charmeur', nom: 'le Charmeur', inclure: E => present(E, 'charmeur'), roles: ['charmeur'],
    choix: (E, id) => ({ consigne: 'Charmez deux joueurs.', champs: [{ cle: 'cibles', type: 'cibles', nb: 2, min: 0, cibles: autres(E, id).filter(x => !E.charmes.includes(x)) }] }) },
  { id: 'maison_tuer', nom: 'les rôles maison', inclure: E => maisons(E, ['tuer']).length > 0, maison: ['tuer'],
    choix: (E, id) => E.j[id].m.fait ? null : { consigne: 'Éliminer un joueur ? (une seule fois)', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] } }
];
const ETAPE = Object.fromEntries(ETAPES.map(e => [e.id, e]));
const maisons = (E, pouvoirs) => Object.keys(E.composition).filter(r => E.defs[r] && pouvoirs.includes(E.defs[r].pouvoir));

function acteurs(E, etape) {
  if (etape.meute) return vivants(E).filter(id => E.j[id].meute);
  return vivants(E).filter(id => {
    const j = E.j[id];
    if (!pouvoirActif(E, id)) return false;
    if (etape.maison) return !!(E.defs[j.role] && etape.maison.includes(E.defs[j.role].pouvoir));
    if (etape.roles.includes(j.role)) return true;
    return j.role === 'ivrogne' && etape.faux && j.m.faux === etape.faux;
  });
}
/** Petite fille : joue pendant le tour des loups (choix à part). */
function choixPetiteFille(E, id) {
  return pouvoirActif(E, id) && E.j[id].role === 'petite_fille' && !bloque(E, id)
    ? { consigne: 'Entrouvrir les yeux pendant le tour des loups ?', champs: [{ cle: 'espionner', type: 'options', min: 0, options: [{ val: 'oui', libelle: 'Espionner' }] }] } : null;
}

function choixDe(E, id) {
  if (E.phase !== 'nuit') return null;
  const etape = ETAPE[E.etapes[E.etape]];
  if (!etape) return null;
  if (etape.id === 'loups' && E.j[id].role === 'petite_fille') return choixPetiteFille(E, id);
  if (!acteurs(E, etape).includes(id)) return null;
  const c = etape.choix(E, id);
  return c ? Object.assign({ etape: etape.id }, c) : null;
}

function programmeNuit(E) {
  return ETAPES.filter(e => e.inclure(E)).map(e => e.id);
}
const dureeEtape = (E, id) => 1000 * (E.options.durees.roles[id] || E.options.durees.nuit);

/* ------------------------------------------------------------------ actions des joueurs */
function lireChoix(c, corps) {
  const sortie = {};
  for (const ch of c.champs) {
    const v = corps[ch.cle];
    if (ch.type === 'cibles') {
      const l = Array.isArray(v) ? v.map(String) : v ? [String(v)] : [];
      if (new Set(l).size !== l.length) throw erreur(400, 'Un même joueur est choisi deux fois.');
      if (l.some(x => !ch.cibles.includes(x))) throw erreur(400, 'Ce joueur ne peut pas être choisi.');
      if (l.length > ch.nb) throw erreur(400, `${ch.nb} joueur${ch.nb > 1 ? 's' : ''} au plus.`);
      if (l.length && l.length < (ch.min || 0)) throw erreur(400, `Choisissez ${ch.min} joueurs.`);
      sortie[ch.cle] = l;
    } else if (ch.type === 'options') {
      if (v == null || v === '') { sortie[ch.cle] = null; continue; }
      if (!ch.options.some(o => o.val === String(v))) throw erreur(400, 'Choix impossible.');
      sortie[ch.cle] = String(v);
    } else if (ch.type === 'texte') {
      sortie[ch.cle] = String(v || '').trim().replace(/\s+/g, ' ').slice(0, ch.max || 90);
    }
  }
  return sortie;
}

function agir(E, id, corps, t) {
  const j = E.j[id];
  if (!j) throw erreur(404, 'Joueur inconnu.');
  if (E.pause != null) throw erreur(409, 'La partie est en pause.');
  // Prêt (révélation)
  if (corps.type === 'pret') {
    if (E.phase !== 'revelation') return;
    if (!E.prets.includes(id)) E.prets.push(id);
    if (E.ordre.every(x => E.prets.includes(x))) E.fin = Math.min(E.fin, t + 1500);
    return;
  }
  // Réponse d'un mort au Médium (toute la nuit)
  if (corps.type === 'medium') {
    const q = E.nuit && E.nuit.medium;
    if (!q || q.mort !== id || q.reponse) throw erreur(409, 'Aucune question en attente.');
    if (!['oui', 'non'].includes(corps.reponse)) throw erreur(400, 'Répondez oui ou non.');
    q.reponse = corps.reponse;
    return;
  }
  // Tueur de loups : pendant le débat
  if (corps.type === 'accuser') {
    if (E.phase !== 'debat' || j.role !== 'tueur_loups' || !pouvoirActif(E, id) || j.m.fait) throw erreur(409, 'Vous ne pouvez pas accuser maintenant.');
    const c = String(corps.cible || '');
    if (!E.j[c] || !E.j[c].vivant || c === id) throw erreur(400, 'Ce joueur ne peut pas être accusé.');
    j.m.fait = true;
    if (estLoup(E, c)) {
      annonce(E, `${j.prenom} accuse ${nom(E, c)}… qui était bien un loup !`);
      recit(E, `${j.prenom} (Tueur de loups) démasque ${nom(E, c)}.`);
      mourir(E, [{ id: c, cause: 'tueur_loups' }], t);
      narrer(E, 'accuser', `${j.prenom} a démasqué ${nom(E, c)}, qui était un loup.`);
      if (E.file.length || gagnant(E)) { E.suite = 'vote'; return enchainer(E, t); }
    } else {
      annonce(E, `${j.prenom} accuse ${nom(E, c)}… mais ce n’est pas un loup.`);
      narrer(E, 'accuser', `${j.prenom} a accusé ${nom(E, c)}, mais ce n’est pas un loup.`);
      recit(E, `${j.prenom} (Tueur de loups) accuse ${nom(E, c)} à tort.`);
    }
    return;
  }
  // Juge : demande un second vote
  if (corps.type === 'juge') {
    if (!['vote', 'resultat'].includes(E.phase) || j.role !== 'juge' || !pouvoirActif(E, id) || j.m.fait) throw erreur(409, 'Pas maintenant.');
    j.m.fait = true; E.jour.secondVote = true;
    info(E, id, 'Le second vote aura lieu juste après celui-ci.');
    return;
  }
  // Interruptions (tir du chasseur, successeur, bouc, dévouée)
  if (E.phase === 'interruption') {
    const it = E.file[0];
    if (!it || it.qui !== id) throw erreur(409, 'Ce n’est pas à vous de jouer.');
    it.reponse = lireChoix(choixInterruption(E, it), corps);
    E.fin = Math.min(E.fin, t + 800);
    return;
  }
  if (!j.vivant) throw erreur(409, 'Vous êtes mort : vous regardez la partie.');
  // Nuit
  if (E.phase === 'nuit') {
    const etape = ETAPE[E.etapes[E.etape]];
    const c = choixDe(E, id);
    if (!c) {   // leurre : « Qui soupçonnez-vous ? »
      const s = String(corps.soupcon || '');
      if (s && E.j[s]) (E.soupcons[E.tour] = E.soupcons[E.tour] || {})[id] = s;
      return;
    }
    const a = (E.nuit.actions[etape.id] = E.nuit.actions[etape.id] || {});
    if (a[id] && (etape.immediat || (etape.id === 'loups' && E.j[id].role === 'petite_fille'))) throw erreur(409, 'Votre choix est déjà fait.');
    const lu = lireChoix(c, corps);
    if (etape.id === 'loups' && E.j[id].role === 'petite_fille') { E.nuit.petiteFille = (E.nuit.petiteFille || []).concat(lu.espionner === 'oui' ? [id] : []); a[id] = lu; return; }
    a[id] = lu;
    if (etape.immediat) resoudreImmediat(E, etape.id, id, lu);
    return;
  }
  throw erreur(409, 'Rien à faire pour l’instant.');
}

function voter(E, id, cible, t) {
  if (!['vote', 'election'].includes(E.phase)) throw erreur(409, 'Le vote n’est pas ouvert.');
  if (E.pause != null) throw erreur(409, 'La partie est en pause.');
  const peut = votantsDe(E).includes(id);
  if (!peut) throw erreur(403, 'Vous ne pouvez pas voter.');
  const c = cible == null || cible === '' ? null : String(cible);
  if (c !== null && !ciblesVote(E).includes(c)) throw erreur(400, 'Ce joueur ne peut pas être choisi.');
  if (E.jour.votes[id] && E.jour.votes[id].cible === c) return;
  E.jour.votes[id] = { cible: c, t };
  if (votantsDe(E).every(x => E.jour.votes[x])) E.fin = Math.min(E.fin, t + 2500);
}
function votantsDe(E) {
  if (E.phase === 'election') return vivants(E);
  return vivants(E).filter(id => {
    const j = E.j[id];
    if (j.m.sansVote) return false;
    if (E.votesRetires.includes(id)) return false;
    if (E.votants && !E.votants.includes(id)) return false;
    if (j.role === 'pacifiste' && pouvoirActif(E, id)) return true;
    return true;
  });
}
const ciblesVote = E => E.jour && E.jour.parmi ? E.jour.parmi.filter(x => E.j[x].vivant) : vivants(E);

/* ------------------------------------------------------------------ résolutions de nuit */
function resoudreImmediat(E, etapeId, id, lu) {
  const j = E.j[id];
  const c = (lu.cibles || [])[0];
  const ivre = j.role === 'ivrogne';
  const faux = () => { const l = Object.keys(E.composition).filter(r => r !== 'ivrogne'); return l[Math.floor(Math.random() * l.length)]; };
  if (bloque(E, id) && etapeId !== 'singe') {
    if (etapeId === 'voyante' && c) info(E, id, `${nom(E, c)} est ${roleNom(E, faux())}.`);
    else if (c || lu.pouvoir) info(E, id, 'Votre pouvoir n’a rien donné cette nuit.');
    return;
  }
  const voir = (pouvoir, cible) => {
    if (!cible) return;
    if (pouvoir === 'voyante' || pouvoir === 'voir_role') info(E, id, `${nom(E, cible)} est ${roleNom(E, ivre ? faux() : roleVu(E, cible))}.`);
    else if (pouvoir === 'enqueteur' || pouvoir === 'voir_camp') {
      const camps = { village: 'du village', loups: 'du camp des loups', solitaire: 'solitaire' };
      const cv = ivre ? ['village', 'loups', 'solitaire'][Math.floor(Math.random() * 3)] : campVu(E, cible);
      info(E, id, `${nom(E, cible)} est ${camps[cv]}.`);
    } else if (pouvoir === 'louve_chamane') {
      const r = E.j[cible].role;
      const pouvoirs = !['villageois', 'loup', 'mal_aime', 'honnete', 'pacifiste'].includes(r);
      info(E, id, `${nom(E, cible)} ${pouvoirs ? 'a' : 'n’a pas'} de pouvoir.`);
    } else if (pouvoir === 'renard') {
      const groupe = [cible, ...voisins(E, cible)];
      const loup = ivre ? Math.random() < 0.5 : groupe.some(x => estLoup(E, x));
      info(E, id, `Autour de ${nom(E, cible)} (${noms(E, groupe)}) : ${loup ? 'il y a au moins un loup' : 'aucun loup'}.`);
      if (!loup && !ivre) { j.m.sansFlair = true; info(E, id, 'Vous avez perdu votre flair.'); }
    } else if (pouvoir === 'protecteur' || pouvoir === 'proteger') { E.nuit.protections.push(cible); if (pouvoir === 'protecteur') j.m.dernier = cible; }
    else if (pouvoir === 'corbeau') { E.corbeau = cible; }
  };
  if (etapeId === 'comedien') {
    if (!lu.pouvoir || !c) return;
    j.m.pouvoirs = (j.m.pouvoirs || []).filter(p => p !== lu.pouvoir);
    recit(E, `${j.prenom} (Comédien) emprunte le pouvoir ${roleNom(E, lu.pouvoir)} sur ${nom(E, c)}.`, true);
    voir(lu.pouvoir, c);
  } else if (etapeId === 'singe') {
    const l = lu.cibles || [];
    if (!l.length) return;
    j.m.fait = true;
    for (const x of l) {
      info(E, id, `${nom(E, x)} est ${roleNom(E, E.j[x].role)}.`);
      if (estLoup(E, x) && !bloque(E, id)) { E.nuit.attaques.push({ cible: id, par: 'singe' }); info(E, id, 'Vous êtes tombé sur un loup…'); break; }
    }
    recit(E, `${j.prenom} (Singe curieux) regarde ${l.length} rôle${l.length > 1 ? 's' : ''}.`, true);
  } else if (etapeId === 'maison_info') {
    voir(def(E, j.role).pouvoir, c);
  } else {
    if (c) recit(E, `${j.prenom} (${roleNom(E, j.role === 'ivrogne' ? j.m.faux : j.role)}${ivre ? ', ivre' : ''}) observe ${nom(E, c)}.`, true);
    voir(etapeId, c);
  }
}

/** Fin d'une étape : ce qui se décide en groupe ou s'applique au matin. */
function finEtape(E, etapeId) {
  const a = E.nuit.actions[etapeId] || {};
  const par = Object.entries(a);
  const une = (f) => { for (const [id, lu] of par) if (E.j[id].vivant && !bloque(E, id)) f(id, lu); };
  switch (etapeId) {
    case 'voleur': une((id, lu) => {
      if (lu.carte == null || lu.carte === 'garder') {
        if (E.extras.every(r => def(E, r).meute)) lu.carte = '0'; else return;
      }
      const k = Number(lu.carte), r = E.extras[k], j = E.j[id];
      E.extras[k] = 'voleur';
      j.role = r; j.camp = def(E, r).camp; j.meute = !!def(E, r).meute;
      info(E, id, `Vous êtes maintenant ${roleNom(E, r)}.`);
      recit(E, `${j.prenom} (Voleur) devient ${roleNom(E, r)}.`, true);
    }); break;
    case 'cupidon': une((id, lu) => {
      if ((lu.cibles || []).length !== 2) return;
      const [x, y] = lu.cibles;
      E.amoureux = [x, y];
      info(E, x, `Vous êtes amoureux de ${nom(E, y)} (${roleNom(E, E.j[y].role)}).`);
      info(E, y, `Vous êtes amoureux de ${nom(E, x)} (${roleNom(E, E.j[x].role)}).`);
      recit(E, `Cupidon lie ${nom(E, x)} et ${nom(E, y)}.`, true);
    }); break;
    case 'enfant_bois': une((id, lu) => { if (lu.cibles && lu.cibles[0]) { E.j[id].m.modele = lu.cibles[0]; recit(E, `${E.j[id].prenom} (Enfant des bois) prend ${nom(E, lu.cibles[0])} pour modèle.`, true); } }); break;
    case 'chien_loup': une((id, lu) => {
      if (lu.camp === 'loups') {
        const j = E.j[id]; j.camp = 'loups'; j.meute = true;
        for (const w of meute(E)) if (w !== id) info(E, w, `${j.prenom} rejoint la meute.`);
        info(E, id, `Vous rejoignez la meute : ${noms(E, meute(E).filter(x => x !== id))}.`);
        recit(E, `${j.prenom} (Chien-loup) rejoint la meute.`, true);
      }
    }); break;
    case 'empoisonneuse': case 'matriarche': une((id, lu) => { if (lu.cibles && lu.cibles[0]) { E.nuit.bloques.push(lu.cibles[0]); recit(E, `${E.j[id].prenom} annule le pouvoir de ${nom(E, lu.cibles[0])}.`, true); } }); break;
    case 'rebouteuse': une((id, lu) => { if (lu.cibles && lu.cibles[0]) E.silences.push(lu.cibles[0]); }); break;
    case 'corbeau': une((id, lu) => { if (lu.cibles && lu.cibles[0]) E.corbeau = lu.cibles[0]; }); break;
    case 'licorne': une((id, lu) => {
      if (lu.double && lu.double[0]) E.votesDoubles.push(lu.double[0]);
      if (lu.sauver && lu.sauver[0]) { E.j[id].m.sauve = true; E.nuit.protections.push(lu.sauver[0]); }
    }); break;
    case 'pegase': une((id, lu) => {
      if (lu.retirer && lu.retirer[0]) E.votesRetires.push(lu.retirer[0]);
      if (lu.tuer && lu.tuer[0]) { E.j[id].m.tue = true; E.nuit.attaques.push({ cible: lu.tuer[0], par: 'pegase' }); }
    }); break;
    case 'sirene': une((id, lu) => { if (lu.cibles && lu.cibles[0]) { E.envoutes[lu.cibles[0]] = id; info(E, lu.cibles[0], 'Vous êtes envoûté : demain, votre voix suivra celle de la Sirène.'); } }); break;
    case 'protecteur': une((id, lu) => { const c = lu.cibles && lu.cibles[0]; E.j[id].m.dernier = c || null; if (c) E.nuit.protections.push(c); }); break;
    case 'garde_corps': une((id, lu) => { if (lu.cibles && lu.cibles[0]) E.nuit.gardes.push({ garde: id, cible: lu.cibles[0] }); }); break;
    case 'survivant': une((id, lu) => { if (lu.gilet === 'oui') { E.j[id].m.gilets = (E.j[id].m.gilets ?? 2) - 1; E.nuit.gilets.push(id); } }); break;
    case 'medium': une((id, lu) => { if (lu.cibles && lu.cibles[0] && lu.question) E.nuit.medium = { medium: id, mort: lu.cibles[0], question: lu.question, reponse: null }; }); break;
    case 'soeurs': case 'freres': {
      const g = par.filter(([id]) => E.j[id].vivant);
      for (const [id] of g) {
        const vus = g.filter(([x, lu]) => x !== id && lu.cibles && lu.cibles[0]).map(([x, lu]) => `${nom(E, x)} soupçonne ${nom(E, lu.cibles[0])}`);
        if (vus.length) info(E, id, vus.join(' ; ') + '.');
      }
      break;
    }
    case 'loups': {
      const vus = par.filter(([id]) => E.j[id].vivant && E.j[id].meute);
      const n = E.double === E.tour ? 2 : 1;
      if (E.malades === E.tour) break;
      const compte = {};
      for (const [id, lu] of vus) for (const c of lu.cibles || []) compte[c] = (compte[c] || 0) + (E.j[id].role === 'matriarche' ? 2 : 1);
      const tri = Object.entries(compte).sort((a, b) => b[1] - a[1] || Math.random() - 0.5).slice(0, n).map(x => x[0]);
      E.nuit.victimesLoups = tri;
      E.nuit.assaillants = vus.map(([id]) => id);
      for (const c of tri) E.nuit.attaques.push({ cible: c, par: 'loups' });
      if (tri.length) recit(E, `Les loups attaquent ${noms(E, tri)}.`, true);
      for (const pf of E.nuit.petiteFille || []) {
        const m = meute(E);
        if (m.length) info(E, pf, `Vous apercevez ${nom(E, m[Math.floor(Math.random() * m.length)])} parmi les loups.`);
        if (Math.random() < 0.25) for (const w of m) info(E, w, `Vous avez surpris ${nom(E, pf)} en train d’espionner !`);
      }
      break;
    }
    case 'grand_loup': une((id, lu) => { if (lu.cibles && lu.cibles[0] && !E.loupMort) { E.nuit.attaques.push({ cible: lu.cibles[0], par: 'loups' }); E.nuit.victimesLoups.push(lu.cibles[0]); } }); break;
    case 'loup_blanc': une((id, lu) => { if (lu.cibles && lu.cibles[0]) E.nuit.attaques.push({ cible: lu.cibles[0], par: 'loup_blanc' }); }); break;
    case 'pere_loups': une((id, lu) => {
      const v = (E.nuit.victimesLoups || [])[0];
      if (lu.infecter === 'oui' && v) { E.j[id].m.fait = true; E.nuit.infecte = v; }
    }); break;
    case 'sorciere': une((id, lu) => {
      const m = E.j[id].m;
      if (lu.sauver && lu.sauver[0]) { m.vieUtilisee = true; E.nuit.sauves.push(lu.sauver[0]); recit(E, `La Sorcière sauve ${nom(E, lu.sauver[0])}.`, true); }
      if (lu.tuer && lu.tuer[0]) { m.mortUtilisee = true; E.nuit.attaques.push({ cible: lu.tuer[0], par: 'sorciere' }); recit(E, `La Sorcière empoisonne ${nom(E, lu.tuer[0])}.`, true); }
    }); break;
    case 'justicier': une((id, lu) => { if (lu.cibles && lu.cibles[0]) { E.j[id].m.balles = (E.j[id].m.balles ?? 2) - 1; E.nuit.attaques.push({ cible: lu.cibles[0], par: 'justicier', auteur: id }); } }); break;
    case 'tueur': une((id, lu) => { if (lu.cibles && lu.cibles[0]) E.nuit.attaques.push({ cible: lu.cibles[0], par: 'tueur' }); }); break;
    case 'incendiaire': une((id, lu) => {
      if (lu.embraser === 'oui') { for (const x of E.asperges) if (E.j[x].vivant) E.nuit.attaques.push({ cible: x, par: 'feu' }); E.asperges = []; recit(E, `${E.j[id].prenom} (Incendiaire) embrase ses victimes.`, true); }
      else if (lu.cibles && lu.cibles[0]) E.asperges.push(lu.cibles[0]);
    }); break;
    case 'charmeur': une((id, lu) => {
      for (const c of lu.cibles || []) if (!E.charmes.includes(c)) E.charmes.push(c);
      const ch = E.charmes.filter(x => E.j[x].vivant);
      for (const c of ch) info(E, c, `Vous êtes charmé. Les charmés : ${noms(E, ch)}.`);
    }); break;
    case 'maison_tuer': une((id, lu) => { if (lu.cibles && lu.cibles[0]) { E.j[id].m.fait = true; E.nuit.attaques.push({ cible: lu.cibles[0], par: 'maison' }); } }); break;
    default: break;
  }
}

/* Aube : protections, morts, transformations. */
function aube(E, t) {
  const N = E.nuit;
  const morts = [];
  const tuer = (id, cause) => { if (E.j[id] && E.j[id].vivant && !morts.some(m => m.id === id)) morts.push({ id, cause }); };
  // Morts différées (Coriace, Chevalier)
  for (const d of E.differes.filter(d => d.tour === E.tour)) tuer(d.id, d.cause);
  E.differes = E.differes.filter(d => d.tour !== E.tour);
  const loupsAttaques = ['loups', 'loup_blanc'];
  for (const a of N.attaques) {
    const c = a.cible, j = E.j[c];
    if (!j || !j.vivant) continue;
    const parLoups = loupsAttaques.includes(a.par);
    if (N.gilets.includes(c)) continue;
    if (parLoups && a.par === 'loups' && N.sauves.includes(c)) continue;
    if (parLoups && N.protections.includes(c)) continue;
    const garde = N.gardes.find(g => g.cible === c && E.j[g.garde].vivant && g.garde !== c);
    if (garde && ['loups', 'loup_blanc', 'tueur', 'justicier', 'pegase', 'maison'].includes(a.par)) { tuer(garde.garde, 'garde'); continue; }
    if (a.par === 'loups' && j.role === 'tueur') continue;
    if (a.par === 'loups' && N.infecte === c) {
      j.meute = true; j.camp = 'loups';
      info(E, c, 'Le Père des loups vous a transformé : vous êtes maintenant un loup (vous gardez votre pouvoir).');
      for (const w of meute(E)) if (w !== c) info(E, w, `${j.prenom} a été transformé et rejoint la meute.`);
      recit(E, `${j.prenom} est transformé en loup.`, true);
      continue;
    }
    if (a.par === 'loups' && j.role === 'maudit' && !j.meute) {
      j.meute = true; j.camp = 'loups';
      info(E, c, 'Les loups vous ont mordu : vous êtes maintenant un loup.');
      for (const w of meute(E)) if (w !== c) info(E, w, `${j.prenom} (Maudit) rejoint la meute.`);
      recit(E, `${j.prenom} (Maudit) devient loup.`, true);
      continue;
    }
    if (j.role === 'ventriloque' && !j.m.marionnette) { j.m.marionnette = true; j.m.muet = true; annonce(E, `La marionnette de ${j.prenom} est morte à sa place. ${j.prenom} ne parle plus que par gestes.`); recit(E, `La marionnette de ${j.prenom} meurt.`); continue; }
    if (parLoups && j.role === 'ancien' && !j.m.blesse) { j.m.blesse = true; info(E, c, 'Les loups vous ont attaqué, mais vous avez survécu.'); recit(E, `${j.prenom} (Ancien) résiste aux loups.`, true); continue; }
    if (a.par === 'loups' && j.role === 'coriace' && !j.m.blesse) { j.m.blesse = true; E.differes.push({ id: c, tour: E.tour + 1, cause: 'loups' }); info(E, c, 'Les loups vous ont blessé : vous mourrez la nuit prochaine.'); continue; }
    if (a.par === 'loups' && j.role === 'colosse') {
      const ass = (N.assaillants || []).filter(x => E.j[x].vivant);
      if (ass.length) { const w = ass[Math.floor(Math.random() * ass.length)]; tuer(w, 'colosse'); }
    }
    if (a.par === 'loups' && j.role === 'chevalier') { const g = gaucheLoup(E, c); if (g) E.differes.push({ id: g, tour: E.tour + 1, cause: 'chevalier' }); }
    if (a.par === 'loups' && j.role === 'malade') E.malades = E.tour + 1;
    tuer(c, a.par);
    if (a.par === 'justicier' && a.auteur && E.j[c].camp === 'village' && !E.j[c].meute) tuer(a.auteur, 'remords');
  }
  E.annonces = E.annonces || [];
  const avant = E.annonces.length;
  mourir(E, morts, t);
  if (E.annonces.length === avant && !morts.length) annonce(E, 'Personne n’est mort cette nuit.');
  // Informations du matin
  for (const id of vivants(E)) {
    const j = E.j[id];
    if (!pouvoirActif(E, id)) continue;
    if (j.role === 'maitre_chien') { const v = voisins(E, id); annonce(E, v.some(x => estLoup(E, x)) ? 'Le chien du Maître-chien aboie !' : 'Le chien du Maître-chien reste calme.'); }
    if (j.role === 'empathe' || (j.role === 'ivrogne' && j.m.faux === 'empathe')) {
      const v = voisins(E, id); const n = j.role === 'ivrogne' ? Math.floor(Math.random() * 3) : v.filter(x => estLoup(E, x)).length;
      info(E, id, `Parmi vos voisins (${noms(E, v)}) : ${n} loup${n > 1 ? 's' : ''}.`);
    }
  }
  if (N.medium) {
    const q = N.medium;
    info(E, q.medium, q.reponse ? `${nom(E, q.mort)} répond « ${q.reponse} » à : ${q.question}` : `${nom(E, q.mort)} n’a pas répondu.`);
  }
}
function gaucheLoup(E, id) {
  const tour = E.ordre.filter(x => E.j[x].vivant || x === id);
  const i = tour.indexOf(id);
  for (let k = 1; k < tour.length; k++) { const x = tour[(i - k + tour.length) % tour.length]; if (E.j[x].meute) return x; }
  return null;
}

/* ------------------------------------------------------------------ morts et conséquences */
/** morts : [{ id, cause }]. Amoureux, chasseur, capitaine, transformations : en cascade. */
function mourir(E, morts, t) {
  const file = morts.slice();
  while (file.length) {
    const { id, cause } = file.shift();
    const j = E.j[id];
    if (!j || !j.vivant) continue;
    if (j.role === 'phenix' && !j.m.renaissance && cause !== 'parti') {
      j.m.renaissance = true;
      annonce(E, `${j.prenom} meurt… et renaît aussitôt de ses cendres : c’est le Phénix !`);
      j.revele = true;
      recit(E, `${j.prenom} (Phénix) renaît.`);
      continue;
    }
    j.vivant = false; j.mort = E.tour; j.cause = cause;
    if (E.options.reveler !== 'rien') j.revele = true;
    const qui = E.options.reveler === 'role' ? ` (${roleNom(E, j.role)})` : E.options.reveler === 'camp' ? ` (${CAMPS_NOM[j.meute && j.role !== 'loup_blanc' ? 'loups' : j.camp]})` : '';
    annonce(E, `${j.prenom}${qui} ${CAUSES[cause] || 'est mort'}.`);
    recit(E, `${j.prenom} (${roleNom(E, j.role)}) ${CAUSES[cause] || 'meurt'}.`);
    if (j.meute && j.role !== 'loup_blanc') E.loupMort = true;
    if (j.role === 'louveteau') E.double = E.phase === 'nuit' || E.phase === 'matin' ? E.tour + 1 : E.tour + 1;
    if (E.amoureux && E.amoureux.includes(id)) { const autre = E.amoureux.find(x => x !== id); if (E.j[autre].vivant) file.push({ id: autre, cause: 'chagrin' }); }
    if (j.role === 'chasseur' && !(E.pouvoirsPerdus && j.camp === 'village') && cause !== 'parti') E.file.push({ type: 'tir', qui: id });
    if (E.capitaine === id && cause !== 'parti') E.file.push({ type: 'successeur', qui: id });
    if (j.role === 'voyante') for (const a of parRole(E, 'apprentie')) { E.j[a].role = 'voyante'; info(E, a, 'La Voyante est morte : vous êtes désormais la Voyante.'); }
    for (const x of vivants(E)) if (E.j[x].role === 'enfant_bois' && E.j[x].m.modele === id && !E.j[x].meute) {
      E.j[x].meute = true; E.j[x].camp = 'loups';
      info(E, x, `Votre modèle ${j.prenom} est mort : vous êtes maintenant un loup.`);
      for (const w of meute(E)) if (w !== x) info(E, w, `${E.j[x].prenom} (Enfant des bois) rejoint la meute.`);
      recit(E, `${E.j[x].prenom} (Enfant des bois) devient loup.`, true);
    }
    if (cause === 'vote' && j.role === 'ancien') {
      E.pouvoirsPerdus = true;
      annonce(E, 'Le village a éliminé l’Ancien : tous les villageois perdent leurs pouvoirs.');
    }
  }
}
const CAMPS_NOM = { village: 'Village', loups: 'Loups', solitaire: 'Solitaire' };
const CAUSES = {
  loups: 'a été dévoré par les loups', loup_blanc: 'a été dévoré dans la nuit', sorciere: 'a été empoisonné', vote: 'a été éliminé par le village',
  chagrin: 'meurt de chagrin', chasseur: 'a été abattu par le Chasseur', garde: 'est mort en protégeant quelqu’un', pegase: 'a été éliminé dans la nuit',
  justicier: 'a été abattu dans la nuit', remords: 'meurt de remords', tueur: 'a été assassiné', feu: 'a péri dans les flammes', singe: 'est mort de curiosité',
  colosse: 'a été écrasé par le Colosse', chevalier: 'succombe à sa blessure', bouc: 'est le bouc émissaire', tueur_loups: 'a été démasqué', innocente: 'meurt d’avoir accusé l’Innocente',
  parti: 'a quitté la partie', maison: 'a été éliminé dans la nuit'
};

/* ------------------------------------------------------------------ interruptions */
function choixInterruption(E, it) {
  const id = it.qui;
  if (it.type === 'tir') return { consigne: 'Vous êtes mort : éliminez un joueur.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] };
  if (it.type === 'successeur') return { consigne: 'Désignez le nouveau capitaine.', champs: [{ cle: 'cibles', type: 'cibles', nb: 1, min: 0, cibles: autres(E, id) }] };
  if (it.type === 'bouc') return { consigne: 'Choisissez qui pourra voter demain.', champs: [{ cle: 'cibles', type: 'cibles', nb: 30, min: 0, cibles: autres(E, id) }] };
  if (it.type === 'devouee') return { consigne: `Prendre le rôle de ${nom(E, it.cible)} à sa place ?`, champs: [{ cle: 'prendre', type: 'options', min: 0, options: [{ val: 'oui', libelle: 'Prendre son rôle' }] }] };
  return { consigne: '', champs: [] };
}
const TITRES_INTERRUPTION = { tir: 'Le Chasseur tire', successeur: 'Le capitaine désigne son successeur', bouc: 'Le Bouc émissaire choisit les votants', devouee: 'La Dévouée hésite…' };

function resoudreInterruption(E, it, t) {
  const r = it.reponse || {};
  const c = r.cibles && r.cibles[0];
  if (it.type === 'tir') {
    if (c && E.j[c].vivant) { recit(E, `${nom(E, it.qui)} (Chasseur) abat ${nom(E, c)}.`); mourir(E, [{ id: c, cause: 'chasseur' }], t); }
    else annonce(E, `${nom(E, it.qui)} n’a tiré sur personne.`);
  } else if (it.type === 'successeur') {
    const s = c && E.j[c].vivant ? c : (vivants(E)[Math.floor(Math.random() * vivants(E).length)] || null);
    E.capitaine = s;
    if (s) annonce(E, `${nom(E, s)} est le nouveau capitaine.`);
  } else if (it.type === 'bouc') {
    E.votantsDemain = (r.cibles || []).filter(x => E.j[x].vivant);
    annonce(E, E.votantsDemain.length ? `Demain, seuls ${noms(E, E.votantsDemain)} pourront voter.` : 'Le Bouc émissaire n’a choisi personne : tout le monde votera demain.');
    if (!E.votantsDemain.length) E.votantsDemain = null;
  } else if (it.type === 'devouee') {
    const cible = it.cible, d = it.qui;
    if (r.prendre === 'oui' && E.j[d].vivant) {
      const jc = E.j[cible], jd = E.j[d];
      annonce(E, `${jd.prenom} se dévoue et prend le rôle de ${jc.prenom}, qui quitte le village sans le révéler.`);
      recit(E, `${jd.prenom} (Dévouée) prend le rôle ${roleNom(E, jc.role)} de ${jc.prenom}.`);
      jd.role = jc.role; jd.camp = jc.camp; jd.meute = jc.meute; jd.m = Object.assign({}, jc.m);
      jd.revele = true;
      info(E, d, `Vous êtes désormais ${roleNom(E, jd.role)}.`);
      jc.role = 'devouee'; jc.camp = 'village'; jc.meute = false;
    }
    eliminer(E, cible, t, true);
  }
}

/* ------------------------------------------------------------------ jour : vote */
function ouvrirVote(E, t, parmi) {
  E.phase = 'vote';
  E.jour.votes = {};
  E.jour.parmi = parmi || null;
  E.fin = t + E.options.durees.vote * 1000;
  narrer(E, 'vote', parmi ? `Second tour entre ${noms(E, parmi)}. Votez sur votre téléphone.` : 'Place au vote. Choisissez sur votre téléphone le joueur à éliminer.');
}

function depouiller(E) {
  const votes = E.jour.votes, compte = {}, details = [];
  const cibleDe = id => {
    const s = E.envoutes[id];
    if (s && E.j[s] && E.j[s].vivant && votes[s] && votes[s].cible !== id) return votes[s].cible;
    if (E.j[id].role === 'pacifiste' && pouvoirActif(E, id)) return null;
    return votes[id] ? votes[id].cible : undefined;
  };
  for (const id of votantsDe(E)) {
    const c = cibleDe(id);
    if (c === undefined) continue;
    let poids = 1;
    if (E.capitaine === id) poids++;
    if (E.votesDoubles.includes(id)) poids *= 2;
    details.push({ votant: id, cible: c, poids });
    if (c) compte[c] = (compte[c] || 0) + poids;
  }
  if (E.corbeau && E.j[E.corbeau] && E.j[E.corbeau].vivant && !E.jour.parmi) { compte[E.corbeau] = (compte[E.corbeau] || 0) + 2; details.push({ votant: null, cible: E.corbeau, poids: 2, corbeau: true }); }
  const max = Math.max(0, ...Object.values(compte));
  const tete = Object.keys(compte).filter(k => compte[k] === max && max > 0);
  return { compte, details, tete, max };
}

function finVote(E, t) {
  const d = depouiller(E);
  E.jour.resultat = { compte: d.compte, details: E.options.votePublic ? d.details : null, elimine: null, egalite: d.tete.length > 1 ? d.tete : null };
  let cible = d.tete.length === 1 ? d.tete[0] : null;
  if (d.tete.length > 1) {
    const bouc = parRole(E, 'bouc').find(id => pouvoirActif(E, id));
    if (bouc) { cible = bouc; E.jour.bouc = true; }
    else if (E.options.egalite === 'revote' && !E.jour.parmi) {
      annonce(E, `Égalité entre ${noms(E, d.tete)} : second tour.`);
      return { revote: d.tete };
    } else annonce(E, `Égalité : personne n’est éliminé aujourd’hui.`);
  }
  if (!cible && d.tete.length < 1) annonce(E, 'Personne n’a reçu de voix : personne n’est éliminé.');
  E.jour.resultat.elimine = cible;
  if (cible) {
    // Innocente : le premier à voter contre elle, s'il est du village, meurt à sa place (une fois)
    const j = E.j[cible];
    if (j.role === 'innocente' && !j.m.fait && pouvoirActif(E, cible)) {
      j.m.fait = true;
      const premier = Object.entries(E.jour.votes).filter(([, v]) => v.cible === cible).sort((a, b) => a[1].t - b[1].t)[0];
      if (premier && E.j[premier[0]].camp === 'village' && !E.j[premier[0]].meute) {
        annonce(E, `${j.prenom} était l’Innocente : ${nom(E, premier[0])}, qui l’a accusée en premier, meurt à sa place.`);
        j.revele = true;
        mourir(E, [{ id: premier[0], cause: 'innocente' }], t);
        return {};
      }
    }
    if (E.jour.bouc) { annonce(E, `Égalité : ${j.prenom}, le Bouc émissaire, est éliminé.`); E.file.push({ type: 'bouc', qui: cible }); mourir(E, [{ id: cible, cause: 'bouc' }], t); return {}; }
    if (j.role === 'prince' && !j.m.fait && pouvoirActif(E, cible)) { j.m.fait = true; j.revele = true; annonce(E, `${j.prenom} révèle qu’il est le Prince : il reste au village.`); return {}; }
    if (j.role === 'idiot' && !j.m.sansVote && pouvoirActif(E, cible)) { j.m.sansVote = true; j.revele = true; annonce(E, `${j.prenom} est l’Idiot du village : il est épargné mais ne votera plus.`); return {}; }
    const devouee = parRole(E, 'devouee').find(id => id !== cible && pouvoirActif(E, id));
    if (devouee) { E.file.unshift({ type: 'devouee', qui: devouee, cible }); return {}; }
    eliminer(E, cible, t);
  }
  return {};
}
function eliminer(E, cible, t) {
  const j = E.j[cible];
  if (!j || !j.vivant) return;
  if (j.role === 'ange' && E.premierVoteJour === E.tour && E.tour === 1 && pouvoirActif(E, cible)) {
    mourir(E, [{ id: cible, cause: 'vote' }], t);
    E.fini = { camp: 'ange', gagnants: [cible], texte: `${j.prenom}, l’Ange, a été éliminé au premier vote : il gagne seul !` };
    return;
  }
  if (j.role === 'lasse') { E.coGagnants.push(cible); recit(E, `${j.prenom} (le Lassé) obtient ce qu’il voulait.`); }
  for (const r of parRole(E, 'rancunier').concat(E.ordre.filter(x => E.j[x].role === 'rancunier' && !E.j[x].vivant))) if (E.j[r].m.cible === cible && !E.coGagnants.includes(r)) E.coGagnants.push(r);
  E.jour.elimine = cible;
  E.eliminesVote = (E.eliminesVote || []).concat([{ id: cible, tour: E.tour }]);
  mourir(E, [{ id: cible, cause: 'vote' }], t);
}

/* ------------------------------------------------------------------ victoire */
function gagnant(E) {
  if (E.fini) return E.fini;
  const A = vivants(E);
  const tous = E.ordre;
  const ajout = g => { g.coGagnants = [...new Set(E.coGagnants.concat(tous.filter(id => ['survivant', 'sirene'].includes(E.j[id].role) && E.j[id].vivant)))]; return g; };
  const charmeur = A.find(id => E.j[id].role === 'charmeur');
  if (charmeur && A.length > 1 && A.every(id => id === charmeur || E.charmes.includes(id))) return ajout({ camp: 'charmeur', gagnants: [charmeur], texte: 'Tous les survivants sont charmés : le Charmeur gagne seul !' });
  const gourou = A.find(id => E.j[id].role === 'gourou');
  if (gourou) { const g = E.groupes[gourou]; if (tous.filter(id => E.groupes[id] && E.groupes[id] !== g).every(id => !E.j[id].vivant)) return ajout({ camp: 'gourou', gagnants: [gourou], texte: 'L’autre groupe a disparu : le Gourou gagne seul !' }); }
  if (!A.length) return ajout({ camp: 'personne', gagnants: [], texte: 'Plus personne n’est en vie : personne ne gagne.' });
  if (E.amoureux && A.length === 2 && E.amoureux.every(id => A.includes(id))) {
    const [x, y] = E.amoureux;
    const mixte = E.j[x].camp !== E.j[y].camp;
    if (mixte) return ajout({ camp: 'amoureux', gagnants: [x, y], texte: 'Les amoureux sont les derniers survivants : l’amour l’emporte !' });
  }
  const seuls = ['loup_blanc', 'tueur', 'incendiaire'];
  if (A.length === 1 && seuls.includes(E.j[A[0]].role)) return ajout({ camp: E.j[A[0]].role, gagnants: [A[0]], texte: `${E.j[A[0]].prenom} (${roleNom(E, E.j[A[0]].role)}) est le dernier survivant et gagne seul !` });
  const tueurs = A.filter(id => seuls.includes(E.j[id].role));
  const loups = A.filter(id => E.j[id].meute && E.j[id].role !== 'loup_blanc');
  if (!loups.length && !tueurs.length) return ajout({ camp: 'village', gagnants: tous.filter(id => E.j[id].camp === 'village' && !E.j[id].meute), texte: 'Tous les loups sont morts : le village gagne !' });
  const nonLoups = A.filter(id => E.j[id].camp !== 'loups');
  if (!tueurs.length && !nonLoups.length) return ajout({ camp: 'loups', gagnants: tous.filter(id => E.j[id].camp === 'loups'), texte: 'Il ne reste que des loups : les loups gagnent !' });
  if (E.tour > MAX_TOURS) return ajout({ camp: 'personne', gagnants: [], texte: 'La partie s’éternise : match nul.' });
  return null;
}

/* ------------------------------------------------------------------ enchaînement des phases */
function commencerNuit(E, t) {
  E.tour++;
  E.phase = 'nuit';
  E.annonces = [];
  E.nuit = { actions: {}, bloques: [], protections: [], gardes: [], gilets: [], sauves: [], attaques: [], victimesLoups: [], medium: null };
  E.silences = []; E.votesDoubles = []; E.votesRetires = []; E.envoutes = {}; E.corbeau = null;
  E.etapes = programmeNuit(E);
  E.etape = -1;
  // Fossoyeur : rôle de l'éliminé du jour
  const elimine = (E.eliminesVote || []).filter(x => x.tour === E.tour - 1).map(x => x.id);
  for (const id of vivants(E)) {
    const j = E.j[id];
    if (!pouvoirActif(E, id)) continue;
    if (j.role === 'fossoyeur' || (j.role === 'ivrogne' && j.m.faux === 'fossoyeur')) for (const e of elimine) info(E, id, `${nom(E, e)} était ${roleNom(E, j.role === 'ivrogne' ? Object.keys(E.composition)[Math.floor(Math.random() * Object.keys(E.composition).length)] : E.j[e].role)}.`);
  }
  narrer(E, 'nuit', `${E.tour === 1 ? 'La première nuit tombe' : 'La nuit tombe'} sur le village. Tout le monde ferme les yeux.`);
  E.fin = t + 6000;
  recit(E, `Nuit ${E.tour}.`);
}
function etapeSuivante(E, t) {
  if (E.etape >= 0) finEtape(E, E.etapes[E.etape]);
  E.etape++;
  if (E.etape >= E.etapes.length) {
    E.phase = 'matin';
    E.annonces = [];
    aube(E, t);
    narrer(E, 'matin', `Le village se réveille. ${E.annonces.join(' ')}`);
    E.fin = t + E.options.durees.matin * 1000;
    return;
  }
  const e = ETAPE[E.etapes[E.etape]];
  narrer(E, 'etape-' + e.id, `${capital(e.nom)} ${e.groupe || e.id === 'loups' ? 'se réveillent' : 'se réveille'}.`);
  E.fin = t + dureeEtape(E, e.id);
}
const capital = s => s.charAt(0).toUpperCase() + s.slice(1);

function commencerJour(E, t) {
  E.jour = { votes: {}, parmi: null, resultat: null, secondVote: false, elimine: null };
  if (E.votantsDemain !== undefined) { E.votants = E.votantsDemain; delete E.votantsDemain; } else E.votants = null;
  if (E.options.capitaine && !E.capitaine && !E.electionFaite) {
    E.electionFaite = true;
    E.phase = 'election';
    E.fin = t + E.options.durees.election * 1000;
    narrer(E, 'election', 'Avant le débat, élisez votre capitaine : sa voix comptera double.');
    return;
  }
  debat(E, t);
}
function debat(E, t) {
  E.phase = 'debat';
  E.annonces = E.annonces.filter(a => a);
  E.fin = t + E.options.durees.debat * 1000;
  const s = E.silences.filter(x => E.j[x].vivant);
  narrer(E, 'debat', `Le débat commence. Vous avez ${minutes(E.options.durees.debat)}.${s.length ? ` ${noms(E, s)} doi${s.length > 1 ? 'vent' : 't'} se taire.` : ''}`);
}
const minutes = s => s >= 60 ? `${Math.floor(s / 60)} minute${s >= 120 ? 's' : ''}${s % 60 ? ` ${s % 60} secondes` : ''}` : `${s} secondes`;

/** Après une phase : interruptions en attente, victoire, puis E.suite. */
function enchainer(E, t) {
  const g = gagnant(E);
  if (E.file.length && !g) {
    const it = E.file[0];
    if (!E.j[it.qui] || (it.type !== 'devouee' && it.type !== 'tir' && it.type !== 'successeur' && it.type !== 'bouc')) { E.file.shift(); return enchainer(E, t); }
    E.phase = 'interruption';
    E.fin = t + E.options.durees.interruption * 1000;
    narrer(E, 'int-' + it.type, `${TITRES_INTERRUPTION[it.type]}.`);
    return;
  }
  if (g) return terminer(E, g, t);
  const s = E.suite; E.suite = null;
  if (s === 'jour') return commencerJour(E, t);
  if (s === 'vote') return ouvrirVote(E, t);
  if (s === 'resultat') { E.phase = 'resultat'; E.fin = t + E.options.durees.resultat * 1000; return; }
  return commencerNuit(E, t);
}

function terminer(E, g, t) {
  E.phase = 'fin';
  E.fin = null;
  E.fini = g;
  E.dureeMs = t - E.debut;
  narrer(E, 'fin', g.texte);
  recit(E, g.texte);
}

/** Le temps de la phase est écoulé : on avance. Renvoie true si l'état a changé. */
function tic(E, t) {
  if (E.pause != null || E.fin == null || t < E.fin || E.phase === 'fin') return false;
  switch (E.phase) {
    case 'revelation': commencerNuit(E, t); break;
    case 'nuit': etapeSuivante(E, t); break;
    case 'matin': E.suite = 'jour'; enchainer(E, t); break;
    case 'election': {
      const d = depouiller(E);
      const tete = d.tete.length ? d.tete : [];
      const c = tete.length ? tete[Math.floor(Math.random() * tete.length)] : null;
      E.capitaine = c;
      E.annonces = [c ? `${nom(E, c)} est élu capitaine${tete.length > 1 ? ' (tiré au sort parmi les ex aequo)' : ''}.` : 'Aucun capitaine n’a été élu.'];
      narrer(E, 'elu', E.annonces[0]);
      E.jour.votes = {};
      debat(E, t);
      break;
    }
    case 'debat': E.annonces = []; ouvrirVote(E, t); break;
    case 'vote': {
      E.annonces = [];
      if (E.premierVoteJour === undefined) E.premierVoteJour = E.tour;
      const r = finVote(E, t);
      if (r.revote) { ouvrirVote(E, t, r.revote); break; }
      E.phase = 'resultat';
      E.fin = t + E.options.durees.resultat * 1000;
      narrer(E, 'resultat', E.annonces.join(' ') || 'Personne n’est éliminé.');
      break;
    }
    case 'resultat':
      if (E.fini) return terminer(E, E.fini, t), true;
      if (E.jour.secondVote) { E.jour.secondVote = false; E.annonces = []; E.suite = 'vote'; return enchainer(E, t), true; }
      E.suite = 'nuit'; enchainer(E, t); break;
    case 'interruption': {
      const it = E.file.shift();
      E.annonces = [];
      resoudreInterruption(E, it, t);
      const suite = E.suite || (it.type === 'devouee' || it.type === 'bouc' ? 'nuit' : 'nuit');
      E.suite = suite;
      narrer(E, 'apres-' + it.type, E.annonces.join(' ') || 'La partie reprend.');
      enchainer(E, t);
      if (E.annonces.length && E.phase !== 'fin' && E.phase !== 'interruption') { /* annonces gardées pour l'écran suivant */ }
      break;
    }
    default: return false;
  }
  return true;
}
/** Avance autant que nécessaire (plusieurs échéances passées pendant une coupure). */
function avancer(E, t) { let n = 0; while (n < 400 && tic(E, t)) n++; return n > 0; }

/* Les interruptions nées pendant la nuit ou le vote : on passe par enchainer() qui les traite d'abord. */
const _matin = tic;

/* ------------------------------------------------------------------ hôte */
function commande(E, quoi, t, arg) {
  if (E.phase === 'fin') throw erreur(409, 'La partie est terminée.');
  if (quoi === 'pause') { if (E.pause == null && E.fin != null) { E.pause = Math.max(0, E.fin - t); E.fin = null; } return; }
  if (quoi === 'reprendre') { if (E.pause != null) { E.fin = t + E.pause; E.pause = null; } return; }
  if (quoi === 'prolonger') { if (!['debat', 'vote', 'revelation'].includes(E.phase) || E.pause != null) throw erreur(409, 'Rien à prolonger.'); E.fin += 60000; return; }
  if (quoi === 'passer') { if (!PASSABLES.includes(E.phase) || E.pause != null) throw erreur(409, 'Cette étape ne peut pas être passée.'); E.fin = t; return; }
  if (quoi === 'retirer') {
    const id = String(arg || '');
    if (!E.j[id] || !E.j[id].vivant) throw erreur(404, 'Joueur introuvable.');
    mourir(E, [{ id, cause: 'parti' }], t);
    const g = gagnant(E);
    if (g) terminer(E, g, t);
    return;
  }
  throw erreur(400, 'Commande inconnue.');
}

/* ------------------------------------------------------------------ vue de chaque téléphone */
function carteRole(E, roleId) {
  const d = def(E, roleId);
  return { id: d.id, nom: d.nom, camp: d.camp, emoji: d.emoji, resume: d.resume, quand: d.quand, conseil: d.conseil, maison: !!d.maison };
}
function vue(E, id, { hote, t } = {}) {
  const moi = id && E.j[id];
  const fini = E.phase === 'fin';
  const spectateur = moi && !moi.vivant && E.options.mortsVoient;
  const toutVoir = fini || spectateur;
  const etape = E.phase === 'nuit' && E.etape >= 0 ? ETAPE[E.etapes[E.etape]] : null;
  const joueurs = E.ordre.map(x => {
    const j = E.j[x];
    const o = { id: x, prenom: j.prenom, emoji: j.emoji, place: j.place, vivant: j.vivant, capitaine: E.capitaine === x,
      muet: !!j.m.muet, silence: E.phase === 'debat' && E.silences.includes(x), sansVote: !!j.m.sansVote, groupe: E.groupes[x] || null };
    if (toutVoir) { o.role = j.role; o.roleNom = roleNom(E, j.role); o.camp = j.meute && j.role !== 'loup_blanc' ? 'loups' : j.camp; o.emojiRole = def(E, j.role).emoji; }
    else if (j.revele) {
      if (j.vivant || E.options.reveler === 'role' || ['honnete', 'idiot', 'prince', 'phenix'].includes(j.role)) { o.role = j.role; o.roleNom = roleNom(E, j.role); o.emojiRole = def(E, j.role).emoji; }
      if (E.options.reveler !== 'rien') o.camp = j.meute && j.role !== 'loup_blanc' ? 'loups' : j.camp;
    }
    if (moi && moi.vivant && moi.meute && j.meute && x !== id && !toutVoir) { o.loup = true; }
    if (moi && E.amoureux && E.amoureux.includes(id) && E.amoureux.includes(x) && x !== id) o.amoureux = true;
    if (moi && E.charmes.includes(id) && E.charmes.includes(x)) o.charme = true;
    return o;
  });
  const v = {
    phase: E.phase, tour: E.tour, fin: E.fin, pause: E.pause, maintenant: t || Date.now(),
    narration: E.narration, annonces: E.annonces, joueurs, capitaine: E.capitaine,
    composition: Object.entries(E.compoPublique).map(([r, n]) => Object.assign(carteRole(E, r), { nombre: n })),
    etape: etape ? { id: etape.id, nom: etape.nom, numero: E.etape + 1, total: E.etapes.length } : null,
    options: { reveler: E.options.reveler, votePublic: E.options.votePublic, durees: E.options.durees },
    hote: !!hote, prets: E.phase === 'revelation' ? E.prets.length : null
  };
  if (moi) {
    const roleAffiche = fini ? moi.role : (moi.role === 'ivrogne' ? moi.m.faux : moi.role);
    v.moi = { id, prenom: moi.prenom, vivant: moi.vivant, role: carteRole(E, roleAffiche), roleInitial: moi.roleInitial,
      camp: fini ? moi.camp : (moi.meute && moi.role !== 'loup_blanc' ? 'loups' : (moi.role === 'ivrogne' ? 'village' : moi.camp)),
      meute: moi.meute, infos: E.infos[id] || [], pret: E.prets.includes(id), sansVote: !!moi.m.sansVote, muet: !!moi.m.muet,
      groupe: E.groupes[id] || null, pouvoirsPerdus: E.pouvoirsPerdus && moi.camp === 'village' };
    if (moi.vivant && E.phase === 'nuit' && E.etape >= 0 && E.pause == null) {
      const c = choixDe(E, id);
      if (c) {
        v.action = c;
        const a = E.nuit.actions[c.etape] || {};
        v.action.fait = a[id] || null;
        if (c.commun) v.action.meute = Object.entries(a).filter(([x]) => E.j[x].meute && x !== id).map(([x, lu]) => ({ joueur: x, cibles: lu.cibles || [] }));
      } else {
        v.leurre = { consigne: 'Le village dort. Qui soupçonnez-vous ?', cibles: autres(E, id), fait: (E.soupcons[E.tour] || {})[id] || null };
      }
    }
    if (!moi.vivant && E.phase === 'nuit' && E.nuit && E.nuit.medium && E.nuit.medium.mort === id) {
      v.question = { de: 'Le Médium', texte: E.nuit.medium.question, reponse: E.nuit.medium.reponse };
    }
    if (E.phase === 'interruption' && E.file[0] && E.file[0].qui === id) {
      v.action = Object.assign({ etape: E.file[0].type, interruption: true }, choixInterruption(E, E.file[0]));
      v.action.fait = E.file[0].reponse || null;
    }
    if (['vote', 'election'].includes(E.phase)) {
      v.vote = { election: E.phase === 'election', peut: votantsDe(E).includes(id), cibles: ciblesVote(E), monVote: E.jour.votes[id] ? E.jour.votes[id].cible : undefined,
        aVote: Object.keys(E.jour.votes), parmi: E.jour.parmi, corbeau: E.corbeau && !E.jour.parmi && E.phase === 'vote' ? E.corbeau : null,
        pacifiste: moi.role === 'pacifiste' && pouvoirActif(E, id), envoute: !!E.envoutes[id] };
      if (moi.role === 'juge' && pouvoirActif(E, id) && !moi.m.fait && E.phase === 'vote') v.juge = true;
    }
    if (E.phase === 'debat' && moi.role === 'tueur_loups' && pouvoirActif(E, id) && !moi.m.fait) v.accuser = { cibles: autres(E, id) };
  }
  if (E.phase === 'interruption' && E.file[0]) v.interruption = { type: E.file[0].type, titre: TITRES_INTERRUPTION[E.file[0].type], qui: E.file[0].qui };
  if (['resultat', 'interruption', 'debat'].includes(E.phase) && E.jour && E.jour.resultat) v.resultat = E.jour.resultat;
  if (E.phase === 'vote' && E.options.votePublic) v.votesPublics = Object.fromEntries(Object.entries(E.jour.votes).map(([k, x]) => [k, x.cible]));
  if (fini) {
    v.fini = E.fini;
    v.recit = E.recit;
    v.duree = E.dureeMs;
    v.soupcons = E.soupcons;
  } else if (spectateur) {
    v.recit = E.recit.filter(r => !r.secret || r.tour < E.tour);
  }
  return v;
}

/** Résumé pour l'historique de l'hôte (sans prénoms). */
function resume(E) {
  return { joueurs: E.ordre.length, tours: E.tour, camp_gagnant: E.fini ? E.fini.camp : null, duree_s: E.dureeMs ? Math.round(E.dureeMs / 1000) : null };
}

module.exports = { creer, agir, voter, tic, avancer, commande, vue, resume, gagnant, DUREES, ETAPES: ETAPES.map(e => ({ id: e.id, nom: e.nom })), _interne: { programmeNuit, choixDe, acteurs, ETAPE } };
void _matin;
