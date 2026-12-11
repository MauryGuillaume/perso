/* ecran-apropos.js — PasAPas : À propos. Avertissement complet, positionnement, données, sources, version. */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;
  window.ECRANS_APP.apropos = {
    titre: 'À propos', parent: 'reglages',
    rendre(racine) {
      const pap = window.pap, C = pap.CONF;
      racine.innerHTML = `${ui.retour(pap.accepte() ? '#/reglages' : '#/bienvenue', 'Retour')}
        <div class="accueil-marque"><img src="icone-192.png" alt="" width="96" height="96"><p class="accroche">${esc(C.ACCROCHE)}</p></div>
        <h1>À propos de PasAPas</h1>
        <section class="carte carte-avertissement"><h2>Avertissement</h2>
          <p><b>PasAPas vous aide à suivre vos exercices.</b> Elle ne pose pas de diagnostic et ne remplace pas un médecin ou un kinésithérapeute. Faites confirmer votre blessure par un professionnel, et suivez ses consignes si elles diffèrent de l’app.</p>
          <p>PasAPas est un <b>carnet d’accompagnement et de suivi d’exercices</b>, pas un traitement : elle ne promet ni guérison ni délai.</p>
          <p>En cas de douleur de poitrine, d’essoufflement brutal, de malaise, de faiblesse qui s’aggrave ou de troubles urinaires nouveaux : <a href="tel:15">appelez le 15</a> (ou le <a href="tel:112">112</a>).</p></section>
        <section class="carte"><h2>Comment ça marche</h2><ul class="puces">
          <li>Vous déclarez une ou plusieurs blessures ; PasAPas prépare <b>une seule séance par jour</b> qui les combine, en écartant ce qui est déconseillé pour l’une d’elles.</li>
          <li>Après chaque exercice, vous notez votre douleur ; le lendemain matin, vous dites si ça va mieux. C’est le <b>feu tricolore</b> : vert on avance, orange on garde, rouge on allège.</li>
          <li>Le passage d’une phase à l’autre ne se fait jamais sans vos réponses.</li></ul></section>
        <section class="carte"><h2>Vos données</h2><p>Tout reste sur ce téléphone (stockage du navigateur) : pas de compte, pas de serveur, aucun envoi. Exportez une sauvegarde depuis Réglages ; le fichier contient des données de santé, gardez-le en lieu sûr.</p></section>
        <section class="carte"><h2>D’où viennent les exercices ?</h2><p>D’une base sourcée de ${pap.B.exercices.length} exercices et ${pap.B.pathologies.length} blessures, construite à partir de recommandations (HAS, NICE, OMS, JOSPT…) et d’études. Elle n’a pas encore été relue par un kinésithérapeute : une relecture est prévue.</p>
          <details><summary>Les ${pap.B.sources.length} sources</summary><ul class="liste">${pap.B.sources.map(s => `<li><b>${esc(s.titre)}</b><br><span class="doux">${esc(s.auteurs)}, ${esc(s.annee)}</span></li>`).join('')}</ul></details></section>
        <p class="doux centre">PasAPas ${esc(C.VERSION)} · fait avec l’Atelier de Blocs</p>`;
    }
  };
})();
