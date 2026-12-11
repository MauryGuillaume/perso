/* app-ecrans.js — écrans d'Urbanio (kit « App complète » 1.6.1, KIT.md § 8 ; ambiance Famille et souvenirs, UNIVERS.md).
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; dates et nombres par fr.* (affichage.js) ;
   formulaires par appli.formulaire ; aucun style ni script en ligne (CSP) ; couleurs de la carte par classes (app.css).
   Carte : Leaflet 1.9.4 (public/vendor/leaflet), tuiles données par GET /api/carte (Plan IGN par défaut).
   Jeu : écrans publics (#/jouer, #/jeu, #/jeu/fin) pour les équipes sans compte ; le jeton d'équipe reste dans le
   téléphone (localStorage) et part dans le corps des requêtes POST /api/jeu/*, jamais dans l'adresse. */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];
  const enc = encodeURIComponent;

  /* ------------------------------------------------------------------ outils */
  const CLE_EQUIPE = 'urbanio_equipe';
  const STATUTS = { brouillon: 'Brouillon', pret: 'Prêt à jouer', public: 'Public', retire: 'Retiré' };
  const STATUTS_PARTIE = { attente: 'En attente du départ', en_cours: 'En cours', terminee: 'Terminée' };
  const MOTIFS = { dangereux: 'Lieu dangereux', inapproprie: 'Contenu inapproprié', prive: 'Lieu privé ou adresse personnelle', droits: 'Atteinte aux droits d’autrui', autre: 'Autre' };
  const AFFICHAGES = { point: 'Point exact sur la carte', zone: 'Zone approximative (150 m)', cache: 'Caché : seulement la distance' };
  const nb = n => fr.nombre(Number(n) || 0, 0);
  const metres = m => (Number(m) || 0) >= 1000 ? fr.nombre(m / 1000, 1) + ' km' : nb(m) + ' m';
  const pts = n => fr.pluriel(Number(n) || 0, 'point');
  const icone = p => p.mode === 'anniversaire' ? '🎂' : p.statut === 'public' ? '🌍' : '🗺️';
  const lienJeu = code => location.origin + '/#/jouer/' + code;
  const minuteurs = new Set();
  const nettoyeurs = new Set();
  const repeter = (fn, s) => { if (!(s > 0)) return null; const t = setInterval(fn, s * 1000); minuteurs.add(t); return t; };
  const nettoyer = () => { minuteurs.forEach(clearInterval); minuteurs.clear(); nettoyeurs.forEach(f => { try { f(); } catch (e) { /* déjà fermé */ } }); nettoyeurs.clear(); };
  window.addEventListener('hashchange', nettoyer);
  /** Affiche de nouveau l'écran courant (après un changement). */
  const recharger = () => { nettoyer(); aller(location.hash); };
  /** Erreur affichée en toast ; une limite d'offre (402) ouvre déjà l'invitation du socle. */
  const essayer = fn => async (...a) => { try { return await fn(...a); } catch (e) { if (e.statut !== 402) toast(e.message, true); return null; } };
  const barre = (el, part) => { const i = el && el.querySelector('i'); if (i) i.style.width = Math.max(0, Math.min(100, Math.round(part * 100))) + '%'; };

  /* Feuille du bas (même aspect que l'invitation du socle) ; quandFerme est appelé à la fermeture. */
  function feuille(titre, contenu, apres, quandFerme) {
    const fond = document.createElement('div');
    fond.className = 'feuille-fond';
    fond.innerHTML = `<div class="feuille" role="dialog" aria-modal="true" aria-labelledby="feuille-titre"><h2 id="feuille-titre">${esc(titre)}</h2>${contenu}
      <div class="actions"><button type="button" class="btn btn-discret" data-fermer>Fermer</button></div></div>`;
    let ouverte = true;
    const fermer = () => { if (!ouverte) return; ouverte = false; fond.remove(); document.removeEventListener('keydown', echap); if (quandFerme) quandFerme(); };
    const echap = e => { if (e.key === 'Escape') fermer(); };
    fond.addEventListener('click', e => { if (e.target === fond || e.target.closest('[data-fermer]')) fermer(); });
    document.addEventListener('keydown', echap);
    window.addEventListener('hashchange', fermer, { once: true });
    document.body.appendChild(fond);
    const premier = $('input, select, textarea, button:not([data-fermer])', fond); if (premier) premier.focus();
    if (apres) apres($('.feuille', fond), fermer);
    return fermer;
  }
  /** Demande une confirmation : vrai si la personne appuie sur le bouton. */
  const confirmer = (titre, texte, libelle) => new Promise(ok => {
    let oui = false;
    feuille(titre, `<p>${esc(texte)}</p><div class="actions"><button type="button" class="btn" id="oui">${esc(libelle)}</button></div>`,
      (f, fermer) => { $('#oui', f).onclick = () => { oui = true; fermer(); }; }, () => ok(oui));
  });

  async function partager(titre, texte, url) {
    try {
      const P = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Share;
      if (P) { await P.share({ title: titre, text: texte, url }); return; }
      if (navigator.share) { await navigator.share({ title: titre, text: texte, url }); return; }
      await navigator.clipboard.writeText(url ? texte + ' ' + url : texte); toast('Copié : colle-le dans ta conversation.');
    } catch (e) { if (e && e.name !== 'AbortError') feuille('À partager', `<p class="doux">Copie ce texte et envoie-le :</p><p class="lien-partage">${esc(texte)} ${esc(url || '')}</p>`); }
  }

  /* ------------------------------------------------------------------ carte (Leaflet) */
  let reglagesCarte = null;
  const configCarte = async () => reglagesCarte || (reglagesCarte = await api('GET', '/api/carte'));
  const PARIS = [48.8566, 2.3522];
  /** Crée une carte dans el ; la détruit en quittant l'écran. */
  async function nouvelleCarte(el, centre, zoom) {
    const c = await configCarte();
    if (!window.L) { el.innerHTML = '<p class="vide sans-image">Carte indisponible.</p>'; return null; }
    const carte = L.map(el, { zoomControl: true, attributionControl: true, tap: true }).setView(centre || PARIS, zoom || 15);
    carte.attributionControl.setPrefix(false);
    L.tileLayer(c.tuiles, { maxZoom: c.zoomMax || 19, attribution: esc(c.attribution || '') }).addTo(carte);
    nettoyeurs.add(() => carte.remove());
    setTimeout(() => carte.invalidateSize(), 50);
    return carte;
  }
  const marqueur = (lat, lng, texte, classe, deplacable) => L.marker([lat, lng], {
    draggable: !!deplacable, keyboard: true, title: String(texte),
    icon: L.divIcon({ className: 'marqueur ' + (classe || ''), html: `<span>${esc(texte)}</span>`, iconSize: [36, 36], iconAnchor: [18, 18] })
  });
  const cercle = (lat, lng, rayon, classe) => L.circle([lat, lng], { radius: rayon, className: 'zone-carte ' + (classe || ''), weight: 2 });
  /** Position du téléphone (une fois), précision haute. */
  const position = () => new Promise((ok, ko) => {
    if (!navigator.geolocation) { ko(new Error('Ce téléphone ne donne pas sa position.')); return; }
    navigator.geolocation.getCurrentPosition(p => ok(p.coords), e => ko(new Error(e.code === 1 ? 'Autorise la localisation pour Urbanio dans les réglages du navigateur.' : 'Position introuvable : réessaie à découvert.')),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 });
  });

  /* ================================================================== Accueil */
  ecran('#/accueil', { titre: 'Accueil', onglet: 'Accueil', icone: 'accueil' }, async vue => {
    const a = await api('GET', '/api/accueil');
    const u = appli.utilisateur || {};
    const prenom = String(u.nom || '').split(' ')[0];
    vue.innerHTML = `<h1>${esc(prenom ? `Salut ${prenom} !` : 'Salut !')}</h1>
      <p class="sous-titre">Ta ville, ton terrain d’aventures.</p>
      <nav class="cercles" aria-label="Mes parcours">${a.parcours.map(p => `<a href="#/parcours/${esc(p.id)}"><i aria-hidden="true">${esc(icone(p))}</i>${esc(p.titre.length > 12 ? p.titre.slice(0, 11) + '…' : p.titre)}</a>`).join('')}
        <a class="ajout" href="#/parcours/nouveau"><i aria-hidden="true">＋</i>Ajouter</a></nav>
      ${a.moderation ? `<a class="carte carte-cliquable carte-teinte ligne-flex" href="#/moderation"><span class="pousse"><strong>Modération</strong><br><span class="doux">${esc(fr.pluriel(a.moderation, 'signalement') + ' à traiter')}</span></span><span class="pastille pastille-danger">${esc(nb(a.moderation))}</span></a>` : ''}
      <section class="carte carte-teinte">
        <h2>Rejoindre une partie</h2>
        <form id="rejoindre" class="ligne-code"><label class="champ"><span>Code de la partie (6 caractères)</span><input name="code" required maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" inputmode="text" placeholder="Ex. K7PX3M"></label>
          <button class="btn" type="submit">Jouer</button></form>
      </section>
      ${a.parties.length ? `<h2>Parties en cours</h2>${a.parties.map(x => `<a class="carte carte-cliquable ligne-flex" href="#/parties/${esc(x.id)}"><span class="pousse"><strong>${esc(x.titre)}</strong><br>
        <span class="doux">${esc(STATUTS_PARTIE[x.statut])} · ${esc(fr.pluriel(x.nb_equipes, 'équipe'))}</span></span><span class="pastille">${esc(x.code)}</span></a>`).join('')}` : ''}
      <h2>Souvenirs des parties</h2>
      ${a.photos.length ? `<div class="photos">${a.photos.map(f => `<img src="${esc(f.url)}" alt="${esc(f.equipe + ' — ' + f.etape)}" loading="lazy">`).join('')}</div>`
        : `<div class="carte centre"><span class="illustration" aria-hidden="true"></span><p>Les photos prises par les équipes s’afficheront ici. Crée ton premier parcours en quelques minutes&nbsp;!</p>
          <div class="actions actions-centre"><a class="btn" href="#/parcours/nouveau">Créer un parcours</a><a class="btn btn-secondaire" href="#/explorer">Explorer</a></div></div>`}`;
    formulaire($('#rejoindre', vue), async d => { const c = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 6) throw new Error('Le code a 6 caractères.'); aller('#/jouer/' + c); });
  });

  /* ================================================================== Mes parcours */
  ecran('#/parcours', { titre: 'Mes parcours', onglet: 'Parcours', icone: 'carte' }, async vue => {
    const { parcours } = await api('GET', '/api/parcours');
    vue.innerHTML = `<h1>Mes parcours</h1>
      <div class="actions actions-haut"><a class="btn" href="#/parcours/nouveau">Créer un parcours</a><a class="btn btn-secondaire" href="#/cercles">Mes cercles</a></div>
      <form id="par-code" class="carte ligne-code"><label class="champ"><span>Ouvrir un parcours reçu par code</span><input name="code" required maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Ex. 4FJ8QW"></label><button class="btn btn-secondaire" type="submit">Ouvrir</button></form>
      ${parcours.length ? parcours.map(p => `<a class="carte carte-cliquable ligne-flex" href="#/parcours/${esc(p.id)}"><span class="rond" aria-hidden="true">${esc(icone(p))}</span>
          <span class="pousse"><strong>${esc(p.titre)}</strong><br><span class="doux">${esc(fr.pluriel(p.nb_etapes, 'étape'))}${p.ville ? ' · ' + esc(p.ville) : ''}${p.groupe_nom ? ' · cercle ' + esc(p.groupe_nom) : ''}</span></span>
          <span class="pastille${p.statut === 'public' ? ' pastille-2' : p.statut === 'pret' ? ' pastille-3' : ''}">${esc(STATUTS[p.statut])}</span></a>`).join('')
        : '<p class="vide">Aucun parcours pour l’instant. Place quelques étapes sur la carte de ton quartier : c’est parti en 30 minutes !</p>'}`;
    formulaire($('#par-code', vue), async d => {
      const c = String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      const r = await api('GET', '/api/parcours/code/' + encodeURIComponent(c));
      aller('#/parcours/' + r.parcours.id + '?code=' + c);
    });
  });

  /* ------------------------------------------------------------------ Créer un parcours */
  ecran('#/parcours/nouveau', { titre: 'Créer un parcours' }, async vue => {
    const { cercles } = await api('GET', '/api/cercles');
    const animes = cercles.filter(c => c.role === 'animateur');
    vue.innerHTML = `<h1>Créer un parcours</h1>
      <form id="nouveau" class="carte">
        <fieldset class="champ"><legend>Type de parcours</legend><div class="segments">
          <label class="choix"><input type="radio" name="mode" value="classique" checked><span>Jeu de piste</span></label>
          <label class="choix"><input type="radio" name="mode" value="anniversaire"><span>🎂 Anniversaire</span></label></div></fieldset>
        <label class="champ"><span>Titre</span><input name="titre" required minlength="2" maxlength="80" placeholder="Ex. Le trésor du vieux quartier"></label>
        <div id="anniv" hidden>
          <p class="doux">On place pour toi 6 étapes d’énigmes pour les 6–10 ans autour du point choisi : tu pourras tout déplacer et réécrire.</p>
          <div class="champs-ligne"><label class="champ"><span>Prénom de l’enfant (facultatif)</span><input name="prenom_fete" maxlength="30"></label>
          <label class="champ"><span>Son âge</span><input name="age_fete" type="number" min="3" max="14" inputmode="numeric"></label></div>
        </div>
        <label class="champ"><span>Ville ou quartier</span><input name="ville" maxlength="60" placeholder="Ex. Lyon 7e"></label>
        ${animes.length ? `<label class="champ"><span>Partager avec un cercle</span><select name="groupe_id"><option value="">Juste moi</option>${animes.map(c => `<option value="${esc(c.id)}">${esc(c.nom)}</option>`).join('')}</select></label>` : ''}
        <p class="sous-titre">Point de départ : touche la carte</p>
        <div class="carte-zone carte-zone-petite" id="carte-depart"></div>
        <div class="actions"><button type="button" class="btn btn-discret" id="ici">📍 Me localiser</button></div>
        <input type="hidden" name="latitude"><input type="hidden" name="longitude">
        <div class="actions actions-pleines"><button class="btn btn-large" type="submit">Créer et placer les étapes</button></div>
      </form>`;
    const f = $('#nouveau', vue);
    $$('[name=mode]', f).forEach(r => r.addEventListener('change', () => { $('#anniv', f).hidden = f.elements.mode.value !== 'anniversaire'; }));
    const carte = await nouvelleCarte($('#carte-depart', vue), PARIS, 13);
    let point = null;
    const placer = (lat, lng) => {
      f.elements.latitude.value = lat.toFixed(6); f.elements.longitude.value = lng.toFixed(6);
      if (point) point.setLatLng([lat, lng]); else point = marqueur(lat, lng, '★', 'marqueur-depart').addTo(carte);
    };
    if (carte) carte.on('click', e => placer(e.latlng.lat, e.latlng.lng));
    $('#ici', vue).onclick = essayer(async () => { const p = await position(); placer(p.latitude, p.longitude); carte.setView([p.latitude, p.longitude], 17); });
    formulaire(f, async d => {
      if (d.mode === 'anniversaire' && !d.latitude) throw new Error('Choisis le point de départ sur la carte : les 6 étapes seront placées autour.');
      const r = await api('POST', '/api/parcours', d);
      toast('Parcours créé !'); aller('#/parcours/' + r.parcours.id);
    });
  });

  /* ------------------------------------------------------------------ Parcours : éditeur sur carte ou fiche */
  ecran('#/parcours/:id', { titre: 'Parcours' }, async (vue, { id: brut }) => {
    const [id, qs] = brut.split('?');
    const codeLu = new URLSearchParams(qs || '').get('code') || '';
    const d = await api('GET', '/api/parcours/' + encodeURIComponent(id) + (codeLu ? '?code=' + encodeURIComponent(codeLu) : ''));
    const p = d.parcours, etapes = d.etapes;
    if (!p.editeur) return ficheParcours(vue, d, codeLu);
    const offre = appli.offre();
    const maxEtapes = Number.isInteger((offre.limites || {}).etapes) ? offre.limites.etapes : 40;
    vue.innerHTML = `<h1>${esc(p.titre)}</h1>
      <p class="sous-titre">${esc(icone(p))} ${esc(STATUTS[p.statut])} · ${esc(fr.pluriel(etapes.length, 'étape'))}${p.groupe_nom ? ' · cercle ' + esc(p.groupe_nom) : ''}</p>
      ${p.statut === 'retire' && d.decision ? `<div class="carte"><p class="erreur">Retiré par la modération : ${esc(d.decision.decision)}</p></div>` : ''}
      <div class="carte-zone" id="carte-editeur" role="application" aria-label="Carte du parcours : touche la carte pour ajouter une étape"></div>
      <p class="doux centre aide-carte">Touche la carte pour ajouter une étape, touche un numéro pour la modifier, fais-le glisser pour le déplacer.</p>
      <div class="actions actions-haut"><button class="btn" type="button" id="ajouter-ici">📍 Ajouter une étape ici</button></div>
      <h2>Étapes</h2>
      <ol class="liste carte liste-etapes" id="etapes">${etapes.length ? etapes.map((e, i) => `<li class="ligne-flex"><span class="rond rond-petit" aria-hidden="true">${esc(e.ordre)}</span>
          <button type="button" class="pousse lien-etape" data-etape="${esc(e.id)}"><strong>${esc(e.titre)}</strong><br><span class="doux">${esc(e.validation === 'photo' ? '📷 photo' : '📡 GPS ' + e.rayon_m + ' m')} · ${esc(pts(e.points))}${e.indices.length ? ' · ' + esc(fr.pluriel(e.indices.length, 'indice')) : ''}</span></button>
          <span class="fleches"><button type="button" class="btn btn-discret" data-monter="${esc(i)}" aria-label="Monter l’étape ${esc(e.ordre)}"${i ? '' : ' disabled'}>↑</button><button type="button" class="btn btn-discret" data-descendre="${esc(i)}" aria-label="Descendre l’étape ${esc(e.ordre)}"${i < etapes.length - 1 ? '' : ' disabled'}>↓</button></span></li>`).join('')
        : '<li class="vide sans-image">Aucune étape : touche la carte pour placer la première.</li>'}</ol>
      ${etapes.length >= maxEtapes && maxEtapes < 40 ? `<p class="doux">Offre Gratuit : ${esc(nb(maxEtapes))} étapes au plus. <a href="#/abonnement">Passe à Premium</a> pour en ajouter jusqu’à 40.</p>` : ''}
      <section class="carte carte-teinte">
        <h2>Jouer</h2>
        <fieldset class="champ"><legend>Qui peut le jouer ?</legend><div class="segments" id="statut">
          ${['brouillon', 'pret', 'public'].map(s => `<button type="button" data-statut="${esc(s)}" aria-pressed="${p.statut === s}">${esc(STATUTS[s])}</button>`).join('')}</div></fieldset>
        <p class="doux">${esc(p.statut === 'public' ? 'Tout le monde le trouve dans Explorer et peut le noter.' : p.statut === 'pret' ? 'Celles et ceux qui ont le code peuvent le lancer.' : 'Seuls toi et ton cercle le voient.')}</p>
        ${p.statut !== 'brouillon' ? `<p>Code du parcours : <strong class="code-partage">${esc(p.code_partage)}</strong></p>` : ''}
        <div class="actions">
          <button class="btn btn-large" type="button" id="lancer"${etapes.length ? '' : ' disabled'}>Lancer une partie</button>
          ${p.statut !== 'brouillon' ? '<button class="btn btn-secondaire" type="button" id="partager">Partager le parcours</button>' : ''}
        </div>
      </section>
      <details class="carte"><summary><strong>Réglages du parcours</strong></summary>
        <form id="reglages">
          <label class="champ"><span>Titre</span><input name="titre" required minlength="2" maxlength="80" value="${esc(p.titre)}"></label>
          <label class="champ"><span>Présentation</span><textarea name="description" maxlength="1000" rows="3">${esc(p.description || '')}</textarea></label>
          <div class="champs-ligne"><label class="champ"><span>Ville ou quartier</span><input name="ville" maxlength="60" value="${esc(p.ville || '')}"></label>
          <label class="champ"><span>Durée (minutes)</span><input name="duree_min" type="number" min="10" max="480" value="${esc(p.duree_min || '')}"></label></div>
          ${d.cercles.length ? `<label class="champ"><span>Cercle</span><select name="groupe_id"><option value="">Aucun</option>${d.cercles.map(c => `<option value="${esc(c.id)}"${c.id === p.groupe_id ? ' selected' : ''}>${esc(c.nom)}</option>`).join('')}</select></label>` : ''}
          ${p.mode === 'anniversaire' ? `<div class="champs-ligne"><label class="champ"><span>Prénom de l’enfant</span><input name="prenom_fete" maxlength="30" value="${esc(p.prenom_fete || '')}"></label>
            <label class="champ"><span>Son âge</span><input name="age_fete" type="number" min="3" max="14" value="${esc(p.age_fete || '')}"></label></div>
            <label class="case-ligne"><input type="checkbox" name="fin_diplome" value="1"${p.fin_diplome ? ' checked' : ''}><span>Diplôme d’explorateur à imprimer à l’arrivée</span></label>
            <label class="champ"><span>Lot à réclamer à l’arrivée (facultatif)</span><input name="fin_lot" maxlength="200" value="${esc(p.fin_lot || '')}" placeholder="Ex. Un sac de bonbons chez les parents de Léo"></label>` : ''}
          <div class="actions"><button class="btn" type="submit">Enregistrer</button><button class="btn btn-discret" type="button" id="archiver">Archiver le parcours</button></div>
        </form>
      </details>`;

    const centre = etapes.length ? [etapes[0].latitude, etapes[0].longitude] : p.depart_lat ? [Number(p.depart_lat), Number(p.depart_lng)] : null;
    const carte = await nouvelleCarte($('#carte-editeur', vue), centre, centre ? 16 : 13);
    if (carte) {
      const ligne = [];
      etapes.forEach(e => {
        cercle(e.latitude, e.longitude, e.rayon_m).addTo(carte);
        const m = marqueur(e.latitude, e.longitude, e.ordre, e.validation === 'photo' ? 'marqueur-photo' : '', true).addTo(carte);
        m.on('click', () => editerEtape(p, e));
        m.on('dragend', essayer(async () => { const ll = m.getLatLng(); await api('PATCH', `/api/parcours/${enc(p.id)}/etapes/${enc(e.id)}`, { latitude: ll.lat, longitude: ll.lng }); toast('Étape déplacée.'); recharger(); }));
        ligne.push([e.latitude, e.longitude]);
      });
      if (ligne.length > 1) { L.polyline(ligne, { className: 'trace-carte', dashArray: '6 8', weight: 3 }).addTo(carte); carte.fitBounds(ligne, { padding: [40, 40] }); }
      carte.on('click', ev => editerEtape(p, null, ev.latlng));
      if (!centre) position().then(c => carte.setView([c.latitude, c.longitude], 17)).catch(() => {});
    }
    $('#ajouter-ici', vue).onclick = essayer(async () => { const c = await position(); editerEtape(p, null, { lat: c.latitude, lng: c.longitude }); });
    $$('[data-etape]', vue).forEach(b => { b.onclick = () => editerEtape(p, etapes.find(e => e.id === b.dataset.etape)); });
    const deplacer = essayer(async (i, sens) => {
      const ids = etapes.map(e => e.id); const j = i + sens; [ids[i], ids[j]] = [ids[j], ids[i]];
      await api('POST', `/api/parcours/${enc(p.id)}/etapes/ordre`, { ids }); recharger();
    });
    $$('[data-monter]', vue).forEach(b => { b.onclick = () => deplacer(Number(b.dataset.monter), -1); });
    $$('[data-descendre]', vue).forEach(b => { b.onclick = () => deplacer(Number(b.dataset.descendre), 1); });
    $$('[data-statut]', vue).forEach(b => { b.onclick = essayer(async () => {
      if (b.dataset.statut === 'public' && !(await confirmer('Rendre public ?', 'Tout le monde pourra trouver, jouer, noter et signaler ce parcours. Vérifie qu’aucune étape n’est dans un lieu privé ou dangereux.', 'Rendre public'))) return;
      await api('PATCH', '/api/parcours/' + p.id, { statut: b.dataset.statut }); recharger();
    }); });
    $('#lancer', vue).onclick = () => lancerPartie(p);
    const bp = $('#partager', vue);
    if (bp) bp.onclick = () => partager(p.titre, `Joue à mon jeu de piste « ${String(p.titre)} » sur Urbanio : ouvre l’app, onglet Parcours, et entre le code ${String(p.code_partage)}.`, location.origin + '/#/parcours');
    formulaire($('#reglages', vue), async x => {
      if (p.mode === 'anniversaire') x.fin_diplome = !!x.fin_diplome;
      await api('PATCH', '/api/parcours/' + p.id, x); toast('Parcours enregistré.'); recharger();
    });
    $('#archiver', vue).onclick = essayer(async () => {
      if (!(await confirmer('Archiver ce parcours ?', 'Il disparaît de tes listes et d’Explorer. Les parties déjà jouées restent dans ton historique.', 'Archiver'))) return;
      await api('DELETE', '/api/parcours/' + p.id); toast('Parcours archivé.'); aller('#/parcours');
    });
  });

  /** Feuille d'une étape : création (latlng) ou modification (e), avec ses indices. */
  function editerEtape(p, e, latlng) {
    const anniv = p.mode === 'anniversaire';
    const photoOk = appli.aPalier('premium');
    const v = e || { titre: '', enigme: '', reponse: '', rayon_m: anniv ? 40 : 30, validation: 'gps', consigne_photo: '', affichage: anniv ? 'point' : 'zone', points: 100, indices: [] };
    const ind = [0, 1, 2].map(i => (v.indices || [])[i] || { texte: '', cout_points: anniv ? 0 : 20 * (i + 1) });
    feuille(e ? `Étape ${String(e.ordre)}` : 'Nouvelle étape', `<form id="etape">
        <label class="champ"><span>Titre</span><input name="titre" required maxlength="60" value="${esc(v.titre)}" placeholder="Ex. La fontaine aux lions"></label>
        <label class="champ"><span>Énigme ou consigne</span><textarea name="enigme" required maxlength="1000" rows="4" placeholder="Ce que l’équipe lit en arrivant à cette étape">${esc(v.enigme)}</textarea></label>
        <label class="champ"><span>Réponse attendue (facultatif)</span><input name="reponse" maxlength="60" value="${esc(v.reponse || '')}" placeholder="Majuscules et accents ne comptent pas"></label>
        <fieldset class="champ"><legend>Validation</legend><div class="segments">
          <label class="choix"><input type="radio" name="validation" value="gps"${v.validation !== 'photo' ? ' checked' : ''}><span>📡 Sur place (GPS)</span></label>
          <label class="choix"><input type="radio" name="validation" value="photo"${v.validation === 'photo' ? ' checked' : ''}><span>📷 Photo${photoOk ? '' : ' · Premium'}</span></label></div></fieldset>
        <label class="champ" id="consigne"${v.validation === 'photo' ? '' : ' hidden'}><span>Photo à prendre</span><input name="consigne_photo" maxlength="200" value="${esc(v.consigne_photo || '')}" placeholder="Ex. Toute l’équipe devant la statue"></label>
        <div class="champs-ligne">
          <label class="champ"><span>Rayon de validation (m)</span><input name="rayon_m" type="number" min="15" max="200" value="${esc(v.rayon_m)}"></label>
          <label class="champ"><span>Points</span><input name="points" type="number" min="0" max="1000" value="${esc(v.points)}"></label></div>
        <label class="champ"><span>Ce que voit l’équipe sur la carte</span><select name="affichage">${Object.entries(AFFICHAGES).map(([k, t]) => `<option value="${esc(k)}"${v.affichage === k ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>
        <h3>Indices${anniv ? '' : ' (payés en points)'}</h3>
        ${ind.map((x, i) => `<div class="champs-ligne indice-ligne"><label class="champ"><span>Indice ${esc(i + 1)}</span><input name="indice${esc(i)}" maxlength="300" value="${esc(x.texte || '')}"></label>
          ${anniv ? '' : `<label class="champ champ-court"><span>Coût</span><input name="cout${esc(i)}" type="number" min="0" max="1000" value="${esc(x.cout_points)}"></label>`}</div>`).join('')}
        <input type="hidden" name="latitude" value="${esc(latlng ? latlng.lat : v.latitude)}"><input type="hidden" name="longitude" value="${esc(latlng ? latlng.lng : v.longitude)}">
        <div class="actions"><button class="btn" type="submit">${esc(e ? 'Enregistrer' : 'Ajouter l’étape')}</button>${e ? '<button class="btn btn-discret" type="button" id="supprimer">Supprimer</button>' : ''}</div>
      </form>`, (f, fermer) => {
      const form = $('#etape', f);
      $$('[name=validation]', form).forEach(r => r.addEventListener('change', () => {
        if (form.elements.validation.value === 'photo' && !appli.exiger('premium')) { form.elements.validation.value = 'gps'; $$('[name=validation]', form)[0].checked = true; return; }
        $('#consigne', form).hidden = form.elements.validation.value !== 'photo';
      }));
      formulaire(form, async x => {
        const corps = { titre: x.titre, enigme: x.enigme, reponse: x.reponse, validation: x.validation, consigne_photo: x.consigne_photo, rayon_m: x.rayon_m, points: x.points, affichage: x.affichage, latitude: x.latitude, longitude: x.longitude };
        let etapeId = e && e.id;
        if (e) await api('PATCH', `/api/parcours/${enc(p.id)}/etapes/${enc(e.id)}`, corps);
        else etapeId = (await api('POST', `/api/parcours/${enc(p.id)}/etapes`, corps)).etape.id;
        const indices = [0, 1, 2].map(i => ({ texte: x['indice' + i], cout_points: anniv ? 0 : x['cout' + i] })).filter(i => String(i.texte || '').trim());
        if (indices.length || (e && e.indices.length)) await api('PUT', `/api/etapes/${etapeId}/indices`, { indices });
        fermer(); toast(e ? 'Étape enregistrée.' : 'Étape ajoutée !'); recharger();
      });
      const s = $('#supprimer', f);
      if (s) s.onclick = essayer(async () => { await api('DELETE', `/api/parcours/${enc(p.id)}/etapes/${enc(e.id)}`); fermer(); toast('Étape supprimée.'); recharger(); });
    });
  }

  /** Lancer une partie : nombre d'équipes (2 en Gratuit). */
  function lancerPartie(p, code) {
    const lim = (appli.offre().limites || {}).equipes;
    const max = Number.isInteger(lim) ? lim : 20;
    feuille('Lancer une partie', `<form id="partie"><p class="doux">Chaque équipe joue avec un téléphone, sans compte : elle entre le code de la partie que tu lui donnes.</p>
        <label class="champ"><span>Nombre d’équipes</span><select name="equipes_max">${Array.from({ length: 20 }, (_, i) => i + 1).map(n => `<option value="${esc(n)}"${n === Math.min(2, max) ? ' selected' : ''}>${esc(n)}${n > max ? ' · Premium' : ''}</option>`).join('')}</select></label>
        <div class="actions"><button class="btn btn-large" type="submit">Créer la partie</button></div></form>`, (f, fermer) => {
      formulaire($('#partie', f), async x => {
        const r = await api('POST', '/api/parties', { parcours_id: p.id, equipes_max: x.equipes_max, code });
        fermer(); aller('#/parties/' + r.partie.id);
      });
    });
  }

  /** Fiche d'un parcours qu'on ne modifie pas : public, d'un cercle ou reçu par code. */
  function ficheParcours(vue, d, codeLu) {
    const p = d.parcours;
    vue.innerHTML = `<h1>${esc(p.titre)}</h1>
      <p class="sous-titre">${esc(icone(p))} ${esc(fr.pluriel(d.etapes.length, 'étape'))}${p.ville ? ' · ' + esc(p.ville) : ''}${p.duree_min ? ' · environ ' + esc(nb(p.duree_min)) + ' min' : ''}</p>
      ${p.description ? `<div class="carte"><p>${esc(p.description)}</p></div>` : ''}
      <div class="carte-zone carte-zone-petite" id="carte-fiche"></div>
      ${p.statut === 'public' ? `<div class="carte"><p class="sous-titre">Note des joueurs</p><p class="chiffre">${esc(p.nb_notes ? fr.nombre(p.note_moyenne, 1) + ' ★' : '—')}</p><p class="doux">${esc(fr.pluriel(p.nb_notes, 'avis', 'avis'))}</p>
        <div class="etoiles" role="group" aria-label="Ta note">${[1, 2, 3, 4, 5].map(n => `<button type="button" class="btn btn-discret" data-note="${esc(n)}" aria-pressed="${d.maNote === n}" aria-label="${esc(n)} étoile${n > 1 ? 's' : ''}">${n <= (d.maNote || 0) ? '★' : '☆'}</button>`).join('')}</div></div>` : ''}
      <div class="actions actions-pleines"><button class="btn btn-large" type="button" id="lancer">Lancer une partie</button></div>
      <div class="actions"><button class="btn btn-secondaire" type="button" id="copier">Copier et modifier</button>${p.statut === 'public' || codeLu ? '<button class="btn btn-discret" type="button" id="signaler">Signaler</button>' : ''}</div>`;
    nouvelleCarte($('#carte-fiche', vue), p.depart_lat ? [Number(p.depart_lat), Number(p.depart_lng)] : null, 15).then(c => {
      if (c && p.depart_lat) marqueur(Number(p.depart_lat), Number(p.depart_lng), '★', 'marqueur-depart').addTo(c);
    });
    $('#lancer', vue).onclick = () => lancerPartie(p, codeLu);
    $('#copier', vue).onclick = essayer(async () => { const r = await api('POST', `/api/parcours/${enc(p.id)}/copier`, { code: codeLu }); toast('Copie créée : à toi de jouer !'); aller('#/parcours/' + r.parcours.id); });
    $$('[data-note]', vue).forEach(b => { b.onclick = essayer(async () => { await api('PUT', `/api/parcours/${enc(p.id)}/note`, { etoiles: Number(b.dataset.note) }); toast('Merci pour ta note !'); recharger(); }); });
    const s = $('#signaler', vue);
    if (s) s.onclick = () => feuille('Signaler ce parcours', `<form id="signal"><p class="doux">Un modérateur regarde chaque signalement et peut retirer le parcours.</p>
        <label class="champ"><span>Motif</span><select name="motif" required>${Object.entries(MOTIFS).map(([k, t]) => `<option value="${esc(k)}">${esc(t)}</option>`).join('')}</select></label>
        <label class="champ"><span>Précision (facultatif)</span><textarea name="detail" maxlength="500" rows="3"></textarea></label>
        <div class="actions"><button class="btn" type="submit">Envoyer le signalement</button></div></form>`, (f, fermer) => {
      formulaire($('#signal', f), async x => { await api('POST', `/api/parcours/${enc(p.id)}/signalement`, Object.assign(x, { code: codeLu })); fermer(); toast('Merci, c’est transmis à la modération.'); });
    });
  }

  /* ================================================================== Explorer */
  ecran('#/explorer', { titre: 'Explorer', onglet: 'Explorer', icone: 'recherche' }, async vue => {
    let tri = 'notes', ville = '', lat = null, lng = null;
    vue.innerHTML = `<h1>Explorer</h1><p class="sous-titre">Les jeux de piste publics, notés par les joueurs.</p>
      <div class="segments" role="group" aria-label="Trier">${[['notes', 'Les mieux notés'], ['proches', 'Près de moi'], ['recents', 'Nouveaux']].map(([k, t]) => `<button type="button" data-tri="${esc(k)}" aria-pressed="${k === tri}">${esc(t)}</button>`).join('')}</div>
      <form id="cherche"><label class="champ"><span>Ville ou titre</span><input name="ville" type="search" maxlength="60" placeholder="Ex. Nantes"></label></form>
      <div id="resultats"><p class="vide sans-image">Chargement…</p></div>`;
    const charger = essayer(async () => {
      const q = new URLSearchParams({ tri, ville });
      if (lat !== null) { q.set('lat', lat); q.set('lng', lng); }
      const { parcours } = await api('GET', '/api/publics?' + q);
      $('#resultats', vue).innerHTML = parcours.length ? parcours.map(p => `<a class="carte carte-cliquable ligne-flex" href="#/parcours/${esc(p.id)}"><span class="rond" aria-hidden="true">${esc(icone(p))}</span>
          <span class="pousse"><strong>${esc(p.titre)}</strong><br><span class="doux">${esc([p.ville, fr.pluriel(p.nb_etapes, 'étape'), p.duree_min ? nb(p.duree_min) + ' min' : '', p.distance_m != null ? 'à ' + metres(p.distance_m) : ''].filter(Boolean).join(' · '))}</span></span>
          <span class="pastille pastille-3">${esc(p.nb_notes ? fr.nombre(p.note_moyenne, 1) + ' ★' : 'Nouveau')}</span></a>`).join('')
        : '<p class="vide">Aucun parcours public ici pour l’instant. Et si tu créais le premier ?</p>';
    });
    $$('[data-tri]', vue).forEach(b => { b.onclick = essayer(async () => {
      tri = b.dataset.tri; $$('[data-tri]', vue).forEach(x => x.setAttribute('aria-pressed', x === b));
      if (tri === 'proches' && lat === null) { const c = await position(); lat = c.latitude; lng = c.longitude; }
      charger();
    }); });
    let attente;
    $('#cherche', vue).addEventListener('submit', ev => { ev.preventDefault(); ville = ev.target.elements.ville.value.trim(); charger(); });
    $('#cherche input', vue).addEventListener('input', ev => { clearTimeout(attente); attente = setTimeout(() => { ville = ev.target.value.trim(); charger(); }, 350); });
    charger();
  });

  /* ================================================================== Parties (organisateur) */
  ecran('#/parties', { titre: 'Mes parties', onglet: 'Parties', icone: 'etoile' }, async vue => {
    const { parties } = await api('GET', '/api/parties');
    vue.innerHTML = `<h1>Mes parties</h1>
      ${parties.length ? parties.map(x => `<a class="carte carte-cliquable ligne-flex" href="#/parties/${esc(x.id)}${x.statut === 'terminee' ? '/resume' : ''}"><span class="rond" aria-hidden="true">${esc(x.mode === 'anniversaire' ? '🎂' : x.statut === 'terminee' ? '🏁' : '🚩')}</span>
          <span class="pousse"><strong>${esc(x.titre)}</strong><br><span class="doux">${esc(fr.date(x.cree_le, 'long'))} · ${esc(fr.pluriel(x.nb_equipes, 'équipe'))}</span></span>
          <span class="pastille${x.statut === 'en_cours' ? ' pastille-2' : ''}">${esc(x.statut === 'terminee' ? 'Terminée' : x.code)}</span></a>`).join('')
        : '<p class="vide">Aucune partie pour l’instant. Ouvre un parcours et touche « Lancer une partie ».</p>'}
      <div class="actions"><a class="btn btn-secondaire" href="#/parcours">Mes parcours</a></div>`;
  });

  /* ------------------------------------------------------------------ Suivi en direct */
  ecran('#/parties/:id', { titre: 'Partie en direct', pub: false }, async (vue, { id }) => {
    let d = await api('GET', '/api/parties/' + encodeURIComponent(id));
    if (d.partie.statut === 'terminee') { aller('#/parties/' + id + '/resume'); return; }
    const x = d.partie;
    vue.innerHTML = `<h1>${esc(x.titre)}</h1>
      <section class="carte carte-teinte centre">
        <p class="sous-titre">Code de la partie</p>
        <p class="chiffre-cle code-partie">${esc(x.code)}</p>
        <p class="doux">Les équipes ouvrent Urbanio (ou le lien) et entrent ce code. ${esc(fr.pluriel(x.equipes_max, 'équipe') + ' au plus')}.</p>
        <div class="actions actions-centre"><button class="btn btn-secondaire" type="button" id="partager">Envoyer le lien</button></div>
      </section>
      <div class="actions actions-pleines commandes" id="commandes"></div>
      <h2>Classement</h2><div id="classement"></div>
      <div id="photos"></div>
      <h2>Carte</h2><div class="carte-zone carte-zone-petite" id="carte-suivi"></div>
      <p class="doux centre" id="maj"></p>`;
    $('#partager', vue).onclick = () => partager(x.titre, `Rejoins la partie « ${String(x.titre)} » sur Urbanio avec le code ${String(x.code)} :`, lienJeu(x.code));
    const carte = await nouvelleCarte($('#carte-suivi', vue), d.etapes.length ? [d.etapes[0].latitude, d.etapes[0].longitude] : null, 15);
    if (carte && d.etapes.length) {
      d.etapes.forEach(e => marqueur(e.latitude, e.longitude, e.ordre).addTo(carte));
      if (d.etapes.length > 1) carte.fitBounds(d.etapes.map(e => [e.latitude, e.longitude]), { padding: [30, 30] });
    }
    const rendre = () => {
      const s = d.partie.statut;
      $('#commandes', vue).innerHTML = s === 'attente' ? '<button class="btn btn-large" type="button" id="depart">🚩 Donner le départ</button>'
        : s === 'en_cours' ? '<button class="btn btn-secondaire btn-large" type="button" id="fin">🏁 Terminer la partie</button>' : '';
      const b1 = $('#depart', vue), b2 = $('#fin', vue);
      if (b1) b1.onclick = essayer(async () => { await api('PATCH', '/api/parties/' + id, { statut: 'en_cours' }); toast('C’est parti !'); await rafraichir(); });
      if (b2) b2.onclick = essayer(async () => {
        if (!(await confirmer('Terminer la partie ?', 'Les équipes ne pourront plus valider d’étape et verront le classement final.', 'Terminer'))) return;
        await api('PATCH', '/api/parties/' + id, { statut: 'terminee' }); aller('#/parties/' + id + '/resume');
      });
      const n = d.etapes.length || 1;
      $('#classement', vue).innerHTML = d.equipes.length ? `<ol class="liste carte classement">${d.equipes.map((e, i) => `<li class="ligne-flex">
          <span class="rond" aria-hidden="true">${esc(e.emoji)}</span>
          <span class="pousse"><strong>${esc(i + 1)}. ${esc(e.nom)}</strong><br><span class="doux">${esc(e.termine_le ? '🏁 arrivée' : 'étape ' + e.etape_courante + ' / ' + n)} · ${esc(pts(e.points))}${e.indices ? ' · ' + esc(fr.pluriel(e.indices, 'indice')) : ''}</span>
            <span class="progres" role="progressbar" aria-valuemin="0" aria-valuemax="${esc(n)}" aria-valuenow="${esc(e.validees)}" aria-label="Étapes validées"><i data-part="${esc(e.validees / n)}"></i></span></span>
          ${s === 'en_cours' && !e.termine_le ? `<button type="button" class="btn btn-discret" data-valider="${esc(e.id)}" title="Valider à la main l’étape en cours (GPS capricieux)">✓</button>` : ''}</li>`).join('')}</ol>`
        : '<p class="vide sans-image">Aucune équipe pour l’instant : donne-leur le code !</p>';
      $$('.progres', vue).forEach(p => barre(p, Number($('i', p).dataset.part)));
      $$('[data-valider]', vue).forEach(b => { b.onclick = essayer(async () => {
        const e = d.equipes.find(q => q.id === b.dataset.valider);
        if (!(await confirmer('Valider à la main ?', `L’étape ${String(e.etape_courante)} de l’équipe ${String(e.nom)} sera validée sans GPS.`, 'Valider'))) return;
        await api('POST', `/api/parties/${id}/equipes/${enc(e.id)}/valider`); await rafraichir();
      }); });
      $('#photos', vue).innerHTML = d.photos.length ? `<h2>Photos des équipes</h2><div class="grille-photos">${d.photos.map(f => { const e = d.equipes.find(q => q.id === f.equipe_id) || {}; return `<figure class="carte photo-equipe">
          <img src="${esc(f.url)}" alt="${esc('Photo de ' + (e.nom || 'l’équipe') + ', étape ' + f.ordre)}" loading="lazy"><figcaption>${esc((e.emoji || '') + ' ' + (e.nom || ''))} · étape ${esc(f.ordre)}
          ${f.statut === 'refusee' ? '<span class="pastille pastille-danger">Refusée</span>' : `<button type="button" class="btn btn-discret" data-refuser="${esc(f.id)}">Refuser</button>`}</figcaption></figure>`; }).join('')}</div>` : '';
      $$('[data-refuser]', vue).forEach(b => { b.onclick = essayer(async () => { await api('PATCH', '/api/validations/' + b.dataset.refuser, { statut: 'refusee' }); toast('Photo refusée : les points sont retirés.'); await rafraichir(); }); });
      $('#maj', vue).textContent = 'Mis à jour à ' + fr.heure(new Date());
    };
    const rafraichir = async () => { d = await api('GET', '/api/parties/' + encodeURIComponent(id)); if (d.partie.statut === 'terminee') { aller('#/parties/' + id + '/resume'); return; } rendre(); };
    rendre();
    repeter(() => rafraichir().catch(() => {}), d.rafraichir);
  });

  /* ------------------------------------------------------------------ Résumé de partie */
  ecran('#/parties/:id/resume', { titre: 'Résumé de la partie' }, async (vue, { id }) => {
    const d = await api('GET', '/api/parties/' + encodeURIComponent(id));
    const x = d.partie, n = d.etapes.length;
    const duree = x.debut_le && x.fin_le ? Math.max(1, Math.round((new Date(x.fin_le) - new Date(x.debut_le)) / 60000)) : null;
    const podium = d.equipes.slice(0, 3);
    vue.innerHTML = `<h1>Résumé : ${esc(x.titre)}</h1>
      <p class="sous-titre">${esc(fr.date(x.cree_le, 'long'))}${x.statut !== 'terminee' ? ' · ' + esc(STATUTS_PARTIE[x.statut]) : ''}</p>
      <div class="chiffres">
        <div class="carte"><span class="doux">Équipes</span><span class="chiffre">${esc(nb(d.equipes.length))}</span></div>
        <div class="carte"><span class="doux">Étapes validées</span><span class="chiffre">${esc(nb(d.validations.filter(v => v.statut !== 'refusee').length))}</span></div>
        <div class="carte"><span class="doux">Durée</span><span class="chiffre">${esc(duree ? nb(duree) + ' min' : '—')}</span></div>
      </div>
      ${podium.length ? `<div class="podium">${podium.map((e, i) => `<div class="marche marche-${esc(i + 1)}"><span class="podium-avatar" aria-hidden="true">${esc(e.emoji)}</span><strong>${esc(e.nom)}</strong><span class="doux">${esc(pts(e.points))}</span><span class="marche-socle">${esc(i + 1)}</span></div>`).join('')}</div>` : ''}
      ${d.equipes.length ? `<ol class="liste carte">${d.equipes.map((e, i) => `<li class="ligne-flex"><span class="rond rond-petit" aria-hidden="true">${esc(e.emoji)}</span><span class="pousse"><strong>${esc(i + 1)}. ${esc(e.nom)}</strong><br>
        <span class="doux">${esc(e.validees + ' / ' + n + ' étapes')} · ${esc(pts(e.points))}${e.termine_le ? ' · arrivée à ' + esc(fr.heure(e.termine_le)) : ''}</span></span></li>`).join('')}</ol>` : '<p class="vide">Aucune équipe n’a joué.</p>'}
      ${d.photos.length ? `<h2>Souvenirs</h2><div class="photos">${d.photos.filter(f => f.statut !== 'refusee').map(f => `<img src="${esc(f.url)}" alt="${esc('Photo de l’étape ' + f.ordre)}" loading="lazy">`).join('')}</div>` : ''}
      <div class="actions"><a class="btn" href="#/parcours/${esc(x.parcours_id)}">Rejouer ce parcours</a><a class="btn btn-secondaire" href="#/parties">Mes parties</a></div>`;
  });

  /* ================================================================== Cercles */
  ecran('#/cercles', { titre: 'Mes cercles' }, async vue => {
    const { cercles } = await api('GET', '/api/cercles');
    vue.innerHTML = `<h1>Mes cercles</h1><p class="sous-titre">Une école, une famille, un office de tourisme : vous créez les parcours ensemble.</p>
      <nav class="cercles" aria-label="Cercles">${cercles.map(c => `<a href="#/cercles/${esc(c.id)}"><i aria-hidden="true">${esc(c.nom.slice(0, 1).toUpperCase())}</i>${esc(c.nom.length > 12 ? c.nom.slice(0, 11) + '…' : c.nom)}</a>`).join('')}
        <a class="ajout" href="#/cercles" id="ajout-cercle"><i aria-hidden="true">＋</i>Ajouter</a></nav>
      ${cercles.length ? `<ul class="liste carte">${cercles.map(c => `<li><a class="ligne-flex lien-bloc" href="#/cercles/${esc(c.id)}"><span class="pousse"><strong>${esc(c.nom)}</strong><br><span class="doux">${esc(fr.pluriel(c.nb_membres, 'membre'))} · ${esc(fr.pluriel(c.nb_parcours, 'parcours', 'parcours'))}</span></span><span class="pastille">${esc(c.role === 'animateur' ? 'Animateur' : 'Membre')}</span></a></li>`).join('')}</ul>` : ''}
      <form id="creer" class="carte"><h2>Créer un cercle</h2><label class="champ"><span>Nom du cercle</span><input name="nom" required minlength="2" maxlength="60" placeholder="Ex. CM1 de l’école Jaurès"></label><button class="btn" type="submit">Créer</button></form>
      <form id="rejoindre" class="carte"><h2>Rejoindre un cercle</h2><label class="champ"><span>Code d’invitation (8 caractères)</span><input name="code" required maxlength="8" autocapitalize="characters" autocomplete="off" spellcheck="false"></label><button class="btn btn-secondaire" type="submit">Rejoindre</button></form>`;
    $('#ajout-cercle', vue).onclick = ev => { ev.preventDefault(); $('#creer input', vue).focus(); };
    formulaire($('#creer', vue), async x => { const r = await api('POST', '/api/cercles', x); toast('Cercle créé !'); aller('#/cercles/' + r.cercle.id); });
    formulaire($('#rejoindre', vue), async x => { const r = await api('POST', '/api/cercles/rejoindre', x); toast('Bienvenue dans « ' + r.cercle.nom + ' » !'); aller('#/cercles/' + r.cercle.id); });
  });

  ecran('#/cercles/:id', { titre: 'Cercle' }, async (vue, { id }) => {
    const d = await api('GET', '/api/cercles/' + encodeURIComponent(id));
    const c = d.cercle, anim = !!c.code_invitation;
    const moi = d.membres.find(m => m.moi);
    vue.innerHTML = `<h1>${esc(c.nom)}</h1>
      ${anim ? `<section class="carte carte-teinte centre"><p class="sous-titre">Code d’invitation</p><p class="chiffre-cle code-partie">${esc(c.code_invitation)}</p>
        <div class="actions actions-centre"><button class="btn" type="button" id="inviter">Inviter</button><button class="btn btn-discret" type="button" id="nouveau-code">Nouveau code</button></div></section>` : ''}
      <h2>Parcours du cercle</h2>
      ${d.parcours.length ? d.parcours.map(p => `<a class="carte carte-cliquable ligne-flex" href="#/parcours/${esc(p.id)}"><span class="rond" aria-hidden="true">${esc(icone(p))}</span><span class="pousse"><strong>${esc(p.titre)}</strong><br><span class="doux">${esc(fr.pluriel(p.nb_etapes, 'étape'))}</span></span><span class="pastille">${esc(STATUTS[p.statut])}</span></a>`).join('')
        : '<p class="vide sans-image">Aucun parcours dans ce cercle. Un animateur peut en créer un et choisir ce cercle.</p>'}
      <h2>Membres</h2>
      <ul class="liste carte">${d.membres.map(m => `<li class="ligne-flex"><span class="pousse"><strong>${esc(m.nom)}</strong>${m.moi ? ' <span class="doux">(toi)</span>' : ''}<br><span class="doux">${esc(m.role === 'animateur' ? 'Animateur' : 'Membre')}</span></span>
        ${anim && !m.moi ? `<button type="button" class="btn btn-discret" data-role="${esc(m.id)}" data-vers="${esc(m.role === 'animateur' ? 'membre' : 'animateur')}">${esc(m.role === 'animateur' ? 'Rendre membre' : 'Nommer animateur')}</button>
          <button type="button" class="btn btn-discret" data-retirer="${esc(m.id)}" aria-label="${esc('Retirer ' + m.nom)}">Retirer</button>` : ''}</li>`).join('')}</ul>
      <div class="actions">${moi ? '<button class="btn btn-discret" type="button" id="quitter">Quitter le cercle</button>' : ''}${anim ? '<button class="btn btn-discret" type="button" id="fermer">Fermer le cercle</button>' : ''}</div>`;
        const bi = $('#inviter', vue);
    if (bi) bi.onclick = () => partager(c.nom, `Rejoins le cercle « ${String(c.nom)} » sur Urbanio pour créer nos jeux de piste ensemble : onglet Parcours › Mes cercles, code ${String(c.code_invitation)}.`, location.origin + '/#/cercles');
    const bn = $('#nouveau-code', vue);
    if (bn) bn.onclick = essayer(async () => { await api('PATCH', '/api/cercles/' + c.id, { nouveau_code: true }); toast('Nouveau code : l’ancien ne marche plus.'); recharger(); });
    $$('[data-role]', vue).forEach(b => { b.onclick = essayer(async () => { await api('PATCH', `/api/cercles/${enc(c.id)}/membres/${b.dataset.role}`, { role: b.dataset.vers }); recharger(); }); });
    $$('[data-retirer]', vue).forEach(b => { b.onclick = essayer(async () => { if (!(await confirmer('Retirer ce membre ?', 'Il ne verra plus les parcours du cercle.', 'Retirer'))) return; await api('DELETE', `/api/cercles/${enc(c.id)}/membres/${b.dataset.retirer}`); recharger(); }); });
    const bq = $('#quitter', vue);
    if (bq) bq.onclick = essayer(async () => { if (!(await confirmer('Quitter le cercle ?', 'Tu ne verras plus ses parcours.', 'Quitter'))) return; await api('DELETE', `/api/cercles/${enc(c.id)}/membres/${enc(moi.id)}`); aller('#/cercles'); });
    const bf = $('#fermer', vue);
    if (bf) bf.onclick = essayer(async () => { if (!(await confirmer('Fermer le cercle ?', 'Le cercle disparaît pour tous ses membres ; ses parcours restent à leurs auteurs.', 'Fermer le cercle'))) return; await api('PATCH', '/api/cercles/' + c.id, { archiver: true }); aller('#/cercles'); });
  });

  /* ================================================================== Modération (DSA) */
  ecran('#/moderation', { titre: 'Modération', role: 'moderateur' }, async vue => {
    const { signalements } = await api('GET', '/api/moderation');
    vue.innerHTML = `<h1>Modération</h1><p class="sous-titre">Chaque décision est motivée et notée au journal (règlement européen DSA).</p>
      ${signalements.length ? signalements.map(s => `<article class="carte">
        <p class="ligne-flex"><span class="pousse"><strong>${esc(s.titre)}</strong>${s.ville ? ' · ' + esc(s.ville) : ''}</span><span class="pastille${s.statut === 'ouvert' ? ' pastille-danger' : ''}">${esc(s.statut === 'ouvert' ? 'À traiter' : s.statut === 'retenu' ? 'Retiré' : 'Rejeté')}</span></p>
        <p>${esc(MOTIFS[s.motif] || s.motif)}${s.detail ? ' : ' + esc(s.detail) : ''}</p>
        <p class="doux">${esc(fr.dateHeure(s.cree_le))} · ${esc(fr.pluriel(s.ouverts, 'signalement ouvert', 'signalements ouverts'))} sur ce parcours · <a href="#/parcours/${esc(s.parcours_id)}">voir le parcours</a></p>
        ${s.statut === 'ouvert' ? `<form data-signalement="${esc(s.id)}"><label class="champ"><span>Motif de la décision (envoyé dans l’app à l’auteur)</span><textarea name="decision" required maxlength="500" rows="2"></textarea></label>
          <div class="actions"><button class="btn" type="submit" name="statut" value="retenu">Retirer le parcours</button><button class="btn btn-secondaire" type="submit" name="statut" value="rejete">Rejeter le signalement</button></div></form>`
        : `<p class="doux">Décision : ${esc(s.decision || '')}</p>`}</article>`).join('')
        : '<p class="vide">Aucun signalement. Tout va bien !</p>'}`;
    $$('[data-signalement]', vue).forEach(f => {
      let statut = 'rejete';
      $$('[name=statut]', f).forEach(b => b.addEventListener('click', () => { statut = b.value; }));
      formulaire(f, async x => { await api('PATCH', '/api/signalements/' + f.dataset.signalement, { statut, decision: x.decision }); toast('Décision enregistrée.'); recharger(); });
    });
  });

  /* ================================================================== Jeu : équipes sans compte */
  const equipeLue = () => { try { return JSON.parse(localStorage.getItem(CLE_EQUIPE) || 'null'); } catch (e) { return null; } };
  const equipeGardee = v => { try { if (v) localStorage.setItem(CLE_EQUIPE, JSON.stringify(v)); else localStorage.removeItem(CLE_EQUIPE); } catch (e) { /* navigation privée */ } };

  ecran('#/jouer', { titre: 'Rejoindre une partie', role: 'public', pub: false }, async vue => {
    const e = equipeLue();
    vue.innerHTML = `<h1>Rejoindre une partie</h1>
      ${e ? `<a class="carte carte-cliquable carte-teinte ligne-flex" href="#/jeu"><span class="rond" aria-hidden="true">${esc(e.emoji || '🚩')}</span><span class="pousse"><strong>Reprendre avec ${esc(e.nom)}</strong><br><span class="doux">Partie ${esc(e.code)}</span></span></a>` : ''}
      <form id="code" class="carte"><label class="champ"><span>Code donné par l’organisateur</span><input name="code" required maxlength="6" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="Ex. K7PX3M"></label>
        <button class="btn btn-large" type="submit">Continuer</button></form>
      ${appli.utilisateur ? '' : '<p class="centre doux">Pas besoin de compte pour jouer. Pour créer tes parcours : <a href="#/connexion">connexion</a>.</p>'}`;
    formulaire($('#code', vue), async d => { aller('#/jouer/' + String(d.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')); });
  });

  ecran('#/jouer/:code', { titre: 'Rejoindre une partie', role: 'public', pub: false }, async (vue, { code }) => {
    const c = String(code).toUpperCase();
    const deja = equipeLue();
    if (deja && deja.code === c) { aller('#/jeu'); return; }
    const d = await api('GET', '/api/jeu/' + encodeURIComponent(c));
    const x = d.partie;
    const libres = d.emojis.filter(e => !d.pris.includes(e));
    if (x.statut === 'terminee') { vue.innerHTML = `<h1>${esc(x.titre)}</h1><p class="vide">Cette partie est terminée. Demande un nouveau code à l’organisateur.</p>`; return; }
    vue.innerHTML = `<h1>${esc(x.titre)}</h1>
      <p class="sous-titre">${esc(x.mode === 'anniversaire' ? '🎂 Jeu de piste d’anniversaire' : '🗺️ Jeu de piste')} · ${esc(fr.pluriel(x.nb_etapes, 'étape'))} · ${esc(x.nb_equipes + ' / ' + x.equipes_max + ' équipes')}</p>
      ${x.description ? `<div class="carte"><p>${esc(x.description)}</p></div>` : ''}
      ${x.nb_equipes >= x.equipes_max ? '<p class="vide">La partie est complète. Demande à l’organisateur d’ajouter une place.</p>' : `<form id="equipe" class="carte">
        <label class="champ"><span>Nom de ton équipe</span><input name="nom" required maxlength="30" placeholder="Ex. Les Renards rusés" autocomplete="off"></label>
        <fieldset class="champ"><legend>Votre emblème</legend><div class="emblemes">${libres.map((e, i) => `<label class="choix-embleme"><input type="radio" name="emoji" value="${esc(e)}"${i ? '' : ' checked'}><span>${esc(e)}</span></label>`).join('')}</div></fieldset>
        <p class="doux">Un seul téléphone par équipe. Ta position sert seulement à valider les étapes : elle n’est jamais gardée.</p>
        <button class="btn btn-large" type="submit">C’est parti !</button></form>`}`;
    const f = $('#equipe', vue);
    if (f) formulaire(f, async v => {
      const r = await api('POST', `/api/jeu/${encodeURIComponent(c)}/equipes`, v);
      equipeGardee({ code: r.code, jeton: r.jeton, nom: r.equipe.nom, emoji: r.equipe.emoji });
      aller('#/jeu');
    });
  });

  /** Réduit la photo (1600 px au plus, JPEG) avant l'envoi direct au stockage. */
  async function reduire(fichier) {
    const img = await createImageBitmap(fichier);
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.82));
  }

  ecran('#/jeu', { titre: 'Jeu de piste', role: 'public', pub: false }, async vue => {
    const eq = equipeLue();
    if (!eq) { aller('#/jouer'); return; }
    let ici = null, etat = null, carte = null, moi = null, cible = null, zone = null, derniereEtape = null;
    const appel = (chemin, corps) => api('POST', chemin, Object.assign({ jeton: eq.jeton }, corps || {}));
    vue.innerHTML = `<h1 id="titre-jeu">${esc(eq.emoji + ' ' + eq.nom)}</h1><div id="jeu"><p class="vide sans-image">Chargement…</p></div>`;
    if (navigator.geolocation) {
      const w = navigator.geolocation.watchPosition(p => { ici = p.coords; majPosition(); }, () => {}, { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
      nettoyeurs.add(() => navigator.geolocation.clearWatch(w));
    }
    function majPosition() {
      if (!carte || !ici || !window.L) return;
      if (moi) moi.setLatLng([ici.latitude, ici.longitude]); else moi = L.circleMarker([ici.latitude, ici.longitude], { radius: 9, className: 'moi-carte', weight: 3 }).addTo(carte);
      const dist = $('#distance', vue);
      if (dist && etat && etat.etape && etat.etape.cible === null) return;
    }
    async function charger() {
      try { etat = await appel('/api/jeu/etat', ici ? { latitude: ici.latitude, longitude: ici.longitude } : {}); }
      catch (e) { if (e.statut === 401) { equipeGardee(null); toast('Cette équipe n’existe plus : rejoins la partie avec son code.', true); aller('#/jouer'); return; } throw e; }
      if (etat.equipe.termine || etat.partie.statut === 'terminee') { aller('#/jeu/fin'); return; }
      rendre();
    }
    function rendre() {
      const x = etat.partie, e = etat.etape, zoneJeu = $('#jeu', vue);
      if (x.statut === 'attente') { zoneJeu.innerHTML = `<div class="carte carte-teinte centre"><span class="illustration" aria-hidden="true"></span><h2>Prêts ?</h2><p>L’organisateur va donner le départ de « ${esc(x.titre)} ». Restez groupés !</p></div>`; carte = null; return; }
      if (!e) return;
      if (derniereEtape !== e.ordre || !$('#carte-jeu', vue)) {
        derniereEtape = e.ordre;
        if (carte) { try { carte.remove(); } catch (er) { /* déjà retirée */ } }
        zoneJeu.innerHTML = `<p class="sous-titre">Étape ${esc(e.ordre)} sur ${esc(x.nb_etapes)} · ${esc(pts(etat.equipe.points))}</p>
          <div class="progres" aria-hidden="true"><i></i></div>
          <section class="carte"><h2>${esc(e.titre)}</h2><p class="enigme">${esc(e.enigme)}</p></section>
          <p class="distance" id="distance" aria-live="polite"></p>
          <div class="carte-zone" id="carte-jeu"></div>
          <form id="valider" class="carte carte-teinte">
            ${e.question ? '<label class="champ"><span>Votre réponse</span><input name="reponse" required maxlength="60" autocomplete="off"></label>' : ''}
            ${e.validation === 'photo' ? `<p><strong>📷 ${esc(e.consigne_photo || 'Prenez une photo pour valider')}</strong></p><label class="btn btn-large btn-fichier">Prendre la photo<input type="file" name="photo" accept="image/*" capture="environment" required></label>`
              : '<p class="doux">Arrivés au bon endroit ? Validez : le téléphone vérifie votre position.</p>'}
            <button class="btn btn-large" type="submit">${esc(e.validation === 'photo' ? 'Envoyer la photo' : 'Nous y sommes ! Valider')}</button>
          </form>
          ${e.indices.length ? `<h2>Indices</h2><div id="indices"></div>` : ''}
          ${etat.classement ? '<h2>Classement</h2><ol class="liste carte" id="classement-jeu"></ol>' : ''}
          <div class="actions"><button type="button" class="btn btn-discret" id="quitter">Quitter la partie sur ce téléphone</button></div>`;
        barre($('.progres', vue), (e.ordre - 1) / x.nb_etapes);
        const centre = e.cible ? [e.cible.lat, e.cible.lng] : ici ? [ici.latitude, ici.longitude] : null;
        carte = null; moi = null;
        nouvelleCarte($('#carte-jeu', vue), centre, e.cible && e.cible.rayon > 100 ? 16 : 17).then(c => {
          carte = c; if (!c) return;
          if (e.cible) { zone = cercle(e.cible.lat, e.cible.lng, e.cible.rayon, e.affichage === 'zone' ? 'zone-cible' : '').addTo(c); if (e.affichage === 'point') cible = marqueur(e.cible.lat, e.cible.lng, e.ordre, 'marqueur-cible').addTo(c); }
          majPosition();
        });
        brancherValidation(e);
        $('#quitter', vue).onclick = essayer(async () => { if (!(await confirmer('Quitter la partie ?', 'Ce téléphone oublie votre équipe : vous ne pourrez plus continuer avec elle.', 'Quitter'))) return; equipeGardee(null); aller('#/jouer'); });
      }
      $('#distance', vue).textContent = e.distance_m != null ? (e.distance_m <= e.rayon_m ? '🎯 Vous y êtes presque : validez !' : `📍 Encore ${metres(e.distance_m)}`) : ici ? '' : '📍 Autorisez la localisation pour voir la distance.';
      const zi = $('#indices', vue);
      if (zi) {
        zi.innerHTML = e.indices.map(i => i.texte ? `<div class="carte indice-ouvert"><p class="sous-titre">Indice ${esc(i.ordre)}</p><p>${esc(i.texte)}</p></div>`
          : `<button type="button" class="btn btn-secondaire bouton-indice" data-indice="${esc(i.id)}" data-cout="${esc(i.cout_points)}">💡 Indice ${esc(i.ordre)}${i.cout_points ? ' · −' + esc(pts(i.cout_points)) : ''}</button>`).join('');
        $$('[data-indice]', zi).forEach(b => { b.onclick = essayer(async () => {
          const cout = Number(b.dataset.cout);
          if (cout && !(await confirmer('Acheter cet indice ?', `Il coûte ${pts(cout)} à votre équipe.`, 'Voir l’indice'))) return;
          await appel('/api/jeu/indice', { indice_id: b.dataset.indice }); await charger();
        }); });
      }
      const cl = $('#classement-jeu', vue);
      if (cl && etat.classement) cl.innerHTML = etat.classement.map((q, i) => `<li class="ligne-flex${q.moi ? ' moi' : ''}"><span class="pousse">${esc(i + 1)}. ${esc(q.emoji + ' ' + q.nom)}${q.termine ? ' 🏁' : ''}</span><strong>${esc(pts(q.points))}</strong></li>`).join('');
    }
    function brancherValidation(e) {
      formulaire($('#valider', vue), async (v, form) => {
        const corps = { reponse: v.reponse };
        if (e.validation === 'photo') {
          const fichier = form.elements.photo.files[0];
          if (!fichier) throw new Error('Prenez d’abord la photo.');
          const { url, cle } = await appel('/api/jeu/photo-url');
          const blob = await reduire(fichier);
          const r = await fetch(url, { method: 'PUT', body: blob, headers: { 'Content-Type': 'image/jpeg' } }).catch(() => null);
          if (!r || !r.ok) throw new Error('Envoi de la photo impossible : vérifiez la connexion et réessayez.');
          corps.photo_cle = cle;
        } else {
          const c = await position();
          Object.assign(corps, { latitude: c.latitude, longitude: c.longitude, precision: c.accuracy });
        }
        const r = await appel('/api/jeu/valider', corps);
        toast(r.termine ? '🏁 Arrivée ! Bravo !' : `✓ Étape validée : +${pts(r.points)}`);
        await charger();
      });
    }
    await charger();
    repeter(() => charger().catch(() => {}), etat ? etat.rafraichir : 10);
  });

  ecran('#/jeu/fin', { titre: 'Bravo !', role: 'public', pub: false }, async vue => {
    const eq = equipeLue();
    if (!eq) { aller('#/jouer'); return; }
    const etat = await api('POST', '/api/jeu/etat', { jeton: eq.jeton });
    const f = etat.fin || {}, x = etat.partie;
    const rang = etat.classement ? etat.classement.findIndex(q => q.moi) + 1 : 0;
    vue.innerHTML = `<h1>${esc(etat.equipe.termine ? 'Bravo, ' + eq.nom + ' !' : 'Partie terminée')}</h1>
      <p class="sous-titre">${esc(x.titre)} · ${esc(fr.pluriel(f.validees || 0, 'étape validée', 'étapes validées'))} · ${esc(pts(etat.equipe.points))}${rang ? ' · ' + esc(rang === 1 ? '1re place 🥇' : rang + 'e place') : ''}</p>
      ${f.diplome ? `<section class="carte diplome" id="diplome"><p class="sous-titre">Diplôme d’explorateur</p><p class="diplome-emoji" aria-hidden="true">${esc(eq.emoji)}🏅</p>
        <h2>${esc(eq.nom)}</h2><p>a résolu toutes les énigmes du jeu de piste${f.prenom_fete ? ' de l’anniversaire de ' + esc(f.prenom_fete) + (f.age_fete ? ' (' + esc(f.age_fete) + ' ans)' : '') : ''}.</p>
        <p class="doux">Le ${esc(fr.date(new Date(), 'long'))}</p></section>
        <div class="actions actions-centre sans-impression"><button class="btn" type="button" id="imprimer">Imprimer le diplôme</button></div>` : ''}
      ${f.lot ? `<section class="carte carte-teinte centre"><p class="sous-titre">🎁 Votre lot</p><p class="lot">${esc(f.lot)}</p><p class="doux">Montrez cet écran pour le réclamer.</p></section>` : ''}
      ${etat.classement ? `<h2>Classement</h2><ol class="liste carte">${etat.classement.map((q, i) => `<li class="ligne-flex${q.moi ? ' moi' : ''}"><span class="pousse">${esc(i + 1)}. ${esc(q.emoji + ' ' + q.nom)}</span><strong>${esc(pts(q.points))}</strong></li>`).join('')}</ol>` : '<p class="doux centre">Le classement s’affichera quand l’organisateur terminera la partie.</p>'}
      <div class="actions sans-impression"><button class="btn btn-secondaire" type="button" id="fini">Terminer sur ce téléphone</button>${appli.utilisateur ? '' : '<a class="btn btn-discret" href="#/inscription">Créer mes propres parcours</a>'}</div>`;
    const bi = $('#imprimer', vue);
    if (bi) bi.onclick = () => window.print();
    $('#fini', vue).onclick = () => { equipeGardee(null); aller(appli.utilisateur ? '#/accueil' : '#/jouer'); };
    if (x.statut !== 'terminee' && !etat.classement) repeter(() => api('POST', '/api/jeu/etat', { jeton: eq.jeton }).then(s => { if (s.classement) recharger(); }).catch(() => {}), etat.rafraichir || 10);
  });

  /* ================================================================== Offre et compte (écrans du socle) */
  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);
})();
