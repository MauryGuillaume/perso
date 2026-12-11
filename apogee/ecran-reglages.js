/* ecran-reglages.js — Apogée : Réglages (rappels, rangements, sauvegarde, stockage, à propos, tout effacer)
   et création / modification d'un rangement (#/rangement/nouveau · #/rangement/<id>). */
(function () {
  'use strict';
  const A = window.appli, P = window.apogee, G = window.APOGEE_GARDE, ui = window.ui;
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  window.ECRANS_APP.reglages = {
    titre: 'Réglages', onglet: 'Réglages', icone: 'reglages',
    rendre(racine) {
      const R = P.reglages();
      const derniere = P.meta('derniere_sauvegarde');
      const rangements = P.rangements();
      racine.innerHTML = `<h1>Réglages</h1>
        <section class="carte"><h2>Rappels</h2>
          <form data-rappels novalidate>
            <label class="champ"><span>Rappel d’apogée, le 1er du mois de</span><select name="rappel_mois">${MOIS.map((m, i) => `<option value="${i + 1}"${i + 1 === R.rappel_mois ? ' selected' : ''}>${m}</option>`).join('')}</select></label>
            <label class="champ"><span>Rappel « à boire avant », avant la fin de garde</span><select name="delai_fin_mois">${[3, 6, 9, 12].map(n => `<option value="${n}"${n === R.delai_fin_mois ? ' selected' : ''}>${n} mois avant</option>`).join('')}</select></label>
          </form>
          <button type="button" class="btn" data-ics>${A.icone('agenda')}Rappels dans mon agenda</button>
          <p class="doux">L’agenda du téléphone vous prévient, même sans ouvrir Apogée. Sur l’icône de l’app, une pastille compte les bouteilles à boire vite.</p>
        </section>
        <section class="carte"><div class="entete-liste"><h2>Plan de la cave</h2><a class="btn btn-discret btn-petit" href="#/rangement/nouveau">${A.icone('ajouter')}Ajouter</a></div>
          ${rangements.length ? `<ul class="liste">${rangements.map(r => `<li><a class="ligne-garde" href="#/rangement/${encodeURIComponent(r.id)}"><span class="pousse"><b>${A.esc(r.nom)}</b>
            <span class="doux">${r.type === 'grille' ? `Grille ${r.lignes} × ${r.colonnes}` : 'Zone libre'}</span></span><span class="montant">${ui.bouteilles(P.dansRangement(r.id).length)}</span></a></li>`).join('')}</ul>`
            : '<p class="doux">Aucun rangement : créez votre casier, votre cave à vin ou une zone libre (carton, étagère).</p>'}
        </section>
        <section class="carte"><h2>Sauvegarde</h2>
          <p class="doux">${derniere ? `Dernière sauvegarde : ${A.esc(ui.date(derniere))}.` : 'Aucune sauvegarde pour l’instant.'} Vos bouteilles ne sont que sur cet appareil : gardez une copie (mail, cloud, ordinateur).</p>
          <div class="actions-grille actions"><button type="button" class="btn" data-json>${A.icone('exporter')}Sauvegarder</button>
          <button type="button" class="btn btn-secondaire" data-csv>${A.icone('exporter')}Inventaire (tableur)</button></div>
          <label class="btn btn-discret">${A.icone('importer')}Restaurer une sauvegarde<input class="sr" type="file" accept="application/json,.json" data-import></label>
          <p class="doux" data-stockage></p>
        </section>
        <section class="carte"><h2>Guide</h2>
          <a class="ligne-garde" href="#/garde"><span class="pousse"><b>Fenêtres de garde par appellation</b><span class="doux">${G.APPELLATIONS.length} appellations, par couleur</span></span>${A.icone('droite')}</a>
          <a class="ligne-garde" href="#/accords"><span class="pousse"><b>Accords mets-vins</b><span class="doux">${window.APOGEE_ACCORDS.PLATS.length} plats</span></span>${A.icone('droite')}</a>
        </section>
        <section class="carte"><h2>À propos</h2>
          <p>Apogée ${A.esc(P.CONFIG.VERSION)} : boire chaque vin à son meilleur moment.</p>
          <p class="doux">Sans compte et hors ligne : vos données restent sur cet appareil, rien n’est envoyé. Les fenêtres de garde et les accords sont des estimations indicatives.</p>
          <button type="button" class="btn btn-discret btn-alerte" data-effacer>${A.icone('corbeille')}Tout effacer</button>
        </section>`;
      const f = racine.querySelector('[data-rappels]');
      f.onchange = () => { P.regler({ rappel_mois: +f.rappel_mois.value, delai_fin_mois: +f.delai_fin_mois.value }); A.toast('Réglage enregistré.'); };
      const occupe = async (btn, faire) => { btn.disabled = true; try { await faire(); } catch (e) { A.toast(e.message); } btn.disabled = false; };
      racine.querySelector('[data-ics]').onclick = e => occupe(e.currentTarget, async () => { const n = await P.sauvegarde.exporterIcs(); A.toast(`${n} rappel${n > 1 ? 's' : ''} prêt${n > 1 ? 's' : ''} pour votre agenda.`); });
      racine.querySelector('[data-json]').onclick = e => occupe(e.currentTarget, async () => { await P.sauvegarde.exporterJson(); A.toast('Sauvegarde prête.'); A.rafraichir(); });
      racine.querySelector('[data-csv]').onclick = e => occupe(e.currentTarget, async () => { await P.sauvegarde.exporterCsv(); A.toast('Inventaire prêt.'); });
      const imp = racine.querySelector('[data-import]');
      imp.onchange = async () => {
        const fichier = imp.files && imp.files[0]; imp.value = '';
        if (!fichier) return;
        try {
          const s = await P.sauvegarde.lireSauvegarde(fichier);
          A.feuille('Restaurer la sauvegarde', `<p>${s.resume.vins} vin${s.resume.vins > 1 ? 's' : ''}, ${ui.bouteilles(s.resume.bouteilles)} en cave${s.resume.date ? `, du ${A.esc(ui.date(s.resume.date))}` : ''}.</p>
            <div class="choix-liste"><button type="button" class="choix" data-mode="remplacer"><span class="pousse"><b>Remplacer ma cave</b><span class="doux">Ce qui est sur cet appareil est effacé.</span></span></button>
            <button type="button" class="choix" data-mode="fusionner"><span class="pousse"><b>Ajouter à ma cave</b><span class="doux">Garde ce qui existe ; les mêmes vins sont remplacés.</span></span></button></div>`,
          fe => fe.querySelectorAll('[data-mode]').forEach(b => {
            b.onclick = async () => { A.fermerFeuille(); try { await s.appliquer(b.dataset.mode); A.toast('Sauvegarde restaurée.'); location.hash = '#/accueil'; } catch (e) { A.toast(e.message); } };
          }));
        } catch (e) { A.toast(e.message); }
      };
      racine.querySelector('[data-effacer]').onclick = async () => {
        if (!await A.confirmer('Tout effacer ?', 'Toutes vos bouteilles, photos, rangements et dégustations seront supprimés de cet appareil. Faites une sauvegarde avant si vous voulez les garder.', 'Tout effacer', true)) return;
        await P.toutEffacer();
        A.toast('Cave effacée.');
        location.hash = '#/accueil';
      };
      if (navigator.storage && navigator.storage.estimate) navigator.storage.estimate().then(e => {
        const el = racine.querySelector('[data-stockage]');
        if (el && e.usage != null) el.textContent = `Espace utilisé sur l’appareil : ${(e.usage / 1048576).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} Mo.`;
      }).catch(() => {});
    }
  };

  /* ---------- Rangement : créer / modifier ---------- */
  window.ECRANS_APP.rangement = {
    titre: 'Rangement', parent: 'cave',
    rendre(racine, params) {
      const r = params[0] && params[0] !== 'nouveau' ? P.rangement(params[0]) : null;
      if (params[0] && params[0] !== 'nouveau' && !r) { racine.innerHTML = `${ui.retour('#/cave/plan', 'Plan')}<h1>Rangement introuvable</h1>`; return; }
      const n = r ? P.dansRangement(r.id).length : 0;
      racine.innerHTML = `${ui.retour(r ? '#/cave/plan/' + encodeURIComponent(r.id) : '#/cave/plan', 'Plan de la cave')}
        <h1>${r ? 'Modifier le rangement' : 'Nouveau rangement'}</h1>
        <form class="carte" data-form novalidate>
          <label class="champ"><span>Nom</span><input name="nom" maxlength="40" required value="${A.esc(r ? r.nom : '')}" placeholder="Casier du cellier, Cave à vin, Carton du garage…"></label>
          <fieldset class="champ"><legend>Type</legend>
            <label class="case"><input type="radio" name="type" value="grille"${!r || r.type === 'grille' ? ' checked' : ''}><span><b>Grille</b> : casier ou cave à vin, une bouteille par case</span></label>
            <label class="case"><input type="radio" name="type" value="zone"${r && r.type === 'zone' ? ' checked' : ''}><span><b>Zone libre</b> : carton, étagère, sans cases</span></label>
          </fieldset>
          <div class="deux" data-dimensions>
            <label class="champ"><span>Lignes (A, B, C…)</span><input name="lignes" type="number" inputmode="numeric" min="1" max="26" value="${r && r.lignes ? r.lignes : 6}"></label>
            <label class="champ"><span>Colonnes (1, 2, 3…)</span><input name="colonnes" type="number" inputmode="numeric" min="1" max="30" value="${r && r.colonnes ? r.colonnes : 8}"></label>
          </div>
          <p class="doux" data-resume></p>
          <p class="erreur" role="alert" data-err></p>
          <button class="btn btn-large">${r ? 'Enregistrer' : 'Créer'}</button>
        </form>
        ${r ? `<div class="actions actions-centre"><button type="button" class="btn btn-discret btn-alerte" data-supprimer>${A.icone('corbeille')}Supprimer ce rangement</button></div>` : ''}`;
      const f = racine.querySelector('[data-form]');
      const maj = () => {
        const grille = f.type.value === 'grille';
        racine.querySelector('[data-dimensions]').hidden = !grille;
        const l = +f.lignes.value || 0, c = +f.colonnes.value || 0;
        racine.querySelector('[data-resume]').textContent = grille ? `${l * c} cases${n ? ` · ${ui.bouteilles(n)} rangées aujourd’hui` : ''}` : (n ? `${ui.bouteilles(n)} rangées aujourd’hui` : '');
      };
      f.oninput = maj; maj();
      f.onsubmit = async e => {
        e.preventDefault();
        const err = racine.querySelector('[data-err]');
        const l = Math.round(+f.lignes.value), c = Math.round(+f.colonnes.value);
        const msg = !f.nom.value.trim() ? 'Donnez un nom au rangement.' : f.type.value === 'grille' && !(l >= 1 && l <= 26 && c >= 1 && c <= 30) ? 'De 1 à 26 lignes et de 1 à 30 colonnes.' : '';
        err.textContent = msg;
        if (msg) return;
        try {
          const res = await P.enregistrerRangement({ id: r && r.id, nom: f.nom.value, type: f.type.value, lignes: l, colonnes: c });
          A.toast(res.deplacees ? `Enregistré. ${ui.bouteilles(res.deplacees)} à replacer (hors de la grille).` : r ? 'Rangement enregistré.' : 'Rangement créé.');
          location.hash = '#/cave/plan/' + encodeURIComponent(res.rangement.id);
        } catch (e2) { err.textContent = e2.message; }
      };
      const sup = racine.querySelector('[data-supprimer]');
      if (sup) sup.onclick = async () => {
        if (!await A.confirmer('Supprimer ce rangement ?', n ? `Les ${ui.bouteilles(n)} rangées ici restent dans la cave, sans emplacement.` : 'Il est vide.', 'Supprimer', true)) return;
        await P.supprimerRangement(r.id);
        A.toast('Rangement supprimé.');
        location.hash = '#/cave/plan';
      };
    }
  };
})();
