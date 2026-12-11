/* ecran-reglages.js — Cairn : Réglages (prénom, objectif, rythme, alerte hors trace, sons) et à propos. */
(function () {
  'use strict';
  const C = window.cairn, A = window.appli;
  const g = () => C.geo;
  const K = window.CAIRN_CONFIG;
  const E = window.ECRANS_APP = window.ECRANS_APP || {};

  E.reglages = {
    titre: 'Réglages', parent: 'accueil',
    rendre(racine) {
      const r = C.reglages();
      const seg = (nom, valeurs, actuelle) => `<div class="segments" role="group" aria-label="${A.esc(nom)}">${valeurs.map(([v, l]) =>
        `<button type="button" data-${nom}="${A.esc(v)}" aria-pressed="${String(v) === String(actuelle)}">${A.esc(l)}</button>`).join('')}</div>`;
      racine.innerHTML = `<p><a class="lien-retour" href="#/accueil">${A.icone('gauche')}Accueil</a></p>
        <h1>Réglages</h1>
        <form class="carte" data-form novalidate>
          <label class="champ"><span>Prénom (pour te saluer)</span><input name="prenom" maxlength="30" autocomplete="given-name" value="${A.esc(r.prenom)}"></label>
          <label class="champ"><span>Objectif de la semaine (km)</span><input name="objectif" type="number" inputmode="numeric" min="1" max="500" step="1" value="${A.esc(r.objectif_km)}" required></label>
          <p class="erreur" role="alert" data-err></p>
          <button class="btn">Enregistrer</button>
        </form>
        <section class="carte">
          <h2>Ton rythme</h2>
          <p class="doux">Pour la durée estimée (règle de Naismith : 5 km/h + 1 h par 600 m de montée).</p>
          ${seg('rythme', Object.entries(g().RYTHMES).map(([k, v]) => [k, `${v.nom}${v.facteur !== 1 ? ' ×' + String(v.facteur).replace('.', ',') : ''}`]), r.rythme)}
        </section>
        <section class="carte">
          <h2>En randonnée</h2>
          <p class="doux">Alerte si tu t'écartes de la trace de plus de :</p>
          ${seg('seuil', K.SEUILS_HORS_TRACE.map(s => [s, s + ' m']), r.seuil_hors_trace)}
          <label class="case"><input type="checkbox" data-case="sons" ${r.sons ? 'checked' : ''}> Son d'alerte</label>
          <label class="case"><input type="checkbox" data-case="vibration" ${r.vibration ? 'checked' : ''}> Vibration (Android)</label>
          <label class="case"><input type="checkbox" data-case="economie" ${r.economie ? 'checked' : ''}> Démarrer en mode économie (carte masquée, une position toutes les 10 s)</label>
          <button type="button" class="btn btn-discret" data-essai>${A.icone('alerte')}Tester l'alerte</button>
        </section>
        <section class="carte">
          <h2>Sécurité</h2>
          <p class="securite">${A.icone('alerte')}<span>${A.esc(C.ui.TEXTE_SECURITE)}</span></p>
          <p class="doux">${C.gps.arrierePlan() ? 'Suivi possible écran éteint.' : "Dans le navigateur, le suivi s'arrête si l'écran s'éteint : Cairn le garde allumé pendant la sortie. Le suivi écran éteint arrive avec l'app des stores."}</p>
        </section>
        <section class="carte">
          <h2>À propos</h2>
          <p>Cairn ${A.esc(K.VERSION)} · « Suis la trace, garde le cap ».</p>
          <p class="doux">Cartes et altitudes : © IGN, Géoplateforme, Licence Ouverte. Affichage : Leaflet 1.9.4 (licence BSD). Police : Inter (OFL).
          Tes itinéraires, sorties et cartes restent sur ce téléphone : aucun compte, aucun serveur.</p>
          <button type="button" class="btn btn-discret btn-alerte" data-effacer>${A.icone('corbeille')}Tout effacer</button>
        </section>`;
      const form = racine.querySelector('[data-form]');
      form.onsubmit = async e => {
        e.preventDefault();
        const obj = Number(form.objectif.value);
        const err = racine.querySelector('[data-err]');
        if (!Number.isFinite(obj) || obj < 1 || obj > 500) { err.textContent = "L'objectif doit être entre 1 et 500 km."; form.objectif.setAttribute('aria-invalid', 'true'); return; }
        err.textContent = ''; form.objectif.removeAttribute('aria-invalid');
        await C.regler({ prenom: form.prenom.value.trim().slice(0, 30), objectif_km: Math.round(obj) });
        A.toast('Enregistré.');
      };
      racine.querySelectorAll('[data-rythme]').forEach(b => {
        b.onclick = async () => { await C.regler({ rythme: b.dataset.rythme }); await C.recalculerDurees(); A.toast('Durées recalculées.'); A.router(); };
      });
      racine.querySelectorAll('[data-seuil]').forEach(b => { b.onclick = async () => { await C.regler({ seuil_hors_trace: Number(b.dataset.seuil) }); A.router(); }; });
      racine.querySelectorAll('[data-case]').forEach(c => { c.onchange = () => C.regler({ [c.dataset.case]: c.checked }); });
      racine.querySelector('[data-essai]').onclick = () => { C.gps.preparerSon(); C.gps.bip(3); A.toast('Voilà l’alerte hors trace.'); };
      racine.querySelector('[data-effacer]').onclick = async () => {
        if (!await A.confirmer('Tout effacer ?', 'Itinéraires, sorties, cartes hors ligne et réglages seront supprimés de ce téléphone. Exporte d’abord tes GPX si tu veux les garder.', 'Tout effacer', true)) return;
        if (C.telechargement) C.ign.annulerTelechargement();
        await C.toutEffacer();
        A.toast('Tout est effacé.');
        location.hash = '#/accueil';
      };
    }
  };
})();
