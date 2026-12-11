/* ecran-reglages.js — PasAPas : Réglages. Profil, durée par défaut, Adapter mon programme, Montrer à mon kiné,
   sauvegarde (export / import d'un fichier pasapas-sauvegarde-AAAA-MM-JJ.json), tout effacer (double confirmation), À propos. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.reglages = {
    titre: 'Réglages', onglet: 'Réglages', icone: 'reglages',
    rendre(racine) {
      const pap = window.pap, prefs = pap.prefs(), p = pap.profil() || {}, ad = pap.adaptations();
      const nbAdapt = ad.masques.length + Object.keys(ad.dosages).length + Object.keys(ad.consignes).length;
      const derniere = localStorage.getItem('pasapas-derniere-sauvegarde');
      racine.innerHTML = `<h1>Réglages</h1>
        <a class="carte carte-cliquable" href="#/profil"><h2>Mon profil</h2><p class="doux">${(p.conditions || []).length ? esc(p.conditions.map(c => ui.PROFIL[c]).join(', ')) : 'Aucune condition particulière déclarée'}<br>Matériel : ${esc(ui.materielTexte())}</p></a>
        <section class="carte"><h2>Durée de séance par défaut</h2>
          <div class="segments">${pap.CONF.DUREES_SEANCE.map(d => `<button type="button" data-duree="${d}" aria-pressed="${d === prefs.duree}">${d} min</button>`).join('')}</div></section>
        <section class="carte"><h2>Avec mon kiné</h2>
          <a class="ligne-exo" href="#/adapter">${ui.picto('controle-moteur')}<span class="pousse"><b>Adapter mon programme</b><br><span class="doux">${nbAdapt ? nbAdapt + ' choix de votre kiné' : 'Masquer un exercice, changer un dosage, ajouter une consigne'}</span></span>${A.icone('droite')}</a>
          <a class="ligne-exo" href="#/kine">${ui.picto('cardio')}<span class="pousse"><b>Montrer à mon kiné</b><br><span class="doux">Page imprimable avec vos exercices et vos courbes</span></span>${A.icone('droite')}</a></section>
        <section class="carte"><h2>Mes données</h2>
          <p class="doux">Tout est sur ce téléphone, rien n’est envoyé. Une sauvegarde vous protège si vous changez de téléphone ou effacez le navigateur.${derniere ? ' Dernière sauvegarde : ' + esc(pap.dateCourte(derniere)) + '.' : ''}</p>
          <div class="actions"><button type="button" class="btn btn-secondaire" id="exporter">${A.icone('exporter')}Exporter une sauvegarde</button>
            <label class="btn btn-secondaire">${A.icone('importer')}Importer<input type="file" id="importer" accept="application/json,.json" class="sr"></label></div>
          <button type="button" class="btn btn-discret btn-alerte" id="effacer">${A.icone('corbeille')}Tout effacer</button></section>
        <a class="carte carte-cliquable" href="#/apropos"><h2>À propos</h2><p class="doux">Avertissement, sources, version ${esc(pap.CONF.VERSION)}</p></a>
        ${ui.rappel()}`;
      racine.querySelectorAll('[data-duree]').forEach(b => { b.onclick = () => { pap.enregistrerPrefs({ duree: Number(b.dataset.duree) }); A.toast(`Séances de ${b.dataset.duree} min.`); A.rafraichir(); }; });
      racine.querySelector('#exporter').onclick = async () => {
        const d = await pap.exporter();
        const blob = new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `pasapas-sauvegarde-${pap.jour()}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        try { localStorage.setItem('pasapas-derniere-sauvegarde', pap.jour()); } catch (e) { /* rien */ }
        A.toast('Sauvegarde prête : gardez le fichier en lieu sûr (il contient des données de santé).');
      };
      racine.querySelector('#importer').onchange = async e => {
        const f = e.target.files[0]; if (!f) return;
        try {
          const d = JSON.parse(await f.text());
          if (!await A.confirmer('Importer une sauvegarde', 'Les données actuelles de ce téléphone seront remplacées par celles du fichier.', 'Remplacer')) return;
          await pap.importer(d); A.toast('Sauvegarde importée.'); A.rafraichir();
        } catch (x) { A.toast('Import impossible : ' + x.message); }
        e.target.value = '';
      };
      racine.querySelector('#effacer').onclick = async () => {
        if (!await A.confirmer('Tout effacer ?', 'Blessures, douleurs, séances, tests et profil seront effacés de ce téléphone.', 'Continuer', true)) return;
        if (!await A.confirmer('Vraiment tout effacer ?', 'C’est définitif. Exportez d’abord une sauvegarde si vous voulez garder votre suivi.', 'Tout effacer définitivement', true)) return;
        await pap.toutEffacer(); A.toast('Tout a été effacé.'); location.hash = '#/bienvenue';
      };
    }
  };
})();
