/* invite.js — page des invités d'FlashEvent (sans compte) : /invite.html?e=<événement>&c=<code>.
   Envoi des photos et vidéos en qualité originale DIRECTEMENT vers le stockage S3 (URL présignées) : envoi simple
   jusqu'à 16 Mo, au-delà en morceaux de 8 Mo avec reprise (coupure réseau, page rechargée : on reprend où on en était).
   Galerie, visionneuse, signalement, livre d'or. Toute donnée affichée passe par esc() ; aucun script ni style en ligne. */
'use strict';
(function () {
  const $ = s => document.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const params = new URLSearchParams(location.search);
  const slug = String(params.get('e') || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
  const memoire = {
    lire(k) { try { return JSON.parse(localStorage.getItem('flashevent:' + k)); } catch (e) { return null; } },
    ecrire(k, v) { try { if (v == null) localStorage.removeItem('flashevent:' + k); else localStorage.setItem('flashevent:' + k, JSON.stringify(v)); } catch (e) { /* navigation privée */ } }
  };
  let code = String(params.get('c') || memoire.lire('code:' + slug) || '').toUpperCase();
  let infos = null;

  let minuteur;
  function toast(message, erreur) {
    const t = $('#toast'); t.textContent = message; t.className = 'toast' + (erreur ? ' erreur' : ''); t.hidden = false;
    clearTimeout(minuteur); minuteur = setTimeout(() => { t.hidden = true; }, erreur ? 6000 : 3000);
  }
  async function api(methode, chemin, corps) {
    const o = { method: methode, credentials: 'same-origin', headers: { 'X-Appli': '1', Accept: 'application/json' } };
    if (corps !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(Object.assign({ code }, corps)); }
    let res;
    try { res = await fetch(chemin, o); } catch (e) { const x = new Error('Connexion impossible. Vérifie ta connexion internet.'); x.reseau = true; throw x; }
    const d = await res.json().catch(() => ({}));
    if (!res.ok) { const x = new Error(d.erreur || `Erreur ${res.status}`); x.statut = res.status; throw x; }
    return d;
  }
  const base = `/api/e/${encodeURIComponent(slug)}`;
  const avecCode = chemin => chemin + (chemin.includes('?') ? '&' : '?') + 'code=' + encodeURIComponent(code);

  /* ---------- Accueil : code puis onglets ---------- */
  async function demarrer() {
    const vue = $('#vue');
    if (!slug) { vue.innerHTML = '<div class="carte centre"><h1>Lien incomplet</h1><p>Scanne le QR code posé sur ta table pour arriver sur l’album.</p></div>'; return; }
    try {
      infos = await api('GET', avecCode(base));
      memoire.ecrire('code:' + slug, code);
      if (params.get('c')) history.replaceState(null, '', `/invite.html?e=${encodeURIComponent(slug)}`);
    } catch (e) {
      if (e.statut === 403 || e.statut === 429) return demanderCode(e.statut === 429 ? e.message : code ? e.message : '');
      vue.innerHTML = `<div class="carte centre"><h1>Oups</h1><p class="erreur">${esc(e.message)}</p></div>`; return;
    }
    document.title = `${infos.evenement.titre} · FlashEvent`;
    $('#titre-app').textContent = infos.evenement.titre;
    afficher(location.hash.replace('#', '') || 'envoyer');
  }

  function demanderCode(message) {
    $('#vue').innerHTML = `<form class="carte" id="form-code" novalidate><h1>Bienvenue</h1>
      <p>Entre le code imprimé sous le QR code pour partager tes photos.</p>
      <label class="champ"><span>Code de l’événement</span><input name="code" required maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text" class="code-invite"></label>
      ${message ? `<p class="erreur" role="alert">${esc(message)}</p>` : ''}
      <button class="btn" type="submit">Entrer</button></form>`;
    const f = $('#form-code');
    f.elements.code.focus();
    f.addEventListener('submit', ev => { ev.preventDefault(); code = String(f.elements.code.value || '').trim().toUpperCase(); demarrer(); });
  }

  function afficher(onglet) {
    const e = infos.evenement;
    if (!['envoyer', 'galerie', 'livre'].includes(onglet) || (onglet === 'galerie' && !e.galerie)) onglet = 'envoyer';
    if (location.hash !== '#' + onglet) history.replaceState(null, '', '#' + onglet);
    $('#vue').innerHTML = `<nav class="segments" aria-label="Album">
        <a href="#envoyer"${onglet === 'envoyer' ? ' aria-current="page"' : ''}>Envoyer</a>
        ${e.galerie ? `<a href="#galerie"${onglet === 'galerie' ? ' aria-current="page"' : ''}>Galerie</a>` : ''}
        <a href="#livre"${onglet === 'livre' ? ' aria-current="page"' : ''}>Livre d’or</a></nav><div id="contenu"></div>`;
    ({ envoyer: ecranEnvoi, galerie: ecranGalerie, livre: ecranLivre })[onglet]($('#contenu'));
  }
  window.addEventListener('hashchange', () => { if (infos) afficher(location.hash.replace('#', '')); });

  /* ---------- Envoi ---------- */
  const MIMES_EXT = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', heic: 'image/heic', heif: 'image/heif', webp: 'image/webp', gif: 'image/gif', avif: 'image/avif',
    mp4: 'video/mp4', mov: 'video/quicktime', webm: 'video/webm', '3gp': 'video/3gpp', m4v: 'video/x-m4v' };
  const mimeDe = f => (f.type && f.type !== 'application/octet-stream' ? f.type : MIMES_EXT[(f.name.split('.').pop() || '').toLowerCase()] || '').toLowerCase();
  const cleReprise = f => `envoi:${slug}:${f.name}:${f.size}:${f.lastModified}`;
  const attendre = ms => new Promise(ok => setTimeout(ok, ms));
  const enLigne = () => navigator.onLine ? Promise.resolve() : new Promise(ok => window.addEventListener('online', ok, { once: true }));
  const file = [];
  let actifs = 0;

  function ecranEnvoi(zone) {
    const e = infos.evenement;
    const nom = memoire.lire('nom') || '';
    zone.innerHTML = `${e.accueil ? `<p class="carte carte-teinte">${esc(e.accueil)}</p>` : ''}
      ${e.clos ? '<div class="carte"><p>Les envois sont clos pour cet événement. Tu peux encore regarder la galerie et le livre d’or.</p></div>' : `
      <div class="carte">
        <label class="champ"><span>Ton prénom (facultatif)</span><input id="prenom" maxlength="60" autocomplete="given-name" value="${esc(nom)}"></label>
        <label class="zone-envoi" for="fichiers">
          <span class="illustration" aria-hidden="true"></span>
          <strong>Ajoute tes photos${e.videos ? ' et vidéos' : ''}</strong>
          <span class="doux">En qualité originale. Plusieurs à la fois, c’est possible.</span>
          <span class="btn">Choisir dans ma galerie</span>
          <input id="fichiers" type="file" multiple accept="${e.videos ? 'image/*,video/*' : 'image/*'}">
        </label>
        <p class="doux">Une coupure ? Pas de souci : l’envoi reprend tout seul. Si tu as fermé la page, choisis à nouveau les mêmes photos, elles repartent où elles en étaient.</p>
        ${e.moderation === 'avant' ? '<p class="doux">Les photos apparaissent dans la galerie après validation par l’organisateur.</p>' : ''}
      </div>
      <ul class="envois carte" id="envois" hidden></ul>`}`;
    if (e.clos) return;
    $('#prenom').addEventListener('change', ev => memoire.ecrire('nom', ev.target.value.trim()));
    $('#fichiers').addEventListener('change', ev => { ajouterFichiers(Array.from(ev.target.files || [])); ev.target.value = ''; });
    file.forEach(t => montrer(t));
  }

  function ajouterFichiers(fichiers) {
    for (const f of fichiers) {
      const t = { f, mime: mimeDe(f), id: Math.random().toString(36).slice(2), etat: 'En attente…', fait: 0 };
      file.push(t); montrer(t);
    }
    lancer();
  }
  function lancer() { while (actifs < 2) { const t = file.find(x => x.etat === 'En attente…' && !x.parti); if (!t) break; t.parti = true; actifs++; envoyer(t).finally(() => { actifs--; lancer(); }); } }

  function montrer(t) {
    const liste = $('#envois'); if (!liste) return;
    liste.hidden = false;
    let li = document.getElementById('envoi-' + t.id);
    if (!li) {
      li = document.createElement('li'); li.id = 'envoi-' + t.id;
      li.innerHTML = `<span class="apercu-vide"></span><div><strong></strong><progress max="100" value="0"></progress><div class="etat"></div></div>`;
      liste.prepend(li);
    }
    li.querySelector('strong').textContent = t.f.name;
    li.querySelector('progress').value = Math.round(t.fait * 100);
    const etat = li.querySelector('.etat');
    etat.textContent = t.etat; etat.className = 'etat' + (t.ok ? ' ok' : t.ko ? ' ko' : '');
    if (t.apercu && li.firstElementChild.tagName !== 'IMG') { const img = document.createElement('img'); img.alt = ''; img.src = t.apercu; li.replaceChild(img, li.firstElementChild); }
  }
  const maj = (t, champs) => { Object.assign(t, champs); montrer(t); };

  /** Dimensions, durée et vignette JPEG (480 px) faites dans le navigateur ; rien si le format n'est pas lisible (HEIC…). */
  async function preparer(t) {
    const max = 480;
    const dessiner = (source, l, h) => {
      const r = Math.min(1, max / Math.max(l, h)), c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(l * r)); c.height = Math.max(1, Math.round(h * r));
      c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
      return new Promise(ok => c.toBlob(ok, 'image/jpeg', 0.8));
    };
    try {
      if (t.mime.startsWith('image/')) {
        const bmp = await createImageBitmap(t.f);
        t.largeur = bmp.width; t.hauteur = bmp.height; t.vignette = await dessiner(bmp, bmp.width, bmp.height); bmp.close();
      } else {
        const url = URL.createObjectURL(t.f), v = document.createElement('video');
        v.muted = true; v.playsInline = true; v.preload = 'metadata'; v.src = url;
        await new Promise((ok, ko) => { v.onloadeddata = ok; v.onerror = ko; setTimeout(ko, 8000); });
        t.largeur = v.videoWidth; t.hauteur = v.videoHeight; t.duree = Math.round(v.duration || 0);
        v.currentTime = Math.min(1, (v.duration || 1) / 2);
        await new Promise(ok => { v.onseeked = ok; setTimeout(ok, 3000); });
        t.vignette = await dessiner(v, v.videoWidth, v.videoHeight);
        URL.revokeObjectURL(url);
      }
      if (t.vignette) maj(t, { apercu: URL.createObjectURL(t.vignette) });
    } catch (e) { t.vignette = null; }
  }

  /** PUT vers le stockage avec la progression ; renvoie l'ETag. */
  function put(url, corps, progres) {
    return new Promise((ok, ko) => {
      const x = new XMLHttpRequest();
      x.open('PUT', url);
      x.upload.onprogress = ev => { if (ev.lengthComputable && progres) progres(ev.loaded); };
      x.onload = () => (x.status >= 200 && x.status < 300 ? ok(x.getResponseHeader('ETag')) : ko(Object.assign(new Error('Le stockage a refusé l’envoi (' + x.status + ').'), { statut: x.status })));
      x.onerror = () => ko(Object.assign(new Error('Coupure réseau'), { reseau: true }));
      x.ontimeout = x.onerror;
      x.send(corps);
    });
  }
  /** Réessaie une action après une coupure (attend le retour du réseau, 6 essais espacés). */
  async function obstine(t, action) {
    for (let essai = 0; ; essai++) {
      try { return await action(); }
      catch (e) {
        if (!(e.reseau || e.statut >= 500) || essai >= 5) throw e;
        maj(t, { etat: 'Connexion perdue, reprise…' });
        await enLigne(); await attendre(Math.min(30000, 1500 * 2 ** essai));
      }
    }
  }

  async function envoyer(t) {
    const prenom = ($('#prenom') && $('#prenom').value.trim()) || memoire.lire('nom') || '';
    try {
      if (!t.mime) throw new Error('Format non reconnu.');
      maj(t, { etat: 'Préparation…' });
      await preparer(t);
      const memo = memoire.lire(cleReprise(t.f));
      let envoi, parties = [];
      if (memo && memo.uploadId) {
        try {
          const r = await obstine(t, () => api('POST', base + '/upload-reprise', { cle: memo.cle, uploadId: memo.uploadId, taille: t.f.size }));
          envoi = { mode: 'multipart', cle: memo.cle, uploadId: memo.uploadId, partie: memo.partie, vignette: memo.vignette, urls: r.urls };
          parties = r.recues;
          maj(t, { etat: 'Reprise de l’envoi…' });
        } catch (e) { memoire.ecrire(cleReprise(t.f), null); }
      }
      if (!envoi) envoi = await obstine(t, () => api('POST', base + '/upload-url', { mime: t.mime, taille: t.f.size, vignette: !!t.vignette }));

      if (envoi.mode === 'simple') {
        await obstine(t, () => put(envoi.url, t.f, n => maj(t, { fait: n / t.f.size, etat: 'Envoi…' })));
      } else {
        const n = Math.ceil(t.f.size / envoi.partie), faites = new Map(parties.map(p => [p.n, p.etag]));
        const enregistrer = () => memoire.ecrire(cleReprise(t.f), { cle: envoi.cle, uploadId: envoi.uploadId, partie: envoi.partie, vignette: envoi.vignette });
        enregistrer();
        for (let k = 1; k <= n; k++) {
          if (faites.has(k)) continue;
          const morceau = t.f.slice((k - 1) * envoi.partie, Math.min(t.f.size, k * envoi.partie));
          const deja = () => Array.from(faites.keys()).reduce((s, x) => s + Math.min(envoi.partie, t.f.size - (x - 1) * envoi.partie), 0);
          const etag = await obstine(t, async () => {
            let url = Array.isArray(envoi.urls) ? envoi.urls[k - 1] : envoi.urls[k];
            try { return await put(url, morceau, x => maj(t, { fait: (deja() + x) / t.f.size, etat: `Envoi… (${k}/${n})` })); }
            catch (e) {
              if (e.statut === 403) {   // adresse expirée (envoi très long) : on en redemande
                const r = await api('POST', base + '/upload-reprise', { cle: envoi.cle, uploadId: envoi.uploadId, taille: t.f.size });
                envoi.urls = r.urls; url = r.urls[k];
                return put(url, morceau, x => maj(t, { fait: (deja() + x) / t.f.size }));
              }
              throw e;
            }
          });
          if (!etag) throw new Error('Le stockage ne renvoie pas l’en-tête ETag : règle CORS du seau à compléter (voir README).');
          faites.set(k, etag);
        }
        parties = Array.from(faites, ([k, etag]) => ({ n: k, etag }));
      }
      let vignette = null;
      if (t.vignette && envoi.vignette) { try { await obstine(t, () => put(envoi.vignette.url, t.vignette)); vignette = envoi.vignette.cle; } catch (e) { /* la galerie montrera l'original */ } }
      maj(t, { etat: 'Enregistrement…', fait: 1 });
      const r = await obstine(t, () => api('POST', base + '/medias', { cle: envoi.cle, mime: t.mime, vignette, invite_nom: prenom,
        largeur: t.largeur, hauteur: t.hauteur, duree_s: t.duree, uploadId: envoi.mode === 'multipart' ? envoi.uploadId : undefined,
        parties: envoi.mode === 'multipart' ? parties : undefined }));
      memoire.ecrire(cleReprise(t.f), null);
      maj(t, { ok: true, etat: r.attente ? 'Envoyée, en attente de validation' : 'Envoyée ✓' });
    } catch (e) {
      maj(t, { ko: true, etat: e.message });
      if (e.statut === 402 || e.statut === 409 && /clos/.test(e.message)) toast(e.message, true);
    }
  }

  /* ---------- Galerie ---------- */
  let medias = [];
  async function ecranGalerie(zone) {
    zone.innerHTML = '<p class="doux" id="compte-galerie">Chargement…</p><div class="galerie" id="grille"></div>';
    medias = [];
    try {
      for (let apres = ''; ;) {
        const r = await api('GET', avecCode(base + '/medias' + (apres ? '?apres=' + encodeURIComponent(apres) : '')));
        medias = medias.concat(r.medias.filter(m => !medias.some(x => x.id === m.id)));
        if (r.medias.length < 300) break;
        apres = r.medias[r.medias.length - 1].visible_le;
      }
    } catch (e) { zone.innerHTML = `<p class="erreur">${esc(e.message)}</p>`; return; }
    medias.reverse();
    $('#compte-galerie').textContent = medias.length ? fr.pluriel(medias.length, 'photo ou vidéo', 'photos et vidéos') : '';
    if (!medias.length) { zone.innerHTML = '<div class="vide"><p>Pas encore de photo. Sois le premier à en partager une !</p><p><a class="btn" href="#envoyer">Envoyer une photo</a></p></div>'; return; }
    $('#grille').innerHTML = medias.map((m, i) => `<button class="vignette" type="button" data-i="${i}" aria-label="${esc(m.type === 'video' ? 'Vidéo' : 'Photo')}${m.invite_nom ? ' de ' + esc(m.invite_nom) : ''}">
      ${m.vignette_url || m.type === 'photo' ? `<img loading="lazy" alt="" src="${esc(m.vignette_url || m.url)}">` : '<span class="vignette-video">▶</span>'}
      ${m.type === 'video' ? '<span class="pastille marque">Vidéo</span>' : ''}</button>`).join('');
    $('#grille').addEventListener('click', ev => { const b = ev.target.closest('[data-i]'); if (b) visionneuse(Number(b.dataset.i)); });
  }

  function visionneuse(i) {
    const m = medias[i]; if (!m) return;
    fermer();
    const f = document.createElement('div');
    f.className = 'feuille-fond'; f.id = 'visionneuse';
    f.innerHTML = `<div class="feuille visionneuse" role="dialog" aria-modal="true" aria-label="Photo">
      ${m.type === 'video' ? `<video controls playsinline preload="metadata" src="${esc(m.url)}"></video>` : `<img alt="" src="${esc(m.url)}">`}
      <p class="doux">${m.invite_nom ? esc(m.invite_nom) + ' · ' : ''}${esc(fr.relatif(m.cree_le))}</p>
      <div class="actions"><a class="btn" href="${esc(m.telecharger)}" download>Télécharger</a>
        <button class="btn btn-secondaire" type="button" data-a="prec"${i <= 0 ? ' disabled' : ''}>Précédente</button>
        <button class="btn btn-secondaire" type="button" data-a="suiv"${i >= medias.length - 1 ? ' disabled' : ''}>Suivante</button>
        <button class="btn btn-discret" type="button" data-a="signaler">Signaler</button>
        <button class="btn btn-discret" type="button" data-a="fermer">Fermer</button></div></div>`;
    document.body.appendChild(f);
    f.addEventListener('click', async ev => {
      const a = ev.target === f ? 'fermer' : ev.target.dataset && ev.target.dataset.a;
      if (a === 'fermer') fermer();
      if (a === 'prec') visionneuse(i - 1);
      if (a === 'suiv') visionneuse(i + 1);
      if (a === 'signaler') signaler({ media_id: m.id });
    });
  }
  function fermer() { const v = $('#visionneuse'); if (v) v.remove(); }
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') fermer(); });

  function signaler(cible) {
    fermer();
    const f = document.createElement('div');
    f.className = 'feuille-fond'; f.id = 'visionneuse';
    f.innerHTML = `<form class="feuille" role="dialog" aria-modal="true" aria-labelledby="sig-titre" id="form-signal"><h2 id="sig-titre">Signaler ce contenu</h2>
      <label class="champ"><span>Pourquoi ?</span><select name="motif"><option value="choquant">Choquant ou inapproprié</option>
        <option value="prive">Je n’ai pas donné mon accord (vie privée)</option><option value="hors_sujet">Sans rapport avec l’événement</option><option value="autre">Autre raison</option></select></label>
      <div class="actions"><button class="btn" type="submit">Signaler</button><button class="btn btn-secondaire" type="button" data-a="fermer">Annuler</button></div></form>`;
    document.body.appendChild(f);
    f.addEventListener('click', ev => { if (ev.target === f || (ev.target.dataset && ev.target.dataset.a === 'fermer')) fermer(); });
    $('#form-signal').addEventListener('submit', async ev => {
      ev.preventDefault();
      try { const r = await api('POST', base + '/signalements', Object.assign({ motif: ev.target.elements.motif.value }, cible)); toast(r.message); fermer(); }
      catch (e) { toast(e.message, true); }
    });
  }

  /* ---------- Livre d'or ---------- */
  async function ecranLivre(zone) {
    const e = infos.evenement;
    zone.innerHTML = `${e.clos ? '' : `<form class="carte" id="form-livre" novalidate><h2>Laisser un mot</h2>
        <label class="champ"><span>Ton nom</span><input name="auteur" required maxlength="60" value="${esc(memoire.lire('nom') || '')}"></label>
        <label class="champ"><span>Ton message</span><textarea name="texte" required maxlength="1000" rows="4"></textarea></label>
        <p class="erreur" role="alert" hidden></p><button class="btn" type="submit">Publier</button></form>`}
      <ul class="livre" id="livre"><li class="vide">Chargement…</li></ul>`;
    const charger = async () => {
      const { messages } = await api('GET', avecCode(base + '/messages'));
      $('#livre').innerHTML = messages.length ? messages.map(g => `<li class="carte"><strong>${esc(g.auteur)}</strong> <span class="doux">· ${esc(fr.relatif(g.cree_le))}</span>
        <p>${esc(g.texte)}</p><button class="btn-discret" type="button" data-sig="${esc(g.id)}">Signaler</button></li>`).join('') : '<li class="vide">Aucun message pour l’instant.</li>';
    };
    $('#livre').addEventListener('click', ev => { const b = ev.target.closest('[data-sig]'); if (b) signaler({ message_id: b.dataset.sig }); });
    const f = $('#form-livre');
    if (f) f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const zoneErreur = f.querySelector('.erreur'), bouton = f.querySelector('[type=submit]');
      zoneErreur.hidden = true; bouton.disabled = true;
      try {
        await api('POST', base + '/messages', { auteur: f.elements.auteur.value, texte: f.elements.texte.value });
        memoire.ecrire('nom', f.elements.auteur.value.trim()); f.elements.texte.value = ''; toast('Merci pour ton message !'); await charger();
      } catch (e) { zoneErreur.textContent = e.message; zoneErreur.hidden = false; }
      finally { bouton.disabled = false; }
    });
    try { await charger(); } catch (e) { $('#livre').innerHTML = `<li class="erreur">${esc(e.message)}</li>`; }
  }

  document.addEventListener('DOMContentLoaded', demarrer);
})();
