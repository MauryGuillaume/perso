/* app.js — socle PWA (kit « Socle PWA » 2.0) adapté à Cairn : routeur par #, écrans, appels à l'API, toast, feuille du bas,
   icônes, service worker. Vanilla, sans build. Chaque écran : { titre, onglet?, icone?, parent?, plein?, rendre(racine, params) → nettoyage? }.
   Les écrans sont dans ecran-*.js (window.ECRANS_APP), chargés avant ce fichier. */
(function () {
  'use strict';
  const A = window.appli = window.appli || {};
  const NOM = 'Cairn';

  /** Échappe une valeur avant de la mettre dans du HTML. À utiliser pour TOUTE donnée affichée. */
  A.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Appel à l'API du même serveur, par chemin relatif (/api/…). Cairn n'a pas de serveur à lui : gardé du socle pour la suite. */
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

  /* ---------- Icônes : traits épais (2,25 px), bouts arrondis, currentColor ---------- */
  A.ICONES = {
    accueil: '<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>',
    liste: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r=".6"/><circle cx="4.5" cy="12" r=".6"/><circle cx="4.5" cy="18" r=".6"/>',
    carte: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
    zone: '<path d="M12 3v11M7.5 9.5 12 14l4.5-4.5"/><path d="M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    reglages: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M2.5 12h3M18.5 12h3M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1"/>',
    ajouter: '<path d="M12 5v14M5 12h14"/>',
    importer: '<path d="M12 15V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    exporter: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4"/>',
    crayon: '<path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/>',
    corbeille: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5M14 11v5"/>',
    viseur: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
    couches: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    sport: '<circle cx="14" cy="4.5" r="1.8"/><path d="m9 21 3-6-2.5-3 1.5-4.5 3.5 3 3 1M7 10l2.5-2.5M12 15l3 6"/>',
    jouer: '<path d="M7 4.5v15l12-7.5z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    arret: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
    epingle: '<path d="M9 3h6l-1 6 3 3H7l3-3zM12 12v9"/>',
    annuler: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
    boucle: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
    enregistrer: '<path d="M5 12.5 10 17 19 7"/>',
    alerte: '<path d="M12 3 2.5 20h19z"/><path d="M12 10v4.5M12 17.5v.01"/>',
    batterie: '<rect x="3" y="7" width="16" height="10" rx="2"/><path d="M21.5 10.5v3M6.5 10.5v3"/>',
    montagne: '<path d="m3 19 6.5-11 4 6.5 2.5-3.5L21 19z"/>',
    horloge: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    gauche: '<path d="m14.5 6-6 6 6 6"/>',
    feu: '<path d="M12 21c-4 0-6.5-2.6-6.5-6 0-3.7 3.3-5.6 4-9.5 2 1.2 3.3 3 3.6 5 1-1 1.6-2.2 1.7-3.5 2 1.7 3.7 4.5 3.7 8 0 3.4-2.5 6-6.5 6z"/>',
    partager: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4M8.2 13.2l7.6 4"/>'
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
      <div class="feuille-entete"><h2 id="feuille-titre">${A.esc(titre)}</h2>${options.bloquee ? '' : '<button type="button" class="btn-rond" data-fermer aria-label="Fermer">✕</button>'}</div>${html}</div>`;
    fond.onclick = e => { if ((!options.bloquee && e.target === fond) || e.target.closest('[data-fermer]')) A.fermerFeuille(); };
    document.body.appendChild(fond);
    feuilleOuverte = { fond, retour: document.activeElement, bloquee: !!options.bloquee, apres: options.apres };
    document.addEventListener('keydown', echap);
    const f = fond.querySelector('.feuille');
    if (remplir) remplir(f);
    const cible = f.querySelector('[data-focus]') || f.querySelector('input, button, a');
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
  /** Demande un texte (renommer…) : renvoie une promesse (texte ou null). */
  A.demander = (titre, libelle, valeur, max) => new Promise(resolve => {
    let res = null;
    A.feuille(titre, `<form novalidate data-form><label class="champ"><span>${A.esc(libelle)}</span><input name="v" maxlength="${max || 80}" value="${A.esc(valeur || '')}" required data-focus></label>
      <p class="erreur" role="alert" data-err></p><div class="actions"><button class="btn">Enregistrer</button><button type="button" class="btn btn-discret" data-fermer>Annuler</button></div></form>`,
    f => {
      const form = f.querySelector('[data-form]');
      form.onsubmit = e => {
        e.preventDefault();
        const v = form.v.value.trim();
        if (!v) { f.querySelector('[data-err]').textContent = 'Écris un nom.'; form.v.setAttribute('aria-invalid', 'true'); return; }
        res = v; A.fermerFeuille();
      };
      form.v.select();
    }, { apres: () => resolve(res) });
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
    document.body.classList.toggle('plein-ecran', !!ecran.plein);
    document.title = ecran.titre + ' · ' + NOM;
    const onglet = ecran.parent || actuel;
    document.querySelectorAll('#onglets a').forEach(a => { if (a.dataset.ecran === onglet) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    const moi = vue.dataset.tour = String(Number(vue.dataset.tour || 0) + 1);
    try {
      const n = await ecran.rendre(vue, params.map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } }));
      if (vue.dataset.tour !== moi) { if (typeof n === 'function') n(); return; } // l'écran a changé pendant le chargement
      nettoyage = n;
    } catch (e) {
      console.error(e);
      vue.innerHTML = `<h1>Oups</h1><p class="carte">Cet écran n'a pas pu s'afficher. Reviens à <a href="#/accueil">l'accueil</a>.</p>`;
    }
    if (!ecran.plein) vue.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  A.router = router;
  /** Le rendu en cours est-il toujours celui de l'écran affiché ? (pour les chargements asynchrones) */
  A.tour = () => document.getElementById('vue').dataset.tour;

  document.addEventListener('DOMContentLoaded', async () => {
    document.getElementById('onglets').innerHTML = Object.entries(ECRANS).filter(([, e]) => e.onglet)
      .map(([cle, e]) => `<a href="#/${cle}" data-ecran="${cle}">${A.icone(e.icone)}<span>${A.esc(e.onglet)}</span></a>`).join('');
    try { await window.cairn.demarrer(); } catch (e) { console.error(e); A.toast("Stockage indisponible : tes itinéraires ne seront pas enregistrés."); }
    window.addEventListener('hashchange', router);
    router();
    // Service worker : seulement en http(s) (pas en file://)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  });
})();
