/* app.js — socle PWA (kit « Socle PWA ») : routeur par #, écrans, appels à l'API, toast, service worker.
   Vanilla, sans build. Chaque écran : { titre, onglet?, icone?, pleinEcran?, rendre(racine, params) → nettoyage? }
   Respiraly : les écrans sont dans ecran-<nom>.js (window.ECRANS_APP), chargés avant ce fichier.
   Options d'écran propres à Respiraly : pleinEcran (sans barre ni onglets), sansOnglets. */
(function () {
  'use strict';
  const A = window.appli = {};
  const NOM_APP = 'Respiraly';

  /** Échappe une valeur avant de la mettre dans du HTML. À utiliser pour TOUTE donnée affichée. */
  A.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Appel à l'API du même serveur, par chemin relatif (/api/…). Respiraly n'a pas de serveur : gardé pour une version future. */
  A.api = async function (chemin, options = {}) {
    const init = { method: options.method || 'GET', credentials: 'same-origin', headers: { Accept: 'application/json' } };
    if (options.corps !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(options.corps); }
    let r;
    try { r = await fetch(chemin, init); } catch (e) { throw new Error('Pas de connexion. Réessaie dans un instant.'); }
    const d = r.headers.get('content-type') && r.headers.get('content-type').includes('json') ? await r.json() : null;
    if (!r.ok) throw new Error((d && d.erreur) || `Erreur ${r.status}`);
    return d;
  };

  let timerToast;
  A.toast = function (texte) {
    const t = document.getElementById('toast');
    t.textContent = texte; t.hidden = false;
    clearTimeout(timerToast); timerToast = setTimeout(() => { t.hidden = true; }, 3500);
  };

  /** Numéro de l'affichage en cours : un écran asynchrone vérifie qu'il est toujours affiché après chaque attente. */
  A.jeton = 0;
  A.actif = jeton => jeton === A.jeton;

  /* ---------- Écrans (fichiers ecran-*.js) ---------- */
  const ECRANS = window.ECRANS_APP || {};
  const ORDRE_ONGLETS = ['accueil', 'programmes', 'historique', 'reglages'];
  const DEFAUT = 'accueil';
  // Onglet mis en avant pour les écrans secondaires
  const PARENT = { exercices: 'accueil', comprendre: 'accueil', fiche: 'accueil', programme: 'programmes', fin: 'accueil' };

  /** Thème : auto (celui du téléphone), clair ou sombre. Met aussi à jour la couleur de la barre du navigateur. */
  A.appliquerTheme = function (theme) {
    const racine = document.documentElement;
    if (theme === 'clair' || theme === 'sombre') racine.dataset.theme = theme; else delete racine.dataset.theme;
    const sombre = theme === 'sombre' || (theme !== 'clair' && window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', getComputedStyle(racine).getPropertyValue(sombre ? '--barre-sombre' : '--barre-claire').trim() || meta.getAttribute('content'));
  };
  let bienvenueFaite = true;

  /* ---------- Routeur ---------- */
  let nettoyage = null;
  function router() {
    const [cle, ...params] = location.hash.replace(/^#\/?/, '').split('/');
    // Première ouverture : présentation d'abord (sauf lien direct vers une séance, par exemple un raccourci)
    if (!bienvenueFaite && cle !== 'bienvenue' && cle !== 'seance') { bienvenueFaite = true; location.replace('#/bienvenue'); return; }
    if (cle === 'bienvenue') bienvenueFaite = true;
    const ecran = ECRANS[cle] || ECRANS[DEFAUT];
    if (typeof nettoyage === 'function') nettoyage();
    nettoyage = null;
    A.jeton++;
    const vue = document.getElementById('vue');
    vue.innerHTML = '';
    document.body.classList.toggle('plein-ecran', !!ecran.pleinEcran);
    document.body.classList.toggle('sans-onglets', !!ecran.sansOnglets);
    document.getElementById('titre').textContent = ecran.titre;
    document.title = ecran.titre + ' · ' + NOM_APP;
    document.querySelectorAll('#onglets a').forEach(a => a.toggleAttribute('aria-current', a.dataset.ecran === (ECRANS[cle] ? (PARENT[cle] || cle) : DEFAUT)));
    document.querySelectorAll('#onglets a[aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
    const retour = ecran.rendre(vue, params.map(decodeURIComponent));
    const jeton = A.jeton;
    // rendre peut être asynchrone : sa fonction de nettoyage arrive alors plus tard
    Promise.resolve(retour).then(f => {
      if (typeof f !== 'function') return;
      if (A.actif(jeton)) nettoyage = f; else f();
    }).catch(e => { console.error(e); if (A.actif(jeton)) A.toast('Une erreur est survenue. Réessayez.'); });
    vue.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Onglets : libellé échappé, icône SVG statique déclarée par l'écran
    document.getElementById('onglets').innerHTML = ORDRE_ONGLETS.filter(cle => ECRANS[cle] && ECRANS[cle].onglet)
      .map(cle => `<a href="#/${cle}" data-ecran="${A.esc(cle)}">${ECRANS[cle].icone || ''}<span>${A.esc(ECRANS[cle].onglet)}</span></a>`).join('');
    window.addEventListener('hashchange', router);
    if (window.matchMedia) matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => window.respi.reglages.lire().then(r => A.appliquerTheme(r.theme)).catch(() => {}));
    window.respi.reglages.lire()
      .then(r => { bienvenueFaite = !!r.bienvenue; A.appliquerTheme(r.theme); })
      .catch(() => {})
      .then(router);
    // Service worker : seulement en http(s) (pas en file://)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
    // Rappels du jour (quand l'app est ouverte ou en arrière-plan)
    window.respi.reglages.lire().then(r => window.respi.rappels.planifier(r)).catch(() => {});
  });
})();
