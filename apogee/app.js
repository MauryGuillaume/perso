/* app.js — socle PWA (kit « Socle PWA » 2.0) adapté à Apogée : routeur par #, écrans, appels à l'API, toast, feuille du bas,
   icônes, service worker. Vanilla, sans build. Chaque écran : { titre, onglet?, icone?, parent?, rendre(racine, params) → nettoyage? }.
   Les écrans sont dans ecran-*.js (window.ECRANS_APP), chargés avant ce fichier. */
(function () {
  'use strict';
  const A = window.appli = window.appli || {};
  const NOM = 'Apogée';

  /** Échappe une valeur avant de la mettre dans du HTML. À utiliser pour TOUTE donnée affichée. */
  A.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Appel à l'API du même serveur, par chemin relatif (/api/…). Apogée n'a pas de serveur : gardé du socle pour la suite. */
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
    clearTimeout(timerToast); timerToast = setTimeout(() => { t.hidden = true; }, action ? 6500 : 3500);
  };

  /* ---------- Icônes : traits réguliers de 1,75 px, angles légèrement arrondis, currentColor (copie dans icones/) ---------- */
  A.ICONES = {
    accueil: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    liste: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".8"/><circle cx="4.5" cy="12" r=".8"/><circle cx="4.5" cy="18" r=".8"/>',
    agenda: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h3"/>',
    coeur: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
    reglages: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
    ajouter: '<path d="M12 5v14M5 12h14"/>',
    photo: '<path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    carte: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M3.5 9.2h17M3.5 14.8h17M9.2 3.5v17M14.8 3.5v17"/>',
    crayon: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    corbeille: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    exporter: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    importer: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    verre: '<path d="M7 3.5h10l-.6 5.2a4.4 4.4 0 0 1-8.8 0z"/><path d="M12 13.2v6.3M8.5 20.5h7M7.4 7.5h9.2"/>',
    bouteille: '<path d="M10 2.8h4M10.5 2.8v4.4c0 1-2.5 2.3-2.5 4.6v8.4a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1v-8.4c0-2.3-2.5-3.6-2.5-4.6V2.8"/><path d="M8 13.5h8"/>',
    alerte: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    etoile: '<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
    gauche: '<path d="m14.5 6-6 6 6 6"/>',
    droite: '<path d="m9.5 6 6 6-6 6"/>',
    recherche: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    cadeau: '<rect x="3.5" y="8.5" width="17" height="4" rx="1"/><path d="M5 12.5V20h14v-7.5M12 8.5V20M12 8.5C10.5 5 7 4.5 7 6.8S10.3 8.5 12 8.5zM12 8.5c1.5-3.5 5-4 5-1.7S13.7 8.5 12 8.5z"/>',
    deplacer: '<path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/>',
    sablier: '<path d="M6.5 3.5h11M6.5 20.5h11M7.5 3.5c0 4.5 4.5 5.8 4.5 8.5s-4.5 4-4.5 8.5M16.5 3.5c0 4.5-4.5 5.8-4.5 8.5s4.5 4 4.5 8.5"/>',
    plat: '<path d="M3 16.5h18M4.5 16.5a7.5 7.5 0 0 1 15 0M12 7.5V6M9.5 6h5"/><path d="M5 19.5h14"/>',
    livre: '<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5h12v15h-12a2 2 0 0 0-2 2z"/><path d="M4.5 20.5a2 2 0 0 1 2-2h12v2.5h-12a2 2 0 0 1-2-.5zM9 7.5h6"/>',
    fermer: '<path d="M6 6l12 12M18 6 6 18"/>'
  };
  A.icone = (nom, classe) => `<svg class="ic${classe ? ' ' + classe : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${A.ICONES[nom] || ''}</svg>`;

  /* ---------- Feuille du bas (choix, confirmations, formulaires courts) ---------- */
  let feuilleOuverte = null;
  A.fermerFeuille = function () {
    if (!feuilleOuverte) return;
    const { fond, retour, apres } = feuilleOuverte;
    feuilleOuverte = null;
    fond.remove();
    document.removeEventListener('keydown', echap);
    if (retour && document.body.contains(retour)) retour.focus();
    if (apres) apres();
  };
  function echap(e) { if (e.key === 'Escape' && feuilleOuverte && !feuilleOuverte.bloquee) A.fermerFeuille(); }
  /** Ouvre une feuille ; remplir(feuille) branche ses boutons. options.bloquee : pas de fermeture par le fond ou Échap. */
  A.feuille = function (titre, html, remplir, options = {}) {
    A.fermerFeuille();
    const fond = document.createElement('div');
    fond.className = 'feuille-fond';
    fond.innerHTML = `<div class="feuille" role="dialog" aria-modal="true" aria-labelledby="feuille-titre">
      <div class="feuille-entete"><h2 id="feuille-titre">${A.esc(titre)}</h2>${options.bloquee ? '' : `<button type="button" class="btn-rond" data-fermer aria-label="Fermer">${A.icone('fermer')}</button>`}</div>${html}</div>`;
    fond.onclick = e => { if ((!options.bloquee && e.target === fond) || e.target.closest('[data-fermer]')) A.fermerFeuille(); };
    document.body.appendChild(fond);
    feuilleOuverte = { fond, retour: document.activeElement, bloquee: !!options.bloquee, apres: options.apres };
    document.addEventListener('keydown', echap);
    const f = fond.querySelector('.feuille');
    if (remplir) remplir(f);
    const cible = f.querySelector('[data-focus]') || f.querySelector('input, select, button:not([data-fermer]), a') || f.querySelector('button');
    if (cible) cible.focus();
    return f;
  };
  /** Confirmation simple : renvoie une promesse (true si l'action est confirmée). */
  A.confirmer = (titre, texte, libelle, danger) => new Promise(resolve => {
    let ok = false;
    A.feuille(titre, `<p>${A.esc(texte)}</p><div class="actions"><button type="button" class="btn${danger ? ' btn-danger' : ''}" data-ok>${A.esc(libelle)}</button>
      <button type="button" class="btn btn-discret" data-fermer data-focus>Annuler</button></div>`,
    f => { f.querySelector('[data-ok]').onclick = () => { ok = true; A.fermerFeuille(); }; }, { apres: () => resolve(ok) });
  });

  /* ---------- Écrans ---------- */
  const ECRANS = window.ECRANS_APP || {};
  const DEFAUT = 'accueil';
  A.ECRANS = ECRANS;

  /* ---------- Routeur ---------- */
  let nettoyage = null;
  async function router() {
    const [cle, ...params] = location.hash.replace(/^#\/?/, '').split('/');
    const actuel = ECRANS[cle] ? cle : DEFAUT;
    const ecran = ECRANS[actuel];
    if (typeof nettoyage === 'function') { try { nettoyage(); } catch (e) { console.error(e); } }
    nettoyage = null;
    A.fermerFeuille();
    const vue = document.getElementById('vue');
    vue.innerHTML = '';
    const titre = typeof ecran.titre === 'function' ? ecran.titre(params) : ecran.titre;
    document.title = titre + ' · ' + NOM;
    const onglet = ecran.parent || actuel;
    document.querySelectorAll('#onglets a').forEach(a => { if (a.dataset.ecran === onglet) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const moi = vue.dataset.tour = String(Number(vue.dataset.tour || 0) + 1);
    try {
      const n = await ecran.rendre(vue, params.map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } }));
      if (vue.dataset.tour !== moi) { if (typeof n === 'function') n(); return; } // l'écran a changé pendant le chargement
      nettoyage = n;
    } catch (e) {
      console.error(e);
      vue.innerHTML = `<h1>Oups</h1><p class="carte">Cet écran n’a pas pu s’afficher. Revenez à <a href="#/accueil">l’accueil</a>.</p>`;
    }
    vue.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  A.router = router;
  /** Le rendu en cours est-il toujours celui de l'écran affiché ? (pour les chargements asynchrones) */
  A.tour = () => document.getElementById('vue').dataset.tour;
  /** Redessine l'écran courant sans changer d'adresse (après une modification). */
  A.rafraichir = () => router();

  document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('onglets').innerHTML = Object.entries(ECRANS).filter(([, e]) => e.onglet)
      .map(([cle, e]) => `<a href="#/${cle}" data-ecran="${cle}">${A.icone(e.icone)}<span>${A.esc(e.onglet)}</span><b class="onglet-pastille" data-pastille="${cle}" hidden></b></a>`).join('');
    try { await window.apogee.demarrer(); } catch (e) { console.error(e); A.toast('Stockage indisponible : votre cave ne sera pas enregistrée sur cet appareil.'); }
    window.addEventListener('hashchange', router);
    router();
    // Service worker : seulement en http(s) (pas en file://)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  });
})();
