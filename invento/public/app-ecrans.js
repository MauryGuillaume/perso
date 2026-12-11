/* app-ecrans.js — écrans d'Invento (kit « App complète » 1.6, KIT.md § 8) : accueil, logement, pièce, objet, export.
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; montants et dates par fr.* (affichage.js) ;
   chaque formulaire par appli.formulaire ; aucun style ni script en ligne (CSP).

   Mode hors ligne (sans toucher au socle) :
   - l'inventaire du compte est gardé sur l'appareil (IndexedDB « invento ») et les écrans se dessinent depuis cette copie ;
   - chaque modification s'applique tout de suite à la copie, puis part dans une file d'attente envoyée à l'API dès que le
     réseau est là (identifiants créés sur l'appareil : un objet créé hors ligne garde son identifiant) ;
   - au démarrage sans réseau, la dernière session connue répond à /api/session (le socle s'arrêterait sinon) ;
   - un bandeau « Hors ligne » dit combien de modifications attendent ; tout est effacé de l'appareil à la déconnexion. */
'use strict';
(function () {
  const appli = window.appli;
  const { api, esc, toast, formulaire, ecran, aller } = appli;

  /* ======================= Couche hors ligne ======================= */

  const reseau = window.fetch.bind(window);
  const CLE_SESSION = 'invento-session';
  let enLigne = navigator.onLine !== false;

  window.fetch = async function (entree, options) {
    const url = typeof entree === 'string' ? entree : (entree && entree.url) || '';
    const chemin = url.replace(location.origin, '');
    const methode = String((options && options.method) || 'GET').toUpperCase();
    if (chemin === '/api/session' && methode === 'GET') {
      try {
        const r = await reseau(entree, options);
        etatReseau(true);
        if (r.ok) r.clone().json().then(s => { if (s && s.utilisateur) localStorage.setItem(CLE_SESSION, JSON.stringify(s)); else oublierTout(); }).catch(() => {});
        return r;
      } catch (e) {
        const s = localStorage.getItem(CLE_SESSION);
        etatReseau(false);
        if (s) return new Response(s, { status: 200, headers: { 'Content-Type': 'application/json' } });
        throw e;
      }
    }
    const r = await reseau(entree, options);
    if (r.ok && methode === 'POST' && (chemin === '/api/deconnexion' || chemin === '/api/moi/supprimer')) await oublierTout();
    return r;
  };

  /* ----- IndexedDB : données (copie de /api/synchro), file d'attente, miniatures ----- */
  let bdd = null;
  const ouvrir = () => bdd || (bdd = new Promise((ok, ko) => {
    const r = indexedDB.open('invento', 1);
    r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('donnees'); d.createObjectStore('file', { keyPath: 'n', autoIncrement: true }); d.createObjectStore('miniatures'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => ko(r.error);
  }));
  const tx = async (magasin, mode, fn) => {
    const d = await ouvrir();
    return new Promise((ok, ko) => {
      const t = d.transaction(magasin, mode);
      let res;
      const q = fn(t.objectStore(magasin));
      if (q) q.onsuccess = () => { res = q.result; };
      t.oncomplete = () => ok(res);
      t.onerror = () => ko(t.error);
    });
  };
  const lireBdd = (m, cle) => tx(m, 'readonly', s => s.get(cle)).catch(() => undefined);
  const ecrireBdd = (m, cle, v) => tx(m, 'readwrite', s => s.put(v, cle)).catch(() => {});
  const effacerBdd = (m, cle) => tx(m, 'readwrite', s => s.delete(cle)).catch(() => {});
  const toutBdd = m => tx(m, 'readonly', s => s.getAll()).catch(() => []);

  async function oublierTout() {
    D = null; file = [];
    localStorage.removeItem(CLE_SESSION);
    urls.forEach(u => { if (u.startsWith('blob:')) URL.revokeObjectURL(u); });
    urls.clear();
    try { await tx('donnees', 'readwrite', s => s.clear()); await tx('file', 'readwrite', s => s.clear()); await tx('miniatures', 'readwrite', s => s.clear()); } catch (e) { /* rien à effacer */ }
  }

  /* ----- État local ----- */
  let D = null;           // copie de /api/synchro + compte
  let file = [];          // modifications en attente (copie mémoire de la file)
  const compteId = () => appli.utilisateur && appli.utilisateur.id;
  const sauver = () => (D ? ecrireBdd('donnees', 'etat', D) : null);
  const nouvelId = () => (crypto.randomUUID ? crypto.randomUUID()
    : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)));

  async function charger() {
    if (D && D.compte === compteId()) { if (enLigne && !envoiEnCours && Date.now() - new Date(D.recu_le || 0) > 60000) synchroniser(); return D; }
    const local = await lireBdd('donnees', 'etat');
    if (local && local.compte !== compteId()) await oublierTout();
    D = local && local.compte === compteId() ? local : null;
    file = (await toutBdd('file')).filter(f => f.compte === compteId());
    await synchroniser();
    if (!D) throw new Error(enLigne ? 'Impossible de charger ton inventaire.' : 'Tu es hors ligne et ton inventaire n’est pas encore sur cet appareil : ouvre Invento une première fois avec du réseau.');
    return D;
  }

  let envoiEnCours = null;
  /** Envoie la file d'attente, dans l'ordre, puis recharge l'inventaire depuis le serveur (quand plus rien n'attend). */
  function synchroniser() {
    if (envoiEnCours) return envoiEnCours;
    envoiEnCours = (async () => {
      let annule = false;
      while (file.length) {
        const f = file[0];
        majBandeau(true);
        try { await api(f.methode, f.chemin, f.corps); etatReseau(true); }
        catch (e) {
          if (!e.statut) { etatReseau(false); break; }               // pas de réseau : on réessaiera
          if (e.statut === 401) break;                                // session expirée : après la reconnexion
          if (!(f.methode === 'DELETE' && e.statut === 404)) { annule = true; if (e.statut !== 402) toast((f.libelle || 'Modification') + ' : ' + e.message, true); }
        }
        await effacerBdd('file', f.n);
        file.shift();
      }
      if (!file.length) {
        try {
          const s = await api('GET', '/api/synchro');
          const avant = D && JSON.stringify([D.logements, D.pieces, D.objets, D.fichiers.map(f => f.id)]);
          D = Object.assign(s, { compte: compteId(), recu_le: new Date().toISOString() });
          await sauver();
          etatReseau(true);
          if (annule || (avant && avant !== JSON.stringify([D.logements, D.pieces, D.objets, D.fichiers.map(f => f.id)]))) redessiner();
        } catch (e) { if (!e.statut) etatReseau(false); }
      }
      majBandeau();
    })().finally(() => { envoiEnCours = null; });
    return envoiEnCours;
  }

  /** Modification : appliquée tout de suite sur l'appareil, puis envoyée (ou mise en attente sans réseau). */
  async function modifier(methode, chemin, corps, appliquer, libelle) {
    if (appliquer) appliquer(D);
    await sauver();
    const f = { compte: compteId(), methode, chemin, corps, libelle, cree_le: new Date().toISOString() };
    f.n = await tx('file', 'readwrite', s => s.add(f));
    file.push(f);
    majBandeau();
    synchroniser();
  }

  function etatReseau(ok) { if (enLigne !== ok) { enLigne = ok; majBandeau(); } }
  window.addEventListener('online', () => { enLigne = true; if (compteId()) synchroniser(); majBandeau(); });
  window.addEventListener('offline', () => { enLigne = false; majBandeau(); });
  setInterval(() => { if (file.length && compteId()) synchroniser(); }, 30000);

  const ICONE_HORS_LIGNE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18"/><path d="M8.5 8.6A5.5 5.5 0 0 0 6 13a4 4 0 0 0 1 7.9h10.5"/><path d="M11 5.1a6.5 6.5 0 0 1 8.3 6.2A3.8 3.8 0 0 1 21 18"/></svg>';
  const ICONE_ENVOI = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 18a4 4 0 0 1-.7-7.9A6 6 0 0 1 18 9a4 4 0 0 1 0 9"/><path d="M12 12v8M9 15l3-3 3 3"/></svg>';
  function majBandeau(envoi) {
    let b = document.getElementById('iv-reseau');
    if (!b) {
      if (!document.body) return;
      b = document.createElement('div'); b.id = 'iv-reseau'; b.className = 'iv-reseau'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite'); b.hidden = true;
      document.body.appendChild(b);
    }
    const n = file.length;
    const attente = n ? `${n > 1 ? 'tes' : 'ta'} ${fr.pluriel(n, 'modification')} ${n > 1 ? 'seront envoyées' : 'sera envoyée'} à la prochaine connexion.` : 'tes modifications seront envoyées à la prochaine connexion.';
    if (!enLigne && compteId()) { b.className = 'iv-reseau iv-hors-ligne'; b.innerHTML = `${ICONE_HORS_LIGNE}<span><strong>Hors ligne</strong> : ${esc(attente)}</span>`; b.hidden = false; }
    else if (n && envoi) { b.className = 'iv-reseau'; b.innerHTML = `${ICONE_ENVOI}<span>Envoi de ${esc(fr.pluriel(n, 'modification'))}…</span>`; b.hidden = false; }
    else b.hidden = true;
    document.body.classList.toggle('iv-avec-bandeau', !b.hidden);
  }

  /** Redessine l'écran courant s'il n'a pas de saisie en cours. */
  function redessiner() {
    const actif = document.activeElement;
    if (actif && actif.closest && actif.closest('form')) return;
    if (/^#\/(accueil|logements\/[^/]+$|pieces\/[^/]+$|export)/.test(location.hash) && location.hash !== '#/logements/nouveau') aller(location.hash);
  }

  /* ----- Miniatures : depuis l'appareil, sinon le serveur (gardées ensuite pour le hors ligne) ----- */
  const urls = new Map();
  async function srcMiniature(id) {
    if (urls.has(id)) return urls.get(id);
    let blob = await lireBdd('miniatures', id);
    if (!blob && enLigne) {
      try {
        const r = await reseau(`/api/fichiers/${encodeURIComponent(id)}?miniature=1`, { credentials: 'same-origin' });
        if (r.ok) { blob = await r.blob(); ecrireBdd('miniatures', id, blob); }
      } catch (e) { etatReseau(false); }
    }
    if (!blob) return null;
    const u = typeof blob === 'string' ? blob : URL.createObjectURL(blob);
    urls.set(id, u);
    return u;
  }
  /** Remplit les <img data-mini="id"> et <i data-mini="id"> (cercles) d'un écran. */
  function images(vue) {
    vue.querySelectorAll('[data-mini]').forEach(async el => {
      const u = await srcMiniature(el.dataset.mini);
      if (!u) return;
      if (el.tagName === 'IMG') { el.src = u; return; }
      const img = document.createElement('img'); img.src = u; img.alt = ''; el.replaceWith(img);
    });
  }

  /* ----- Photos : réduites dans le navigateur (1 600 px + miniature 400 px, JPEG) ----- */
  async function reduire(fichier, max, qualite) {
    const u = URL.createObjectURL(fichier);
    try {
      const img = new Image();
      img.src = u;
      await img.decode();
      const r = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.naturalWidth * r)); c.height = Math.max(1, Math.round(img.naturalHeight * r));
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c.toDataURL('image/jpeg', qualite);
    } finally { URL.revokeObjectURL(u); }
  }
  const lireFichier = f => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => ko(r.error); r.readAsDataURL(f); });

  async function ajouterPhoto(objetId, fichier) {
    if (!/^image\//.test(fichier.type) && !/\.(jpe?g|png|heic|webp)$/i.test(fichier.name)) throw new Error('Choisis une image.');
    const max = limite('photos');
    const deja = D.fichiers.filter(f => f.objet_id === objetId && f.type === 'photo').length;
    if (deja >= max) { appli.inviter('premium', `Ton offre comprend ${fr.pluriel(max, 'photo')} par objet.`); return false; }
    let contenu, miniature;
    try { contenu = await reduire(fichier, 1600, 0.82); miniature = await reduire(fichier, 400, 0.78); }
    catch (e) { throw new Error('Cette image ne peut pas être lue : prends-la en JPEG ou PNG.'); }
    const id = nouvelId();
    await ecrireBdd('miniatures', id, miniature);
    await modifier('POST', `/api/objets/${objetId}/fichiers`, { id, type: 'photo', contenu, miniature },
      d => { d.fichiers.push({ id, objet_id: objetId, type: 'photo', mime: 'image/jpeg', ordre: deja, taille: Math.round(contenu.length * 0.75), cree_le: new Date().toISOString(), local: true }); toucher(d, objetId); }, 'Photo');
    return true;
  }

  async function ajouterFacture(objetId, fichier) {
    if (!appli.exiger('premium')) return false;
    const mo = D.fichier_mo || 10;
    if (fichier.size > mo * 1048576) throw new Error(`Fichier trop lourd : ${mo} Mo au plus.`);
    let contenu, mime = fichier.type;
    if (mime === 'application/pdf' || /\.pdf$/i.test(fichier.name)) { contenu = await lireFichier(fichier); mime = 'application/pdf'; }
    else if (/^image\//.test(mime)) { contenu = await reduire(fichier, 2400, 0.85); mime = 'image/jpeg'; }
    else throw new Error('Facture : PDF ou image seulement.');
    const id = nouvelId(), nom = fichier.name.slice(0, 160);
    await modifier('POST', `/api/objets/${objetId}/fichiers`, { id, type: 'facture', contenu, nom_fichier: nom },
      d => { d.fichiers.push({ id, objet_id: objetId, type: 'facture', mime, nom_fichier: nom, taille: fichier.size, ordre: 99, cree_le: new Date().toISOString(), local: true }); toucher(d, objetId); }, 'Facture');
    return true;
  }

  /* ======================= Calculs ======================= */

  const limite = cle => { const l = (appli.offre().limites || {})[cle]; return Number.isInteger(l) ? l : Infinity; };
  const categorie = id => D.categories.find(c => c.id === id) || D.categories[D.categories.length - 1];
  function estimee(o, maintenant = new Date()) {
    const neuf = (o.valeur_cts || 0) * (o.quantite || 1);
    const c = categorie(o.categorie);
    if (!o.date_achat || !c.taux) return neuf;
    const annees = Math.max(0, (maintenant - new Date(String(o.date_achat).slice(0, 10) + 'T00:00:00Z')) / (365.25 * 864e5));
    return Math.round(neuf * Math.max(c.plancher, 1 - c.taux * annees));
  }
  const totaux = objets => objets.reduce((a, o) => ({ neuf: a.neuf + (o.valeur_cts || 0) * (o.quantite || 1), estime: a.estime + estimee(o), n: a.n + (o.quantite || 1) }), { neuf: 0, estime: 0, n: 0 });
  const piecesDe = lid => D.pieces.filter(p => p.logement_id === lid).sort((a, b) => a.ordre - b.ordre || String(a.cree_le).localeCompare(String(b.cree_le)));
  const objetsDePiece = pid => D.objets.filter(o => o.piece_id === pid);
  const objetsDeLogement = lid => { const ids = new Set(piecesDe(lid).map(p => p.id)); return D.objets.filter(o => ids.has(o.piece_id)); };
  const photoDe = oid => D.fichiers.filter(f => f.objet_id === oid && f.type === 'photo').sort((a, b) => a.ordre - b.ordre)[0];
  const euros = cts => fr.prixCentimes(cts || 0);
  const initiales = s => String(s || '?').trim().split(/\s+/).slice(0, 2).map(m => m[0]).join('').toUpperCase();
  const toucher = (d, objetId) => { const o = d.objets.find(x => x.id === objetId); if (o) o.modifie_le = new Date().toISOString(); };
  const derniereMaj = lid => {
    const l = D.logements.find(x => x.id === lid);
    return [l && (l.derniere_maj || l.modifie_le)].concat(piecesDe(lid).map(p => p.modifie_le), objetsDeLogement(lid).map(o => o.modifie_le))
      .filter(Boolean).map(d => new Date(d).getTime()).sort((a, b) => a - b).pop();
  };
  const introuvable = (vue, quoi) => { vue.innerHTML = `<p class="vide">${esc(quoi)} introuvable : il a peut-être été supprimé.</p><p class="centre"><a class="btn" href="#/accueil">Retour à l’accueil</a></p>`; };
  const retour = (href, libelle) => `<a class="iv-retour" href="${esc(href)}">← ${esc(libelle)}</a>`;
  const vignette = o => { const p = photoDe(o.id); return p ? `<img class="iv-tuile-photo" data-mini="${esc(p.id)}" alt="">` : `<span class="iv-tuile-photo iv-sans-photo" aria-hidden="true">${esc(initiales(o.nom))}</span>`; };
  const PIECES_PROPOSEES = ['Entrée', 'Salon', 'Cuisine', 'Chambre', 'Salle de bain', 'Bureau', 'Cave / garage'];

  /** Confirmation sans boîte de dialogue bloquante : deuxième appui dans les 5 secondes. */
  const armes = new Map();
  function confirmer(cle, message) {
    const maintenant = Date.now();
    if (armes.get(cle) > maintenant - 5000) { armes.delete(cle); return true; }
    armes.set(cle, maintenant);
    toast(message + ' Appuie encore une fois pour confirmer.', true);
    return false;
  }
  function brancherSegments(vue, selecteur, choisir) {
    vue.querySelectorAll(selecteur).forEach(b => b.addEventListener('click', () => {
      vue.querySelectorAll(selecteur).forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      choisir(b);
    }));
  }
  function champsAdresse(l) {
    return `<label class="champ"><span>Adresse</span><textarea name="adresse" rows="2" maxlength="600" autocomplete="street-address">${esc(l.adresse || '')}</textarea></label>
      <label class="champ"><span>Assureur (facultatif)</span><input name="assureur" maxlength="120" value="${esc(l.assureur || '')}"></label>
      <label class="champ"><span>N° de contrat (facultatif)</span><input name="numero_contrat" maxlength="60" value="${esc(l.numero_contrat || '')}" autocomplete="off"></label>
      ${D.chiffrement
        ? '<p class="iv-securite iv-chiffre"><span aria-hidden="true">🔒</span><span>Adresse, n° de contrat, photos et factures sont <strong>chiffrés</strong> sur le serveur.</span></p>'
        : '<p class="iv-securite iv-non-chiffre"><span aria-hidden="true">⚠️</span><span>Le chiffrement n’est <strong>pas activé</strong> sur ce serveur : adresse, photos et factures y sont gardées sans chiffrement.</span></p>'}`;
  }

  /* ======================= Écrans ======================= */

  ecran('#/accueil', { titre: 'Mes logements', onglet: 'Accueil', icone: 'accueil' }, async vue => {
    await charger();
    const logements = D.logements;
    const t = totaux(D.objets);
    const cercles = logements.map(l => {
      const o = objetsDeLogement(l.id).filter(x => photoDe(x.id)).sort((a, b) => (b.valeur_cts || 0) - (a.valeur_cts || 0))[0];
      return `<a href="#/logements/${esc(l.id)}"><i${o ? ` data-mini="${esc(photoDe(o.id).id)}"` : ''}>${esc(initiales(l.nom))}</i><span>${esc(l.nom)}</span></a>`;
    }).join('');
    const relances = logements.filter(l => objetsDeLogement(l.id).length && Date.now() - derniereMaj(l.id) > (D.relance_mois || 12) * 30.44 * 864e5);
    const precieux = D.objets.filter(o => photoDe(o.id)).sort((a, b) => (b.valeur_cts || 0) * b.quantite - (a.valeur_cts || 0) * a.quantite).slice(0, 5);
    vue.innerHTML = `<h1>Mes logements</h1>
      <div class="cercles">${cercles}<a class="ajout" href="#/logements/nouveau"><i aria-hidden="true">+</i><span>Ajouter</span></a></div>
      ${relances.map(l => `<a class="carte carte-teinte iv-relance" href="#/logements/${esc(l.id)}"><strong>Ton inventaire « ${esc(l.nom)} » a plus d’un an</strong>
        <span class="doux">Un achat, un cadeau, un déménagement ? Mets-le à jour en cinq minutes.</span></a>`).join('')}
      ${!logements.length ? `<div class="carte centre iv-bienvenue"><div class="illustration"></div><h2>Commence ton inventaire</h2>
        <p class="doux">Crée ton logement et ses pièces, puis prends chaque objet en photo avec sa valeur. Le jour d’un sinistre, ton assureur aura tout.</p>
        <a class="btn btn-large" href="#/logements/nouveau">Créer mon logement</a></div>` : `
      <div class="chiffres">
        <div class="carte"><span class="doux">Valeur à neuf</span><strong class="chiffre">${esc(euros(t.neuf))}</strong></div>
        <div class="carte"><span class="doux">Valeur estimée</span><strong class="chiffre">${esc(euros(t.estime))}</strong></div>
        <div class="carte"><span class="doux">Objets</span><strong class="chiffre">${esc(fr.nombre(t.n))}</strong></div>
      </div>
      ${precieux.length ? `<h2 class="iv-section">Tes objets les plus précieux</h2><div class="photos iv-photos">${precieux.map(o => `<a href="#/objets/${esc(o.id)}" aria-label="${esc(o.nom)}"><img data-mini="${esc(photoDe(o.id).id)}" alt=""></a>`).join('')}</div>` : ''}
      <h2 class="iv-section">Tes logements</h2>
      ${logements.map(l => { const tl = totaux(objetsDeLogement(l.id)); return `<a class="carte ligne" href="#/logements/${esc(l.id)}"><span class="pousse"><strong>${esc(l.nom)}</strong><br>
        <span class="doux">${esc(fr.pluriel(piecesDe(l.id).length, 'pièce'))} · ${esc(fr.pluriel(tl.n, 'objet'))}</span></span><span class="montant">${esc(euros(tl.neuf))}</span></a>`; }).join('')}`}`;
    images(vue);
  });

  ecran('#/logements/nouveau', { titre: 'Nouveau logement' }, async vue => {
    await charger();
    if (D.logements.length >= limite('logements')) {
      vue.innerHTML = `${retour('#/accueil', 'Accueil')}<h1>Nouveau logement</h1><div class="carte centre"><span class="pastille pastille-offre">Premium</span>
        <h2>Ton offre comprend ${esc(fr.pluriel(limite('logements'), 'logement'))}</h2><p class="doux">Résidence secondaire, logement mis en location, déménagement : Premium inventorie tous tes logements.</p>
        <div class="actions"><a class="btn" href="#/abonnement">Voir l’offre Premium</a></div></div>`;
      return;
    }
    vue.innerHTML = `${retour('#/accueil', 'Accueil')}<h1>Nouveau logement</h1>
      <form class="carte" id="form" novalidate>
        <label class="champ"><span>Nom du logement</span><input name="nom" required maxlength="80" placeholder="Appartement de Lyon" autocomplete="off"></label>
        <p class="champ-titre doux">Tu es</p><div class="segments" role="group" aria-label="Tu es">${Object.entries(D.statuts).map(([k, v], i) => `<button type="button" data-statut="${esc(k)}" aria-pressed="${i === 0}">${esc(v)}</button>`).join('')}</div>
        ${champsAdresse({})}
        <fieldset class="iv-choix"><legend>Pièces</legend><p class="doux">Coche les pièces à créer ; tu pourras en ajouter ensuite.</p>
          <div class="iv-coches">${PIECES_PROPOSEES.map((p, i) => `<label class="iv-coche"><input type="checkbox" name="piece" value="${esc(p)}"${i < 5 ? ' checked' : ''}><span>${esc(p)}</span></label>`).join('')}</div></fieldset>
        <button class="btn btn-large" type="submit">Créer le logement</button>
      </form>`;
    let statut = 'locataire';
    brancherSegments(vue, '[data-statut]', b => { statut = b.dataset.statut; });
    formulaire(document.getElementById('form'), async (d, form) => {
      if (!String(d.nom || '').trim()) throw new Error('Donne un nom à ton logement.');
      const id = nouvelId(), m = new Date().toISOString();
      const pieces = [...form.querySelectorAll('input[name=piece]:checked')].map((c, i) => ({ id: nouvelId(), nom: c.value, ordre: i }));
      const corps = { id, nom: d.nom.trim(), statut, adresse: d.adresse, assureur: d.assureur, numero_contrat: d.numero_contrat, pieces };
      await modifier('POST', '/api/logements', corps, x => {
        x.logements.push({ id, nom: corps.nom, statut, adresse: d.adresse || null, assureur: d.assureur || null, numero_contrat: d.numero_contrat || null, cree_le: m, modifie_le: m });
        pieces.forEach(p => x.pieces.push({ id: p.id, logement_id: id, nom: p.nom, ordre: p.ordre, cree_le: m, modifie_le: m }));
      }, 'Logement');
      toast('Logement créé.');
      aller(`#/logements/${id}`);
    });
  });

  ecran('#/logements/:id', { titre: 'Logement' }, async (vue, { id }) => {
    await charger();
    const l = D.logements.find(x => x.id === id);
    if (!l) return introuvable(vue, 'Ce logement');
    const pieces = piecesDe(id);
    const t = totaux(objetsDeLogement(id));
    vue.innerHTML = `${retour('#/accueil', 'Mes logements')}<h1>${esc(l.nom)}</h1>
      <p class="sous-titre">${esc(D.statuts[l.statut] || '')}${l.adresse ? ' · ' + esc(String(l.adresse).split('\n')[0]) : ''}</p>
      <div class="chiffres">
        <div class="carte"><span class="doux">Valeur à neuf</span><strong class="chiffre">${esc(euros(t.neuf))}</strong></div>
        <div class="carte"><span class="doux">Valeur estimée</span><strong class="chiffre">${esc(euros(t.estime))}</strong></div>
        <div class="carte"><span class="doux">Objets</span><strong class="chiffre">${esc(fr.nombre(t.n))}</strong></div>
      </div>
      <div class="actions iv-actions-haut"><a class="btn" href="#/export/${esc(id)}">PDF pour l’assureur</a><button class="btn btn-secondaire" type="button" id="modifier">Modifier le logement</button></div>
      <h2 class="iv-section">Pièces</h2>
      ${pieces.length ? pieces.map((p, i) => {
        const objets = objetsDePiece(p.id), tp = totaux(objets), photos = objets.filter(o => photoDe(o.id)).slice(0, 3);
        return `<div class="carte iv-piece"><a class="iv-piece-lien" href="#/pieces/${esc(p.id)}"><span class="iv-piece-photos">${photos.length ? photos.map(o => `<img data-mini="${esc(photoDe(o.id).id)}" alt="">`).join('') : `<span class="iv-sans-photo" aria-hidden="true">${esc(initiales(p.nom))}</span>`}</span>
          <span class="pousse"><strong>${esc(p.nom)}</strong><br><span class="doux">${esc(fr.pluriel(tp.n, 'objet'))}${tp.neuf !== tp.estime ? ' · estimée ' + esc(euros(tp.estime)) : ''}</span></span><span class="montant">${esc(euros(tp.neuf))}</span></a>
          <span class="iv-ordre"><button class="btn btn-discret" type="button" data-monter="${esc(p.id)}" aria-label="Monter ${esc(p.nom)}"${i === 0 ? ' disabled' : ''}>↑</button><button class="btn btn-discret" type="button" data-descendre="${esc(p.id)}" aria-label="Descendre ${esc(p.nom)}"${i === pieces.length - 1 ? ' disabled' : ''}>↓</button></span></div>`;
      }).join('') : '<p class="vide">Aucune pièce : ajoute la première.</p>'}
      <form class="carte iv-en-ligne" id="ajout" novalidate><label class="champ"><span>Nouvelle pièce</span><input name="nom" maxlength="60" placeholder="Chambre d’amis" autocomplete="off"></label><button class="btn" type="submit">Ajouter</button></form>
      <div id="edition" hidden></div>`;
    images(vue);
    formulaire(document.getElementById('ajout'), async d => {
      const nom = String(d.nom || '').trim();
      if (!nom) throw new Error('Donne un nom à la pièce.');
      const pid = nouvelId(), ordre = pieces.length ? Math.max(...pieces.map(p => p.ordre)) + 1 : 0, m = new Date().toISOString();
      await modifier('POST', '/api/pieces', { id: pid, logement_id: id, nom, ordre }, x => x.pieces.push({ id: pid, logement_id: id, nom, ordre, cree_le: m, modifie_le: m }), 'Pièce');
      aller(location.hash);
    });
    const deplacer = async (pid, sens) => {
      const liste = piecesDe(id), i = liste.findIndex(p => p.id === pid), j = i + sens;
      if (j < 0 || j >= liste.length) return;
      [liste[i], liste[j]] = [liste[j], liste[i]];
      for (const [k, p] of liste.entries()) if (p.ordre !== k) await modifier('PUT', '/api/pieces/' + p.id, { ordre: k }, x => { x.pieces.find(y => y.id === p.id).ordre = k; }, 'Ordre des pièces');
      aller(location.hash);
    };
    vue.querySelectorAll('[data-monter]').forEach(b => b.addEventListener('click', () => deplacer(b.dataset.monter, -1)));
    vue.querySelectorAll('[data-descendre]').forEach(b => b.addEventListener('click', () => deplacer(b.dataset.descendre, 1)));
    document.getElementById('modifier').addEventListener('click', () => {
      const z = document.getElementById('edition');
      z.hidden = false;
      z.innerHTML = `<form class="carte" id="form-logement" novalidate><h2>Modifier le logement</h2>
        <label class="champ"><span>Nom du logement</span><input name="nom" required maxlength="80" value="${esc(l.nom)}"></label>
        <label class="champ"><span>Tu es</span><select name="statut">${Object.entries(D.statuts).map(([k, v]) => `<option value="${esc(k)}"${k === l.statut ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
        ${champsAdresse(l)}
        <div class="actions"><button class="btn" type="submit">Enregistrer</button><button class="btn btn-discret iv-danger" type="button" id="supprimer">Supprimer ce logement</button></div></form>`;
      z.scrollIntoView({ behavior: 'smooth' });
      formulaire(document.getElementById('form-logement'), async d => {
        if (!String(d.nom || '').trim()) throw new Error('Donne un nom à ton logement.');
        const c = { nom: d.nom.trim(), statut: d.statut, adresse: d.adresse, assureur: d.assureur, numero_contrat: d.numero_contrat };
        await modifier('PUT', `/api/logements/${id}`, c, x => Object.assign(x.logements.find(y => y.id === id), c, { modifie_le: new Date().toISOString() }), 'Logement');
        toast('Logement enregistré.'); aller(location.hash);
      });
      document.getElementById('supprimer').addEventListener('click', async () => {
        if (!confirmer('logement-' + id, 'Supprimer « ' + l.nom + ` », ses pièces et ses ${fr.pluriel(t.n, 'objet')} (photos et factures comprises) ? C’est définitif.`)) return;
        const pids = new Set(pieces.map(p => p.id)), oids = new Set(D.objets.filter(o => pids.has(o.piece_id)).map(o => o.id));
        await modifier('DELETE', `/api/logements/${id}`, undefined, x => {
          x.logements = x.logements.filter(y => y.id !== id); x.pieces = x.pieces.filter(p => !pids.has(p.id));
          x.objets = x.objets.filter(o => !oids.has(o.id)); x.fichiers = x.fichiers.filter(f => !oids.has(f.objet_id));
        }, 'Suppression du logement');
        toast('Logement supprimé.'); aller('#/accueil');
      });
    });
  });

  ecran('#/pieces/:id', { titre: 'Pièce' }, async (vue, { id }) => {
    await charger();
    const p = D.pieces.find(x => x.id === id);
    if (!p) return introuvable(vue, 'Cette pièce');
    const l = D.logements.find(x => x.id === p.logement_id) || {};
    const objets = objetsDePiece(id).sort((a, b) => String(a.cree_le).localeCompare(String(b.cree_le)));
    const t = totaux(objets);
    vue.innerHTML = `${retour('#/logements/' + p.logement_id, l.nom || 'Logement')}<h1>${esc(p.nom)}</h1>
      <p class="sous-titre">${esc(fr.pluriel(t.n, 'objet'))} · ${esc(euros(t.neuf))} à neuf · ${esc(euros(t.estime))} estimée</p>
      <label class="btn btn-large iv-prendre"><input type="file" accept="image/*" capture="environment" id="photo" class="iv-cache"><span aria-hidden="true">📷</span> Ajouter un objet en photo</label>
      <p class="centre-texte"><a class="btn btn-discret" href="#/pieces/${esc(id)}/objet">ou sans photo</a></p>
      ${objets.length ? `<div class="iv-grille">${objets.map(o => `<a class="iv-tuile" href="#/objets/${esc(o.id)}">${vignette(o)}
        <span class="iv-tuile-texte"><strong>${esc(o.nom)}</strong><span class="doux">${o.valeur_cts == null ? 'Valeur à saisir' : esc(euros(o.valeur_cts * o.quantite))}${o.quantite > 1 ? ' · ×' + esc(o.quantite) : ''}</span></span></a>`).join('')}</div>`
        : '<p class="vide">Aucun objet dans cette pièce. Prends le premier en photo !</p>'}
      <details class="carte iv-details"><summary>Renommer ou supprimer la pièce</summary>
        <form id="renommer" novalidate class="iv-en-ligne"><label class="champ"><span>Nom de la pièce</span><input name="nom" maxlength="60" value="${esc(p.nom)}"></label><button class="btn btn-secondaire" type="submit">Renommer</button></form>
        <button class="btn btn-discret iv-danger" type="button" id="supprimer">Supprimer la pièce et ses objets</button></details>`;
    images(vue);
    document.getElementById('photo').addEventListener('change', async ev => {
      const f = ev.target.files[0];
      if (!f) return;
      try {
        const oid = await creerObjet(id, { nom: 'Nouvel objet' });
        if (!oid) return;
        await ajouterPhoto(oid, f);
        aller(`#/objets/${oid}?nouveau=1`);
      } catch (e) { toast(e.message, true); }
    });
    formulaire(document.getElementById('renommer'), async d => {
      const nom = String(d.nom || '').trim();
      if (!nom) throw new Error('Donne un nom à la pièce.');
      await modifier('PUT', `/api/pieces/${id}`, { nom }, x => Object.assign(x.pieces.find(y => y.id === id), { nom, modifie_le: new Date().toISOString() }), 'Pièce');
      aller(location.hash);
    });
    document.getElementById('supprimer').addEventListener('click', async () => {
      if (!confirmer('piece-' + id, 'Supprimer la pièce « ' + p.nom + ` » et ses ${fr.pluriel(objets.length, 'objet')} ? C’est définitif.`)) return;
      const oids = new Set(objets.map(o => o.id));
      await modifier('DELETE', `/api/pieces/${id}`, undefined, x => { x.pieces = x.pieces.filter(y => y.id !== id); x.objets = x.objets.filter(o => !oids.has(o.id)); x.fichiers = x.fichiers.filter(f => !oids.has(f.objet_id)); }, 'Suppression de pièce');
      toast('Pièce supprimée.'); aller('#/logements/' + p.logement_id);
    });
  });

  /** Crée un objet (limite de l'offre contrôlée sur l'appareil, puis par le serveur) ; renvoie son id. */
  async function creerObjet(pieceId, champs) {
    const max = limite('objets');
    if (D.objets.length >= max) { appli.inviter('premium', `Ton offre comprend ${fr.pluriel(max, 'objet')} : passe à Premium pour tout inventorier.`); return null; }
    const id = nouvelId(), m = new Date().toISOString();
    const o = Object.assign({ id, piece_id: pieceId, categorie: 'autre', quantite: 1, valeur_cts: null, date_achat: null, numero_serie: null, description: null }, champs);
    await modifier('POST', '/api/objets', Object.assign({ id, piece_id: pieceId }, champs), x => x.objets.push(Object.assign({}, o, { cree_le: m, modifie_le: m })), 'Objet');
    return id;
  }

  function formObjet(o, pieces) {
    const valeur = o.valeur_cts == null ? '' : (o.valeur_cts / 100).toFixed(2).replace('.', ',');
    return `<label class="champ"><span>Nom de l’objet</span><input name="nom" required maxlength="120" value="${esc(o.nom === 'Nouvel objet' ? '' : o.nom || '')}" placeholder="Canapé 3 places" autocomplete="off"></label>
      <label class="champ"><span>Catégorie</span><select name="categorie">${D.categories.map(c => `<option value="${esc(c.id)}"${c.id === o.categorie ? ' selected' : ''}>${esc(c.libelle)}</option>`).join('')}</select></label>
      <div class="iv-deux"><label class="champ"><span>Valeur à neuf (€ l’unité)</span><input name="valeur" inputmode="decimal" value="${esc(valeur)}" placeholder="0,00"></label>
      <label class="champ"><span>Quantité</span><input name="quantite" type="number" min="1" max="999" value="${esc(o.quantite || 1)}"></label></div>
      <label class="champ"><span>Date d’achat</span><input name="date_achat" type="date" value="${esc(o.date_achat || '')}" max="${esc(new Date().toISOString().slice(0, 10))}"></label>
      <label class="champ"><span>Numéro de série (facultatif)</span><input name="numero_serie" maxlength="80" value="${esc(o.numero_serie || '')}" autocomplete="off"></label>
      <label class="champ"><span>Marque, modèle, état (facultatif)</span><textarea name="description" rows="2" maxlength="500">${esc(o.description || '')}</textarea></label>
      ${pieces.length > 1 ? `<label class="champ"><span>Pièce</span><select name="piece_id">${pieces.map(p => `<option value="${esc(p.id)}"${p.id === o.piece_id ? ' selected' : ''}>${esc(p.nom)}</option>`).join('')}</select></label>` : ''}`;
  }
  function lireObjet(d) {
    const nom = String(d.nom || '').trim();
    if (!nom) throw new Error('Donne un nom à l’objet.');
    let valeur_cts = null;
    if (String(d.valeur || '').trim()) {
      const v = fr.lireMontant(d.valeur);
      if (v === null || isNaN(v) || v < 0 || v > 10000000) throw new Error('Valeur invalide : écris un montant, par exemple 249,90.');
      valeur_cts = Math.round(v * 100);
    }
    const quantite = parseInt(d.quantite, 10) || 1;
    if (quantite < 1 || quantite > 999) throw new Error('Quantité : entre 1 et 999.');
    const c = { nom, categorie: d.categorie, valeur_cts, quantite, date_achat: d.date_achat || null, numero_serie: String(d.numero_serie || '').trim() || null, description: String(d.description || '').trim() || null };
    if (d.piece_id) c.piece_id = d.piece_id;
    return c;
  }

  ecran('#/pieces/:id/objet', { titre: 'Nouvel objet' }, async (vue, { id }) => {
    await charger();
    const p = D.pieces.find(x => x.id === id);
    if (!p) return introuvable(vue, 'Cette pièce');
    vue.innerHTML = `${retour('#/pieces/' + id, p.nom)}<h1>Nouvel objet</h1>
      <form class="carte" id="form" novalidate>${formObjet({ piece_id: id, categorie: 'autre', quantite: 1, nom: '' }, [])}
        <button class="btn btn-large" type="submit">Ajouter l’objet</button></form>`;
    formulaire(document.getElementById('form'), async d => {
      const oid = await creerObjet(id, lireObjet(d));
      if (oid) { toast('Objet ajouté.'); aller(`#/objets/${oid}`); }
    });
  });

  ecran('#/objets/:id', { titre: 'Objet' }, async (vue, params) => {
    const nouveau = /[?&]nouveau=1/.test(params.id);
    const id = params.id.split('?')[0];
    await charger();
    const o = D.objets.find(x => x.id === id);
    if (!o) return introuvable(vue, 'Cet objet');
    const p = D.pieces.find(x => x.id === o.piece_id) || {};
    const photos = D.fichiers.filter(f => f.objet_id === id && f.type === 'photo').sort((a, b) => a.ordre - b.ordre);
    const factures = D.fichiers.filter(f => f.objet_id === id && f.type === 'facture');
    const maxPhotos = limite('photos');
    const premium = appli.aPalier('premium');
    vue.innerHTML = `${retour('#/pieces/' + o.piece_id, p.nom || 'Pièce')}<h1>${esc(o.nom)}</h1>
      ${nouveau ? '<p class="sous-titre">Photo prise ! Donne-lui un nom et une valeur.</p>' : ''}
      <div class="iv-galerie">${photos.map(f => `<figure class="iv-photo">${f.local ? `<img data-mini="${esc(f.id)}" alt="Photo de ${esc(o.nom)}">`
          : `<a href="/api/fichiers/${esc(f.id)}" target="_blank" rel="noopener"><img data-mini="${esc(f.id)}" alt="Photo de ${esc(o.nom)}"></a>`}
          <button class="iv-photo-suppr" type="button" data-supprimer-fichier="${esc(f.id)}" aria-label="Supprimer cette photo">✕</button></figure>`).join('')}
        ${photos.length < maxPhotos || !premium ? '<label class="iv-photo iv-photo-ajout"><input type="file" accept="image/*" capture="environment" id="photo" class="iv-cache"><span aria-hidden="true">+</span><span class="doux">Photo</span></label>' : ''}</div>
      <p class="doux">${esc(fr.pluriel(photos.length, 'photo'))}${maxPhotos !== Infinity ? ' sur ' + esc(maxPhotos) : ''}${premium ? '' : ' · <a href="#/abonnement">6 photos par objet avec Premium</a>'}</p>
      <form class="carte" id="form" novalidate>${formObjet(o, piecesDe(p.logement_id))}
        ${o.valeur_cts != null ? `<p class="iv-estime"><span class="doux">Valeur estimée aujourd’hui (vétusté ${esc(fr.pourcent(categorie(o.categorie).taux, 0))} par an)</span><strong>${esc(euros(estimee(o)))}</strong></p>` : ''}
        <button class="btn btn-large" type="submit">Enregistrer</button></form>
      <section class="carte"><h2>Factures et justificatifs ${premium ? '' : '<span class="pastille pastille-offre">Premium</span>'}</h2>
        ${factures.length ? `<ul class="liste iv-factures">${factures.map(f => `<li class="ligne"><span class="pousse">${f.local ? `${esc(f.nom_fichier || 'Facture')} <span class="pastille pastille-alerte">en attente d’envoi</span>`
          : `<a href="/api/fichiers/${esc(f.id)}" target="_blank" rel="noopener">${esc(f.nom_fichier || 'Facture')}</a>`}<br><span class="doux">${esc(fr.taille(f.taille))}</span></span>
          <button class="btn btn-discret" type="button" data-supprimer-fichier="${esc(f.id)}" aria-label="Supprimer cette facture">✕</button></li>`).join('')}</ul>` : '<p class="doux">Garde la facture avec l’objet : c’est la meilleure preuve pour ton assureur.</p>'}
        <label class="btn btn-secondaire" id="facture-bouton"><input type="file" accept="application/pdf,image/*" id="facture" class="iv-cache">Ajouter une facture</label></section>
      <p class="centre-texte"><button class="btn btn-discret iv-danger" type="button" id="supprimer">Supprimer cet objet</button></p>`;
    images(vue);
    const photo = document.getElementById('photo');
    if (photo) {
      photo.addEventListener('click', ev => { if (photos.length >= maxPhotos) { ev.preventDefault(); appli.inviter('premium', `Ton offre comprend ${fr.pluriel(maxPhotos, 'photo')} par objet.`); } });
      photo.addEventListener('change', async ev => { const f = ev.target.files[0]; if (!f) return; try { if (await ajouterPhoto(id, f)) aller(`#/objets/${id}`); } catch (e) { toast(e.message, true); } });
    }
    document.getElementById('facture').addEventListener('click', ev => { if (!appli.aPalier('premium')) { ev.preventDefault(); appli.exiger('premium'); } });
    document.getElementById('facture').addEventListener('change', async ev => { const f = ev.target.files[0]; if (!f) return; try { if (await ajouterFacture(id, f)) { toast('Facture ajoutée.'); aller(`#/objets/${id}`); } } catch (e) { toast(e.message, true); } });
    vue.querySelectorAll('[data-supprimer-fichier]').forEach(b => b.addEventListener('click', async () => {
      const fid = b.dataset.supprimerFichier;
      if (!confirmer('fichier-' + fid, 'Supprimer ce fichier ?')) return;
      await modifier('DELETE', `/api/fichiers/${fid}`, undefined, x => { x.fichiers = x.fichiers.filter(f => f.id !== fid); toucher(x, id); }, 'Suppression de fichier');
      effacerBdd('miniatures', fid);
      aller(`#/objets/${id}`);
    }));
    formulaire(document.getElementById('form'), async d => {
      const c = lireObjet(d);
      await modifier('PUT', `/api/objets/${id}`, c, x => Object.assign(x.objets.find(y => y.id === id), c, { modifie_le: new Date().toISOString() }), 'Objet');
      toast('Objet enregistré.');
      aller('#/pieces/' + (c.piece_id || o.piece_id));
    });
    document.getElementById('supprimer').addEventListener('click', async () => {
      if (!confirmer('objet-' + id, 'Supprimer « ' + o.nom + ' » et ses photos ?')) return;
      await modifier('DELETE', `/api/objets/${id}`, undefined, x => { x.objets = x.objets.filter(y => y.id !== id); x.fichiers = x.fichiers.filter(f => f.objet_id !== id); }, 'Suppression d’objet');
      toast('Objet supprimé.'); aller('#/pieces/' + o.piece_id);
    });
  });

  async function ecranExport(vue, id) {
    await charger();
    if (!D.logements.length) { vue.innerHTML = '<h1>Export</h1><p class="vide">Crée d’abord ton logement et ses objets.</p><p class="centre"><a class="btn" href="#/logements/nouveau">Créer mon logement</a></p>'; return; }
    const l = D.logements.find(x => x.id === id) || D.logements[0];
    const t = totaux(objetsDeLogement(l.id));
    const exports = D.exports.filter(e => e.logement_id === l.id);
    const premium = appli.aPalier('premium');
    vue.innerHTML = `<h1>Export pour l’assureur</h1>
      ${D.logements.length > 1 ? `<div class="segments" role="group" aria-label="Logement">${D.logements.map(x => `<a href="#/export/${esc(x.id)}"${x.id === l.id ? ' aria-current="true"' : ''}>${esc(x.nom)}</a>`).join('')}</div>` : ''}
      <div class="carte carte-teinte"><span class="doux">${esc(l.nom)} · ${esc(fr.pluriel(t.n, 'objet'))}</span><p class="chiffre-cle">${esc(euros(t.neuf))}</p><span class="doux">Valeur estimée après vétusté : ${esc(euros(t.estime))}</span></div>
      ${!enLigne || file.length ? '<p class="carte iv-securite iv-non-chiffre"><span aria-hidden="true">⚠️</span><span>Le PDF et le ZIP se créent sur le serveur : reconnecte-toi pour y inclure tes dernières modifications.</span></p>' : ''}
      <section class="carte"><h2>PDF d’inventaire horodaté</h2>
        <p class="doux">Toutes les pièces, chaque objet avec sa photo, sa valeur et les totaux. La date et l’empreinte du fichier sont enregistrées : tu pourras prouver qu’il n’a pas changé.</p>
        <label class="iv-coche"><input type="checkbox" id="avec-photos" checked><span>Avec les photos</span></label>
        <div class="actions"><a class="btn" id="pdf" href="/api/logements/${esc(l.id)}/inventaire.pdf">Télécharger le PDF</a></div></section>
      <section class="carte"><h2>Export ZIP complet ${premium ? '' : '<span class="pastille pastille-offre">Premium</span>'}</h2>
        <p class="doux">Le PDF, toutes les photos et toutes les factures, rangés par pièce : le dossier à envoyer à ton assureur.</p>
        <div class="actions"><a class="btn btn-secondaire" id="zip" href="/api/logements/${esc(l.id)}/export.zip">Télécharger le ZIP</a></div></section>
      <section class="carte"><h2>Vérifier un PDF ou un ZIP</h2>
        <p class="doux">Choisis un fichier exporté : Invento te dit s’il est bien celui créé ce jour-là, sans modification. Le fichier reste sur ton appareil.</p>
        <label class="btn btn-secondaire"><input type="file" id="verifier" accept="application/pdf,application/zip,.zip,.pdf" class="iv-cache">Choisir un fichier</label>
        <p id="verdict" role="status"></p></section>
      <section class="carte"><h2>Historique des exports</h2>
        ${exports.length ? `<ul class="liste">${exports.slice(0, 20).map(e => `<li class="ligne"><span class="pousse"><strong>${esc(String(e.type).toUpperCase())} · ${esc(fr.dateHeure(e.cree_le))}</strong><br>
          <span class="doux iv-empreinte">${esc(fr.pluriel(e.nb_objets, 'objet'))} · ${esc(euros(e.total_cts))} · empreinte ${esc(String(e.empreinte).slice(0, 16))}…</span></span></li>`).join('')}</ul>` : '<p class="doux">Aucun export pour l’instant.</p>'}</section>
      <section class="carte"><h2>Rappel annuel</h2>
        <label class="iv-coche"><input type="checkbox" id="relance"${D.preferences.relance_email ? ' checked' : ''}${D.relance_email_possible ? '' : ' disabled'}><span>M’écrire chaque année pour mettre mon inventaire à jour</span></label>
        <p class="doux">${D.relance_email_possible ? 'Un seul e-mail par an et par logement, quand l’inventaire n’a pas bougé.' : 'Les e-mails ne sont pas encore activés : le rappel s’affiche sur l’accueil.'}</p></section>`;
    const pdf = document.getElementById('pdf');
    document.getElementById('avec-photos').addEventListener('change', ev => { pdf.href = '/api/logements/' + l.id + '/inventaire.pdf' + (ev.target.checked ? '' : '?photos=0'); });
    const apresExport = () => setTimeout(() => synchroniser().then(() => { if (/^#\/export/.test(location.hash)) aller(location.hash); }), 3000);
    pdf.addEventListener('click', ev => { if (!enLigne) { ev.preventDefault(); toast('Le PDF demande une connexion internet.', true); } else apresExport(); });
    document.getElementById('zip').addEventListener('click', ev => {
      if (!appli.aPalier('premium')) { ev.preventDefault(); appli.exiger('premium'); return; }
      if (!enLigne) { ev.preventDefault(); toast('Le ZIP demande une connexion internet.', true); return; }
      apresExport();
    });
    document.getElementById('verifier').addEventListener('change', async ev => {
      const f = ev.target.files[0], v = document.getElementById('verdict');
      if (!f) return;
      const h = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))).map(b => b.toString(16).padStart(2, '0')).join('');
      const e = D.exports.find(x => x.empreinte === h);
      const lg = e && D.logements.find(x => x.id === e.logement_id);
      v.className = e ? 'succes' : 'erreur';
      v.textContent = e ? `✓ Fichier authentique : ${String(e.type).toUpperCase()} de « ${lg ? lg.nom : 'ton logement'} » créé le ${fr.dateHeure(e.cree_le)}, sans modification.`
        : '✗ Ce fichier ne correspond à aucun export de ton compte : il a été modifié, ou il vient d’ailleurs.';
    });
    document.getElementById('relance').addEventListener('change', async ev => {
      const relance_email = ev.target.checked;
      await modifier('PUT', '/api/preferences', { relance_email }, x => { x.preferences.relance_email = relance_email; }, 'Rappel annuel');
      toast(relance_email ? 'Rappel annuel activé.' : 'Rappel annuel désactivé.');
    });
  }
  ecran('#/export', { titre: 'Export', onglet: 'Export', icone: 'document' }, vue => ecranExport(vue, null));
  ecran('#/export/:id', { titre: 'Export' }, (vue, { id }) => ecranExport(vue, id));

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);   // onglet vers l'écran du socle

  document.addEventListener('DOMContentLoaded', () => majBandeau());
})();
