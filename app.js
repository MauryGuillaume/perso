/* app.js — socle PWA (kit « Socle PWA » 2.0) adapté à PasAPas : routeur par #, écrans, toast, feuille du bas, icônes, service worker.
   Vanilla, sans build. Chaque écran : { titre, onglet?, icone?, parent?, libre?, rendre(racine, params) → nettoyage? }.
   Les écrans sont dans ecran-*.js (window.ECRANS_APP), chargés avant ce fichier. PasAPas n'a pas de serveur : appli.api reste inutilisé. */
(function () {
  'use strict';
  const A = window.appli = window.appli || {};
  const NOM = 'PasAPas';

  /** Échappe une valeur avant de la mettre dans du HTML. À utiliser pour TOUTE donnée affichée. */
  A.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Appel à l'API du même serveur (/api/…), gardé du socle. INUTILISÉ : PasAPas n'envoie rien, les données de santé restent sur le téléphone. */
  A.api = async function (chemin, options = {}) {
    const init = { method: options.method || 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (options.corps !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(options.corps); }
    let r;
    try { r = await fetch(chemin, init); } catch (e) { throw new Error('Pas de connexion. Réessayez dans un instant.'); }
    const d = r.headers.get('content-type') && r.headers.get('content-type').includes('json') ? await r.json() : null;
    if (!r.ok) throw new Error((d && d.erreur) || `Erreur ${r.status}`);
    return d;
  };

  /** Toast : un texte, et au besoin un bouton (ex. « Annuler »). */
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
    clearTimeout(timerToast); timerToast = setTimeout(() => { t.hidden = true; }, action ? 7000 : 3500);
  };

  /* ---------- Icônes : traits épais de 2,25 px, bouts arrondis (ambiance Sport), currentColor ---------- */
  A.ICONES = {
    accueil: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    blessures: '<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-45 12 12)"/><path d="M10.5 10.5h.01M13.5 13.5h.01M13.5 10.5h.01M10.5 13.5h.01"/>',
    exercices: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    suivi: '<path d="M3.5 19.5h17"/><path d="m4.5 15 4-4.5 3.5 3 6.5-7"/><path d="M15 6.5h3.5V10"/>',
    reglages: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
    ajouter: '<path d="M12 5v14M5 12h14"/>',
    fermer: '<path d="M6 6l12 12M18 6 6 18"/>',
    gauche: '<path d="m14.5 6-6 6 6 6"/>',
    droite: '<path d="m9.5 6 6 6-6 6"/>',
    lecture: '<path d="M7 4.5v15l12-7.5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    passer: '<path d="m5 5 8 7-8 7zM18 5v14"/>',
    alerte: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    telephone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1.5 1.5 0 0 1-1.6 1.5A17 17 0 0 1 3.5 5.6 1.5 1.5 0 0 1 5 4"/>',
    imprimer: '<path d="M7 9V3.5h10V9M7 17.5H4.5v-7a1.5 1.5 0 0 1 1.5-1.5h12a1.5 1.5 0 0 1 1.5 1.5v7H17"/><path d="M7 14h10v6.5H7z"/>',
    exporter: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    importer: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    corbeille: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    crayon: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    recherche: '<circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/>',
    livre: '<path d="M4.5 5.5A2 2 0 0 1 6.5 3.5h12v15h-12a2 2 0 0 0-2 2z"/><path d="M4.5 20.5a2 2 0 0 1 2-2h12v2.5h-12a2 2 0 0 1-2-.5zM9 7.5h6"/>',
    test: '<path d="M9 3.5h6M10 3.5v6L5 19a1.2 1.2 0 0 0 1 1.5h12a1.2 1.2 0 0 0 1-1.5l-5-9.5v-6"/><path d="M7.5 15h9"/>',
    coche: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    kine: '<circle cx="12" cy="6" r="2.5"/><path d="M6 21v-5.5a6 6 0 0 1 12 0V21M12 11.5v5M9.5 14h5"/>',
    /* Pictogrammes des catégories d'exercices (illustration de la 1.0) */
    renforcement: '<path d="M6.5 7v10M17.5 7v10M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
    mobilite: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4.5v4h-4"/>',
    etirement: '<circle cx="15.5" cy="4.5" r="1.8"/><path d="M4 20l5-6 4 1.5L15 8l5 3M9 14l-2-5 6 0"/>',
    'auto-massage': '<rect x="3" y="9" width="18" height="6" rx="3"/><path d="M7 9v6M11 9v6M15 9v6"/>',
    proprioception: '<circle cx="12" cy="4.5" r="1.8"/><path d="M12 7v7l-3 6.5M12 10.5l-5 1.5M12 10.5l5 1.5M12 14l2 1.5"/><path d="M4 21h16"/>',
    'controle-moteur': '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".8"/>',
    cardio: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/><path d="M5 12h3l1.5-2.5 2 5 1.5-2.5h6"/>',
    neurodynamique: '<path d="M3 12c2-4 4-4 6 0s4 4 6 0 4-4 6 0"/>',
    pliometrie: '<circle cx="12" cy="4" r="1.8"/><path d="M12 6.5v6M8 9l4 2 4-2M9 17l3-4.5 3 4.5"/><path d="M5 21h14"/>',
    reathletisation: '<circle cx="15" cy="4.5" r="1.8"/><path d="M9 21l2.5-5.5L14.5 18v3M11.5 15.5l1-5 3 2.5 3-1M12.5 10.5 9 9.5l-3 2.5"/>',
    respiration: '<path d="M4 9h10a3 3 0 1 0-3-3M4 13h14a3 3 0 1 1-3 3M4 17h6"/>'
  };
  A.icone = (nom, classe) => `<svg class="ic${classe ? ' ' + classe : ''}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${A.ICONES[nom] || A.ICONES.renforcement}</svg>`;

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
    fond.innerHTML = `<div class="feuille${options.alerte ? ' feuille-alerte' : ''}" role="dialog" aria-modal="true" aria-labelledby="feuille-titre">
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
    let [cle, ...params] = location.hash.replace(/^#\/?/, '').split('/');
    // Premier lancement : l'avertissement doit être lu et accepté avant tout (sauf À propos)
    if (!window.pap.accepte() && cle !== 'bienvenue' && cle !== 'apropos') { location.replace('#/bienvenue'); return; }
    const actuel = ECRANS[cle] ? cle : DEFAUT;
    const ecran = ECRANS[actuel];
    if (typeof nettoyage === 'function') { try { nettoyage(); } catch (e) { console.error(e); } }
    nettoyage = null;
    A.fermerFeuille();
    const vue = document.getElementById('vue');
    vue.innerHTML = '';
    document.body.dataset.ecran = actuel;
    const titre = typeof ecran.titre === 'function' ? ecran.titre(params) : ecran.titre;
    document.title = titre + ' · ' + NOM;
    const onglet = ecran.parent || actuel;
    document.querySelectorAll('#onglets a').forEach(a => { if (a.dataset.ecran === onglet) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.getElementById('onglets').hidden = !!ecran.sansOnglets;
    const moi = vue.dataset.tour = String(Number(vue.dataset.tour || 0) + 1);
    try {
      const n = await ecran.rendre(vue, params.map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } }));
      if (vue.dataset.tour !== moi) { if (typeof n === 'function') n(); return; } // l'écran a changé pendant le chargement
      nettoyage = n;
    } catch (e) {
      console.error(e);
      vue.innerHTML = `<h1>Oups</h1><p class="carte">Cet écran n’a pas pu s’afficher. Revenez à <a href="#/accueil">Aujourd’hui</a>.</p>`;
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
      .map(([cle, e]) => `<a href="#/${cle}" data-ecran="${cle}">${A.icone(e.icone)}<span>${A.esc(e.onglet)}</span></a>`).join('');
    try { await window.pap.demarrer(); } catch (e) { console.error(e); A.toast('Stockage indisponible : vos données ne seront pas enregistrées sur cet appareil.'); }
    window.addEventListener('hashchange', router);
    router();
    // Service worker : seulement en http(s) (pas en file://)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  });
})();
