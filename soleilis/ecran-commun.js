/* ecran-commun.js — Soleilis : morceaux partagés par les écrans (choix du lieu, attente de la position). */
(function () {
  'use strict';
  const S = window.soleilis = window.soleilis || {};
  const A = window.appli = window.appli || {};
  const ui = S.ui = {};

  /** Bouton du lieu actif, à placer sous le grand titre. */
  ui.pastilleLieu = function () {
    const l = S.lieuActif();
    const nom = S.lieuActifId() === 'position' ? 'Ma position' : (l ? l.nom : 'Choisir un lieu');
    return `<button type="button" class="lieu-pastille" data-choisir-lieu aria-haspopup="dialog">${A.icone(S.lieuActifId() === 'position' ? 'viseur' : 'lieu')}<span>${A.esc(nom)}</span><span class="lieu-fleche" aria-hidden="true">▾</span></button>`;
  };

  /** Ouvre la liste des lieux pour en changer. */
  ui.choisirLieu = function () {
    const actif = S.lieuActifId();
    const ligne = (id, nom, detail, icone) => `<li><button type="button" class="choix-lieu" data-id="${A.esc(id)}"${id === actif ? ' aria-current="true"' : ''}>
      ${A.icone(icone)}<span class="pousse"><b>${A.esc(nom)}</b><span class="doux">${A.esc(detail)}</span></span>${id === actif ? '<span class="pastille">Actif</span>' : ''}</button></li>`;
    const pos = S.position;
    const detailPos = pos.etat === 'ok' && pos.lieu ? S.coord(pos.lieu.latitude, pos.lieu.longitude) : pos.etat === 'refusee' ? 'Position non autorisée' : 'Position du téléphone';
    const html = `<ul class="liste">${ligne('position', 'Ma position', detailPos, 'viseur')}${S.lieux().map(l => ligne(l.id, l.nom, S.coord(l.latitude, l.longitude), 'lieu')).join('')}</ul>
      <div class="actions"><a class="btn btn-secondaire" href="#/lieu" data-fermer>${A.icone('ajouter')}Ajouter un lieu</a><a class="btn btn-discret" href="#/lieux" data-fermer>Gérer les lieux</a></div>`;
    A.feuille('Choisir un lieu', html, f => {
      f.querySelectorAll('[data-id]').forEach(b => {
        b.onclick = () => {
          S.choisirLieu(b.dataset.id);
          if (b.dataset.id === 'position') S.localiser(true);
          A.fermerFeuille();
          A.toast(b.dataset.id === 'position' ? 'Lieu : ma position' : 'Lieu : ' + S.lieu(b.dataset.id).nom);
        };
      });
      const cur = f.querySelector('[aria-current]');
      if (cur) cur.setAttribute('data-focus', '');
    });
  };

  /** Branche le bouton du lieu dans un écran. */
  ui.brancher = function (racine) {
    racine.querySelectorAll('[data-choisir-lieu]').forEach(b => { b.onclick = ui.choisirLieu; });
  };

  /** Rappelle rendre() quand le lieu ou la position change ; lance la localisation si besoin. Renvoie le nettoyage. */
  ui.suivre = function (rendre) {
    const stops = [S.ecouter('lieux', rendre), S.ecouter('position', rendre)];
    if (S.lieuActifId() === 'position' && S.position.etat !== 'ok' && S.position.etat !== 'recherche') S.localiser();
    return () => stops.forEach(s => s());
  };

  /** Si aucun lieu n'est encore connu, affiche l'attente ou le refus et renvoie true. */
  ui.sansLieu = function (racine, titre) {
    if (S.lieuActif()) return false;
    const p = S.position;
    const attente = p.etat === 'recherche' || p.etat === 'inconnue';
    racine.innerHTML = `<h1>${A.esc(titre)}</h1>${ui.pastilleLieu()}
      <div class="carte vide-carte">
        <span class="illustration" aria-hidden="true"></span>
        ${attente ? `<p class="centre-texte" role="status">Recherche de votre position…</p><p class="doux centre-texte">Le téléphone peut vous demander l'autorisation : elle sert seulement à calculer les heures, rien ne quitte l'appareil.</p>`
          : `<p class="centre-texte" role="alert">${A.esc(p.message || 'Position indisponible.')}</p>
             <div class="actions actions-centre"><button type="button" class="btn" data-reessayer>${A.icone('viseur')}Réessayer</button><a class="btn btn-secondaire" href="#/lieu">${A.icone('lieu')}Choisir un lieu</a></div>`}
      </div>`;
    ui.brancher(racine);
    const r = racine.querySelector('[data-reessayer]');
    if (r) r.onclick = () => S.localiser(true);
    return true;
  };
})();
