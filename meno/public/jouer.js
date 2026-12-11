/* jouer.js — page des joueurs de Meno (sans compte) : code à 4 chiffres, prénom et emoji, puis la partie en direct.
   Le serveur reconnaît le joueur par un cookie HttpOnly posé en rejoignant (limité à /api/table). Aucune pub ici. */
'use strict';
(function () {
  const J = window.menoJeu;
  const esc = J.esc;
  const $ = s => document.querySelector(s);
  const vue = $('#vue');
  let code = (new URLSearchParams(location.search).get('code') || '').replace(/\D/g, '').slice(0, 4);
  let partie = null;

  function ecranCode(message) {
    if (partie) { partie.fermer(); partie = null; }
    vue.innerHTML = `<h1>Rejoindre une partie</h1><p class="sous-titre">Tapez le code affiché sur le téléphone de l’hôte.</p>
      <form class="carte" id="f-code" novalidate>
        <label class="champ champ-code"><span>Code de la partie</span><input name="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" required value="${esc(code)}"></label>
        <p class="erreur" role="alert" ${message ? '' : 'hidden'}>${esc(message || '')}</p>
        <button class="btn btn-large" type="submit">Continuer</button></form>
      <p class="centre doux">Vous voulez lancer votre propre partie ? <a href="/">Créez votre compte</a></p>`;
    const f = $('#f-code');
    f.code.focus();
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      code = f.code.value.replace(/\D/g, '');
      if (code.length !== 4) return erreurDans(f, 'Le code a 4 chiffres.');
      history.replaceState(null, '', '?code=' + code);
      await ouvrir();
    });
  }
  const erreurDans = (f, m) => { const z = f.querySelector('.erreur'); z.textContent = m; z.hidden = false; };

  async function ouvrir() {
    let s;
    try { s = await J.api('GET', `/api/table/${code}`); } catch (e) { return ecranCode(e.message); }
    if (s.moi) return brancher();
    if (s.table.statut !== 'salon') return ecranCode('Cette partie a déjà commencé : attendez la suivante.');
    ecranPrenom(s);
  }

  function ecranPrenom(s) {
    let emoji = s.emojis[Math.floor(Math.random() * s.emojis.length)];
    vue.innerHTML = `<h1>Partie ${esc(s.table.code)}</h1><p class="sous-titre">${esc(s.table.joueurs)} joueur${s.table.joueurs > 1 ? 's' : ''} déjà là</p>
      ${s.table.complet ? '<div class="carte"><p class="erreur">La partie est complète.</p></div>' : `<form class="carte" id="f-prenom" novalidate>
        <label class="champ"><span>Votre prénom</span><input name="prenom" required maxlength="20" autocomplete="given-name"></label>
        <p class="doux">Choisissez votre emoji</p>
        <div class="emojis" role="group" aria-label="Emoji">${s.emojis.map(a => `<button type="button" data-emoji="${esc(a)}" aria-pressed="${a === emoji}" aria-label="${esc(a)}">${esc(a)}</button>`).join('')}</div>
        <p class="erreur" role="alert" hidden></p>
        <button class="btn btn-large" type="submit">Je joue !</button></form>`}
      <p class="centre"><button class="btn btn-discret" type="button" id="autre">Autre code</button></p>`;
    $('#autre').onclick = () => { code = ''; ecranCode(); };
    const f = $('#f-prenom');
    if (!f) return;
    f.prenom.focus();
    f.querySelector('.emojis').addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      emoji = b.dataset.emoji;
      f.querySelectorAll('[data-emoji]').forEach(x => x.setAttribute('aria-pressed', x === b));
    });
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const bouton = f.querySelector('[type=submit]'); bouton.disabled = true;
      try { await J.api('POST', `/api/table/${code}/rejoindre`, { prenom: f.prenom.value, emoji }); brancher(); }
      catch (e) { erreurDans(f, e.message); bouton.disabled = false; }
    });
  }

  function brancher() {
    if (partie) partie.fermer();
    vue.innerHTML = '<p class="vide">Connexion à la partie…</p>';
    partie = J.monter(vue, {
      code, flux: `/api/table/${code}/flux`, hote: false,
      surRejouer: nouveau => { code = nouveau; history.replaceState(null, '', '?code=' + code); setTimeout(ouvrir, 800); },
      surFermee: () => setTimeout(() => ecranCode('La partie est terminée.'), 2500)
    });
    window.addEventListener('beforeunload', () => partie && partie.fermer(), { once: true });
  }

  if (code.length === 4) ouvrir(); else ecranCode();
})();
