/* ecran-accueil.js — Apogée : Accueil « Votre cave ». Chiffre clé = bouteilles à boire dans la période (segments 12 mois ·
   3 ans · Toute la cave), tuiles de chiffres, alerte « à boire vite » avec 3 plats, liste des plus urgentes (année limite à droite). */
(function () {
  'use strict';
  const A = window.appli, P = window.apogee, ui = window.ui;

  const PERIODES = [['12m', '12 mois'], ['3a', '3 ans'], ['tout', 'Toute la cave']];
  const MOIS = { '12m': 12, '3a': 36 };

  window.ECRANS_APP.accueil = {
    titre: 'Accueil', onglet: 'Accueil', icone: 'accueil',
    rendre(racine) {
      const vins = P.vinsEnCave();
      ui.majPastilles();
      if (!vins.length) {
        racine.innerHTML = `<h1>Votre cave</h1>
          <section class="carte vide-carte"><span class="illustration" aria-hidden="true"></span>
            <h2>Ajoutez votre première bouteille</h2>
            <p class="doux">Photographiez l’étiquette, choisissez l’appellation et le millésime : Apogée estime quand la boire et vous prévient avant qu’il soit trop tard.</p>
            <a class="btn btn-large" href="#/ajouter">${A.icone('photo')}Ajouter une bouteille</a></section>
          <section class="carte"><h2>Pas une boutique : un rappel</h2>
            <ul class="liste atouts">
              <li>${A.icone('sablier')}<span><b>Fenêtre de garde</b> estimée pour ${window.APOGEE_GARDE.APPELLATIONS.length} appellations, par couleur.</span></li>
              <li>${A.icone('agenda')}<span><b>Alertes d’apogée</b> sur l’accueil, sur l’icône et dans votre agenda.</span></li>
              <li>${A.icone('carte')}<span><b>Plan de la cave</b> : chaque case colorée selon l’état du vin.</span></li>
              <li>${A.icone('reglages')}<span><b>Hors ligne, sans compte</b> : tout reste sur cet appareil.</span></li>
            </ul>
            <a class="btn btn-secondaire" href="#/rangement/nouveau">${A.icone('carte')}Dessiner mon casier</a></section>
          ${ui.pub()}`;
        return;
      }
      const periode = P.reglages().periode_accueil || '12m';
      racine.innerHTML = `<h1>Votre cave</h1>
        <p class="chiffre-cle" data-cle></p><p class="sous-titre" data-cle-texte></p>
        ${ui.segments('periode', PERIODES, periode, 'Période')}
        <div class="chiffres chiffres-3" data-tuiles></div>
        <div data-alerte></div>
        <section class="carte"><div class="entete-liste"><h2 data-titre-liste></h2><a class="btn btn-discret btn-petit" href="#/a-boire">Tout voir</a></div>
          <ul class="liste" data-liste></ul></section>
        ${ui.rappelSauvegarde()}
        ${ui.pub()}
        ${ui.fab()}`;
      ui.pubSuivante();

      function afficher(p) {
        const tous = P.vinsEnCave();
        const total = tous.reduce((s, v) => s + P.quantite(v.id), 0);
        const dans = p === 'tout' ? tous.slice() : tous.filter(v => P.garde.aBoireDans(v, MOIS[p]));
        const n = dans.reduce((s, v) => s + P.quantite(v.id), 0);
        racine.querySelector('[data-cle]').textContent = ui.bouteilles(p === 'tout' ? total : n);
        racine.querySelector('[data-cle-texte]').textContent = p === 'tout' ? `en cave, ${tous.length} vin${tous.length > 1 ? 's' : ''} différent${tous.length > 1 ? 's' : ''}`
          : `à boire dans les ${p === '12m' ? '12 prochains mois' : '3 prochaines années'}, sur ${ui.bouteilles(total)} en cave`;
        const valeur = tous.reduce((s, v) => s + (v.prix || 0) * P.quantite(v.id), 0);
        const urgentes = tous.filter(P.garde.urgent).reduce((s, v) => s + P.quantite(v.id), 0);
        const jeunes = tous.filter(v => P.garde.etat(v).code === 'jeune').reduce((s, v) => s + P.quantite(v.id), 0);
        racine.querySelector('[data-tuiles]').innerHTML = `
          <div class="carte"><span class="doux">À boire vite</span><span class="chiffre">${ui.nombre(urgentes)}</span></div>
          <div class="carte"><span class="doux">À garder</span><span class="chiffre">${ui.nombre(jeunes)}</span></div>
          <div class="carte"><span class="doux">Valeur</span><span class="chiffre">${valeur ? A.esc(ui.euros(valeur)) : '—'}</span></div>`;
        racine.querySelector('[data-alerte]').innerHTML = ui.alerte(tous.filter(P.garde.urgent).sort(P.garde.parUrgence));
        racine.querySelector('[data-titre-liste]').textContent = p === 'tout' ? 'Par ordre d’urgence' : 'Les plus urgentes';
        const liste = dans.sort(P.garde.parUrgence).slice(0, 6);
        racine.querySelector('[data-liste]').innerHTML = liste.length
          ? liste.map(v => ui.ligneVin(v, `fin ${v.fin_garde}`, ui.bouteilles(P.quantite(v.id)))).join('')
          : `<li class="doux">Rien à boire dans cette période : votre cave peut attendre.</li>`;
      }
      ui.brancherSegments(racine, 'periode', p => { P.regler({ periode_accueil: p }); afficher(p); });
      afficher(periode);
    }
  };
})();
