/* app.js — socle PWA (kit « Socle PWA » 2.0) adapté à Tournette : routeur par #, écrans, appels à l'API, toast, feuille du bas,
   icônes, bandeau de pub (éteint par défaut, config.js), service worker.
   Vanilla, sans build. Chaque écran : { titre, onglet?, icone?, parent?, pub?, rendre(racine, params) → nettoyage? }.
   Les écrans sont dans ecran-*.js (window.ECRANS_APP), chargés avant ce fichier. */
(function () {
  'use strict';
  const A = window.appli = window.appli || {};
  const NOM = 'Tournette';
  A.VERSION = '1.0.0';

  /** Échappe une valeur avant de la mettre dans du HTML. À utiliser pour TOUTE donnée affichée. */
  A.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Appel à l'API du même serveur, par chemin relatif (/api/…). Tournette n'en a pas besoin (tout est sur le téléphone) : gardé du socle. */
  A.api = async function (chemin, options = {}) {
    const init = { method: options.method || 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (options.corps !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(options.corps); }
    let r;
    try { r = await fetch(chemin, init); } catch (e) { throw new Error('Pas de connexion. Réessayez dans un instant.'); }
    const d = r.headers.get('content-type') && r.headers.get('content-type').includes('json') ? await r.json() : null;
    if (!r.ok) throw new Error((d && d.erreur) || `Erreur ${r.status}`);
    return d;
  };

  /** Toast : un texte, et au besoin un bouton (ex. « Annuler » après une suppression). */
  let timerToast;
  A.toast = function (texte, action) {
    const t = document.getElementById('toast');
    t.innerHTML = `<span>${A.esc(texte)}</span>`;
    if (action) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'toast-action'; b.textContent = action.libelle;
      b.onclick = () => { t.hidden = true; action.faire(); };
      t.appendChild(b);
    }
    t.hidden = false;
    clearTimeout(timerToast); timerToast = setTimeout(() => { t.hidden = true; }, action ? 6000 : 3500);
  };

  /* ---------- Icônes (traits de 1,75 px, angles arrondis, currentColor) — copies en SVG dans icones/ ---------- */
  A.ICONES = {
    accueil: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    roue: '<circle cx="12" cy="13" r="8"/><circle cx="12" cy="13" r="1.6"/><path d="M12 5v6.4M12 14.6V21M4 13h6.4M13.6 13H20M6.3 7.3l4.5 4.5M13.2 14.2l4.5 4.5M17.7 7.3l-4.5 4.5M10.8 14.2l-4.5 4.5"/><path d="m10 2.5 2 2.5 2-2.5z"/>',
    de: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r=".9"/><circle cx="15.5" cy="8.5" r=".9"/><circle cx="12" cy="12" r=".9"/><circle cx="8.5" cy="15.5" r=".9"/><circle cx="15.5" cy="15.5" r=".9"/>',
    liste: '<path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.75" cy="6.5" r=".9"/><circle cx="4.75" cy="12" r=".9"/><circle cx="4.75" cy="17.5" r=".9"/>',
    piece: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5.5"/><path d="M12 9.5v5"/>',
    noms: '<rect x="3.5" y="6" width="17" height="13" rx="2.5"/><circle cx="9" cy="11.5" r="2"/><path d="M5.8 16.5c.6-1.6 1.8-2.4 3.2-2.4s2.6.8 3.2 2.4M14.5 10.5h3.5M14.5 13.5h2.5"/><path d="M8 6V4.5h8V6"/>',
    equipes: '<circle cx="8" cy="8" r="2.6"/><circle cx="16.5" cy="9" r="2.2"/><path d="M3.5 18.5c.5-3 2.3-4.6 4.5-4.6s4 1.6 4.5 4.6M13.5 14.3c.9-.6 1.9-.9 3-.9 2 0 3.5 1.4 4 4.1"/>',
    reglages: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
    ajouter: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    crayon: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    corbeille: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    copier: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5.5A1.5 1.5 0 0 0 14.5 4h-9A1.5 1.5 0 0 0 4 5.5v9A1.5 1.5 0 0 0 5.5 16H8"/>',
    partager: '<circle cx="6" cy="12" r="2.3"/><circle cx="17.5" cy="6" r="2.3"/><circle cx="17.5" cy="18" r="2.3"/><path d="m8.1 10.9 7.3-3.8M8.1 13.1l7.3 3.8"/>',
    relancer: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5v4.2h-4.2"/>',
    secousse: '<rect x="8" y="3.5" width="8" height="17" rx="2"/><path d="M11 17.5h2M4.5 8.5c-1 1-1 2.5 0 3.5M2.5 7c-1.8 2-1.8 5 0 7M19.5 8.5c1 1 1 2.5 0 3.5M21.5 7c1.8 2 1.8 5 0 7"/>',
    etoile: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    trier: '<path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M14 6h6M14 11h4.5M14 16h3"/>',
    sauver: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M4.5 19.5h15"/>',
    restaurer: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4.5 19.5h15"/>',
    fermer: '<path d="M6 6l12 12M18 6 6 18"/>',
    droite: '<path d="m9.5 6 6 6-6 6"/>'
  };
  A.icone = (nom, classe) => `<svg class="ic${classe ? ' ' + classe : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${A.ICONES[nom] || ''}</svg>`;

  /* ---------- Feuille du bas (choix, saisies courtes, confirmations) ---------- */
  let feuilleOuverte = null;
  A.fermerFeuille = function () {
    if (!feuilleOuverte) return;
    const { fond, retour } = feuilleOuverte;
    feuilleOuverte = null;
    fond.remove();
    document.removeEventListener('keydown', echap);
    if (retour && document.body.contains(retour)) retour.focus();
  };
  function echap(e) { if (e.key === 'Escape') A.fermerFeuille(); }
  /** Ouvre une feuille ; remplir(feuille) branche ses boutons. */
  A.feuille = function (titre, html, remplir) {
    A.fermerFeuille();
    const fond = document.createElement('div');
    fond.className = 'feuille-fond';
    fond.innerHTML = `<div class="feuille" role="dialog" aria-modal="true" aria-labelledby="feuille-titre">
      <div class="feuille-entete"><h2 id="feuille-titre">${A.esc(titre)}</h2><button type="button" class="btn-rond" data-fermer aria-label="Fermer">${A.icone('fermer')}</button></div>${html}</div>`;
    fond.onclick = e => { if (e.target === fond || e.target.closest('[data-fermer]')) A.fermerFeuille(); };
    document.body.appendChild(fond);
    feuilleOuverte = { fond, retour: document.activeElement };
    document.addEventListener('keydown', echap);
    const f = fond.querySelector('.feuille');
    if (remplir) remplir(f);
    (f.querySelector('[data-focus]') || f.querySelector('input, textarea, button, a')).focus();
    return f;
  };
  /** Confirmation simple : renvoie une promesse (true si confirmé). */
  A.confirmer = (titre, texte, libelle) => new Promise(resolve => {
    let ok = false;
    A.feuille(titre, `<p>${A.esc(texte)}</p><div class="actions"><button type="button" class="btn btn-danger" data-ok>${A.esc(libelle || 'Confirmer')}</button><button type="button" class="btn btn-discret" data-fermer data-focus>Annuler</button></div>`, f => {
      f.querySelector('[data-ok]').onclick = () => { ok = true; A.fermerFeuille(); };
    });
    const obs = new MutationObserver(() => { if (!document.querySelector('.feuille-fond')) { obs.disconnect(); resolve(ok); } });
    obs.observe(document.body, { childList: true });
  });

  /** Partage un texte (feuille de partage du téléphone, sinon presse-papiers). */
  A.partager = function (titre, texte) {
    if (navigator.share) return navigator.share({ title: titre, text: texte }).catch(() => {});
    if (navigator.clipboard) return navigator.clipboard.writeText(texte).then(() => A.toast('Copié dans le presse-papiers.'), () => A.toast('Copie impossible.'));
    A.toast('Partage indisponible sur cet appareil.');
    return Promise.resolve();
  };

  /** Annonce discrète aux lecteurs d'écran (résultat d'un tirage). */
  A.annoncer = function (texte) {
    let z = document.getElementById('annonce');
    if (!z) { z = document.createElement('div'); z.id = 'annonce'; z.className = 'lecteur'; z.setAttribute('aria-live', 'assertive'); document.body.appendChild(z); }
    z.textContent = ''; setTimeout(() => { z.textContent = texte; }, 30);
  };

  /* ---------- Bandeau de pub (config.js) : un seul, discret, en bas des écrans autorisés ; jamais pendant un tirage ---------- */
  let pubFermee = false;
  /** À appeler par un écran à la fin de son rendu (ex. A.pub('accueil', racine)). Sans effet si la pub est éteinte. */
  A.pub = function bandeauPub(cle, vue) {
    const C = window.TOURNETTE_CONFIG || {};
    const ecran = ECRANS[cle];
    if (!C.PUB_ACTIVE || pubFermee || !ecran || !ecran.pub || !(C.PUB_ECRANS || []).includes(cle)) return;
    const pubs = (C.PUB_MAISON || []).filter(p => p && p.titre && p.texte);
    if (!pubs.length) return;
    const p = window.tournette.hasard.choisir(pubs);
    const lien = /^https:\/\//.test(p.lien || '') ? p.lien : '';
    const div = document.createElement('aside');
    div.className = 'pub';
    div.setAttribute('aria-label', 'Publicité');
    div.innerHTML = `<span class="pub-mention">Publicité</span>
      ${lien ? `<a class="pub-corps" href="${A.esc(lien)}" target="_blank" rel="noopener sponsored">` : '<div class="pub-corps">'}<b>${A.esc(p.titre)}</b><span>${A.esc(p.texte)}</span>${lien ? '</a>' : '</div>'}
      <button type="button" class="pub-fermer" aria-label="Masquer la publicité">${A.icone('fermer')}</button>`;
    div.querySelector('.pub-fermer').onclick = () => { pubFermee = true; div.remove(); };
    vue.appendChild(div);
  };

  /* ---------- Écrans ---------- */
  const ECRANS = window.ECRANS_APP || {};
  const DEFAUT = 'accueil';
  A.ECRANS = ECRANS;

  /* ---------- Routeur ---------- */
  let nettoyage = null, jeton = 0;
  function router() {
    const [cle, ...params] = location.hash.replace(/^#\/?/, '').split('/');
    const actuel = ECRANS[cle] ? cle : DEFAUT;
    const ecran = ECRANS[actuel];
    if (typeof nettoyage === 'function') { try { nettoyage(); } catch (e) { console.error(e); } }
    nettoyage = null;
    const moi = ++jeton;
    A.fermerFeuille();
    const vue = document.getElementById('vue');
    vue.innerHTML = '';
    document.title = ecran.titre + ' · ' + NOM;
    document.getElementById('titre').textContent = NOM;
    const onglet = ecran.parent || actuel;
    document.querySelectorAll('#onglets a').forEach(a => { if (a.dataset.ecran === onglet) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    try {
      const r = ecran.rendre(vue, params.map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } }));
      // rendre peut être asynchrone (lecture des listes) : son nettoyage arrive plus tard ; si l'écran a déjà changé, on nettoie aussitôt.
      Promise.resolve(r).then(n => { if (typeof n !== 'function') return; if (moi === jeton) nettoyage = n; else n(); })
        .catch(e => { console.error(e); if (moi === jeton) vue.innerHTML = `<h1>Oups</h1><p class="carte" role="alert">${A.esc(e.message || 'Erreur inattendue.')}</p>`; });
    } catch (e) {
      console.error(e);
      vue.innerHTML = `<h1>Oups</h1><p class="carte">Cet écran n'a pas pu s'afficher. Revenez à <a href="#/accueil">l'accueil</a>.</p>`;
    }
    vue.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  A.router = router;
  /** Numéro de l'écran affiché : un écran asynchrone le compare après une attente pour ne pas écrire dans l'écran suivant. */
  A.jeton = () => jeton;
  A.aller = chemin => { if (location.hash === chemin) router(); else location.hash = chemin; };

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('onglets').innerHTML = Object.entries(ECRANS).filter(([, e]) => e.onglet)
      .map(([cle, e]) => `<a href="#/${cle}" data-ecran="${cle}">${A.icone(e.icone)}<span>${A.esc(e.onglet)}</span></a>`).join('');
    document.getElementById('lien-reglages').innerHTML = A.icone('reglages');
    // Le son n'est permis qu'après un geste : on prépare le moteur audio au premier toucher.
    const premierGeste = () => { window.tournette.effets.debloquer(); };
    document.addEventListener('pointerdown', premierGeste, { passive: true });
    document.addEventListener('keydown', premierGeste);
    window.addEventListener('hashchange', router);
    router();
    // Service worker : seulement en http(s) (pas en file://)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  });
})();
