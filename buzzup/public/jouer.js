/* jouer.js — page des joueurs de Buzzup (sans compte) : code à 4 chiffres, pseudo et avatar, puis la partie en direct.
   Le serveur reconnaît le joueur par un cookie HttpOnly posé en rejoignant (limité à /api/salons). Aucune pub ici. */
'use strict';
(function () {
  const J = window.buzzupJeu;
  const esc = J.esc;
  const $ = s => document.querySelector(s);
  const vue = $('#vue');
  let minuteurToast;
  const toast = (m, erreur) => { const t = $('#toast'); t.textContent = m; t.className = 'toast' + (erreur ? ' erreur' : ''); t.hidden = false; clearTimeout(minuteurToast); minuteurToast = setTimeout(() => { t.hidden = true; }, erreur ? 6000 : 3000); };

  async function api(methode, chemin, corps) {
    const o = { method: methode, credentials: 'same-origin', headers: { 'X-Appli': '1', Accept: 'application/json' } };
    if (corps !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(corps); }
    let r;
    try { r = await fetch(chemin, o); } catch (e) { throw new Error('Connexion impossible. Vérifie ta connexion internet.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.erreur || `Erreur ${r.status}`); e.statut = r.status; throw e; }
    return d;
  }

  let code = (new URLSearchParams(location.search).get('code') || '').replace(/\D/g, '').slice(0, 4);
  let source = null, etat = null, dernier = '';

  /* ---------- 1. Le code ---------- */
  function ecranCode(message) {
    fermer();
    vue.innerHTML = `<h1>Rejoindre une partie</h1><p class="sous-titre">Tape le code affiché chez l’hôte.</p>
      <form class="carte" id="f-code" novalidate>
        <label class="champ champ-code"><span>Code de la partie</span><input name="code" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" required value="${esc(code)}"></label>
        <p class="erreur" role="alert" ${message ? '' : 'hidden'}>${esc(message || '')}</p>
        <button class="btn btn-large" type="submit">Continuer</button></form>
      <p class="centre doux">Tu veux lancer ta propre partie ? <a href="/">Crée ton compte</a></p>`;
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
    try { s = await api('GET', `/api/salons/${code}`); }
    catch (e) { return ecranCode(e.message); }
    if (s.moi) return brancher();
    ecranPseudo(s);
  }

  /* ---------- 2. Pseudo et avatar ---------- */
  function ecranPseudo(s) {
    let avatar = s.avatars[Math.floor(Math.random() * s.avatars.length)];
    vue.innerHTML = `<h1>${esc(s.salon.titre)}</h1><p class="sous-titre">Code ${esc(s.salon.code)} · ${esc(s.salon.joueurs)} joueur${s.salon.joueurs > 1 ? 's' : ''} déjà là${s.salon.equipes ? ` · ${esc(s.salon.equipes)} équipes` : ''}</p>
      ${s.salon.complet ? '<div class="carte"><p class="erreur">Le salon est complet.</p></div>' : `<form class="carte" id="f-pseudo" novalidate>
        <label class="champ"><span>Ton pseudo</span><input name="pseudo" required maxlength="20" autocomplete="nickname" placeholder="Mamie Jo"></label>
        <p class="doux">Choisis ton animal</p>
        <div class="jouer-pseudo-avatars" role="group" aria-label="Avatar">${s.avatars.map(a => `<button type="button" data-avatar="${esc(a)}" aria-pressed="${a === avatar}" aria-label="${esc(a)}">${J.avatar(a)}</button>`).join('')}</div>
        <p class="erreur" role="alert" hidden></p>
        <button class="btn btn-large" type="submit">Je joue !</button></form>`}
      <p class="centre"><button class="btn btn-discret" type="button" id="autre">Autre code</button></p>`;
    $('#autre').onclick = () => { code = ''; ecranCode(); };
    const f = $('#f-pseudo');
    if (!f) return;
    f.pseudo.focus();
    f.querySelector('.jouer-pseudo-avatars').addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      avatar = b.dataset.avatar;
      f.querySelectorAll('[data-avatar]').forEach(x => x.setAttribute('aria-pressed', x === b));
    });
    f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const bouton = f.querySelector('[type=submit]'); bouton.disabled = true;
      try { await api('POST', `/api/salons/${code}/rejoindre`, { pseudo: f.pseudo.value, avatar }); brancher(); }
      catch (e) { erreurDans(f, e.message); bouton.disabled = false; }
    });
  }

  /* ---------- 3. La partie en direct ---------- */
  function fermer() { if (source) { source.close(); source = null; } J.arreterChrono(); }
  function brancher() {
    fermer();
    dernier = '';
    vue.innerHTML = '<p class="vide">Connexion à la partie…</p>';
    source = new EventSource(`/api/salons/${code}/flux`);
    source.addEventListener('etat', ev => { etat = JSON.parse(ev.data); dessiner(); });
    source.addEventListener('rejouer', ev => { const d = JSON.parse(ev.data); code = d.code; history.replaceState(null, '', '?code=' + code); toast('Nouvelle partie !'); setTimeout(brancher, 300); });
    source.addEventListener('exclu', () => { fermer(); vue.innerHTML = '<h1>Partie quittée</h1><div class="carte"><p>L’hôte t’a retiré de la partie.</p></div>'; });
    source.onerror = async () => {
      // Partie finie ou code changé : on vérifie une fois que la partie existe toujours
      if (etat && ['terminee', 'abandonnee'].includes(etat.partie.etat)) { fermer(); return; }
      try { await api('GET', `/api/salons/${code}`); } catch (e) { if (e.statut === 404) { fermer(); if (!etat) ecranCode(e.message); } }
    };
  }

  function dessiner() {
    J.recaler(etat);
    const p = etat.partie;
    const cle = [p.etat, p.question_num, etat.buzz && etat.buzz.joueur_id, etat.joueurs.length, JSON.stringify(etat.resultats), etat.repondu.length].join('|');
    if (cle === dernier) return;
    dernier = cle;
    const moi = etat.joueurs.find(j => j.id === etat.moi);
    if (p.etat === 'attente') return attente(moi);
    if (p.etat === 'question') return question(moi);
    if (p.etat === 'correction') return correction(moi);
    return fin();
  }

  function attente(moi) {
    const p = etat.partie;
    vue.innerHTML = `<h1>${esc(p.titre)}</h1>
      <div class="carte attente-moi"><span class="joueur-avatar" aria-hidden="true">${moi ? J.avatar(moi.avatar) : ''}</span>
        <h2>${moi ? `C’est bon, ${esc(moi.pseudo)} !` : 'Te voilà !'}</h2>
        ${moi && moi.equipe ? `<p>Tu joues avec <span class="pastille equipe-${esc(moi.equipe)}">${esc(J.nomEquipe(etat, moi.equipe))}</span></p>` : ''}
        <p class="doux">On attend que l’hôte lance la partie…</p></div>
      <h2>${esc(etat.joueurs.length)} joueur${etat.joueurs.length > 1 ? 's' : ''}</h2>
      <ul class="joueurs">${etat.joueurs.map(j => `<li class="joueur-arrive${j.hote ? ' joueur-hote' : ''}"><span class="joueur-avatar" aria-hidden="true">${J.avatar(j.avatar)}</span>${esc(j.pseudo)}</li>`).join('')}</ul>
      <p class="centre"><button class="btn btn-discret" type="button" id="quitter">Quitter la partie</button></p>`;
    $('#quitter').onclick = async () => { try { await api('POST', `/api/salons/${code}/quitter`); } catch (e) { /* déjà sorti */ } fermer(); code = ''; ecranCode(); };
  }

  function question() {
    const p = etat.partie, moiId = etat.moi;
    const deja = etat.resultats[moiId];
    let zone;
    if (p.format === 'buzzer') {
      if (etat.buzz && etat.buzz.joueur_id === moiId) zone = `<p class="buzz-annonce">🔔 À toi ! Réponds vite</p>${J.reponses(etat, { mode: 'jouer', moi: moiId })}`;
      else if (etat.buzz) zone = `<p class="buzz-annonce">🔔 ${esc(etat.buzz.pseudo)} a buzzé…</p>${J.reponses(etat, { mode: 'voir' })}`;
      else if (deja) zone = `<p class="buzz-annonce">Raté pour cette fois, attends la suivante.</p>${J.reponses(etat, { mode: 'voir', moi: moiId })}`;
      else zone = `${J.reponses(etat, { mode: 'voir' })}<button type="button" class="buzzer" id="buzz">BUZZ</button>`;
    } else {
      zone = J.reponses(etat, { mode: 'jouer', moi: moiId }) + (deja ? '<p class="compteur-reponses">Réponse envoyée ! On attend les autres…</p>' : '');
    }
    vue.innerHTML = `<h1>${esc(p.titre)}</h1>${J.entete(etat)}${zone}`;
    J.chrono(vue, p.question_fin_le, p.duree_s);
    vue.querySelectorAll('[data-choix]').forEach(b => b.onclick = async () => {
      vue.querySelectorAll('[data-choix]').forEach(x => { x.disabled = true; });
      b.classList.add('rep-mienne');
      try { await api('POST', `/api/salons/${code}/reponse`, { question_id: etat.question.id, choix: Number(b.dataset.choix) }); }
      catch (e) { toast(e.message, true); }
    });
    const buzz = $('#buzz');
    if (buzz) buzz.onclick = async () => {
      buzz.disabled = true;
      if (navigator.vibrate) navigator.vibrate(60);
      try { await api('POST', `/api/salons/${code}/buzz`); } catch (e) { toast(e.message, true); }
    };
  }

  function correction(moi) {
    const r = etat.resultats[etat.moi];
    const ligne = (etat.classement || []).find(j => j.id === etat.moi);
    const verdict = !r ? '<div class="carte verdict"><p class="chiffre-cle">⏱️</p><p>Pas de réponse cette fois.</p></div>'
      : `<div class="carte verdict ${r.correcte ? 'verdict-juste' : 'verdict-faux'}"><p class="chiffre-cle">${r.correcte ? 'Bravo !' : 'Raté…'}</p>
        <p>${esc(J.points(r.points))} points${ligne ? ` · tu es ${esc(J.rangTexte(ligne.rang))}` : ''}</p></div>`;
    vue.innerHTML = `<h1>${esc(etat.partie.titre)}</h1>${verdict}${J.entete(etat)}${J.reponses(etat, { mode: 'correction', moi: etat.moi })}
      ${etat.correction && etat.correction.explication ? `<div class="carte carte-teinte"><p><strong>Le savais-tu ?</strong> ${esc(etat.correction.explication)}</p></div>` : ''}
      ${J.equipes(etat)}<h2>Classement</h2><div id="classement">${J.classement(etat, { max: 5, moi: etat.moi })}</div>
      ${ligne && ligne.rang > 5 ? `<ol class="classement" start="${esc(ligne.rang)}"><li class="ligne classe-moi"><span class="classe-rang">${esc(ligne.rang)}</span><span class="classe-avatar" aria-hidden="true">${J.avatar(ligne.avatar)}</span><span class="pousse">${esc(ligne.pseudo)}</span><span class="classe-score">${esc(J.nombre(ligne.score))}</span></li></ol>` : ''}
      <p class="centre doux">La suite arrive…</p>`;
    J.animerClassement($('#classement'));
    void moi;
  }

  function fin() {
    J.arreterChrono();
    vue.innerHTML = `<h1>Podium</h1><p class="sous-titre">${esc(etat.partie.titre)}</p>${J.podium(etat, { moi: etat.moi })}
      <div class="actions"><button class="btn" type="button" id="partager">Partager mes résultats</button></div>
      <p class="centre doux">Si l’hôte relance une partie, tu y seras automatiquement : garde cette page ouverte.</p>
      <p class="centre"><a class="btn btn-discret" href="/">Créer mon compte pour lancer mes parties</a></p>`;
    $('#partager').onclick = () => J.partager(etat, { moi: etat.moi, toast }).catch(e => toast(e.message, true));
    // Le flux reste ouvert : l'événement « rejouer » de l'hôte ramène le joueur dans la nouvelle partie
  }

  if (code.length === 4) ouvrir(); else ecranCode();
})();
