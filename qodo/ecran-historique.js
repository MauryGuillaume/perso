/* ecran-historique.js — Historique local (IndexedDB) : codes scannés et créés, du plus récent au plus ancien. */
(function () {
  'use strict';
  const FILTRES = { tous: 'Tous', scan: 'Scannés', creation: 'Créés' };
  let filtreCourant = 'tous'; // gardé le temps de la session

  (window.ECRANS_APP = window.ECRANS_APP || {}).historique = {
    titre: 'Historique', onglet: 'Historique', icone: 'historique',
    rendre(racine) {
      const A = window.appli, D = window.qodoDonnees, AN = window.qodoAnalyse;
      let actif = true, elements = [];

      racine.innerHTML = `
        <h1 class="titre">Historique</h1>
        <div class="filtres" role="group" aria-label="Filtrer l’historique">
          ${Object.entries(FILTRES).map(([k, v]) => `<button type="button" data-filtre="${k}" aria-pressed="${k === filtreCourant}">${A.esc(v)}</button>`).join('')}
        </div>
        <div id="contenu"><p class="doux">Chargement…</p></div>
        <p class="doux" id="info"></p>`;
      const contenu = racine.querySelector('#contenu');

      function afficher() {
        const visibles = elements.filter(e => filtreCourant === 'tous' || e.origine === filtreCourant);
        if (!elements.length) {
          contenu.innerHTML = `<div class="carte vide">${A.ico('historique')}<p><strong>Aucun code pour l’instant</strong></p>
            <p class="doux">Les codes que vous scannez ou créez apparaissent ici. Ils restent sur ce téléphone.</p>
            <div class="actions"><a class="btn" href="#/scanner">${A.ico('scanner')}<span>Scanner</span></a><a class="btn btn-secondaire" href="#/creer">${A.ico('creer')}<span>Créer</span></a></div></div>`;
          return;
        }
        if (!visibles.length) { contenu.innerHTML = `<div class="carte vide"><p class="doux">Aucun code ${filtreCourant === 'scan' ? 'scanné' : 'créé'}.</p></div>`; return; }
        contenu.innerHTML = `<ul class="liste carte histo">${visibles.map(e => {
          const r = AN.resume(e.contenu, e.type);
          const cible = e.origine === 'creation' && (e.type === 'lien' || e.type === 'wifi') ? `#/creer/${e.type}/${e.id}` : `#/resultat/${e.id}`;
          const pastille = r.verdict === 'verifier' ? '<span class="pastille">À vérifier</span>' : r.verdict === 'bloque' ? '<span class="pastille pastille-danger">Bloqué</span>' : '';
          return `<li>
            <a href="${A.esc(cible)}"><span class="histo-icone">${A.ico(e.type)}</span>
              <span class="histo-texte"><span class="histo-titre">${A.esc(r.titre)}${pastille}</span>
              <span class="histo-detail">${e.origine === 'creation' ? 'Créé' : 'Scanné'} · ${A.esc(A.date(e.date))} · ${A.esc(r.detail)}</span></span></a>
            <button class="histo-suppr" type="button" data-suppr="${A.esc(e.id)}" aria-label="Supprimer ${A.esc(r.titre)}">${A.ico('supprimer')}</button></li>`;
        }).join('')}</ul>
        <div class="actions"><button class="btn btn-danger" type="button" id="tout">${A.ico('supprimer')}<span>Tout effacer</span></button></div>
        <div class="confirmation" id="conf-tout" hidden><p>Effacer les ${elements.length} codes de l’historique ? C’est définitif.</p>
          <div class="actions"><button class="btn btn-risque" type="button" id="oui-tout">Oui, tout effacer</button><button class="btn btn-secondaire" type="button" id="non-tout">Annuler</button></div></div>`;

        contenu.querySelectorAll('[data-suppr]').forEach(b => {
          b.onclick = async () => {
            b.disabled = true;
            try {
              await D.supprimer(b.dataset.suppr);
              elements = elements.filter(e => String(e.id) !== b.dataset.suppr);
              afficher(); A.toast('Supprimé');
              const suivant = contenu.querySelector('[data-suppr]');
              (suivant || racine.querySelector('[data-filtre]')).focus();
            } catch (e) { b.disabled = false; A.toast('Suppression impossible : ' + e.message); }
          };
        });
        const conf = contenu.querySelector('#conf-tout');
        contenu.querySelector('#tout').onclick = () => { conf.hidden = false; contenu.querySelector('#non-tout').focus(); };
        contenu.querySelector('#non-tout').onclick = () => { conf.hidden = true; contenu.querySelector('#tout').focus(); };
        const oui = contenu.querySelector('#oui-tout');
        oui.onclick = async () => {
          oui.disabled = true;
          try { await D.toutEffacer(); elements = []; afficher(); A.toast('Historique effacé'); }
          catch (e) { oui.disabled = false; A.toast('Effacement impossible : ' + e.message); }
        };
      }

      racine.querySelectorAll('[data-filtre]').forEach(b => {
        b.onclick = () => {
          filtreCourant = b.dataset.filtre;
          racine.querySelectorAll('[data-filtre]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          afficher();
        };
      });

      D.liste().then(l => {
        if (!actif) return;
        elements = l; afficher();
        racine.querySelector('#info').textContent = D.enMemoire()
          ? 'Ce navigateur ne permet pas de garder l’historique : il sera perdu à la fermeture.'
          : 'L’historique reste sur ce téléphone : rien n’est envoyé sur Internet.';
      }).catch(e => { if (actif) contenu.innerHTML = `<p class="erreur" role="alert">${A.esc(e.message)}</p>`; });

      return () => { actif = false; };
    }
  };
})();
