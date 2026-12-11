/* app-ecrans.js — écrans de Réplique. Kit « App complète » : KIT.md § 8. Ambiance Bien-être (UNIVERS.md), tutoiement.
   ⚠ PROTOTYPE : l'IA n'est pas branchée, chaque écran le dit (bandeau « Prototype ») et chaque réponse simulée le porte.
   Micro : extension Capacitor @capacitor-community/speech-recognition (app mobile), sinon saisie au clavier.
   Voix : extension @capacitor-community/text-to-speech si présente, sinon speechSynthesis. Aucun son n'est envoyé ni gardé.
   Règles : toute donnée venue de la base passe par esc() ; dates par fr.* ; formulaires par appli.formulaire. */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  /* ---------- Pictogrammes (une seule famille : traits fins et arrondis, currentColor) ---------- */
  const TRACES = {
    hotel: '<path d="M3 18V7M3 13h18v5M21 13a3 3 0 0 0-3-3h-7v3"/><circle cx="7" cy="10.5" r="1.5"/>',
    repas: '<path d="M7 3v8a2 2 0 0 0 2 2v8M11 3v8M7 7h4M17 3c-1.7 1.3-2.5 3.6-2.5 6.5H17V21"/>',
    travail: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M3 12h18"/>',
    avion: '<path d="M10.5 14 4 12l1-2 7 .5L16 4.5a1.6 1.6 0 0 1 2.3 2.3L13.5 11l.5 7-2 1-2-6.5"/>',
    carte: '<path d="M12 21s-6-5.5-6-10a6 6 0 0 1 12 0c0 4.5-6 10-6 10z"/><circle cx="12" cy="11" r="2"/>',
    libre: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
    micro: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    voix: '<path d="M4 10v4h4l5 4V6L8 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
    envoyer: '<path d="M4 12 20 4l-6 16-3-7-7-1z"/>'
  };
  const picto = (nom, taille = 24) => `<svg width="${taille}" height="${taille}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRACES[nom] || TRACES.libre}</svg>`;

  /* ---------- Mention « Prototype » (demandée : visible partout) ---------- */
  const prototype = () => `<p class="carte carte-teinte" role="note"><span class="pastille pastille-alerte">Prototype</span>
    <strong> Version non fonctionnelle.</strong> L’IA n’est pas encore branchée : les réponses, les corrections et le vocabulaire sont <strong>simulés</strong>.</p>`;
  const simule = () => '<span class="pastille pastille-alerte">Simulé</span>';

  const HUMEURS = [['serein', 'Serein'], ['timide', 'Un peu timide'], ['presse', 'Pressé']];
  const NIVEAUX = [['A1', 'Débutant', 'Phrases très simples, l’IA parle lentement.'], ['A2', 'Élémentaire', 'Situations du quotidien, mots courants.'],
    ['B1', 'Intermédiaire', 'Tu te débrouilles et veux être plus à l’aise.'], ['B2', 'Avancé', 'Tu discutes facilement, place aux nuances.'], ['C1', 'Autonome', 'Expressions idiomatiques, rythme naturel.']];
  const CATEGORIES = { grammaire: 'Grammaire', vocabulaire: 'Vocabulaire', tournure: 'Tournure', naturel: 'Plus naturel' };
  const prenom = () => { const u = appli.utilisateur || {}; return String(u.nom || '').trim().split(/\s+/)[0] || ''; };

  /* ---------- Voix et micro ---------- */
  const plugins = () => (window.Capacitor && window.Capacitor.Plugins) || {};
  const micro = () => plugins().SpeechRecognition || null;
  let profilCache = null;
  async function profil() { if (!profilCache) profilCache = (await api('GET', '/api/profil')).profil; return profilCache; }
  async function lire(texte) {
    const vitesse = ((await profil().catch(() => null)) || { vitesse_voix: 90 }).vitesse_voix / 100;
    const tts = plugins().TextToSpeech;
    try {
      if (tts) { await tts.stop().catch(() => {}); await tts.speak({ text: texte, lang: 'en-US', rate: vitesse }); return; }
      if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texte); u.lang = 'en-US'; u.rate = vitesse; speechSynthesis.speak(u);
      }
    } catch (e) { toast('Lecture à voix haute impossible sur cet appareil.', true); }
  }
  async function ecouter() {
    const sr = micro();
    if (!sr) throw new Error('Le micro est disponible dans l’app mobile. Ici, écris ta réplique.');
    const ok = await sr.available().catch(() => ({ available: false }));
    if (!ok.available) throw new Error('La reconnaissance vocale n’est pas disponible sur ce téléphone. Écris ta réplique.');
    const perm = await sr.requestPermissions().catch(() => ({}));
    if (perm.speechRecognition && perm.speechRecognition !== 'granted') throw new Error('Autorise le micro dans les réglages du téléphone, ou écris ta réplique.');
    const r = await sr.start({ language: 'en-US', maxResults: 1, partialResults: false, popup: false });
    return ((r && r.matches) || [])[0] || '';
  }

  /* ========================================================================== Parler (accueil) */
  ecran('#/parler', { titre: 'Parler', onglet: 'Parler', icone: 'message' }, async vue => {
    const [{ situations, libreAutorisee }, u, p] = await Promise.all([api('GET', '/api/situations'), api('GET', '/api/usage'), profil()]);
    let humeur = localStorage.getItem('replique-humeur') || 'serein';
    const restant = u.usage.restant;
    const pct = u.usage.limite ? Math.round(100 * u.usage.echanges / u.usage.limite) : 0;
    vue.innerHTML = `<h1>Bonjour${prenom() ? ' ' + esc(prenom()) : ''}</h1>
      ${prototype()}
      <h2>Comment tu te sens pour parler aujourd’hui ?</h2>
      <div class="humeurs" id="humeurs">${HUMEURS.map(([id, lib]) => `<button type="button" data-humeur="${esc(id)}" aria-pressed="${id === humeur}">${esc(lib)}</button>`).join('')}</div>
      <p class="doux">${esc(u.message)}</p>
      <div class="carte centre">
        <div class="bulle"><button type="button" id="bulle" aria-label="${esc(u.derniere ? 'Reprendre : ' + u.derniere.titre : 'Commencer une conversation')}">${picto('micro', 30)}</button></div>
        <p><strong>${esc(u.derniere ? 'Reprendre : ' + u.derniere.titre : 'Commencer une conversation')}</strong></p>
        ${restant == null ? '<p class="doux">Échanges illimités aujourd’hui.</p>' : `<div class="progres" aria-hidden="true"><i></i></div>
          <p class="doux">${esc(fr.pluriel(restant, 'réplique restante', 'répliques restantes'))} aujourd’hui</p>`}
        <p><a class="pastille" href="#/niveau">Niveau ${esc(p.niveau)} · régler</a></p>
      </div>
      ${u.iaOuverte ? '' : '<p class="carte erreur">Les conversations sont en pause pour le moment.</p>'}
      <h2>Choisis une situation</h2>
      <div id="situations">${situations.map(s => `<button type="button" class="carte carte-cliquable ligne" data-situation="${esc(s.id)}">
          <span class="pastille pastille-2">${picto(s.icone)}</span><span class="pousse"><strong>${esc(s.titre)}</strong><br><span class="doux">${esc(s.description)}</span></span></button>`).join('')}
        <div class="carte">
          <p class="ligne"><span class="pastille pastille-3">${picto('libre')}</span><strong class="pousse">Je décris ma situation</strong>${libreAutorisee ? '' : '<span class="pastille pastille-offre">Premium</span>'}</p>
          ${libreAutorisee ? `<form id="libre" novalidate><label class="champ"><span>Où es-tu, avec qui ?</span><textarea name="situation_libre" rows="3" maxlength="300" required placeholder="Ex. : je rends une voiture de location avec une rayure"></textarea></label>
            <button class="btn" type="submit">Commencer</button></form>` : '<p class="doux">Invente ta propre scène : un rendez-vous chez le médecin, une réclamation, un appel…</p><button type="button" class="btn btn-secondaire" id="voir-premium">Découvrir</button>'}
        </div></div>`;
    const barre = vue.querySelector('.progres > i'); if (barre) barre.style.width = Math.min(100, pct) + '%';   // CSSOM : permis par la CSP
    $$('#humeurs [data-humeur]').forEach(b => b.onclick = () => {
      humeur = b.dataset.humeur; localStorage.setItem('replique-humeur', humeur);
      $$('#humeurs [data-humeur]').forEach(x => x.setAttribute('aria-pressed', x === b));
    });
    const commencer = async corps => {
      const { conversation } = await api('POST', '/api/conversations', Object.assign({ humeur }, corps));
      aller('#/conversation/' + encodeURIComponent(conversation.id));
    };
    $$('#situations [data-situation]').forEach(b => b.onclick = () => commencer({ situation_id: b.dataset.situation }).catch(e => toast(e.message, true)));
    $('#bulle').onclick = () => u.derniere ? aller('#/conversation/' + encodeURIComponent(u.derniere.id))
      : situations[0] && commencer({ situation_id: situations[0].id }).catch(e => toast(e.message, true));
    if ($('#libre')) formulaire($('#libre'), d => commencer({ situation_libre: d.situation_libre }));
    if ($('#voir-premium')) $('#voir-premium').onclick = () => appli.exiger('premium');
  });

  /* ========================================================================== Niveau et voix */
  ecran('#/niveau', { titre: 'Niveau et voix' }, async vue => {
    const p = await profil();
    vue.innerHTML = `<p><a href="#/parler">← Parler</a></p><h1>Niveau et voix</h1>
      <form class="carte" id="reglages" novalidate>
        <fieldset class="liste"><legend><h2>Ton niveau d’anglais</h2></legend>
        ${NIVEAUX.map(([id, lib, aide]) => `<label class="ligne"><input type="radio" name="niveau" value="${esc(id)}"${id === p.niveau ? ' checked' : ''}>
          <span class="pousse"><strong>${esc(id)} · ${esc(lib)}</strong><br><span class="doux">${esc(aide)}</span></span></label>`).join('')}</fieldset>
        <label class="champ"><span>Vitesse de la voix : <output id="vitesse-valeur">${esc(p.vitesse_voix)}</output> %</span>
          <input type="range" name="vitesse_voix" min="50" max="150" step="10" value="${esc(p.vitesse_voix)}"></label>
        <label class="ligne"><input type="checkbox" name="lecture_auto"${p.lecture_auto ? ' checked' : ''}><span>Lire chaque réponse à voix haute dès qu’elle arrive</span></label>
        <div class="actions"><button class="btn" type="submit">Enregistrer</button><button class="btn btn-secondaire" type="button" id="essai">${picto('voix', 20)} Écouter</button></div>
      </form>`;
    const f = $('#reglages');
    f.elements.vitesse_voix.oninput = () => { $('#vitesse-valeur').textContent = f.elements.vitesse_voix.value; };
    $('#essai').onclick = async () => { profilCache = Object.assign({}, p, { vitesse_voix: Number(f.elements.vitesse_voix.value) }); await lire('Hello! Nice to meet you. How are you today?'); profilCache = null; };
    formulaire(f, async d => {
      const r = await api('PUT', '/api/profil', { niveau: d.niveau, vitesse_voix: Number(d.vitesse_voix), lecture_auto: f.elements.lecture_auto.checked });
      profilCache = r.profil; toast('C’est enregistré.'); aller('#/parler');
    });
  });

  /* ========================================================================== Conversation */
  function vocabulaireHtml(mots, conversationId) {
    if (!mots || !mots.length) return '';
    return `<p class="ligne doux">Mots utiles : ${mots.map(m => `<button type="button" class="pastille pastille-2" data-mot="${esc(m.mot)}" data-traduction="${esc(m.traduction)}" data-exemple="${esc(m.exemple || '')}" data-conversation="${esc(conversationId)}" aria-label="${esc('Ajouter « ' + m.mot + ' » au carnet')}">+ ${esc(m.mot)} · ${esc(m.traduction)}</button>`).join(' ')}</p>`;
  }
  function correctionsHtml(liste, ouvert) {
    if (!liste.length) return '';
    return `<details class="carte carte-teinte"${ouvert ? ' open' : ''}><summary><strong>${esc(fr.pluriel(liste.length, 'correction'))}</strong>${liste.some(k => k.simulee) ? ' ' + simule() : ''}</summary>
      <ul class="liste">${liste.map(k => `<li><span class="pastille pastille-3">${esc(CATEGORIES[k.categorie] || k.categorie)}</span>
        <p><s class="doux">${esc(k.original)}</s><br><strong>${esc(k.corrige)}</strong></p><p class="doux">${esc(k.explication)}</p></li>`).join('')}</ul></details>`;
  }
  function brancherMots(racine) {
    racine.querySelectorAll('[data-mot]').forEach(b => b.onclick = async () => {
      try {
        await api('POST', '/api/vocabulaire', { mot: b.dataset.mot, traduction: b.dataset.traduction, exemple: b.dataset.exemple || null, conversation_id: b.dataset.conversation });
        b.disabled = true; b.textContent = '✓ ' + b.dataset.mot; toast('Ajouté à ton carnet.');
      } catch (e) { if (e.statut !== 402) toast(e.message, true); }
    });
  }

  ecran('#/conversation/:id', { titre: 'Conversation', pub: false }, async (vue, { id }) => {
    const [d, p] = await Promise.all([api('GET', `/api/conversations/${encodeURIComponent(id)}`), profil()]);
    const c = d.conversation;
    const parEchange = {};
    d.corrections.forEach(k => { (parEchange[k.echange] = parEchange[k.echange] || []).push(k); });
    let n = 0;
    const bulles = c.messages.map((m, i) => {
      if (m.de === 'moi') { n += 1; return `<div class="carte carte-teinte"><p class="doux">Toi</p><p>${esc(m.texte)}</p></div>${correctionsHtml(parEchange[n] || [], i >= c.messages.length - 2)}`; }
      return `<div class="carte"><p class="ligne doux"><span class="pousse">${esc(c.situation_libre ? 'Ton interlocuteur' : c.titre)}</span>${m.simule ? simule() : ''}
          <button type="button" class="btn btn-discret" data-lire="${esc(i)}" aria-label="Réécouter">${picto('voix', 20)}</button></p>
        <p lang="en">${esc(m.texte)}</p>${vocabulaireHtml(m.vocabulaire, c.id)}</div>`;
    }).join('');
    const fini = !!c.termine_le || c.echanges >= c.max;
    const natif = !!micro();
    vue.innerHTML = `<p><a href="#/parler">← Situations</a></p><h1>${esc(c.titre)}</h1>
      ${d.simulation ? prototype() : ''}
      <p class="sous-titre">${esc(c.objectif || c.situation_libre || '')}</p>
      <p class="doux">Niveau ${esc(c.niveau)} · échange ${esc(c.echanges)} sur ${esc(c.max)}${d.usage.restant == null ? '' : ' · ' + esc(fr.pluriel(d.usage.restant, 'réplique restante', 'répliques restantes')) + ' aujourd’hui'}</p>
      <div id="fil">${bulles}</div>
      ${fini ? `<div class="carte centre"><p>Conversation terminée. Bravo !</p><div class="actions"><a class="btn" href="#/conversation/${esc(c.id)}/bilan">Voir mon bilan</a></div></div>`
    : `<form class="carte" id="repondre" novalidate>
          ${natif ? `<div class="bulle"><button type="button" id="micro" aria-label="Parler au micro">${picto('micro', 30)}</button></div><p class="doux" id="etat-micro">Touche le micro et parle en anglais.</p>` : ''}
          <label class="champ"><span>${natif ? 'Ou écris ta réplique' : 'Ta réplique, en anglais'}</span><textarea name="texte" rows="2" maxlength="500" required lang="en" autocapitalize="sentences"></textarea></label>
          <div class="actions"><button class="btn" type="submit">${picto('envoyer', 20)} Envoyer</button><button class="btn btn-secondaire" type="button" id="terminer">Terminer</button></div>
        </form>`}`;
    const fil = $('#fil');
    vue.querySelectorAll('[data-lire]').forEach(b => b.onclick = () => lire(c.messages[Number(b.dataset.lire)].texte));
    brancherMots(fil);
    const dernier = fil.lastElementChild; if (dernier && dernier.scrollIntoView) dernier.scrollIntoView({ block: 'end' });
    if (fini) return;
    const f = $('#repondre');
    formulaire(f, async donnees => {
      const r = await api('POST', `/api/conversations/${encodeURIComponent(c.id)}/messages`, { texte: donnees.texte });
      if (p.lecture_auto) lire(r.reponse);
      if (r.termine) toast('Dernier échange : regarde ton bilan.');
      aller(location.hash);
    });
    if (natif) $('#micro').onclick = async () => {
      const etat = $('#etat-micro');
      etat.textContent = 'Je t’écoute…';
      try { const t = await ecouter(); f.elements.texte.value = t; etat.textContent = t ? 'Vérifie, puis envoie.' : 'Je n’ai rien entendu, réessaie.'; }
      catch (e) { etat.textContent = e.message; }
    };
    $('#terminer').onclick = async () => {
      try { await api('POST', `/api/conversations/${encodeURIComponent(c.id)}/terminer`); aller(`#/conversation/${encodeURIComponent(c.id)}/bilan`); }
      catch (e) { toast(e.message, true); }
    };
  });

  /* ========================================================================== Bilan */
  ecran('#/conversation/:id/bilan', { titre: 'Bilan' }, async (vue, { id }) => {
    const d = await api('GET', `/api/conversations/${encodeURIComponent(id)}`);
    const c = d.conversation;
    const mots = c.messages.filter(m => m.de === 'ia' && m.vocabulaire).flatMap(m => m.vocabulaire);
    const vus = new Set();
    const uniques = mots.filter(m => !vus.has(m.mot.toLowerCase()) && vus.add(m.mot.toLowerCase()));
    vue.innerHTML = `<p><a href="#/parler">← Situations</a></p><h1>Ton bilan</h1>
      ${d.simulation ? prototype() : ''}
      <div class="chiffres"><div class="carte"><p class="doux">Répliques</p><p class="chiffre">${esc(c.echanges)}</p></div>
        <div class="carte"><p class="doux">Corrections</p><p class="chiffre">${esc(d.corrections.length)}</p></div></div>
      <h2>${esc(c.titre)}</h2>
      ${d.corrections.length ? correctionsHtml(d.corrections, true) : '<p class="vide">Pas encore de correction : lance-toi, une phrase suffit.</p>'}
      ${uniques.length ? `<h2>Mots à garder</h2><div class="carte" id="mots">${vocabulaireHtml(uniques, c.id)}</div>` : ''}
      <div class="actions"><a class="btn" href="#/parler">Nouvelle conversation</a><a class="btn btn-secondaire" href="#/vocabulaire">Mon vocabulaire</a></div>`;
    if ($('#mots')) brancherMots($('#mots'));
  });

  /* ========================================================================== Corrections */
  ecran('#/corrections', { titre: 'Corrections', onglet: 'Corrections', icone: 'document' }, async vue => {
    let filtre = '';
    vue.innerHTML = `<h1>Mes corrections</h1>${prototype()}
      <div class="segments" role="group" aria-label="Catégorie" id="filtres"><button type="button" data-cat="" aria-pressed="true">Toutes</button>
        ${Object.entries(CATEGORIES).map(([id, lib]) => `<button type="button" data-cat="${esc(id)}" aria-pressed="false">${esc(lib)}</button>`).join('')}</div>
      <div id="liste"></div>`;
    const charger = async () => {
      const { corrections } = await api('GET', '/api/corrections' + (filtre ? '?categorie=' + encodeURIComponent(filtre) : ''));
      const groupes = [];
      corrections.forEach(k => { let g = groupes.find(x => x.id === k.conversation_id); if (!g) groupes.push(g = { id: k.conversation_id, titre: k.titre, le: k.cree_le, liste: [] }); g.liste.push(k); });
      $('#liste').innerHTML = groupes.length ? groupes.map(g => `<a class="carte" href="#/conversation/${esc(g.id)}/bilan"><p class="ligne"><strong class="pousse">${esc(g.titre)}</strong><span class="doux">${esc(fr.relatif(g.le))}</span></p>
          <ul class="liste">${g.liste.slice(0, 6).map(k => `<li><span class="pastille pastille-3">${esc(CATEGORIES[k.categorie])}</span>${k.simulee ? ' ' + simule() : ''}
            <p><s class="doux">${esc(k.original)}</s><br><strong>${esc(k.corrige)}</strong></p><p class="doux">${esc(k.explication)}</p></li>`).join('')}</ul>
          ${g.liste.length > 6 ? `<p class="doux">+ ${esc(fr.pluriel(g.liste.length - 6, 'autre'))}</p>` : ''}</a>`).join('')
        : '<p class="vide">Tes corrections apparaîtront ici après ta première conversation.</p>';
      if (!appli.aPalier('premium')) $('#liste').insertAdjacentHTML('beforeend', '<p class="doux">Offre Gratuite : les 7 derniers jours. <a href="#/abonnement">Tout l’historique avec Premium</a></p>');
    };
    $$('#filtres [data-cat]').forEach(b => b.onclick = () => {
      filtre = b.dataset.cat; $$('#filtres [data-cat]').forEach(x => x.setAttribute('aria-pressed', x === b)); charger().catch(e => toast(e.message, true));
    });
    await charger();
  });

  /* ========================================================================== Mon vocabulaire */
  ecran('#/vocabulaire', { titre: 'Mon vocabulaire', onglet: 'Vocabulaire', icone: 'etoile' }, async vue => {
    let appris = '0';
    vue.innerHTML = `<h1>Mon vocabulaire</h1>
      <div class="segments" role="group" aria-label="Filtre" id="filtres"><button type="button" data-appris="0" aria-pressed="true">À revoir</button>
        <button type="button" data-appris="1" aria-pressed="false">Appris</button><button type="button" data-appris="" aria-pressed="false">Tous</button></div>
      <label class="champ"><span>Rechercher</span><input id="q" type="search" placeholder="Mot ou traduction"></label>
      <ul class="liste carte" id="liste"></ul>
      <form class="carte" id="ajout" novalidate><h2>Ajouter un mot</h2>
        <label class="champ"><span>Mot ou expression (anglais)</span><input name="mot" required maxlength="80" lang="en" autocapitalize="off"></label>
        <label class="champ"><span>Traduction</span><input name="traduction" required maxlength="160"></label>
        <label class="champ"><span>Exemple (facultatif)</span><input name="exemple" maxlength="300" lang="en"></label>
        <button class="btn" type="submit">Ajouter</button></form>`;
    const charger = async () => {
      const q = $('#q').value.trim();
      const { mots } = await api('GET', `/api/vocabulaire?appris=${encodeURIComponent(appris)}&q=${encodeURIComponent(q)}`);
      $('#liste').innerHTML = mots.length ? mots.map(m => `<li><p class="ligne"><button type="button" class="btn btn-discret" data-ecouter="${esc(m.mot)}" aria-label="${esc('Écouter « ' + m.mot + ' »')}">${picto('voix', 20)}</button>
          <span class="pousse"><strong lang="en">${esc(m.mot)}</strong> · ${esc(m.traduction)}</span></p>
          ${m.exemple ? `<p class="doux" lang="en">${esc(m.exemple)}</p>` : ''}
          <p class="ligne"><label class="ligne pousse doux"><input type="checkbox" data-appris="${esc(m.id)}"${m.appris ? ' checked' : ''}> Appris</label>
          <button type="button" class="btn btn-discret" data-retirer="${esc(m.id)}" aria-label="${esc('Retirer « ' + m.mot + ' »')}">Retirer</button></p></li>`).join('')
        : `<li class="vide">${q ? 'Aucun mot trouvé.' : appris === '1' ? 'Coche « Appris » quand un mot est acquis.' : 'Pendant une conversation, touche un mot utile pour le garder ici.'}</li>`;
      $$('#liste [data-ecouter]').forEach(b => b.onclick = () => lire(b.dataset.ecouter));
      $$('#liste [data-appris]').forEach(b => b.onchange = () => api('PATCH', `/api/vocabulaire/${encodeURIComponent(b.dataset.appris)}`, { appris: b.checked }).then(charger).catch(e => toast(e.message, true)));
      $$('#liste [data-retirer]').forEach(b => b.onclick = () => api('DELETE', `/api/vocabulaire/${encodeURIComponent(b.dataset.retirer)}`).then(() => { toast('Mot retiré.'); return charger(); }).catch(e => toast(e.message, true)));
    };
    $$('#filtres [data-appris]').forEach(b => b.onclick = () => {
      appris = b.dataset.appris; $$('#filtres [data-appris]').forEach(x => x.setAttribute('aria-pressed', x === b)); charger().catch(e => toast(e.message, true));
    });
    let attente;
    $('#q').addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(() => charger().catch(e => toast(e.message, true)), 250); });
    formulaire($('#ajout'), async (d, form) => { await api('POST', '/api/vocabulaire', { mot: d.mot, traduction: d.traduction, exemple: d.exemple || null }); form.reset(); toast('Ajouté à ton carnet.'); await charger(); });
    await charger();
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);   // onglet vers l'écran du socle
})();
