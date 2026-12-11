/* ecran-programmes.js — Programmes (onglet) et détail d'un programme (#/programme/<id>).
   Un jour par jour calendaire : le jour suivant s'ouvre le lendemain du précédent. */
(function () {
  'use strict';
  const R = window.respi;
  const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>';
  const COCHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>';
  const E = window.ECRANS_APP = window.ECRANS_APP || {};

  E.programmes = {
    titre: 'Programmes', onglet: 'Programmes', icone: ICONE,
    async rendre(racine) {
      const A = window.appli, jeton = A.jeton;
      const reglages = await R.reglages.lire();
      if (!A.actif(jeton)) return;
      racine.innerHTML = `<h1 class="titre">Programmes</h1>
        <p class="doux">Quelques minutes par jour, une étape par jour. Vous avancez à votre rythme : un jour manqué ne remet rien à zéro.</p>
        ${R.PROGRAMMES.map(p => {
          const e = R.etatProgramme(p, reglages);
          return `<a class="carte lien-carte programme-carte" href="#/programme/${A.esc(p.id)}">
            <div><p class="surtitre">${A.esc(p.duree)}</p><b>${A.esc(p.nom)}</b><span class="doux">${A.esc(p.texte)}</span>
            ${e.commence ? `<div class="progres progres-clair" data-pct="${Math.round(e.nbFaits / p.jours.length * 100)}"><div></div></div>
              <span class="doux">${e.termine ? 'Terminé' : `${A.esc(e.nbFaits)} jour${e.nbFaits > 1 ? 's' : ''} sur ${A.esc(p.jours.length)}`}${e.actif && !e.termine ? ' · en cours' : ''}</span>` : ''}</div>
            <span aria-hidden="true">›</span></a>`;
        }).join('')}`;
      racine.querySelectorAll('[data-pct]').forEach(b => { b.firstElementChild.style.width = b.dataset.pct + '%'; });
    }
  };

  E.programme = {
    titre: 'Programme',
    async rendre(racine, params) {
      const A = window.appli, jeton = A.jeton;
      const prog = R.programme(params[0]);
      if (!prog) { location.replace('#/programmes'); return; }
      let reglages = await R.reglages.lire();
      if (!A.actif(jeton)) return;

      function dessiner() {
        const e = R.etatProgramme(prog, reglages);
        racine.innerHTML = `<a class="retour" href="#/programmes">‹ Programmes</a>
          <p class="surtitre">${A.esc(prog.duree)}</p>
          <h1 class="titre">${A.esc(prog.nom)}</h1>
          <p>${A.esc(prog.texte)}</p>
          <div class="progres progres-clair" id="avancement"><div></div></div>
          <p class="doux">${e.termine ? 'Programme terminé. Vous pouvez le recommencer quand vous voulez.' : `${A.esc(e.nbFaits)} sur ${A.esc(prog.jours.length)} jours faits.`}</p>
          ${!e.termine ? (e.disponible ? `<button class="btn btn-large" type="button" id="commencer">${e.commence ? 'Faire' : 'Commencer'} le jour ${A.esc(e.prochain)}</button>`
            : '<p class="carte doux">Jour du programme fait aujourd’hui : le suivant s’ouvre demain.</p>') : ''}
          <ol class="liste carte jours-prog">
            ${prog.jours.map((j, i) => {
              const n = i + 1, fait = e.faits[n];
              const statut = fait ? 'fait' : n === e.prochain ? 'prochain' : 'a-venir';
              return `<li class="jour-prog ${statut}">
                <span class="jour-num">${fait ? COCHE : A.esc(n)}</span>
                <div><b>${A.esc(j.titre)}</b><span class="doux">${A.esc(R.EXERCICES[j.exercice].nom)} · ${A.esc(j.minutes)} min${j.sommeil ? ' · au coucher' : ''}${fait ? ` · fait le ${A.esc(new Date(fait).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }))}` : ''}</span>
                ${n === e.prochain || fait ? `<span class="conseil">${A.esc(j.conseil)}</span>` : ''}</div></li>`;
            }).join('')}
          </ol>
          <div class="btn-ligne">
            ${e.actif ? '<button class="btn btn-secondaire" type="button" id="quitter">Ne plus suivre</button>' : e.commence && !e.termine ? '<button class="btn btn-secondaire" type="button" id="suivre">Reprendre ce programme</button>' : ''}
            ${e.commence ? '<button class="btn btn-danger" type="button" id="reset">Recommencer à zéro</button>' : ''}
          </div>`;
        racine.querySelector('#avancement div').style.width = Math.round(e.nbFaits / prog.jours.length * 100) + '%';
        const $ = s => racine.querySelector(s);
        if ($('#commencer')) $('#commencer').onclick = async () => {
          R.son.deverrouiller();
          const j = prog.jours[e.prochain - 1];
          if (reglages.programmeActif !== prog.id) R.reglages.ecrire({ programmeActif: prog.id }).catch(() => {});
          location.hash = `#/seance/${j.exercice}/${j.minutes}/p-${prog.id}-${e.prochain}`;
        };
        const enregistrer = async (modif, message) => {
          try { reglages = await R.reglages.ecrire(modif); A.toast(message); dessiner(); } catch (x) { A.toast('Non enregistré. Réessayez.'); }
        };
        if ($('#quitter')) $('#quitter').onclick = () => enregistrer({ programmeActif: null }, 'Programme retiré de l’accueil');
        if ($('#suivre')) $('#suivre').onclick = () => enregistrer({ programmeActif: prog.id }, 'Programme affiché sur l’accueil');
        if ($('#reset')) $('#reset').onclick = () => {
          if (!confirm('Recommencer ce programme depuis le jour 1 ? Vos séances restent dans l’historique.')) return;
          const programmes = Object.assign({}, reglages.programmes); delete programmes[prog.id];
          enregistrer({ programmes, programmeActif: prog.id }, 'Programme remis au jour 1');
        };
      }
      dessiner();
    }
  };
})();
