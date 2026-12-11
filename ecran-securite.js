/* ecran-securite.js — PasAPas : questionnaire de sécurité (drapeaux rouges de la blessure et de sa zone, oui/non).
   Une réponse « oui » BLOQUE le programme de cette blessure et affiche la conduite à tenir selon le niveau d'urgence.
   Utilisé à l'ajout d'une blessure (ui.questionnaire) et à refaire après deux séances rouges (#/securite/<id>). */
(function () {
  'use strict';
  const A = window.appli, esc = v => A.esc(v), ui = window.ui;

  /** Affiche le questionnaire dans conteneur ; fin({ oui: [drapeaux], niveau }) quand tout est répondu. */
  ui.questionnaire = function (conteneur, pathoId, fin, intro) {
    const pap = window.pap, dr = pap.drapeauxPour(pathoId);
    conteneur.innerHTML = `<form id="fq" novalidate>
      <p>${esc(intro || 'Avant tout exercice, vérifions qu’aucun signe ne demande un avis médical. Répondez honnêtement : en cas de doute, répondez « oui ».')}</p>
      ${dr.map((d, i) => `<fieldset class="carte question"><legend>Avez-vous en ce moment ${d.signes.length > 1 ? 'l’un de ces signes' : 'ce signe'} ?</legend>
        <ul class="puces">${d.signes.map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        <div class="segments" role="radiogroup" aria-label="Réponse ${i + 1}">
          <label class="segment"><input type="radio" name="q${i}" value="oui"><span>Oui</span></label>
          <label class="segment"><input type="radio" name="q${i}" value="non"><span>Non</span></label></div></fieldset>`).join('')}
      <p class="erreur" id="errq" role="alert"></p>
      <button class="btn btn-large">Valider mes réponses</button></form>`;
    const f = conteneur.querySelector('#fq');
    f.onsubmit = e => {
      e.preventDefault();
      const manque = dr.findIndex((d, i) => !f.querySelector(`[name=q${i}]:checked`));
      if (manque >= 0) { conteneur.querySelector('#errq').textContent = `Répondez à la question ${manque + 1} (oui ou non).`; f.querySelector(`[name=q${manque}]`).focus(); return; }
      const oui = dr.filter((d, i) => f.querySelector(`[name=q${i}]:checked`).value === 'oui');
      const niveau = oui.length ? oui.map(d => d.niveau_urgence).sort((a, b) => pap.URGENCE[a] - pap.URGENCE[b])[0] : null;
      fin({ oui, niveau });
    };
  };

  /** Écran de blocage : conduite à tenir, sans formulation qui minimise. */
  ui.blocage = function (b) {
    const pap = window.pap, dr = (b.blocage && b.blocage.drapeaux || []).map(id => pap.DR[id]).filter(Boolean);
    return `<h1>Programme bloqué</h1>
      ${ui.conduite(b.blocage.niveau, dr)}
      <section class="carte"><h2>Et ensuite ?</h2>
        <p>Le programme de votre ${esc(pap.nomZone(b))} reste bloqué. Quand un médecin vous aura examiné et autorisé la reprise, refaites ce questionnaire depuis la fiche de la blessure.</p>
        <div class="actions"><a class="btn btn-secondaire" href="#/blessure/${esc(b.id)}">Voir la fiche</a><a class="btn btn-discret" href="#/blessures">Mes blessures</a></div></section>`;
  };

  window.ECRANS_APP.securite = {
    titre: 'Questionnaire de sécurité', parent: 'blessures',
    rendre(racine, [id]) {
      const pap = window.pap, b = pap.blessure(id);
      if (!b) { racine.innerHTML = `<h1>Blessure introuvable</h1><p><a href="#/blessures">Mes blessures</a></p>`; return; }
      racine.innerHTML = `${ui.retour('#/blessure/' + b.id, 'Fiche de la blessure')}<h1>Questionnaire de sécurité</h1><p class="sous-titre">${esc(pap.nomZone(b))} · ${esc(ui.nomBlessure(b))}</p><div id="q"></div>`;
      ui.questionnaire(racine.querySelector('#q'), b.pathologie, async r => {
        b.questionnaireLe = pap.jour(); b.questionnaireARefaire = false; b.rouges = 0;
        if (r.oui.length) {
          b.statut = 'bloquee'; b.blocage = { drapeaux: r.oui.map(d => d.id), niveau: r.niveau, le: pap.jour() };
          await pap.enregistrerBlessure(b);
          racine.innerHTML = ui.blocage(b);
          return;
        }
        const p = pap.PA[b.pathologie];
        if (b.statut === 'bloquee') b.statut = p.auto_gestion_possible === 'apres-avis' && !b.diagnostic ? 'attente-avis' : p.auto_gestion_possible === 'non' && !b.autorisation ? 'attente-avis' : 'active';
        b.blocage = null;
        await pap.enregistrerBlessure(b);
        A.toast('Aucun signe d’alerte : vous pouvez continuer.');
        location.hash = '#/blessure/' + b.id;
      });
    }
  };
})();
