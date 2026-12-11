/* app-ecrans.js — écrans de Doudouzzz. Kit « App complète » : KIT.md § 8.
   Règles : toute donnée affichée passe par esc() ; dates par fr.* (affichage.js) ; aucun style ni script en ligne.
   Les héros (prénom de l'enfant, doudou), la bibliothèque et les réglages restent SUR LE TÉLÉPHONE (IndexedDB) :
   le serveur ne reçoit jamais un prénom. L'IA écrit {HEROS} et {DOUDOU}, remplacés ici. */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];

  /* ================= Coffre : IndexedDB (héros, histoires, réglages) ================= */
  const Coffre = (() => {
    let ouverture = null;
    const ouvrir = () => ouverture || (ouverture = new Promise((ok, ko) => {
      const r = indexedDB.open('doudouzzz', 1);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('heros')) db.createObjectStore('heros', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('histoires')) db.createObjectStore('histoires', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('reglages')) db.createObjectStore('reglages');
      };
      r.onsuccess = () => ok(r.result);
      r.onerror = () => ko(new Error('Le stockage du téléphone est indisponible (navigation privée ?).'));
    }));
    const tx = async (magasin, mode, fn) => {
      const db = await ouvrir();
      return new Promise((ok, ko) => {
        const t = db.transaction(magasin, mode), s = t.objectStore(magasin);
        const req = fn(s);
        t.oncomplete = () => ok(req && 'result' in req ? req.result : undefined);
        t.onerror = () => ko(t.error || new Error('Écriture impossible sur le téléphone.'));
      });
    };
    return {
      tous: m => tx(m, 'readonly', s => s.getAll()),
      lire: (m, id) => tx(m, 'readonly', s => s.get(id)),
      ecrire: (m, v, cle) => tx(m, 'readwrite', s => cle === undefined ? s.put(v) : s.put(v, cle)),
      effacer: (m, id) => tx(m, 'readwrite', s => s.delete(id)),
      vider: m => tx(m, 'readwrite', s => s.clear())
    };
  })();
  const nouvelId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
  const REGLAGES_DEFAUT = { vitesse: 0.85, ton: 1, voix: '', duree: 5, ecranNuit: false };
  const reglages = async () => Object.assign({}, REGLAGES_DEFAUT, (await Coffre.lire('reglages', 'appli')) || {});
  const enregistrerReglages = async r => Coffre.ecrire('reglages', r, 'appli');
  const listeHeros = async () => (await Coffre.tous('heros')).sort((a, b) => String(a.cree_le).localeCompare(String(b.cree_le)));
  const listeHistoires = async () => (await Coffre.tous('histoires')).sort((a, b) => String(b.cree_le).localeCompare(String(a.cree_le)));

  /* ================= Catalogue (serveur, gardé pour la session) ================= */
  let catalogue = null;
  const chargerCatalogue = async (forcer) => (catalogue && !forcer) ? catalogue : (catalogue = await api('GET', '/api/contes/catalogue'));
  const EMOJI_DOUDOU = { lapin: '🐰', ours: '🧸', chat: '🐱', chien: '🐶', elephant: '🐘', licorne: '🦄', dinosaure: '🦖', mouton: '🐑', singe: '🐵', renard: '🦊', girafe: '🦒', autre: '🧸' };
  const NOM_DOUDOU = { lapin: 'Lapin', ours: 'Ours', chat: 'Chat', chien: 'Chien', elephant: 'Éléphant', licorne: 'Licorne', dinosaure: 'Dinosaure', mouton: 'Mouton', singe: 'Singe', renard: 'Renard', girafe: 'Girafe', autre: 'Autre peluche' };

  /* Remplace les repères par le héros choisi (sur le téléphone uniquement). */
  function personnaliser(texte, h) {
    const f = h.genre === 'fille';
    return String(texte || '')
      .replace(/\{HEROS\}/g, h.prenom).replace(/\{DOUDOU\}/g, h.doudou)
      .replace(/\{IL\}|\{Il\}/g, m => m === '{IL}' ? (f ? 'elle' : 'il') : (f ? 'Elle' : 'Il'))
      .replace(/\{lui\}/g, f ? 'elle' : 'lui').replace(/\{UN\}/g, f ? 'une' : 'un').replace(/\{E\}/g, f ? 'e' : '');
  }
  const libelleSource = c => c.source === 'secours' ? 'Un conte de la bibliothèque Doudouzzz'
    : `Écrite par l’IA ${(c.fournisseur || c.source) === 'claude' ? 'Claude' : 'Gemini'}`;
  const dureeLecture = mots => Math.max(1, Math.round((mots || 0) / 110));
  const bonsoir = () => { const h = new Date().getHours(); return h >= 17 || h < 5 ? 'Bonsoir' : 'Bonjour'; };

  /* ================= Choix réutilisables ================= */
  const choixHeros = (heros, actif) => `<div class="humeurs" role="group" aria-label="Héros">${heros.map(h =>
    `<button type="button" data-heros="${esc(h.id)}" aria-pressed="${h.id === actif}">${esc(EMOJI_DOUDOU[h.type] || '🧸')} ${esc(h.prenom)}</button>`).join('')}
    <a class="btn btn-discret" href="#/heros/nouveau">+ Héros</a></div>`;
  const choixDuree = (actif) => `<div class="segments" role="group" aria-label="Durée">${catalogue.durees.map(d =>
    `<button type="button" data-duree="${esc(d)}" aria-pressed="${d === actif}">${esc(d)} min${d > 5 && !appli.aPalier('premium') ? ' ★' : ''}</button>`).join('')}</div>`;
  /** Bascule aria-pressed dans un groupe et renvoie la valeur choisie. */
  function groupe(conteneur, attribut, surChoix) {
    conteneur.addEventListener('click', ev => {
      const b = ev.target.closest(`[data-${attribut}]`);
      if (!b || !conteneur.contains(b)) return;
      if (surChoix && surChoix(b.dataset[attribut]) === false) return;
      conteneur.querySelectorAll(`[data-${attribut}]`).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    });
  }
  const pressé = (vue, attribut) => { const b = vue.querySelector(`[data-${attribut}][aria-pressed="true"]`); return b ? b.dataset[attribut] : null; };
  const quotaTexte = q => q && q.semaine !== null ? `<p class="centre"><span class="pastille">${esc(q.restantes)} histoire${q.restantes > 1 ? 's' : ''} sur ${esc(q.semaine)} cette semaine</span></p>` : '';

  /** Demande une histoire au serveur (sans prénom), la personnalise, la range dans la bibliothèque, ouvre la lecture. */
  async function ecrireHistoire(vue, demande, heros) {
    const deja = (await listeHistoires()).map(h => h.conte_id).filter(Boolean);
    const attente = document.createElement('div');
    attente.className = 'feuille-fond'; attente.id = 'attente';
    attente.innerHTML = `<div class="feuille centre" role="status" aria-live="polite"><div class="bulle attente-bulle"><span aria-hidden="true">${esc(EMOJI_DOUDOU[heros.type] || '🧸')}</span></div>
      <h2>${esc(heros.doudou)} invente une histoire…</h2><p class="doux">Ça prend une vingtaine de secondes. Profites-en pour bien te caler sous la couette.</p></div>`;
    document.body.appendChild(attente);
    try {
      const { conte } = await api('POST', '/api/contes/generer', Object.assign({ age: heros.age, genre: heros.genre, doudou_type: heros.type, deja }, demande));
      const h = { id: nouvelId(), conte_id: conte.id, heros_id: heros.id, titre: personnaliser(conte.titre, heros), texte: personnaliser(conte.texte, heros),
        source: conte.source, fournisseur: conte.fournisseur || conte.source, modele: conte.modele, ecrite_le: conte.date, nb_mots: conte.nb_mots,
        duree_min: demande.duree_min, theme: demande.theme || null, souci: demande.souci || null, favori: false, cree_le: new Date().toISOString() };
      await Coffre.ecrire('histoires', h);
      chargerCatalogue(true).catch(() => {});
      aller('#/lecture/' + h.id);
    } catch (e) {
      if (e.statut !== 402) toast(e.message, true);
    } finally { attente.remove(); }
  }

  /* ================= Accueil ================= */
  async function accueil(vue) {
    await chargerCatalogue(true);
    const [heros, histoires] = await Promise.all([listeHeros(), listeHistoires()]);
    const recentes = histoires.filter(h => h.favori).concat(histoires.filter(h => !h.favori)).slice(0, 3);
    const nomHeros = id => (heros.find(x => x.id === id) || {}).prenom || '';
    vue.innerHTML = `<h1>${esc(bonsoir())} 🌙</h1><p class="sous-titre">${esc(catalogue.message || 'Quelle histoire ce soir ?')}</p>
      <div class="cercles" aria-label="Héros">${heros.map(h => `<a href="#/heros/${esc(h.id)}"><i aria-hidden="true">${esc(EMOJI_DOUDOU[h.type] || '🧸')}</i>${esc(h.prenom)}</a>`).join('')}
        <a class="ajout" href="#/heros/nouveau"><i aria-hidden="true">+</i>Ajouter</a></div>
      ${heros.length ? '' : '<div class="carte carte-teinte"><h2>Commence par ton héros</h2><p>Son prénom, son âge et le nom de son doudou : ils restent sur ce téléphone, jamais sur nos serveurs.</p><div class="actions"><a class="btn" href="#/heros/nouveau">Créer mon héros</a></div></div>'}
      <div class="actions actions-pleines"><a class="btn btn-large" href="#/histoire">✨ Une histoire ce soir</a></div>
      <div class="actions actions-pleines"><a class="btn btn-secondaire" href="#/soucis">💭 Un petit souci aujourd’hui ?</a></div>
      ${quotaTexte(catalogue.quota)}
      <h2>À relire</h2>
      ${recentes.length ? `<div class="photos photos-histoires">${recentes.map((h, i) => `<a href="#/lecture/${esc(h.id)}" class="tuile-histoire${i === 0 ? ' tuile-grande' : ''}">
          <span class="tuile-emoji" aria-hidden="true">${esc(h.favori ? '♥' : (EMOJI_DOUDOU[(heros.find(x => x.id === h.heros_id) || {}).type] || '📖'))}</span>
          <strong>${esc(h.titre)}</strong>${i === 0 ? `<span class="doux">${esc(nomHeros(h.heros_id))} · ${esc(dureeLecture(h.nb_mots))} min</span>` : ''}</a>`).join('')}</div>`
        : '<p class="vide">Les histoires de ton enfant apparaîtront ici, prêtes à être relues.</p>'}
      <div class="actions"><a class="btn btn-discret" href="#/bibliotheque">Toute la bibliothèque</a><a class="btn btn-discret" href="#/reglages">Réglages</a></div>`;
  }
  ecran('#/accueil', { titre: 'Accueil', onglet: 'Accueil', icone: 'accueil' }, accueil);

  /* Données d'exemple (captures des stores, compte de démonstration) : seulement sur un téléphone vide. */
  ecran('#/demo', { titre: 'Accueil' }, async vue => {
    if (!(await listeHeros()).length) {
      const h1 = { id: nouvelId(), prenom: 'Léo', genre: 'garcon', age: 5, doudou: 'Pompon', type: 'lapin', cree_le: new Date(Date.now() - 9e6).toISOString() };
      const h2 = { id: nouvelId(), prenom: 'Jade', genre: 'fille', age: 7, doudou: 'Caramel', type: 'ours', cree_le: new Date().toISOString() };
      await Coffre.ecrire('heros', h1); await Coffre.ecrire('heros', h2);
      const exemples = [
        [h1, 'Pompon et la fusée en carton', 'espace', null, true], [h2, 'Le bouclier de paillettes de Jade', null, 'moquerie', false],
        [h1, 'Le filet à mauvais rêves', null, 'cauchemar', false], [h2, 'Caramel et le château des nuages', 'chateau', null, true]];
      const texte = h => personnaliser('Ce soir-là, {HEROS} serra {DOUDOU} très fort. Par la fenêtre, une étoile clignait de l’œil, comme pour dire bonsoir.\n\n« Tu viens avec moi ? » chuchota {DOUDOU}. Et les voilà partis, tout doucement, pour une petite aventure pleine de douceur…\n\nQuand ils revinrent, la lune veillait sur la chambre. {HEROS} bâilla, ferma les yeux, et s’endormit paisiblement, {DOUDOU} tout contre son cœur.', h);
      for (const [i, [h, titre, theme, souci, favori]] of exemples.entries()) {
        await Coffre.ecrire('histoires', { id: nouvelId(), conte_id: null, heros_id: h.id, titre, texte: texte(h), source: i % 2 ? 'secours' : 'gemini', fournisseur: 'gemini',
          modele: null, ecrite_le: new Date(Date.now() - i * 864e5).toISOString(), nb_mots: 550, duree_min: 5, theme, souci, favori, cree_le: new Date(Date.now() - i * 864e5).toISOString() });
      }
    }
    history.replaceState(null, '', '#/accueil');
    await accueil(vue);
  });

  /* ================= Héros ================= */
  ecran('#/heros/:id', { titre: 'Héros' }, async (vue, { id }) => {
    const heros = await listeHeros();
    const h = id === 'nouveau' ? { genre: 'garcon', age: 5, type: 'lapin', prenom: '', doudou: '' } : heros.find(x => x.id === id);
    if (!h) { vue.innerHTML = '<p class="vide">Ce héros n’existe plus sur ce téléphone.</p>'; return; }
    if (id === 'nouveau') {
      const max = (appli.offre().limites || {}).heros;
      if (Number.isInteger(max) && heros.length >= max && !appli.aPalier('premium')) {
        vue.innerHTML = `<p><a href="#/accueil">← Accueil</a></p><h1>Nouveau héros</h1><div class="carte carte-teinte"><h2>Toute la fratrie avec Premium</h2>
          <p>L’offre Gratuite garde ${esc(max)} héros. Avec Premium, chaque enfant a le sien.</p><div class="actions"><a class="btn" href="#/abonnement">Voir l’offre Premium</a></div></div>`;
        appli.exiger('premium'); return;
      }
    }
    vue.innerHTML = `<p><a href="#/accueil">← Accueil</a></p><h1>${id === 'nouveau' ? 'Nouveau héros' : esc(h.prenom)}</h1>
      <form class="carte" id="f" novalidate>
        <label class="champ"><span>Prénom du héros</span><input name="prenom" required maxlength="30" autocomplete="off" value="${esc(h.prenom)}"></label>
        <fieldset class="champ"><legend>C’est…</legend><div class="segments" id="genre">
          <button type="button" data-genre="garcon" aria-pressed="${h.genre !== 'fille'}">un garçon</button><button type="button" data-genre="fille" aria-pressed="${h.genre === 'fille'}">une fille</button></div></fieldset>
        <label class="champ"><span>Âge</span><select name="age">${[2, 3, 4, 5, 6, 7, 8, 9, 10].map(a => `<option value="${a}"${a === Number(h.age) ? ' selected' : ''}>${a} ans</option>`).join('')}</select></label>
        <label class="champ"><span>Nom du doudou</span><input name="doudou" required maxlength="30" autocomplete="off" value="${esc(h.doudou)}" placeholder="Pompon, Nounours…"></label>
        <label class="champ"><span>Le doudou est…</span><select name="type">${Object.keys(NOM_DOUDOU).map(t => `<option value="${esc(t)}"${t === h.type ? ' selected' : ''}>${esc(EMOJI_DOUDOU[t])} ${esc(NOM_DOUDOU[t])}</option>`).join('')}</select></label>
        <p class="doux">🔒 Ces informations restent sur ce téléphone. L’IA ne reçoit jamais le prénom de ton enfant.</p>
        <div class="actions"><button class="btn" type="submit">Enregistrer</button>${id === 'nouveau' ? '' : '<button class="btn btn-discret" type="button" id="suppr">Retirer ce héros</button>'}</div></form>`;
    groupe($('#genre'), 'genre');
    formulaire($('#f'), async d => {
      const prenom = String(d.prenom || '').trim(), doudou = String(d.doudou || '').trim();
      if (!prenom) throw new Error('Indique le prénom du héros.');
      if (!doudou) throw new Error('Indique le nom du doudou.');
      const n = Object.assign({}, h, { id: h.id || nouvelId(), prenom, doudou, age: Number(d.age), type: d.type, genre: pressé(vue, 'genre') || 'garcon', cree_le: h.cree_le || new Date().toISOString() });
      await Coffre.ecrire('heros', n);
      toast(n.prenom + (n.genre === 'fille' ? ' est prête' : ' est prêt') + ' pour l’aventure !');
      aller('#/accueil');
    });
    const s = $('#suppr');
    if (s) s.addEventListener('click', async () => {
      if (!confirm('Retirer ' + h.prenom + ' ? Ses histoires restent dans la bibliothèque.')) return;
      await Coffre.effacer('heros', h.id); toast('Héros retiré.'); aller('#/accueil');
    });
  });

  /* ================= Histoire personnalisée ================= */
  ecran('#/histoire', { titre: 'Histoire personnalisée', onglet: 'Histoire', icone: 'etoile' }, async vue => {
    await chargerCatalogue();
    const [heros, r] = await Promise.all([listeHeros(), reglages()]);
    if (!heros.length) { aller('#/heros/nouveau'); return; }
    const duree = !appli.aPalier('premium') && r.duree > 5 ? 5 : r.duree;
    vue.innerHTML = `<h1>Histoire personnalisée</h1><p class="sous-titre">Choisis le héros, le thème et la durée : on s’occupe du reste.</p>
      <h2>Le héros</h2>${choixHeros(heros, heros[0].id)}
      <h2>Le thème</h2><div class="tuiles" id="themes">${catalogue.themes.map((t, i) => `<button type="button" class="tuile" data-theme="${esc(t.id)}" aria-pressed="${i === 0}">
        <span aria-hidden="true">${esc(t.emoji)}</span>${esc(t.libelle)}</button>`).join('')}</div>
      <h2>Comment s’est passée sa journée ? <span class="doux">(facultatif)</span></h2>
      <div class="humeurs" id="emotions">${catalogue.emotions.map(e => `<button type="button" data-emotion="${esc(e.id)}" aria-pressed="false">${esc(e.emoji)} ${esc(e.libelle)}</button>`).join('')}</div>
      <h2>La durée</h2>${choixDuree(duree)}
      ${quotaTexte(catalogue.quota)}
      <div class="actions actions-pleines"><button class="btn btn-large" type="button" id="go">✨ Écrire l’histoire</button></div>`;
    groupe(vue.querySelector('.humeurs'), 'heros'); groupe($('#themes'), 'theme');
    $('#emotions').addEventListener('click', ev => { const b = ev.target.closest('[data-emotion]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true';
      $$('#emotions [data-emotion]').forEach(x => x.setAttribute('aria-pressed', String(x === b && on))); });
    groupe(vue.querySelector('.segments'), 'duree', d => Number(d) <= 5 || appli.exiger('premium'));
    $('#go').addEventListener('click', async ev => {
      const h = heros.find(x => x.id === pressé(vue, 'heros')) || heros[0];
      ev.currentTarget.disabled = true;
      try { await ecrireHistoire(vue, { sorte: 'personnalisee', theme: pressé(vue, 'theme'), emotion: pressé(vue, 'emotion'), duree_min: Number(pressé(vue, 'duree')) }, h); }
      finally { const b = $('#go'); if (b) b.disabled = false; }
    });
  });

  /* ================= Petits soucis du jour ================= */
  ecran('#/soucis', { titre: 'Petits soucis du jour', onglet: 'Soucis', icone: 'coeur' }, async vue => {
    await chargerCatalogue();
    const [heros, r] = await Promise.all([listeHeros(), reglages()]);
    if (!heros.length) { aller('#/heros/nouveau'); return; }
    const premium = appli.aPalier('premium');
    vue.innerHTML = `<h1>Petits soucis du jour</h1><p class="sous-titre">Une histoire pour apprivoiser ce qui tracasse ton enfant ce soir.</p>
      <h2>Pour qui ?</h2>${choixHeros(heros, heros[0].id)}
      <h2>Son émotion du jour</h2>
      <div class="humeurs" id="emotions">${catalogue.emotions.map(e => `<button type="button" data-emotion="${esc(e.id)}" aria-pressed="false">${esc(e.emoji)} ${esc(e.libelle)}</button>`).join('')}</div>
      <h2>Le petit souci</h2>
      <div class="tuiles" id="soucis">${catalogue.soucis.map((s, i) => `<button type="button" class="tuile" data-souci="${esc(s.id)}" aria-pressed="${i === 0}"><span aria-hidden="true">${esc(s.emoji)}</span>${esc(s.libelle)}</button>`).join('')}
        <button type="button" class="tuile" data-souci="autre" aria-pressed="false"><span aria-hidden="true">✏️</span>Autre souci${premium ? '' : ' <span class="pastille pastille-offre">Premium</span>'}</button></div>
      <label class="champ" id="libre" hidden><span>Avec tes mots (sans prénom)</span><textarea id="souci_libre" maxlength="120" rows="2" placeholder="Il a perdu son match de foot et se sent nul"></textarea></label>
      <h2>La durée</h2>${choixDuree(!premium && r.duree > 5 ? 5 : r.duree)}
      ${quotaTexte(catalogue.quota)}
      <div class="actions actions-pleines"><button class="btn btn-large" type="button" id="go">🌙 Écrire l’histoire</button></div>`;
    groupe(vue.querySelector('.humeurs'), 'heros');
    $('#emotions').addEventListener('click', ev => { const b = ev.target.closest('[data-emotion]'); if (!b) return; const on = b.getAttribute('aria-pressed') !== 'true';
      $$('#emotions [data-emotion]').forEach(x => x.setAttribute('aria-pressed', String(x === b && on))); });
    groupe($('#soucis'), 'souci', s => { if (s === 'autre' && !appli.exiger('premium')) return false; $('#libre').hidden = s !== 'autre'; if (s === 'autre') $('#souci_libre').focus(); });
    groupe(vue.querySelector('.segments'), 'duree', d => Number(d) <= 5 || appli.exiger('premium'));
    $('#go').addEventListener('click', async ev => {
      const h = heros.find(x => x.id === pressé(vue, 'heros')) || heros[0];
      const souci = pressé(vue, 'souci');
      let libre = souci === 'autre' ? $('#souci_libre').value.trim() : '';
      if (souci === 'autre' && libre.length < 3) { toast('Décris le souci en quelques mots.', true); return; }
      // Le prénom ne part jamais : on le remplace s'il a été écrit dans le souci.
      [h.prenom, h.doudou].forEach(n => { if (n) libre = libre.split(n).join(n === h.prenom ? 'l’enfant' : 'son doudou'); });
      ev.currentTarget.disabled = true;
      try { await ecrireHistoire(vue, { sorte: 'souci', souci, souci_libre: libre || undefined, emotion: pressé(vue, 'emotion'), duree_min: Number(pressé(vue, 'duree')) }, h); }
      finally { const b = $('#go'); if (b) b.disabled = false; }
    });
  });

  /* ================= Voix : native (app mobile), sinon Web Speech, sinon mode parent ================= */
  const Voix = (() => {
    const natif = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.TextToSpeech;
    const web = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
    let jeton = 0;
    const voixWeb = () => (web() ? speechSynthesis.getVoices() : []).filter(v => /^fr/i.test(v.lang));
    const attendreVoix = () => new Promise(ok => { if (!web() || speechSynthesis.getVoices().length) return ok(); speechSynthesis.addEventListener('voiceschanged', () => ok(), { once: true }); setTimeout(ok, 1500); });
    /** Morceaux courts (phrases) : Chrome coupe les énoncés trop longs, et ça permet de reprendre où on en était. */
    const morceaux = paragraphes => paragraphes.flatMap((p, i) => (p.match(/[^.!?…»]+[.!?…»]*\s*/g) || [p]).reduce((acc, ph) => {
      const d = acc[acc.length - 1];
      if (d && (d.texte + ph).length < 180) d.texte += ph; else acc.push({ texte: ph, paragraphe: i });
      return acc; }, []));
    async function dire(texte, r) {
      const N = natif();
      if (N) return N.speak({ text: texte, lang: 'fr-FR', rate: r.vitesse, pitch: r.ton, volume: 1, category: 'playback' });
      return new Promise((ok, ko) => {
        const u = new SpeechSynthesisUtterance(texte);
        u.lang = 'fr-FR'; u.rate = r.vitesse; u.pitch = r.ton;
        const v = voixWeb().find(x => x.voiceURI === r.voix) || voixWeb().find(x => /amélie|audrey|thomas|google français|denise|henri/i.test(x.name)) || voixWeb()[0];
        if (v) u.voice = v;
        u.onend = ok; u.onerror = e => (e.error === 'interrupted' || e.error === 'canceled') ? ok() : ko(new Error(e.error));
        speechSynthesis.speak(u);
      });
    }
    return {
      disponible: () => !!(natif() || web()),
      voix: async () => { await attendreVoix(); return voixWeb(); },
      /** Lit à partir du morceau « depuis » ; avance(i, paragraphe) à chaque morceau ; renvoie true si fini. */
      async lire(paragraphes, depuis, r, avance) {
        // Voix native : gros morceaux (paragraphes entiers, 3 500 caractères au plus) pour que la lecture continue
        // écran verrouillé sans attendre la page entre deux phrases.
        const j = ++jeton, m = natif() ? paragraphes.reduce((acc, p, i) => { const d = acc[acc.length - 1];
          if (d && d.texte.length + p.length < 3500) d.texte += '\n\n' + p; else acc.push({ texte: p, paragraphe: i }); return acc; }, []) : morceaux(paragraphes);
        await attendreVoix();
        for (let i = depuis; i < m.length; i++) {
          if (j !== jeton) return false;
          avance(i, m[i].paragraphe);
          await dire(m[i].texte, r);
        }
        return j === jeton;
      },
      arreter() { jeton++; const N = natif(); if (N) N.stop().catch(() => {}); if (web()) speechSynthesis.cancel(); },
      essai: (r) => dire('Il était une fois, un petit doudou qui aimait les histoires du soir.', r)
    };
  })();

  /* Écran allumé pendant la lecture (Wake Lock), relâché à la fin. */
  let verrou = null;
  const garderAllume = async on => {
    try { if (on && 'wakeLock' in navigator && !verrou) { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); }
      if (!on && verrou) { await verrou.release(); verrou = null; } } catch (e) { /* refusé : sans conséquence */ }
  };
  const quitterLecture = () => { Voix.arreter(); garderAllume(false); document.body.classList.remove('mode-lecture', 'mode-nuit'); const n = $('#nuit'); if (n) n.remove(); };
  window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/lecture/')) quitterLecture(); });

  /* ================= Lecture vocale douce, écran sombre ================= */
  ecran('#/lecture/:id', { titre: 'Lecture', pub: false }, async (vue, { id }) => {
    quitterLecture();
    const h = id === 'derniere' ? (await listeHistoires())[0] : await Coffre.lire('histoires', id);
    if (!h) { vue.innerHTML = '<p class="vide">Cette histoire n’est pas sur ce téléphone.</p><p class="centre"><a class="btn" href="#/bibliotheque">Bibliothèque</a></p>'; return; }
    let r = await reglages();
    const paragraphes = String(h.texte).split(/\n\s*\n/).map(p => p.trim()).filter(Boolean);
    document.body.classList.add('mode-lecture');
    vue.innerHTML = `<div class="lecture">
      <p class="lecture-haut"><a href="#/bibliotheque" class="lien-lecture">← Bibliothèque</a><button type="button" class="btn-lecture" id="favori" aria-pressed="${!!h.favori}">${h.favori ? '♥ Favori' : '♡ Favori'}</button></p>
      <h1>${esc(h.titre)}</h1>
      <p class="lecture-meta">${esc(libelleSource(h))} · ${esc(fr.date(h.ecrite_le || h.cree_le, 'long'))} · ${esc(dureeLecture(h.nb_mots))} min</p>
      <div class="lecture-commandes" id="commandes">
        <button type="button" class="lecture-jouer" id="jouer" aria-label="Lire l’histoire à voix haute"><span aria-hidden="true">▶</span></button>
        <div class="lecture-options">
          <div class="segments segments-lecture" role="group" aria-label="Vitesse de la voix">
            <button type="button" data-vitesse="0.75" aria-pressed="${r.vitesse <= 0.78}">Très douce</button><button type="button" data-vitesse="0.85" aria-pressed="${r.vitesse > 0.78 && r.vitesse < 0.95}">Douce</button><button type="button" data-vitesse="1" aria-pressed="${r.vitesse >= 0.95}">Normale</button></div>
          <div class="actions"><button type="button" class="btn-lecture" id="nuit-btn">🌙 Écran nuit</button><button type="button" class="btn-lecture" id="parent" aria-pressed="false">📖 Je lis moi-même</button></div>
        </div>
      </div>
      ${Voix.disponible() ? '' : '<p class="lecture-meta">La voix de lecture n’est pas disponible sur cet appareil : lis-la toi-même, en mode parent.</p>'}
      <div class="lecture-texte" id="texte">${paragraphes.map((p, i) => `<p data-p="${i}">${esc(p)}</p>`).join('')}</div>
      <p class="lecture-fin">✨ Bonne nuit ✨</p></div>`;
    let position = 0, lecture = false;
    const bouton = $('#jouer');
    const etat = on => { lecture = on; bouton.innerHTML = `<span aria-hidden="true">${on ? '❚❚' : '▶'}</span>`; bouton.setAttribute('aria-label', on ? 'Mettre en pause' : 'Lire l’histoire à voix haute'); };
    let dernierP = -1;
    const surligner = p => { $$('#texte [data-p]').forEach(x => x.classList.toggle('lu', Number(x.dataset.p) === p));
      const el = vue.querySelector(`[data-p="${p}"]`); if (el && p !== dernierP && !document.body.classList.contains('mode-nuit')) el.scrollIntoView({ block: 'center', behavior: 'smooth' }); dernierP = p; };
    async function jouer() {
      if (!Voix.disponible()) { toast('Pas de voix sur cet appareil : passe en mode parent.', true); return; }
      etat(true); garderAllume(true);
      try {
        const fini = await Voix.lire(paragraphes, position, r, (i, p) => { position = i; surligner(p); });
        if (fini) { position = 0; etat(false); surligner(-1); finir(); }
      } catch (e) { etat(false); toast('La voix s’est interrompue. Touche ▶ pour reprendre.', true); }
    }
    function pause() { Voix.arreter(); etat(false); }
    /* Fin de l'histoire : l'écran nuit s'éteint doucement, l'écran peut se mettre en veille. */
    function finir() {
      const n = $('#nuit');
      if (n) n.classList.add('nuit-fin');
      setTimeout(() => garderAllume(false), 20000);
    }
    bouton.addEventListener('click', () => lecture ? pause() : jouer());
    groupe(vue.querySelector('.segments-lecture'), 'vitesse', async v => {
      r = Object.assign(await reglages(), { vitesse: Number(v) }); await enregistrerReglages(r);
      if (lecture) { Voix.arreter(); setTimeout(jouer, 150); }
    });
    $('#favori').addEventListener('click', async ev => {
      h.favori = !h.favori; await Coffre.ecrire('histoires', h);
      ev.currentTarget.setAttribute('aria-pressed', String(h.favori)); ev.currentTarget.textContent = h.favori ? '♥ Favori' : '♡ Favori';
    });
    $('#parent').addEventListener('click', ev => {
      const on = !document.body.classList.contains('mode-parent');
      document.body.classList.toggle('mode-parent', on); ev.currentTarget.setAttribute('aria-pressed', String(on));
      if (on) { pause(); garderAllume(true); } else garderAllume(false);
    });
    /* Écran nuit : tout noir, l'écran reste allumé pour que la voix continue ; deux touchers pour revenir. */
    function nuit() {
      if (!lecture) jouer();
      const n = document.createElement('div');
      n.id = 'nuit'; n.className = 'nuit'; n.setAttribute('role', 'button'); n.tabIndex = 0;
      n.setAttribute('aria-label', 'Écran nuit : touche deux fois pour revenir');
      n.innerHTML = '<span class="nuit-aide">Touche deux fois pour revenir</span>';
      document.body.appendChild(n); document.body.classList.add('mode-nuit');
      let dernier = 0;
      const sortir = () => { n.remove(); document.body.classList.remove('mode-nuit'); };
      n.addEventListener('click', () => { const t = Date.now(); if (t - dernier < 450) sortir(); else { dernier = t; n.classList.add('nuit-indice'); setTimeout(() => n.classList.remove('nuit-indice'), 1800); } });
      n.addEventListener('keydown', ev => { if (ev.key === 'Escape' || ev.key === 'Enter') sortir(); });
      n.focus();
    }
    $('#nuit-btn').addEventListener('click', nuit);
    h.lue_le = new Date().toISOString(); Coffre.ecrire('histoires', h).catch(() => {});
    if (r.ecranNuit && Voix.disponible()) $('#nuit-btn').focus();
  });

  /* ================= Bibliothèque des histoires ================= */
  ecran('#/bibliotheque', { titre: 'Bibliothèque', onglet: 'Bibliothèque', icone: 'liste' }, async vue => {
    const [heros, toutes] = await Promise.all([listeHeros(), listeHistoires()]);
    let filtre = 'toutes', herosId = '', q = '';
    vue.innerHTML = `<h1>Bibliothèque</h1><p class="sous-titre">${esc(toutes.length)} histoire${toutes.length > 1 ? 's' : ''} sur ce téléphone</p>
      <div class="segments" id="filtre"><button type="button" data-filtre="toutes" aria-pressed="true">Toutes</button><button type="button" data-filtre="favoris" aria-pressed="false">♥ Favoris</button></div>
      ${heros.length > 1 ? `<div class="humeurs" id="qui"><button type="button" data-qui="" aria-pressed="true">Tous</button>${heros.map(h => `<button type="button" data-qui="${esc(h.id)}" aria-pressed="false">${esc(EMOJI_DOUDOU[h.type] || '🧸')} ${esc(h.prenom)}</button>`).join('')}</div>` : ''}
      <label class="champ"><span>Rechercher</span><input id="q" type="search" placeholder="Un titre, un mot…"></label>
      <ul class="liste carte" id="liste"></ul>`;
    const dessiner = () => {
      const l = toutes.filter(h => (filtre === 'toutes' || h.favori) && (!herosId || h.heros_id === herosId)
        && (!q || (h.titre + ' ' + h.texte).toLowerCase().includes(q)));
      const nom = id => (heros.find(x => x.id === id) || {}).prenom || '';
      $('#liste').innerHTML = l.length ? l.map(h => `<li class="ligne"><a class="pousse" href="#/lecture/${esc(h.id)}"><strong>${esc(h.favori ? '♥ ' : '')}${esc(h.titre)}</strong><br>
          <span class="doux">${esc(nom(h.heros_id))}${nom(h.heros_id) ? ' · ' : ''}${esc(fr.date(h.cree_le, 'abrege'))} · ${esc(dureeLecture(h.nb_mots))} min</span></a>
          <button type="button" class="btn btn-discret" data-fav="${esc(h.id)}" aria-label="${h.favori ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${h.favori ? '♥' : '♡'}</button>
          <button type="button" class="btn btn-discret" data-suppr="${esc(h.id)}" aria-label="Supprimer">🗑</button></li>`).join('')
        : `<li class="vide">${toutes.length ? 'Aucune histoire ne correspond.' : 'Pas encore d’histoire. La première t’attend !'}</li>`;
    };
    groupe($('#filtre'), 'filtre', v => { filtre = v; setTimeout(dessiner); });
    if ($('#qui')) groupe($('#qui'), 'qui', v => { herosId = v; setTimeout(dessiner); });
    $('#q').addEventListener('input', ev => { q = ev.target.value.trim().toLowerCase(); dessiner(); });
    $('#liste').addEventListener('click', async ev => {
      const f = ev.target.closest('[data-fav]'), s = ev.target.closest('[data-suppr]');
      if (f) { const h = toutes.find(x => x.id === f.dataset.fav); h.favori = !h.favori; await Coffre.ecrire('histoires', h); dessiner(); }
      if (s) { const h = toutes.find(x => x.id === s.dataset.suppr); if (!confirm('Supprimer « ' + h.titre + ' » ?')) return;
        await Coffre.effacer('histoires', h.id); toutes.splice(toutes.indexOf(h), 1); dessiner(); toast('Histoire supprimée.'); }
    });
    dessiner();
  });

  /* ================= Réglages ================= */
  ecran('#/reglages', { titre: 'Réglages' }, async vue => {
    const [r, heros, voix] = await Promise.all([reglages(), listeHeros(), Voix.voix()]);
    const premium = appli.aPalier('premium');
    vue.innerHTML = `<p><a href="#/accueil">← Accueil</a></p><h1>Réglages</h1>
      <div class="carte"><h2>Héros</h2><ul class="liste">${heros.map(h => `<li><a class="ligne" href="#/heros/${esc(h.id)}"><span class="pousse">${esc(EMOJI_DOUDOU[h.type] || '🧸')} ${esc(h.prenom)} · ${esc(h.age)} ans</span><span class="doux">${esc(h.doudou)}</span></a></li>`).join('') || '<li class="vide sans-image">Aucun héros.</li>'}</ul>
        <div class="actions"><a class="btn btn-secondaire" href="#/heros/nouveau">Ajouter un héros</a></div></div>
      <form class="carte" id="f"><h2>Voix de lecture</h2>
        ${voix.length ? `<label class="champ"><span>Voix</span><select name="voix"><option value="">Automatique</option>${voix.map(v => `<option value="${esc(v.voiceURI)}"${v.voiceURI === r.voix ? ' selected' : ''}>${esc(v.name)}</option>`).join('')}</select></label>` : `<p class="doux">${Voix.disponible() ? 'La voix française de l’appareil sera utilisée.' : 'Cet appareil n’a pas de voix de lecture : le mode parent reste disponible.'}</p>`}
        <label class="champ"><span>Vitesse : <output id="v-val">${esc(Math.round(r.vitesse * 100))} %</output></span><input type="range" name="vitesse" min="0.6" max="1.1" step="0.05" value="${esc(r.vitesse)}"></label>
        <label class="champ"><span>Ton de la voix</span><input type="range" name="ton" min="0.7" max="1.3" step="0.05" value="${esc(r.ton)}"></label>
        <label class="champ"><span>Durée proposée</span><select name="duree">${[3, 5, 10, 15].map(d => `<option value="${d}"${d === Number(r.duree) ? ' selected' : ''}${d > 5 && !premium ? ' disabled' : ''}>${d} minutes${d > 5 && !premium ? ' (Premium)' : ''}</option>`).join('')}</select></label>
        <label class="ligne"><input type="checkbox" name="ecranNuit"${r.ecranNuit ? ' checked' : ''}> <span>Proposer l’écran nuit dès l’ouverture d’une histoire</span></label>
        <div class="actions"><button class="btn" type="submit">Enregistrer</button><button class="btn btn-secondaire" type="button" id="essai">▶ Essayer la voix</button></div></form>
      <div class="carte"><h2>Sauvegarde de la bibliothèque</h2><p class="doux">Tes histoires sont sur ce téléphone uniquement. Avant de changer de téléphone, enregistre-les dans un fichier, puis importe-le sur le nouveau.</p>
        <div class="actions"><button class="btn btn-secondaire" type="button" id="exporter">Enregistrer dans un fichier</button>
        <label class="btn btn-secondaire">Importer un fichier<input type="file" id="importer" accept="application/json,.json" class="masque"></label></div>
        <div class="actions"><button class="btn btn-discret" type="button" id="vider">Effacer les données de ce téléphone</button></div></div>
      <div class="carte"><h2>Mon compte</h2><p class="doux">Offre, abonnement, mot de passe, suppression du compte.</p><div class="actions"><a class="btn btn-secondaire" href="#/compte">Mon compte</a></div></div>`;
    const f = $('#f');
    f.elements.vitesse.addEventListener('input', () => { $('#v-val').textContent = Math.round(f.elements.vitesse.value * 100) + ' %'; });
    const lu = () => ({ voix: f.elements.voix ? f.elements.voix.value : '', vitesse: Number(f.elements.vitesse.value), ton: Number(f.elements.ton.value), duree: Number(f.elements.duree.value), ecranNuit: f.elements.ecranNuit.checked });
    formulaire(f, async () => { await enregistrerReglages(Object.assign(r, lu())); toast('Réglages enregistrés.'); });
    $('#essai').addEventListener('click', () => { Voix.arreter(); Voix.essai(Object.assign({}, r, lu())).catch(() => toast('La voix n’est pas disponible.', true)); });
    $('#exporter').addEventListener('click', async () => {
      const contenu = JSON.stringify({ app: 'doudouzzz', version: 1, le: new Date().toISOString(), heros: await listeHeros(), histoires: await listeHistoires(), reglages: await reglages() }, null, 1);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }));
      a.download = `doudouzzz-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    });
    $('#importer').addEventListener('change', async ev => {
      const fichier = ev.target.files[0]; if (!fichier) return;
      try {
        const d = JSON.parse(await fichier.text());
        if (d.app !== 'doudouzzz' || !Array.isArray(d.histoires)) throw new Error('Ce fichier ne vient pas de Doudouzzz.');
        const texte = v => typeof v === 'string' ? v.slice(0, 20000) : '';
        for (const h of (d.heros || []).slice(0, 20)) if (h && h.id) await Coffre.ecrire('heros', { id: texte(h.id), prenom: texte(h.prenom).slice(0, 30), doudou: texte(h.doudou).slice(0, 30), genre: h.genre === 'fille' ? 'fille' : 'garcon', age: Number(h.age) || 5, type: EMOJI_DOUDOU[h.type] ? h.type : 'autre', cree_le: texte(h.cree_le) });
        for (const h of d.histoires.slice(0, 2000)) if (h && h.id) await Coffre.ecrire('histoires', Object.assign({}, h, { id: texte(h.id), titre: texte(h.titre).slice(0, 160), texte: texte(h.texte) }));
        toast(`${d.histoires.length} histoire${d.histoires.length > 1 ? 's' : ''} importée${d.histoires.length > 1 ? 's' : ''}.`); aller('#/bibliotheque');
      } catch (e) { toast(e.message.startsWith('Ce fichier') ? e.message : 'Fichier illisible.', true); }
    });
    $('#vider').addEventListener('click', async () => {
      if (!confirm('Effacer les héros, toutes les histoires et les réglages de ce téléphone ? C’est définitif.')) return;
      await Promise.all(['heros', 'histoires', 'reglages'].map(m => Coffre.vider(m))); toast('Données du téléphone effacées.'); aller('#/accueil');
    });
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);   // onglet vers l'écran du socle
})();
