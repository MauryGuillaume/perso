/* app.js — socle PWA (kit « Socle PWA » 2.0) adapté à Scoreo : routeur par #, écrans, appels à l'API, toast, feuille, service worker.
   Vanilla, sans build. Chaque écran : { titre, onglet?, icone?, parent?, rendre(racine, params) → nettoyage? }.
   Les écrans sont dans ecran-*.js (window.ECRANS_APP), chargés avant ce fichier. */
(function () {
  'use strict';
  const A = window.appli = window.appli || {};
  const NOM = 'Scoreo';

  /** Échappe une valeur avant de la mettre dans du HTML. À utiliser pour TOUTE donnée affichée. */
  A.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Appel à l'API du même serveur, par chemin relatif (/api/…). Scoreo n'en a pas besoin (tout reste sur le téléphone) : gardé du socle. */
  A.api = async function (chemin, options = {}) {
    const init = { method: options.method || 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (options.corps !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(options.corps); }
    let r;
    try { r = await fetch(chemin, init); } catch (e) { throw new Error('Pas de connexion. Réessaie dans un instant.'); }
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

  /* ---------- Icônes (traits ronds de 2 px, currentColor : même famille que les icônes du socle) ---------- */
  A.ICONES = {
    accueil: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
    liste: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8.5h8M8 12.5h8M8 16.5h5"/>',
    agenda: '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    compte: '<circle cx="9" cy="8.5" r="3.5"/><path d="M2.5 20c.8-3.6 3.4-5.5 6.5-5.5s5.7 1.9 6.5 5.5"/><path d="M16 5.2a3.3 3.3 0 0 1 0 6.6M18 14.8c1.9.7 3.1 2.4 3.5 5.2"/>',
    ajouter: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    moins: '<path d="M5 12h14"/>',
    crayon: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    corbeille: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    gauche: '<path d="m14.5 6-6 6 6 6"/>',
    droite: '<path d="m9.5 6 6 6-6 6"/>',
    haut: '<path d="m6 14.5 6-6 6 6"/>',
    bas: '<path d="m6 9.5 6 6 6-6"/>',
    cartes: '<rect x="3.5" y="6" width="10" height="14" rx="2" transform="rotate(-10 8.5 13)"/><rect x="10" y="4" width="10" height="14" rx="2" transform="rotate(8 15 11)"/><path d="M15.5 8.8l1 1.8-1.6 1.5"/>',
    de: '<rect x="4" y="4" width="16" height="16" rx="3.5"/><circle cx="8.5" cy="8.5" r="1"/><circle cx="15.5" cy="15.5" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="15.5" cy="8.5" r="1"/><circle cx="8.5" cy="15.5" r="1"/>',
    grille: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.5"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.5"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.5"/>',
    etoile: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    boule: '<circle cx="9" cy="13" r="6"/><path d="M4.5 9.5c2.5 1.5 6.5 1.5 9 0M3.5 14.5c3 1.6 8 1.6 11 0"/><circle cx="18.5" cy="8" r="2"/>',
    quille: '<path d="M10 3.5h4l.6 4.5-1.2 1.5 1.6 6L14 20.5h-4L9 15.5l1.6-6L9.4 8z"/><path d="M10.4 7h3.2"/>',
    cible: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    lettre: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M9 16l3-8 3 8M10.1 13.2h3.8"/>',
    pleinEcran: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    partager: '<circle cx="6" cy="12" r="2.5"/><circle cx="17.5" cy="6" r="2.5"/><circle cx="17.5" cy="18" r="2.5"/><path d="m8.2 10.8 7-3.6M8.2 13.2l7 3.6"/>',
    annuler: '<path d="M9 7 4.5 11.5 9 16"/><path d="M4.5 11.5H15a5 5 0 0 1 0 10h-3"/>',
    livre: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5"/>',
    trophee: '<path d="M7.5 4h9v5a4.5 4.5 0 0 1-9 0z"/><path d="M7.5 6H4.5a3 3 0 0 0 3 4.5M16.5 6h3a3 3 0 0 1-3 4.5M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z"/>',
    ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    copier: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    telecharger: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
    envoyer: '<path d="M12 20V9M7.5 13.5 12 9l4.5 4.5M5 4h14"/>',
    rejouer: '<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.5v4h-4"/>',
    stats: '<path d="M4 20h16"/><rect x="6" y="11" width="3" height="7" rx="1"/><rect x="11" y="6" width="3" height="12" rx="1"/><rect x="16" y="13" width="3" height="5" rx="1"/>',
    fermer: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  A.icone = (nom, classe) => `<svg class="ic${classe ? ' ' + classe : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${A.ICONES[nom] || ''}</svg>`;

  /* ---------- Feuille du bas (choix, confirmations) ---------- */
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
    (f.querySelector('[data-focus]') || f.querySelector('input, button:not([data-fermer]), a') || f.querySelector('button')).focus();
    return f;
  };
  /** Demande une confirmation ; renvoie une promesse (true si confirmé). */
  A.confirmer = function (titre, texte, libelle, danger) {
    return new Promise(resolve => {
      let fait = false;
      A.feuille(titre, `<p>${A.esc(texte)}</p><div class="actions"><button type="button" class="btn${danger ? ' btn-danger' : ''}" data-oui data-focus>${A.esc(libelle)}</button><button type="button" class="btn btn-discret" data-fermer>Annuler</button></div>`, f => {
        f.querySelector('[data-oui]').onclick = () => { fait = true; A.fermerFeuille(); resolve(true); };
        const obs = new MutationObserver(() => { if (!document.body.contains(f)) { obs.disconnect(); if (!fait) resolve(false); } });
        obs.observe(document.body, { childList: true });
      });
    });
  };

  /* ---------- Écrans ---------- */
  const ECRANS = window.ECRANS_APP || {};
  const DEFAUT = 'accueil';
  A.ECRANS = ECRANS;

  /* ---------- Routeur ---------- */
  let nettoyage = null;
  let tour = 0;
  function router() {
    const [cle, ...params] = location.hash.replace(/^#\/?/, '').split('/');
    const actuel = ECRANS[cle] ? cle : DEFAUT;
    const ecran = ECRANS[actuel];
    if (typeof nettoyage === 'function') nettoyage();
    nettoyage = null;
    A.fermerFeuille();
    const vue = document.getElementById('vue');
    vue.innerHTML = '';
    document.title = ecran.titre + ' · ' + NOM;
    const onglet = ecran.parent || actuel;
    document.querySelectorAll('#onglets a').forEach(a => { if (a.dataset.ecran === onglet) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const monTour = ++tour;
    const echec = e => {
      console.error(e);
      if (monTour !== tour) return;
      vue.innerHTML = `<h1>Oups</h1><p class="carte">Cet écran n'a pas pu s'afficher. Reviens à <a href="#/accueil">l'accueil</a>.</p>`;
    };
    try {
      const r = ecran.rendre(vue, params.map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } }), () => monTour === tour);
      if (r && typeof r.then === 'function') r.then(n => { if (monTour === tour) nettoyage = n; else if (typeof n === 'function') n(); }).catch(echec);
      else nettoyage = r;
    } catch (e) { echec(e); }
    vue.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  A.router = router;
  A.aller = function (hash) { if (location.hash === hash) router(); else location.hash = hash; };

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('onglets').innerHTML = Object.entries(ECRANS).filter(([, e]) => e.onglet)
      .map(([cle, e]) => `<a href="#/${cle}" data-ecran="${cle}">${A.icone(e.icone)}<span>${A.esc(e.onglet)}</span></a>`).join('');
    window.addEventListener('hashchange', router);
    router();
    // Service worker : seulement en http(s) (pas en file://)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  });
})();
