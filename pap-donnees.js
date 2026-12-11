/* pap-donnees.js — PasAPas : données sur le téléphone (IndexedDB) et règles de suivi (séance du jour, douleur, progression, phases).
   Données de santé : rien ne quitte l'appareil. localStorage ne garde que des préférences non sensibles (durée de séance, routines du jour).
   Magasins : profil, blessures, seances, douleurs, tests, adaptations. */
(function () {
  'use strict';
  const CONF = self.PAP_CONFIG;
  const B = self.PAP_BASE, C = self.PAP_COMBINER, P = self.PAP_PROGRESSION;
  const NOM_BASE = 'pasapas', VERSION_BASE = 1;
  const MAGASINS = ['profil', 'blessures', 'seances', 'douleurs', 'tests', 'adaptations'];
  let db = null;
  const cache = { profil: null, blessures: [], seances: [], douleurs: [], tests: [], adaptations: null };

  /* ---------- Index de la base kiné ---------- */
  const index = l => Object.fromEntries(l.map(x => [x.id, x]));
  const EX = index(B.exercices), PA = index(B.pathologies), DR = index(B.drapeaux), TE = index(B.tests), PR = index(B.programmes), SO = index(B.sources);

  /* ---------- IndexedDB ---------- */
  function ouvrir() {
    return new Promise((ok, ko) => {
      const r = indexedDB.open(NOM_BASE, VERSION_BASE);
      r.onupgradeneeded = () => {
        const d = r.result;
        MAGASINS.forEach(m => { if (!d.objectStoreNames.contains(m)) d.createObjectStore(m, { keyPath: 'id' }); });
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(r.error);
    });
  }
  const tx = (magasin, mode, f) => new Promise((ok, ko) => {
    const t = db.transaction(magasin, mode), s = t.objectStore(magasin);
    let res;
    const req = f(s);
    if (req) req.onsuccess = () => { res = req.result; };
    t.oncomplete = () => ok(res);
    t.onerror = () => ko(t.error);
    t.onabort = () => ko(t.error || new Error('Écriture annulée'));
  });
  const tout = m => tx(m, 'readonly', s => s.getAll());
  const mettre = (m, v) => tx(m, 'readwrite', s => s.put(v));
  const enlever = (m, id) => tx(m, 'readwrite', s => s.delete(id));
  const vider = m => tx(m, 'readwrite', s => s.clear());
  const nouvelId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  /* ---------- Dates (jour local) ---------- */
  const jour = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const ajouterJours = (iso, n) => { const [a, m, j] = iso.split('-').map(Number); return jour(new Date(a, m - 1, j + n)); };
  const ecart = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
  const dateLongue = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateCourte = iso => new Date(iso + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  /* ---------- Préférences non sensibles (localStorage) ---------- */
  function prefs() { try { return Object.assign({ duree: CONF.DUREE_DEFAUT, routines: { date: '', ids: [] } }, JSON.parse(localStorage.getItem('pasapas-prefs') || '{}')); } catch (e) { return { duree: CONF.DUREE_DEFAUT, routines: { date: '', ids: [] } }; } }
  function enregistrerPrefs(p) { try { localStorage.setItem('pasapas-prefs', JSON.stringify(Object.assign(prefs(), p))); } catch (e) { /* stockage plein : sans gravité */ } }
  function routinesDuJour() { const p = prefs(); return p.routines.date === jour() ? p.routines.ids.filter(id => PR[id]) : []; }
  function choisirRoutines(ids) { enregistrerPrefs({ routines: { date: jour(), ids } }); }

  /* ---------- Démarrage ---------- */
  async function demarrer() {
    db = await ouvrir();
    await recharger();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  }
  async function recharger() {
    const [pr, bl, se, dou, te, ad] = await Promise.all(MAGASINS.map(tout));
    cache.profil = pr.find(x => x.id === 'moi') || null;
    cache.blessures = bl.sort((a, b) => (a.creeLe || '').localeCompare(b.creeLe || ''));
    cache.seances = se.sort((a, b) => a.date.localeCompare(b.date) || (a.heure || '').localeCompare(b.heure || ''));
    cache.douleurs = dou.sort((a, b) => a.date.localeCompare(b.date));
    cache.tests = te.sort((a, b) => a.date.localeCompare(b.date));
    cache.adaptations = ad.find(x => x.id === 'kine') || { id: 'kine', masques: [], dosages: {}, consignes: {}, note: '' };
  }

  /* ---------- Profil ---------- */
  const accepte = () => !!(cache.profil && cache.profil.accepteLe);
  async function enregistrerProfil(p) { cache.profil = Object.assign({ id: 'moi', conditions: [] }, cache.profil || {}, p, { id: 'moi' }); await mettre('profil', cache.profil); }

  /* ---------- Blessures ---------- */
  const blessures = () => cache.blessures.slice();
  const blessure = id => cache.blessures.find(b => b.id === id) || null;
  const actives = () => cache.blessures.filter(b => b.statut === 'active');
  async function enregistrerBlessure(b) {
    if (!b.id) { b.id = nouvelId(); b.creeLe = new Date().toISOString(); }
    b.modifieLe = new Date().toISOString();
    await mettre('blessures', b);
    const i = cache.blessures.findIndex(x => x.id === b.id);
    if (i < 0) cache.blessures.push(b); else cache.blessures[i] = b;
    return b;
  }
  async function supprimerBlessure(id) {
    await enlever('blessures', id);
    for (const d of cache.douleurs.filter(x => x.blessure === id)) await enlever('douleurs', d.id);
    await recharger();
  }
  /** Nom court d'une blessure : « coude droit », « tibia ». */
  const nomZone = b => C.zoneBlessure(b, PA[b.pathologie]);
  /** Drapeaux rouges à demander pour une pathologie : ceux de la fiche et ceux de sa zone, les plus urgents d'abord. */
  const URGENCE = { 'urgence-15': 0, urgences: 1, 'medecin-rapide': 2, medecin: 3 };
  // Régions du corps : un signal propre à une région (ex. phlébite du mollet) n'est demandé que pour une blessure de cette région.
  const REGIONS = {
    'membre-sup': ['epaule', 'bras', 'coude', 'poignet', 'main', 'rachis-cervical'],
    'membre-inf': ['hanche', 'aine', 'cuisse', 'genou', 'jambe', 'mollet', 'cheville', 'pied', 'ischio-jambiers', 'rachis-lombaire'],
    tronc: ['rachis-lombaire', 'rachis-thoracique', 'rachis-cervical', 'epaule']
  };
  // Signes qui touchent aussi d'autres régions que celles notées dans la base (le syndrome des loges vaut pour la jambe ET l'avant-bras)
  const ZONES_EN_PLUS = { 'rf-syndrome-loges': ['coude', 'poignet', 'bras', 'cuisse'] };
  const regionsDe = z => Object.keys(REGIONS).filter(r => REGIONS[r].includes(z));
  /** Le signal concerne-t-il cette zone ? Oui s'il est général (aucune zone précise), ou si une de ses zones est dans la même région. */
  function drapeauConcerne(d, zone) {
    if (zone === 'general') return true;
    const zones = d.zones.concat(ZONES_EN_PLUS[d.id] || []).filter(z => z !== 'general');
    if (!zones.length || zones.includes(zone)) return true;
    const mes = regionsDe(zone);
    return zones.some(z => regionsDe(z).some(r => mes.includes(r)));
  }
  /* ---------- Questions de sécurité adaptées à chaque blessure (1.3) ----------
     Les signes d'alerte de la base sont reformulés pour la zone et le type de blessure, regroupés, et limités à 4 questions :
     on ne demande pas une fracture pour un tennis elbow, ni le mollet pour un coude. */
  const PARTIE = { epaule: 'l’épaule', bras: 'le bras', coude: 'le coude', poignet: 'le poignet', main: 'la main', hanche: 'la hanche', aine: 'l’aine',
    cuisse: 'la cuisse', 'ischio-jambiers': 'l’arrière de la cuisse', genou: 'le genou', jambe: 'la jambe', mollet: 'le mollet', cheville: 'la cheville',
    pied: 'le pied', 'rachis-lombaire': 'le bas du dos', 'rachis-cervical': 'le cou', 'rachis-thoracique': 'le haut du dos', general: 'la zone douloureuse' };
  const SUP = ['epaule', 'bras', 'coude', 'poignet', 'main'], INF = ['hanche', 'aine', 'cuisse', 'ischio-jambiers', 'genou', 'jambe', 'mollet', 'cheville', 'pied'];
  const ARTICULATIONS = ['epaule', 'coude', 'poignet', 'main', 'hanche', 'genou', 'cheville', 'pied'];
  // Blessure survenue d'un coup (chute, choc, faux mouvement) : on vérifie fracture, rupture, loges
  const TRAUMA = /^(entorse|luxation|contusion|instabilite|rupture-lca|lesion-meniscale)/; // chute, choc, torsion d'une articulation
  const APRES = /^(fracture-(poignet|cheville|clavicule)|post-op|prothese|rupture-achille)/; // déjà diagnostiquée, opérée ou plâtrée
  const TENDON_FRAGILE = ['tendinopathie-achille', 'tendinopathie-rotulienne', 'tendinopathie-quadricipitale', 'tendinopathie-coiffe', 'rupture-coiffe-degenerative'];
  const GENERAUX = ['rf-infection-fievre', 'rf-cancer', 'rf-perte-poids', 'rf-douleur-nocturne-non-mecanique', 'rf-anevrisme-aorte'];
  const PRIORITE = ['rf-commotion-alarme', 'rf-queue-cheval', 'rf-arteres-cervicales', 'rf-thoracique-cardiaque', 'rf-myelopathie-cervicale', 'rf-traumatisme-cervical',
    'rf-syndrome-loges', 'rf-traumatisme-fracture', 'rf-fracture-scaphoide', 'rf-luxation-deformation', 'rf-rupture-tendon', 'rf-doigt-tendon', 'rf-phlebite',
    'rf-post-op-infection', 'rf-algodystrophie', 'rf-deficit-neuro-progressif', 'rf-arthrite-septique', 'rf-genou-bloque', 'rf-enfant-boiterie', 'rf-generaux'];
  const deP = part => part.replace(/^le /, 'du ').replace(/^la /, 'de la ').replace(/^l’/, 'de l’');
  function adapter(id, p) {
    const z = p.zone, part = PARTIE[z] || 'la zone douloureuse', sup = SUP.includes(z), inf = INF.includes(z);
    const trauma = TRAUMA.test(p.id), apres = APRES.test(p.id), choc = /^contusion/.test(p.id), muscle = /^lesion-(mollet|ischio|triceps|biceps|adducteurs|quadriceps)/.test(p.id);
    const q = (question, signes) => ({ question, signes });
    switch (id) {
      case 'rf-traumatisme-fracture':
        if (!trauma || z === 'general') return null;
        if (inf) return q('Si la douleur a commencé après une chute, un choc ou une torsion : avez-vous l’un de ces signes ?', ['Impossible de faire 4 pas en vous appuyant sur cette jambe', 'Douleur vive quand vous appuyez sur un point précis de l’os', 'Déformation visible']);
        if (sup) return q('Si la douleur a commencé après une chute, un choc ou une torsion : avez-vous l’un de ces signes ?', [`Impossible de vous servir ${deP(part)}`, 'Douleur vive quand vous appuyez sur un point précis de l’os', 'Déformation visible']);
        return q('Votre douleur a-t-elle commencé après l’un de ces événements ?', ['Choc violent : chute de hauteur, accident de la route', 'Chute, même légère, si vous avez plus de 65 ans ou de l’ostéoporose']);
      case 'rf-osteoporose-fracture':
        return q('Votre douleur a-t-elle commencé brutalement après un petit effort ?', ['Vous avez plus de 65 ans, de l’ostéoporose ou prenez de la cortisone depuis longtemps']);
      case 'rf-syndrome-loges':
        if (['periostite-tibiale', 'syndrome-loges-chronique'].includes(p.id))
          return Object.assign(q('Pendant la course, avez-vous l’un de ces signes ?', ['Jambe très dure, fourmillements ou pied qui « tombe » pendant l’effort', 'Douleur qui ne disparaît pas après quelques minutes d’arrêt']), { niveau_urgence: 'medecin' });
        if (!(apres || choc) || z === 'general') return null;
        if (['jambe', 'mollet', 'cheville', 'pied', 'genou'].includes(z)) return q('Avez-vous l’un de ces signes dans la jambe ?', ['Douleur très forte, bien plus que ce que la blessure laisse attendre', 'Douleur forte quand on tire doucement sur les orteils', 'Jambe dure et tendue, fourmillements du pied']);
        if (['cuisse', 'ischio-jambiers', 'hanche', 'aine'].includes(z)) return q('Avez-vous l’un de ces signes dans la cuisse ?', ['Douleur très forte, bien plus que ce que le choc laisse attendre', 'Cuisse très dure et tendue', 'Fourmillements ou engourdissement de la jambe']);
        if (sup) return q('Avez-vous l’un de ces signes dans l’avant-bras ou la main ?', ['Douleur très forte, bien plus que ce que la blessure laisse attendre', 'Douleur forte quand on tend doucement vos doigts', 'Avant-bras dur et tendu, fourmillements des doigts']);
        return null;
      case 'rf-phlebite':
        if (!(inf || z === 'general' || apres)) return null;
        if (sup) return null;
        return q('Avez-vous l’un de ces signes au mollet ?', ['Mollet gonflé, chaud ou rouge, d’un seul côté', 'Douleur du mollet sans coup ni effort, qui augmente en marchant']);
      case 'rf-rupture-tendon':
        if (!muscle && !TENDON_FRAGILE.includes(p.id) && p.id !== 'rupture-achille' && p.id !== 'instabilite-epaule') return null;
        if (['mollet', 'cheville', 'jambe'].includes(z)) return q(p.id === 'rupture-achille' ? 'Avez-vous ressenti de nouveau un claquement ?' : 'Avez-vous l’un de ces signes ?', ['Claquement à l’arrière de la cheville, comme un coup de pied reçu', 'Impossible de monter sur la pointe de ce pied']);
        if (z === 'bras' || z === 'coude') return q('Avez-vous l’un de ces signes ?', ['Claquement pendant l’effort, puis perte brutale de force du coude', 'Une « boule » ou un creux visible dans le bras']);
        if (z === 'epaule') return q('Avez-vous l’un de ces signes ?', ['Impossible de lever le bras depuis une chute ou un faux mouvement', 'Une « boule » qui est apparue devant le bras']);
        if (['genou', 'cuisse'].includes(z)) return q('Avez-vous l’un de ces signes ?', ['Impossible de tendre le genou ou de lever la jambe tendue', 'Creux visible au-dessus ou au-dessous de la rotule']);
        if (z === 'ischio-jambiers') return q('Avez-vous l’un de ces signes ?', ['Claquement juste sous la fesse avec un gros bleu qui descend', 'Impossible de marcher normalement']);
        if (z === 'aine') return q('Avez-vous l’un de ces signes ?', ['Gros bleu à l’intérieur de la cuisse', 'Perte nette de force pour serrer les jambes']);
        return null;
      case 'rf-arthrite-septique':
        if (!ARTICULATIONS.includes(z) || trauma || apres) return null;
        return q('Avez-vous ce signe, sans avoir reçu de coup ?', [`Rougeur, chaleur et gros gonflement ${deP(part)}, avec de la fièvre`]);
      case 'rf-articulation-chaude':
        return null; // regroupé avec la question précédente
      case 'rf-luxation-deformation':
        if (!apres) return null; // après un choc : déjà dans la question sur la fracture
        return q('Avez-vous l’un de ces signes ?', [`Déformation visible ${deP(part)}`, `Impossible de bouger ${part}`].concat(p.id === 'prothese-hanche' ? ['Jambe brusquement raccourcie et tournée'] : []));
      case 'rf-deficit-neuro-progressif':
        if (z === 'rachis-lombaire' || inf) return q('Avez-vous l’un de ces signes, qui s’aggrave ?', ['Jambe ou pied de plus en plus faible (pied qui accroche, qui tombe)', 'Engourdissement qui s’étend']);
        if (z === 'rachis-cervical' || sup) return q('Avez-vous l’un de ces signes, qui s’aggrave ?', ['Bras ou main de plus en plus faible (vous lâchez les objets)', 'Engourdissement qui s’étend ou devient permanent']);
        return q('Avez-vous l’un de ces signes, qui s’aggrave ?', ['Faiblesse d’un bras ou d’une jambe', 'Engourdissement qui s’étend']);
      case 'rf-genou-bloque':
        return q('Votre genou est-il bloqué ?', ['Impossible de le tendre complètement depuis un faux mouvement', 'Gonflement apparu dans les heures après une torsion']);
      case 'rf-post-op-infection':
        if (!apres) return null;
        return q(/^fracture/.test(p.id) ? 'Si vous avez été opéré : avez-vous l’un de ces signes ?' : 'Avez-vous l’un de ces signes ?', ['Cicatrice rouge, chaude ou qui coule', 'Fièvre', 'Douleur qui augmente au lieu de diminuer']);
      case 'rf-algodystrophie':
        if (!apres) return null;
        return q('Avez-vous l’un de ces signes ?', [`Douleur qui augmente au lieu de diminuer`, `${['cheville', 'pied', 'jambe'].includes(z) ? 'Pied gonflé, très chaud ou froid' : 'Main gonflée, très chaude ou froide'}, rouge ou violacée`, 'Raideur qui s’installe malgré les exercices']);
      case 'rf-fracture-scaphoide':
        if (!trauma) return null;
        return q('Après une chute sur la main, avez-vous ce signe ?', ['Douleur à la base du pouce, dans le creux du poignet']);
      case 'rf-enfant-boiterie':
        return q('S’il s’agit d’un enfant ou d’un adolescent : a-t-il l’un de ces signes ?', ['Boiterie avec de la fièvre', 'Douleur qui le réveille la nuit']);
      case 'rf-fracture-fatigue':
        return q('Avez-vous l’un de ces signes ?', ['Douleur sur un point précis de l’os, qui augmente à chaque impact', 'Douleur même en marchant']);
      case 'rf-myosite-ossifiante':
        if (!choc) return null;
        return q('Avez-vous ce signe ?', [`Bosse dure qui persiste dans ${part} 2 à 3 semaines après le choc`]);
      case 'rf-rhumatisme-inflammatoire':
        return q('Avez-vous l’un de ces signes ?', ['Raideur le matin pendant plus de 30 minutes', 'Douleur qui réveille en fin de nuit et s’améliore en bougeant', z === 'rachis-lombaire' ? 'Douleur des fesses qui passe d’un côté à l’autre' : 'Plusieurs articulations ou les deux côtés douloureux']);
      case 'rf-traumatisme-cervical':
        if (!['entorse-cervicale', 'commotion-cerebrale'].includes(p.id)) return null;
        return q('Le choc a-t-il touché le cou ?', ['Douleur du cou depuis le choc, ou fourmillements dans les bras ou les jambes', 'Impossible de tourner la tête à droite et à gauche']);
      case 'rf-cephalee-alarme':
        if (p.id === 'commotion-cerebrale') return null; // déjà couvert par les signes de gravité du choc à la tête
        return q('Avez-vous l’un de ces maux de tête ?', ['Mal de tête brutal, le plus violent de votre vie', 'Mal de tête avec fièvre et nuque raide', 'Mal de tête qui s’aggrave de jour en jour']);
      case 'rf-thoracique-cardiaque':
        return q('Votre douleur pourrait-elle venir du cœur ?', ['Douleur de poitrine, du bras gauche ou de la mâchoire pendant l’effort', 'Essoufflement inhabituel, sueurs, malaise', z === 'epaule' ? 'Douleur d’épaule qui ne change pas quand vous bougez le bras' : 'Douleur qui ne change pas avec les mouvements']);
      case 'rf-queue-cheval':
        return q('Avez-vous l’un de ces signes ?', ['Difficulté nouvelle à uriner, ou fuites d’urine ou de selles', 'Engourdissement entre les cuisses ou autour de l’anus', 'Sciatique dans les deux jambes']);
      case 'rf-commotion-alarme':
        return q('Depuis le choc, avez-vous l’un de ces signes ?', ['Mal de tête qui augmente, vomissements répétés', 'Somnolence, confusion, convulsions ou perte de connaissance', 'Faiblesse ou fourmillements d’un bras ou d’une jambe, vision double']);
      case 'rf-arteres-cervicales':
        return q('Avez-vous l’un de ces signes ?', ['Vertiges, vision double, difficulté à parler ou à avaler', 'Mal de tête ou de nuque brutal et inhabituel', 'Engourdissement du visage']);
      case 'rf-myelopathie-cervicale':
        return q('Avez-vous l’un de ces signes ?', ['Maladresse des deux mains (boutons, écriture)', 'Marche instable, jambes raides', 'Décharge électrique dans le dos en penchant la tête en avant']);
      default: return {};
    }
  }
  function drapeauxPour(pathoId) {
    const p = PA[pathoId];
    const ids = new Set(p.drapeaux_rouges || []);
    if (p.zone !== 'general') B.drapeaux.forEach(d => { if (d.zones.includes(p.zone)) ids.add(d.id); });
    const brut = [...ids].map(id => DR[id]).filter(d => d && drapeauConcerne(d, p.zone));
    const liste = [];
    const generaux = brut.filter(d => GENERAUX.includes(d.id));
    brut.filter(d => !GENERAUX.includes(d.id)).forEach(d => {
      const a = adapter(d.id, p);
      if (a === null) return;
      const signes = (a.signes || d.signes).slice(0, 3);
      liste.push(Object.assign({}, d, { question: a.question || (signes.length > 1 ? 'Avez-vous en ce moment l’un de ces signes ?' : 'Avez-vous en ce moment ce signe ?'), signes }, a.niveau_urgence ? { niveau_urgence: a.niveau_urgence } : {}));
    });
    if (generaux.length) {
      // Signes généraux regroupés en une question ; le plus urgent décide de la conduite à tenir
      const d = generaux.slice().sort((a, b) => URGENCE[a.niveau_urgence] - URGENCE[b.niveau_urgence])[0];
      const s = [];
      if (generaux.some(x => x.id === 'rf-infection-fievre')) s.push('Fièvre ou frissons');
      if (generaux.some(x => ['rf-cancer', 'rf-perte-poids'].includes(x.id))) s.push('Perte de poids inexpliquée, ou un cancer dans vos antécédents');
      if (generaux.some(x => ['rf-cancer', 'rf-douleur-nocturne-non-mecanique'].includes(x.id))) s.push('Douleur qui ne se calme ni au repos ni la nuit, quelle que soit la position');
      if (generaux.some(x => x.id === 'rf-anevrisme-aorte')) s.push('Après 60 ans : douleur brutale du ventre et du dos');
      liste.push(Object.assign({}, d, { question: 'En plus de la douleur, avez-vous l’un de ces signes ?', signes: s, regroupe: generaux.map(x => x.id), _cle: 'rf-generaux' }));
    }
    const rang = d => { const i = PRIORITE.indexOf(d._cle || d.id); return i < 0 ? 50 + URGENCE[d.niveau_urgence] : i; };
    return liste.sort((a, b) => rang(a) - rang(b)).slice(0, 4);
  }
  /** Phase proposée d'après le temps écoulé depuis le début (pathologies « oui » et « après avis » ; jamais pour « non »). */
  function phaseProposee(pathoId, debut) {
    const p = PA[pathoId], semaines = ecart(debut, jour()) / 7;
    for (let i = 0; i < p.phases.length; i++) {
      const fin = P.semainesFin(p.phases[i].duree_indicative);
      if (fin == null || semaines < fin) return i;
    }
    return p.phases.length - 1;
  }

  /* ---------- Séance du jour ---------- */
  function entreeCombiner(date, duree, routines) {
    return { base: B, blessures: actives(), profil: cache.profil || { conditions: [] }, routines: routines || routinesDuJour(), duree: duree || prefs().duree, date: date || jour(), adaptations: cache.adaptations };
  }
  const seanceDuJour = (duree, routines) => C.combiner(entreeCombiner(jour(), duree, routines));
  const semaine = duree => C.semaine(entreeCombiner(jour(), duree));
  const seances = () => cache.seances.slice();
  async function enregistrerSeance(s) { if (!s.id) s.id = nouvelId(); await mettre('seances', s); const i = cache.seances.findIndex(x => x.id === s.id); if (i < 0) cache.seances.push(s); else cache.seances[i] = s; return s; }

  /* ---------- Douleurs ---------- */
  const douleurs = () => cache.douleurs.slice();
  async function ajouterDouleur(d) { d.id = d.id || nouvelId(); d.date = d.date || jour(); await mettre('douleurs', d); cache.douleurs.push(d); return d; }
  /** Douleur la plus forte par jour pour une blessure (courbes) : [{ date, douleur }]. */
  function courbe(blessureId, jours = 42) {
    const depuis = ajouterJours(jour(), -jours), parJour = {};
    cache.douleurs.filter(d => d.blessure === blessureId && d.type !== 'lendemain' && typeof d.douleur === 'number' && d.date >= depuis)
      .forEach(d => { parJour[d.date] = Math.max(parJour[d.date] ?? 0, d.douleur); });
    return Object.entries(parJour).sort().map(([date, douleur]) => ({ date, douleur }));
  }
  /** Historique (exercice, blessure) avec la réponse du lendemain de chaque séance. */
  function historique(blessureId, exoId) {
    const lend = {};
    cache.douleurs.filter(d => d.blessure === blessureId && d.type === 'lendemain').forEach(d => { lend[d.seanceDate] = d.reponse; });
    return cache.douleurs.filter(d => d.blessure === blessureId && d.exo === exoId && d.type === 'exercice')
      .map(d => ({ date: d.date, douleur: d.douleur, lendemain: lend[d.date] || null }));
  }

  /** Après une séance : douleurs enregistrées, régressions en zone rouge, compteur de séances rouges. Renvoie les messages. */
  async function terminerSeance(seance, mesures) {
    const messages = [];
    for (const m of mesures) await ajouterDouleur({ type: 'exercice', blessure: m.blessure, exo: m.exo, douleur: m.douleur, date: seance.date, seance: seance.id });
    for (const b of actives()) {
      const sienne = mesures.filter(m => m.blessure === b.id);
      if (!sienne.length) continue;
      const maxi = Math.max(...sienne.map(m => m.douleur));
      if (P.feu(maxi) === 'rouge') {
        b.rouges = (b.rouges || 0) + 1;
        const pire = sienne.reduce((a, x) => x.douleur > a.douleur ? x : a, sienne[0]);
        const r = regresser(b, pire.exo);
        if (r) messages.push({ blessure: b.id, texte: `Votre ${nomZone(b)} a eu mal pendant ${EX[pire.exo].nom} : prochaine séance avec ${EX[r].nom}, plus simple.`, annuler: { blessure: b.id, de: pire.exo, par: r } });
        if (b.rouges >= CONF.ROUGES_AVANT_QUESTIONNAIRE) { b.questionnaireARefaire = true; messages.push({ blessure: b.id, texte: `Deux séances douloureuses pour votre ${nomZone(b)} : refaites le questionnaire de sécurité avant la prochaine séance.` }); }
        await enregistrerBlessure(b);
      }
    }
    return messages;
  }
  /** Remplace un exercice par sa régression (même famille) dans les substitutions d'une blessure. Renvoie l'id choisi ou null. */
  function regresser(b, exoId) {
    const r = EX[exoId] && EX[exoId].regression;
    if (!r || !EX[r]) return null;
    b.substitutions = b.substitutions || {};
    const origine = Object.keys(b.substitutions).find(k => b.substitutions[k] === exoId) || exoId;
    if (!PA[b.pathologie].phases[b.phase].exercices.includes(origine)) return null;
    b.substitutions[origine] = r;
    return r;
  }
  async function annulerSubstitution(blessureId, de, par) {
    const b = blessure(blessureId); if (!b || !b.substitutions) return;
    const origine = Object.keys(b.substitutions).find(k => b.substitutions[k] === par);
    if (origine) { if (origine === de) delete b.substitutions[origine]; else b.substitutions[origine] = de; }
    await enregistrerBlessure(b);
  }

  /* ---------- Cartes de suivi (Aujourd'hui) ---------- */
  /** Questions du lendemain : la dernière séance (hier ou avant-hier) sans réponse, une question par blessure travaillée. */
  function questionsLendemain() {
    const auj = jour(), res = [];
    actives().forEach(b => {
      const dates = [...new Set(cache.douleurs.filter(d => d.blessure === b.id && d.type === 'exercice' && d.date < auj).map(d => d.date))].sort();
      const der = dates[dates.length - 1];
      if (!der || ecart(der, auj) > 3) return;
      if (cache.douleurs.some(d => d.blessure === b.id && d.type === 'lendemain' && d.seanceDate === der)) return;
      res.push({ blessure: b, seanceDate: der, hier: ecart(der, auj) === 1 });
    });
    return res;
  }
  async function repondreLendemain(b, seanceDate, reponse) {
    await ajouterDouleur({ type: 'lendemain', blessure: b.id, seanceDate, reponse, date: jour() });
    if (reponse !== 'pire') return null;
    // Pire le lendemain : zone rouge → régression de l'exercice le plus douloureux de cette séance
    b.rouges = (b.rouges || 0) + 1;
    const mesures = cache.douleurs.filter(d => d.blessure === b.id && d.type === 'exercice' && d.date === seanceDate).sort((x, y) => y.douleur - x.douleur);
    let msg = `Votre ${nomZone(b)} va moins bien : la prochaine séance est allégée.`;
    let annuler = null;
    for (const m of mesures) {
      const r = regresser(b, m.exo);
      if (r) { msg = `Votre ${nomZone(b)} va moins bien : ${EX[m.exo].nom} remplacé par ${EX[r].nom} à la prochaine séance.`; annuler = { blessure: b.id, de: m.exo, par: r }; break; }
    }
    if (b.rouges >= CONF.ROUGES_AVANT_QUESTIONNAIRE) b.questionnaireARefaire = true;
    await enregistrerBlessure(b);
    return { texte: msg, annuler };
  }
  /** Progressions proposées : 2 séances vertes de suite sur un exercice qui a une progression de la même famille. */
  function propositions() {
    const res = [];
    actives().forEach(b => {
      const ph = PA[b.pathologie].phases[b.phase];
      ph.exercices.forEach(origine => {
        const courant = (b.substitutions || {})[origine] || origine, e = EX[courant];
        if (!e || !e.progression || !EX[e.progression] || EX[e.progression].categorie !== e.categorie) return;
        if (b.refus && b.refus[courant] && ecart(b.refus[courant], jour()) < 7) return;
        const h = historique(b.id, courant).filter(x => !b.progresseLe || !b.progresseLe[courant] || x.date > b.progresseLe[courant]);
        if (P.decision(h) === 'progression') res.push({ blessure: b, origine, de: courant, vers: e.progression });
      });
    });
    return res;
  }
  async function accepterProgression(p) {
    const b = p.blessure;
    b.substitutions = Object.assign({}, b.substitutions, { [p.origine]: p.vers });
    b.progresseLe = Object.assign({}, b.progresseLe, { [p.vers]: jour() });
    await enregistrerBlessure(b);
  }
  async function refuserProgression(p) { const b = p.blessure; b.refus = Object.assign({}, b.refus, { [p.de]: jour() }); await enregistrerBlessure(b); }
  /** Fin de la durée indicative de la phase atteinte (et une phase suivante existe). */
  function phasesAProposer() {
    return actives().filter(b => {
      const p = PA[b.pathologie], ph = p.phases[b.phase];
      if (b.phase >= p.phases.length - 1) return false;
      const fin = P.semainesFin(ph.duree_indicative);
      if (fin == null) return false;
      // Les durées indicatives de la base comptent depuis le début de la blessure (« Reprise : 2 à 6 semaines ») ; au moins 7 jours dans la phase
      if (b.phaseReporteeLe && ecart(b.phaseReporteeLe, jour()) < 7) return false;
      if (b.debutPhase && ecart(b.debutPhase, jour()) < 7) return false;
      return ecart(b.debut, jour()) >= fin * 7;
    });
  }
  async function changerPhase(b, phase) {
    b.phase = phase; b.debutPhase = jour(); b.substitutions = {}; b.rouges = 0; b.phaseReporteeLe = null;
    await enregistrerBlessure(b);
  }
  /** Non-amélioration : la douleur ne baisse pas après le délai de la pathologie. */
  function nonAmeliorees() {
    return actives().filter(b => {
      if (b.avisConseilleLe && ecart(b.avisConseilleLe, jour()) < 14) return false;
      const debut = (b.creeLe || '').slice(0, 10) || b.debut;
      return P.nonAmelioration({ debut, aujourdhui: jour(), delaiSemaines: P.delaiAmelioration(PA[b.pathologie].evolution_habituelle), douleurInitiale: b.douleurInitiale,
        mesures: courbe(b.id, 120) });
    });
  }

  /* ---------- Tests ---------- */
  const tests = () => cache.tests.slice();
  async function ajouterTest(t) { t.id = nouvelId(); t.date = t.date || jour(); await mettre('tests', t); cache.tests.push(t); return t; }
  async function supprimerTest(id) { await enlever('tests', id); cache.tests = cache.tests.filter(t => t.id !== id); }

  /* ---------- Adaptations du kiné ---------- */
  const adaptations = () => JSON.parse(JSON.stringify(cache.adaptations));
  async function enregistrerAdaptations(a) { cache.adaptations = Object.assign({ id: 'kine' }, a, { id: 'kine' }); await mettre('adaptations', cache.adaptations); }

  /* ---------- Sauvegarde ---------- */
  async function exporter() {
    const d = { app: 'pasapas', version: CONF.VERSION, date: new Date().toISOString() };
    for (const m of MAGASINS) d[m] = await tout(m);
    return d;
  }
  async function importer(d) {
    if (!d || d.app !== 'pasapas') throw new Error('Ce fichier n’est pas une sauvegarde PasAPas.');
    for (const m of MAGASINS) if (d[m] && !Array.isArray(d[m])) throw new Error('Sauvegarde abîmée (' + m + ').');
    for (const m of MAGASINS) { await vider(m); for (const v of d[m] || []) if (v && v.id) await mettre(m, v); }
    await recharger();
  }
  async function toutEffacer() { for (const m of MAGASINS) await vider(m); try { localStorage.removeItem('pasapas-prefs'); } catch (e) { /* rien */ } await recharger(); }

  window.pap = {
    B, EX, PA, DR, TE, PR, SO, C, P, CONF,
    demarrer, recharger, accepte, profil: () => cache.profil, enregistrerProfil,
    blessures, blessure, actives, enregistrerBlessure, supprimerBlessure, nomZone, drapeauxPour, drapeauConcerne, phaseProposee, URGENCE,
    prefs, enregistrerPrefs, routinesDuJour, choisirRoutines,
    seanceDuJour, semaine, seances, enregistrerSeance, terminerSeance, annulerSubstitution,
    douleurs, ajouterDouleur, courbe, historique, questionsLendemain, repondreLendemain,
    propositions, accepterProgression, refuserProgression, phasesAProposer, changerPhase, nonAmeliorees,
    tests, ajouterTest, supprimerTest, adaptations, enregistrerAdaptations,
    exporter, importer, toutEffacer,
    jour, ajouterJours, ecart, dateLongue, dateCourte
  };
})();
