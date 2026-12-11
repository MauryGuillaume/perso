/* arret.js — page publique « ne plus recevoir le rappel annuel » (lien de l'e-mail : /arret.html#<jeton>). */
'use strict';
(function () {
  const vue = document.getElementById('vue');
  const jeton = (location.hash || '').slice(1);
  const carte = (titre, texte) => { vue.innerHTML = '<div class="carte centre"><h1></h1><p></p></div>'; vue.querySelector('h1').textContent = titre; vue.querySelector('p').textContent = texte; };
  if (!/^[a-f0-9]{48}$/.test(jeton)) { carte('Lien incomplet', 'Ouvre le lien tel qu’il est dans l’e-mail, ou désactive le rappel dans l’app : écran Export › Rappel annuel.'); return; }
  vue.innerHTML = '<div class="carte centre"><h1>Rappel annuel</h1><p>Tu ne veux plus recevoir l’e-mail qui te rappelle, une fois par an, de mettre ton inventaire à jour ?</p>' +
    '<div class="actions"><button class="btn" type="button" id="arret">Ne plus recevoir ce rappel</button></div></div>';
  document.getElementById('arret').addEventListener('click', async ev => {
    ev.target.disabled = true;
    try {
      const r = await fetch('/api/relance/arret', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Appli': '1' }, body: JSON.stringify({ jeton }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).erreur || 'Lien invalide.');
      history.replaceState(null, '', '/arret.html');
      carte('C’est fait', 'Tu ne recevras plus ce rappel. Tu peux le réactiver dans l’app, écran Export › Rappel annuel.');
    } catch (e) { carte('Impossible pour l’instant', e.message); }
  });
})();
