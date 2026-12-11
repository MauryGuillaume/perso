/* ecran-exercices.js — PasAPas : bibliothèque des exercices, filtrable par zone, catégorie, matériel (plusieurs choix, prérempli avec le profil) et niveau. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  let filtres = { zone: '', cat: '', mat: null, niveau: '', q: '' }; // mat : familles de matériel cochées (null = celles du profil)

  window.ECRANS_APP.exercices = {
    titre: 'Exercices', onglet: 'Exercices', icone: 'exercices',
    rendre(racine) {
      const pap = window.pap;
      const M = pap.C.MATERIEL, prof = pap.profil() || {};
      const mat = filtres.mat || (Array.isArray(prof.materiel) ? prof.materiel : Object.keys(M));
      const zones = ui.ZONES_ORDRE.filter(z => pap.B.exercices.some(e => e.zones.includes(z)));
      const cats = Object.keys(ui.CATEGORIES).filter(c => pap.B.exercices.some(e => e.categorie === c));
      racine.innerHTML = `<h1>Exercices</h1><p class="sous-titre">${pap.B.exercices.length} exercices expliqués pas à pas</p>
        <form class="filtres carte" id="ff" role="search">
          <label class="champ"><span>Rechercher</span><input type="search" name="q" value="${esc(filtres.q)}" placeholder="pont, élastique, mollet…" autocomplete="off"></label>
          <div class="deux">
            <label class="champ"><span>Zone</span><select name="zone"><option value="">Toutes</option>${zones.map(z => `<option value="${esc(z)}" ${filtres.zone === z ? 'selected' : ''}>${esc(ui.ZONES[z])}</option>`).join('')}</select></label>
            <label class="champ"><span>Catégorie</span><select name="cat"><option value="">Toutes</option>${cats.map(c => `<option value="${esc(c)}" ${filtres.cat === c ? 'selected' : ''}>${esc(ui.CATEGORIES[c])}</option>`).join('')}</select></label>
            <label class="champ"><span>Niveau</span><select name="niveau"><option value="">Tous</option>${[1, 2, 3].map(n => `<option value="${n}" ${String(filtres.niveau) === String(n) ? 'selected' : ''}>${esc(ui.NIVEAUX[n])}</option>`).join('')}</select></label>
          </div>
          <fieldset class="materiel"><legend>Matériel que j’ai (plusieurs choix possibles)</legend><div class="puces-choix">
            ${Object.entries(M).map(([k, m]) => `<label class="case"><input type="checkbox" name="mat" value="${esc(k)}" ${mat.includes(k) ? 'checked' : ''}> <span>${esc(m.nom.split(' (')[0].replace(/^./, c => c.toUpperCase()))}</span></label>`).join('')}</div>
            <p class="doux">Les exercices sans matériel (ou avec tapis, chaise, serviette, bouteille…) restent toujours affichés.</p></fieldset></form>
        <p class="doux" id="nb" aria-live="polite"></p><ul class="liste carte" id="l"></ul>
        <p class="centre"><a class="btn btn-secondaire" href="#/routines">Routines : échauffement, prévention, récupération…</a></p>
        ${ui.rappel()}`;
      const f = racine.querySelector('#ff');
      const sans = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
      function maj() {
        filtres = { zone: f.zone.value, cat: f.cat.value, mat: [...f.querySelectorAll('[name=mat]:checked')].map(i => i.value), niveau: f.niveau.value, q: f.q.value };
        const q = sans(filtres.q.trim());
        const l = pap.B.exercices.filter(e => (!filtres.zone || e.zones.includes(filtres.zone)) && (!filtres.cat || e.categorie === filtres.cat)
          && !pap.C.manqueMateriel(e, filtres.mat).length && (!filtres.niveau || String(e.niveau) === filtres.niveau)
          && (!q || sans([e.nom, e.objectif, ...(e.alias || []), ...e.materiel].join(' ')).includes(q)));
        racine.querySelector('#nb').textContent = `${l.length} exercice${l.length > 1 ? 's' : ''}`;
        racine.querySelector('#l').innerHTML = l.length ? l.map(e => `<li><a class="ligne-exo" href="#/exercice/${esc(e.id)}">${ui.picto(e.categorie)}
          <span class="pousse"><b>${esc(e.nom)}</b><br><span class="doux">${esc(ui.CATEGORIES[e.categorie])} · ${esc(e.zones.filter(z => z !== 'general').map(z => ui.ZONES[z]).join(', ') || 'corps entier')} · ${esc(ui.NIVEAUX[e.niveau])}</span></span>${A.icone('droite')}</a></li>`).join('')
          : '<li class="vide">Aucun exercice ne correspond. Essayez un autre filtre.</li>';
      }
      f.oninput = maj; f.onchange = maj; f.onsubmit = e => e.preventDefault();
      maj();
    }
  };
})();
