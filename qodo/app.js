/* app.js — Qodo sur le socle PWA (kit « Socle PWA » v2.0) : routeur par #, écrans, appels à l'API, toast, service worker.
   Vanilla, sans build. Chaque écran : { titre, onglet?, icone?, rendre(racine, params) → nettoyage? }
   Les écrans sont dans ecran-<nom>.js (window.ECRANS_APP), chargés avant ce fichier. */
(function () {
  'use strict';
  const A = window.appli = {};
  const NOM_APP = 'Qodo';

  /** Échappe une valeur avant de la mettre dans du HTML. À utiliser pour TOUTE donnée affichée. */
  A.esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /** Appel à l'API du même serveur, par chemin relatif (/api/…). Qodo n'a pas de serveur : gardé pour une évolution. */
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

  /** Pictogramme SVG statique (qodo-icones.js). */
  A.ico = nom => (window.QODO_ICONES || {})[nom] || '';

  /** Copie un texte dans le presse-papiers, avec toast. */
  A.copier = async function (texte, message = 'Copié') {
    try {
      await navigator.clipboard.writeText(texte);
      A.toast(message);
    } catch (e) {
      const zone = document.createElement('textarea');
      zone.value = texte; zone.setAttribute('readonly', ''); zone.className = 'cache-visuel';
      document.body.appendChild(zone); zone.select();
      const ok = document.execCommand && document.execCommand('copy');
      zone.remove();
      A.toast(ok ? message : 'Copie impossible sur ce navigateur');
    }
  };

  /** Partage natif (texte ou fichier). Renvoie false si le partage n'est pas disponible. */
  A.peutPartager = () => typeof navigator.share === 'function';
  A.partager = async function (donnees) {
    if (!A.peutPartager()) return false;
    if (donnees.files && !(navigator.canShare && navigator.canShare({ files: donnees.files }))) return false;
    try { await navigator.share(donnees); } catch (e) { if (e.name !== 'AbortError') A.toast('Partage impossible'); }
    return true;
  };

  const formatDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const formatHeure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' });
  /** Date lisible : « Aujourd'hui, 11:20 », « Hier, 09:02 » ou « 3 nov. 2026, 11:20 ». */
  A.date = function (iso) {
    const d = new Date(iso);
    if (isNaN(d)) return '';
    const jour = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const ecart = Math.round((jour(new Date()) - jour(d)) / 86400000);
    if (ecart === 0) return 'Aujourd’hui, ' + formatHeure.format(d);
    if (ecart === 1) return 'Hier, ' + formatHeure.format(d);
    return formatDate.format(d);
  };

  /* ---------- Écrans (fichiers ecran-*.js) ---------- */
  const ECRANS = window.ECRANS_APP || {};
  const ORDRE = ['scanner', 'creer', 'historique'];
  const DEFAUT = 'scanner';

  /* ---------- Routeur ---------- */
  let nettoyage = null;
  function router() {
    const [cle, ...params] = location.hash.replace(/^#\/?/, '').split('?')[0].split('/');
    const ecran = ECRANS[cle] || ECRANS[DEFAUT];
    const actif = ECRANS[cle] ? cle : DEFAUT;
    if (typeof nettoyage === 'function') { try { nettoyage(); } catch (e) { console.error(e); } }
    nettoyage = null;
    const vue = document.getElementById('vue');
    vue.innerHTML = '';
    document.getElementById('titre').textContent = ecran.titre;
    document.title = ecran.titre + ' · ' + NOM_APP;
    const onglet = ecran.ongletParent || actif;
    document.querySelectorAll('#onglets a').forEach(a => {
      if (a.dataset.ecran === onglet) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    nettoyage = ecran.rendre(vue, params.map(p => { try { return decodeURIComponent(p); } catch (e) { return p; } }));
    vue.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }
  A.aller = chemin => { if (location.hash === chemin) router(); else location.hash = chemin; };

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('onglets').innerHTML = ORDRE.filter(cle => ECRANS[cle] && ECRANS[cle].onglet)
      .map(cle => `<a href="#/${cle}" data-ecran="${cle}">${A.ico(ECRANS[cle].icone)}<span>${A.esc(ECRANS[cle].onglet)}</span></a>`).join('');
    window.addEventListener('hashchange', router);
    router();
    // Service worker : seulement en http(s) (pas en file://)
    if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
  });
})();
