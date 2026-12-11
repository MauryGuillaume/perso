/* app-ecrans.js — écrans de l'hôte de Buzzup (KIT.md § 8). Les joueurs, sans compte, ont leur page : jouer.html.
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; aucune couleur en dur (classes de app.css) ;
   formulaires par appli.formulaire ; fonctions Premium par appli.exiger('premium') et les réponses 402 du serveur. */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const J = window.buzzupJeu;
  const $ = (s, r) => (r || document).querySelector(s);
  const icone = i => J.ICONES[i] || '⭐';
  const lienJoueurs = code => location.origin + '/jouer.html?code=' + encodeURIComponent(code);

  /* Flux en direct de la partie affichée : fermé dès qu'on quitte l'écran */
  let source = null;
  const fermerFlux = () => { if (source) { source.close(); source = null; } J.arreterChrono(); };
  window.addEventListener('hashchange', () => { if (!/^#\/partie\//.test(location.hash)) fermerFlux(); });

  /* ================= Accueil ================= */
  ecran('#/accueil', { titre: 'Accueil', onglet: 'Accueil', icone: 'accueil' }, async vue => {
    const [{ packs }, { quiz }, { parties }] = await Promise.all([api('GET', '/api/packs'), api('GET', '/api/quiz'), api('GET', '/api/parties')]);
    const prets = quiz.filter(q => q.statut === 'pret');
    const nom = window.appli.utilisateur && window.appli.utilisateur.nom ? window.appli.utilisateur.nom.split(' ')[0] : '';
    vue.innerHTML = `<h1>Buzzup</h1>
      <p class="sous-titre">Le quiz en direct qui réveille vos soirées</p>
      <p class="doux">${nom ? `Salut ${esc(nom)} ! ` : ''}Lance une partie, tout le monde joue avec son téléphone.</p>
      <div class="cercles" aria-label="Thèmes">
        ${packs.map(p => `<a href="#/lancer/${esc(p.id)}" class="${p.accessible ? '' : 'verrou'}" data-verrou="${p.accessible ? '' : '1'}"><i aria-hidden="true">${icone(p.icone)}</i>${esc(p.theme)}</a>`).join('')}
        ${prets.map(q => `<a href="#/lancer/${esc(q.id)}"><i aria-hidden="true">${icone(q.icone)}</i>${esc(q.theme)}</a>`).join('')}
        <a href="#/quiz" class="ajout"><i aria-hidden="true">+</i>Ajouter</a>
      </div>
      <p><a class="btn btn-large" href="#/lancer">Lancer une partie</a></p>
      <p class="centre"><a class="btn btn-discret" href="/jouer.html">Rejoindre une partie avec un code</a></p>
      <h2>Vos dernières parties</h2>
      ${parties.length ? `<div class="photos">${parties.slice(0, 3).map(p => `<a class="partie-tuile" href="#/partie/${esc(p.id)}">
          <span class="tuile-avatars" aria-hidden="true">${p.podium.map(j => J.avatar(j.avatar)).join('')}</span>
          <strong>${esc(p.titre)}</strong><span class="doux">${p.podium[0] ? `🏆 ${esc(p.podium[0].pseudo)} · ` : ''}${esc(p.joueurs)} joueur${p.joueurs > 1 ? 's' : ''}</span></a>`).join('')}</div>`
        : '<div class="carte"><p class="vide">Pas encore de partie. Choisis un thème et invite tes proches !</p></div>'}`;
    vue.querySelectorAll('[data-verrou="1"]').forEach(a => a.addEventListener('click', ev => { if (!window.appli.exiger('premium')) ev.preventDefault(); }));
  });

  /* ================= Lancer une partie ================= */
  async function lancer(vue, quizId) {
    const [{ packs }, { quiz, premium }] = await Promise.all([api('GET', '/api/packs'), api('GET', '/api/quiz')]);
    const prets = quiz.filter(q => q.statut === 'pret');
    const limite = (window.appli.offre().limites || {}).questions_par_partie || 30;
    const choisi = quizId || (packs[0] && packs[0].id);
    const option = (id, titre, detail, verrou, sorte) => `<label><input type="checkbox" name="quiz_ids" value="${esc(id)}" data-sorte="${sorte}" ${id === choisi ? 'checked' : ''} ${verrou ? 'data-verrou="1"' : ''}>
      <span class="pousse"><strong>${esc(titre)}</strong><br><span class="doux">${esc(detail)}</span></span>${verrou ? '<span class="pastille pastille-offre">Premium</span>' : ''}</label>`;
    vue.innerHTML = `<h1>Lancer une partie</h1>
      <form id="lancer" novalidate>
        <h2>Thèmes</h2>
        <p class="doux">Coche un thème, ou plusieurs pour mélanger leurs questions.</p>
        <div class="choix-quiz">${packs.map(p => option(p.id, icone(p.icone) + ' ' + p.titre, `${J.nombre(p.accessible ? p.jouables : p.total)} questions${!p.accessible ? '' : p.jouables < p.total ? ' (échantillon gratuit)' : ''}`, !p.accessible, 'pack')).join('')}
          ${prets.length ? `<p class="doux">Mes quiz (un seul à la fois)</p>` : ''}
          ${prets.map(q => option(q.id, icone(q.icone) + ' ' + q.titre, 'Mon quiz · ' + q.questions + ' questions', !premium, 'perso')).join('')}</div>
        <h2>Règles</h2>
        <p class="doux">Mode</p>
        <div class="segments" role="group" aria-label="Mode" data-champ="nb_equipes">
          <button type="button" data-v="0" aria-pressed="true">Chacun pour soi</button><button type="button" data-v="2" aria-pressed="false">2 équipes</button>
          <button type="button" data-v="3" aria-pressed="false">3</button><button type="button" data-v="4" aria-pressed="false">4</button></div>
        <p class="doux">Format</p>
        <div class="segments" role="group" aria-label="Format" data-champ="format">
          <button type="button" data-v="choix" aria-pressed="true">Classique</button><button type="button" data-v="buzzer" aria-pressed="false">Buzzer</button></div>
        <p class="doux" id="aide-format">Tout le monde répond ; plus tu réponds vite, plus tu marques.</p>
        <p class="doux">Difficulté</p>
        <div class="segments" role="group" aria-label="Difficulté" data-champ="difficulte">
          <button type="button" data-v="melange" aria-pressed="true">Mélange</button><button type="button" data-v="facile" aria-pressed="false">Facile</button>
          <button type="button" data-v="moyen" aria-pressed="false">Moyen</button><button type="button" data-v="difficile" aria-pressed="false">Difficile</button></div>
        <p class="doux">Nombre de questions</p>
        <div class="segments" role="group" aria-label="Nombre de questions" data-champ="nb_questions">
          ${[5, 10, 15, 20, 30].map(n => `<button type="button" data-v="${n}" aria-pressed="${n === 10}" ${n > limite ? 'data-premium="1"' : ''}>${n}${n > limite ? ' ★' : ''}</button>`).join('')}</div>
        <p class="doux">Temps par question</p>
        <div class="segments" role="group" aria-label="Temps par question" data-champ="duree_s">
          ${[10, 20, 30].map(n => `<button type="button" data-v="${n}" aria-pressed="${n === 20}">${n} s</button>`).join('')}</div>
        <label class="ligne"><input type="checkbox" name="hote_joue" checked> <span>Je joue aussi depuis cet écran</span></label>
        <p><button class="btn btn-large" type="submit">Ouvrir le salon</button></p>
      </form>`;
    const reglages = { nb_equipes: '0', format: 'choix', difficulte: 'melange', nb_questions: '10', duree_s: '20' };
    vue.querySelectorAll('.segments[data-champ]').forEach(g => g.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.premium && !window.appli.exiger('premium')) return;
      g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
      reglages[g.dataset.champ] = b.dataset.v;
      if (g.dataset.champ === 'format') $('#aide-format').textContent = b.dataset.v === 'buzzer'
        ? 'Le premier qui buzze a 5 secondes pour répondre : juste = 1 000 points, faux = −250 et la main passe.'
        : 'Tout le monde répond ; plus tu réponds vite, plus tu marques.';
    }));
    vue.querySelectorAll('input[data-verrou]').forEach(i => i.addEventListener('change', () => { if (!window.appli.exiger('premium')) { i.checked = false; } }));
    // Un quiz à soi se joue seul ; les thèmes Buzzup se cumulent
    const cases = [...vue.querySelectorAll('input[name="quiz_ids"]')];
    cases.forEach(i => i.addEventListener('change', () => {
      if (!i.checked) return;
      cases.forEach(x => { if (x !== i && (i.dataset.sorte === 'perso' || x.dataset.sorte === 'perso')) x.checked = false; });
    }));
    formulaire($('#lancer'), async d => {
      const quizIds = cases.filter(x => x.checked).map(x => x.value);
      if (!quizIds.length) throw new Error('Choisis au moins un thème.');
      const { partie } = await api('POST', '/api/parties', Object.assign({}, reglages, {
        quiz_ids: quizIds, nb_equipes: Number(reglages.nb_equipes), nb_questions: Number(reglages.nb_questions), duree_s: Number(reglages.duree_s), hote_joue: !!d.hote_joue }));
      aller('#/partie/' + partie.id);
    });
  }
  ecran('#/lancer', { titre: 'Lancer une partie' }, vue => lancer(vue, null));
  ecran('#/lancer/:id', { titre: 'Lancer une partie' }, (vue, { id }) => lancer(vue, id));

  /* ================= La partie, côté hôte ================= */
  ecran('#/partie/:id', { titre: 'Partie', pub: false }, async (vue, { id }) => {
    fermerFlux();
    let etat = await api('GET', `/api/parties/${encodeURIComponent(id)}`);
    let dernier = '';
    const dessiner = () => {
      J.recaler(etat);
      const p = etat.partie;
      const cle = [p.etat, p.question_num, etat.repondu.length, etat.buzz && etat.buzz.joueur_id, etat.joueurs.length, JSON.stringify(etat.resultats)].join('|');
      if (cle === dernier && p.etat !== 'attente') return;
      dernier = cle;
      if (p.etat === 'attente') return salonAttente(vue, etat, id);
      if (p.etat === 'question') return questionHote(vue, etat, id);
      if (p.etat === 'correction') return correctionHote(vue, etat, id);
      return finHote(vue, etat, id);
    };
    dessiner();
    if (['attente', 'question', 'correction'].includes(etat.partie.etat)) {
      source = new EventSource(`/api/parties/${encodeURIComponent(id)}/flux`);
      source.addEventListener('etat', ev => { etat = JSON.parse(ev.data); dessiner(); });
      source.addEventListener('rejouer', ev => { const d = JSON.parse(ev.data); fermerFlux(); aller('#/partie/' + d.partie_id); });
      source.onerror = () => { /* EventSource se reconnecte seul */ };
    }
  });

  async function action(id, quoi, corps) {
    try { await api('POST', `/api/parties/${encodeURIComponent(id)}/${quoi}`, corps); }
    catch (e) { toast(e.message, true); }
  }

  function salonAttente(vue, etat, id) {
    const p = etat.partie;
    const lien = lienJoueurs(p.code);
    const joueur = j => `<li class="joueur-arrive${j.hote ? ' joueur-hote' : ''}"><button type="button" data-joueur="${esc(j.id)}" aria-label="${esc(j.pseudo)} : options">
      <span class="joueur-avatar" aria-hidden="true">${J.avatar(j.avatar)}</span>${esc(j.pseudo)}${j.hote ? '<br><span class="doux">hôte</span>' : ''}</button></li>`;
    const liste = p.nb_equipes
      ? `<div class="colonnes-equipes">${etat.equipes.map(e => `<div><h3><span class="pastille equipe-${esc(e.num)}">${esc(e.nom)}</span></h3>
          <ul class="joueurs">${etat.joueurs.filter(j => j.equipe === e.num).map(joueur).join('') || '<li class="doux">Personne</li>'}</ul></div>`).join('')}</div>`
      : `<ul class="joueurs">${etat.joueurs.map(joueur).join('')}</ul>`;
    vue.innerHTML = `<h1>Salon d’attente</h1>
      <div class="carte salon-code">${/^(localhost|127\.|\[::1\])/.test(location.host)
        ? '<p class="doux">Les joueurs scannent le QR code ou tapent le code sur la page Jouer</p>'
        : '<p class="doux">Sur leur téléphone, les joueurs ouvrent</p><p><strong class="salon-lien">' + esc(location.host) + '/jouer.html</strong></p><p class="doux">et tapent le code</p>'}
        <span class="code-grand" aria-label="Code ${esc(p.code.split('').join(' '))}">${esc(p.code)}</span>
        <span class="qr" id="qr" aria-label="QR code pour rejoindre"></span>
        <div class="actions"><button class="btn btn-secondaire" type="button" id="copier">Envoyer le lien</button></div></div>
      <h2>${esc(etat.joueurs.length)} joueur${etat.joueurs.length > 1 ? 's' : ''} · ${esc(p.titre)}</h2>
      <p class="doux">${p.nb_equipes ? 'Touche un joueur pour le changer d’équipe ou le retirer.' : 'Touche un joueur pour le retirer.'} ${p.format === 'buzzer' ? 'Format buzzer.' : ''}</p>
      ${liste}
      <p><button class="btn btn-large" type="button" id="go" ${etat.joueurs.length ? '' : 'disabled'}>C’est parti !</button></p>
      <p class="centre"><button class="btn btn-discret" type="button" id="annuler">Annuler la partie</button></p>`;
    if (window.qrSvg) $('#qr').innerHTML = window.qrSvg(lien, { marge: 1 });
    $('#copier').onclick = async () => {
      try { if (navigator.share) await navigator.share({ title: 'Buzzup', text: 'Rejoins mon quiz « ' + p.titre + ' » sur Buzzup : code ' + p.code, url: lien }); else { await navigator.clipboard.writeText(lien); toast('Lien copié.'); } }
      catch (e) { if (e.name !== 'AbortError') toast('Lien : ' + lien); }
    };
    $('#go').onclick = () => action(id, 'demarrer');
    $('#annuler').onclick = () => action(id, 'arreter');
    vue.querySelectorAll('[data-joueur]').forEach(b => b.onclick = () => optionsJoueur(etat, id, b.dataset.joueur));
  }

  function optionsJoueur(etat, id, jid) {
    const j = etat.joueurs.find(x => x.id === jid);
    if (!j) return;
    const f = document.createElement('div');
    f.className = 'feuille-fond';
    f.innerHTML = `<div class="feuille" role="dialog" aria-modal="true" aria-labelledby="f-titre"><h2 id="f-titre">${J.avatar(j.avatar)} ${esc(j.pseudo)}</h2>
      ${etat.partie.nb_equipes ? `<p class="doux">Équipe</p><div class="segments">${etat.equipes.map(e => `<button type="button" data-equipe="${esc(e.num)}" aria-pressed="${e.num === j.equipe}">${esc(e.nom)}</button>`).join('')}</div>` : ''}
      <div class="actions">${j.hote ? '' : '<button class="btn btn-danger" type="button" data-exclure="1">Retirer de la partie</button>'}<button class="btn btn-secondaire" type="button" data-fermer="1">Fermer</button></div></div>`;
    document.body.appendChild(f);
    f.addEventListener('click', async ev => {
      const b = ev.target.closest('button');
      if (ev.target === f || (b && b.dataset.fermer)) return f.remove();
      if (b && b.dataset.equipe) { f.remove(); await action(id, 'equipe', { joueur_id: jid, equipe: Number(b.dataset.equipe) }); }
      if (b && b.dataset.exclure) { f.remove(); await action(id, 'exclure', { joueur_id: jid }); }
    });
  }

  function questionHote(vue, etat, id) {
    const p = etat.partie;
    const moi = etat.moi;
    const jeRepondu = moi && etat.resultats[moi];
    let zone = '';
    if (p.format === 'buzzer') {
      zone = etat.buzz ? `<p class="buzz-annonce">🔔 ${esc(etat.buzz.pseudo)} a buzzé !</p>${etat.buzz.joueur_id === moi ? J.reponses(etat, { mode: 'jouer', moi }) : J.reponses(etat, { mode: 'voir' })}`
        : `${J.reponses(etat, { mode: 'voir' })}${moi && !jeRepondu ? '<button type="button" class="buzzer" id="buzz">BUZZ</button>' : ''}`;
    } else zone = J.reponses(etat, { mode: moi && p.hote_joue ? 'jouer' : 'voir', moi });
    vue.innerHTML = `<h1>${esc(p.titre)}</h1>${J.entete(etat)}${zone}
      <p class="compteur-reponses">${esc(etat.repondu.length)} / ${esc(etat.joueurs.length)} ${p.format === 'buzzer' ? 'ont tenté' : 'ont répondu'}</p>
      <div class="actions"><button class="btn btn-secondaire" type="button" id="reveler">Révéler la réponse</button></div>`;
    J.chrono(vue, p.question_fin_le, p.duree_s);
    vue.querySelectorAll('[data-choix]').forEach(b => b.onclick = async () => {
      vue.querySelectorAll('[data-choix]').forEach(x => { x.disabled = true; });
      try { await api('POST', `/api/parties/${encodeURIComponent(id)}/reponse`, { question_id: etat.question.id, choix: Number(b.dataset.choix) }); }
      catch (e) { toast(e.message, true); }
    });
    const buzz = $('#buzz');
    if (buzz) buzz.onclick = async () => { buzz.disabled = true; try { await api('POST', `/api/parties/${encodeURIComponent(id)}/buzz`); } catch (e) { toast(e.message, true); buzz.disabled = false; } };
    $('#reveler').onclick = () => action(id, 'suivante');
  }

  function correctionHote(vue, etat, id) {
    const p = etat.partie;
    const derniere = etat.question.num >= p.nb_questions;
    const c = etat.correction || {};
    vue.innerHTML = `<h1>${esc(p.titre)}</h1>${J.entete(etat)}${J.reponses(etat, { mode: 'correction', moi: etat.moi })}
      ${c.explication ? `<div class="carte carte-teinte"><p><strong>Le savais-tu ?</strong> ${esc(c.explication)}</p></div>` : ''}
      ${J.equipes(etat)}
      <h2>Classement</h2><div id="classement">${J.classement(etat, { max: 10, moi: etat.moi })}</div>
      <p><button class="btn btn-large" type="button" id="suite">${derniere ? 'Voir le podium' : 'Question suivante'}</button></p>`;
    J.animerClassement($('#classement'));
    $('#suite').onclick = () => action(id, 'suivante');
  }

  function finHote(vue, etat, id) {
    fermerFlux();
    vue.innerHTML = `<h1>${etat.partie.etat === 'abandonnee' ? 'Partie arrêtée' : 'Podium'}</h1>
      <p class="sous-titre">${esc(etat.partie.titre)}</p>
      ${J.podium(etat, { moi: etat.moi })}
      <div class="actions"><button class="btn" type="button" id="rejouer">Rejouer avec les mêmes joueurs</button>
        <button class="btn btn-secondaire" type="button" id="partager">Partager les résultats</button>
        <a class="btn btn-discret" href="#/accueil">Accueil</a></div>`;
    $('#rejouer').onclick = async () => {
      try { const { partie } = await api('POST', `/api/parties/${encodeURIComponent(id)}/rejouer`); aller('#/partie/' + partie.id); }
      catch (e) { if (e.statut !== 402) toast(e.message, true); }
    };
    $('#partager').onclick = () => J.partager(etat, { moi: etat.moi, toast }).catch(e => toast(e.message, true));
  }

  /* ================= Mes quiz (Premium) ================= */
  ecran('#/quiz', { titre: 'Mes quiz', onglet: 'Mes quiz', icone: 'document' }, async vue => {
    const [{ quiz, premium }, ia] = await Promise.all([api('GET', '/api/quiz'), api('GET', '/api/ia')]);
    vue.innerHTML = `<h1>Mes quiz</h1>
      <p class="sous-titre">Tes propres questions : l’anniversaire de Mamie, les vacances, la famille…</p>
      ${premium ? '' : '<div class="carte carte-teinte"><p><span class="pastille pastille-offre">Premium</span> Crée tes propres quiz avec l’offre Premium.</p><div class="actions"><a class="btn" href="#/abonnement">Voir l’offre</a></div></div>'}
      <form class="carte" id="nouveau" novalidate><h2>Nouveau quiz</h2>
        <label class="champ"><span>Titre</span><input name="titre" required maxlength="80" placeholder="Spécial anniversaire de Mamie"></label>
        <label class="champ"><span>Thème (court)</span><input name="theme" maxlength="40" placeholder="Famille"></label>
        <button class="btn" type="submit">Créer</button></form>
      <form class="carte" id="ia" novalidate><h2>Brouillon par l’IA <span class="pastille">${ia.disponible ? `${esc(ia.restant)} aujourd’hui` : 'Bientôt'}</span></h2>
        ${ia.disponible ? `<p class="doux">L’IA propose des questions, tu les relis une par une avant de jouer.</p>
        <label class="champ"><span>Thème</span><input name="theme" required maxlength="60" placeholder="Les châteaux de la Loire"></label>
        <div class="segments" role="group" aria-label="Difficulté" id="ia-diff"><button type="button" data-v="facile" aria-pressed="false">Facile</button><button type="button" data-v="moyen" aria-pressed="true">Moyen</button><button type="button" data-v="difficile" aria-pressed="false">Difficile</button></div>
        <button class="btn" type="submit">Proposer 10 questions</button>` : '<p class="doux">Bientôt, l’IA pourra te proposer un brouillon de quiz sur le thème de ton choix.</p>'}</form>
      <h2>Mes quiz</h2>
      ${quiz.length ? `<ul class="liste carte">${quiz.map(q => `<li><a class="ligne" href="#/quiz/${esc(q.id)}"><span class="theme-icone" aria-hidden="true">${icone(q.icone)}</span>
          <span class="pousse"><strong>${esc(q.titre)}</strong><br><span class="doux">${esc(q.questions)} question${q.questions > 1 ? 's' : ''}${q.a_relire ? ` · ${esc(q.a_relire)} à relire` : ''}</span></span>
          <span class="pastille ${q.statut === 'pret' ? 'pastille-succes' : ''}">${q.statut === 'pret' ? 'Prêt' : 'Brouillon'}</span></a></li>`).join('')}</ul>`
        : '<div class="carte"><p class="vide">Aucun quiz pour l’instant.</p></div>'}`;
    formulaire($('#nouveau'), async d => {
      if (!window.appli.exiger('premium')) return;
      const { quiz: q } = await api('POST', '/api/quiz', d);
      aller('#/quiz/' + q.id);
    });
    let diff = 'moyen';
    const g = $('#ia-diff');
    if (g) g.addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; diff = b.dataset.v; g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    formulaire($('#ia'), async d => {
      if (!ia.disponible) return;
      if (!window.appli.exiger('premium')) return;
      toast('L’IA écrit tes questions…');
      const { quiz: q } = await api('POST', '/api/quiz/generer', { theme: d.theme, difficulte: diff, nombre: 10 });
      aller('#/quiz/' + q.id);
    });
  });

  ecran('#/quiz/:id', { titre: 'Mon quiz' }, async (vue, { id }) => {
    const { quiz } = await api('GET', `/api/quiz/${encodeURIComponent(id)}`);
    const reste = 5 - quiz.questions.length;
    const aRelire = quiz.questions.filter(x => !x.verifiee).length;
    const formQuestion = (x, n) => `<form class="carte question-carte" data-question="${x ? esc(x.id) : ''}" novalidate>
        <h3>${x ? `Question ${esc(n)}${x.verifiee ? '' : ' <span class="pastille pastille-alerte">À relire</span>'}` : 'Nouvelle question'}</h3>
        <label class="champ"><span>Question</span><textarea name="texte" required maxlength="220" rows="2">${x ? esc(x.texte) : ''}</textarea></label>
        <div class="choix-edition" role="radiogroup" aria-label="Réponses : coche la bonne">${[0, 1, 2, 3].map(i => `<label class="ligne">
          <input type="radio" name="bonne" value="${i}" ${x ? (x.bonne === i ? 'checked' : '') : i === 0 ? 'checked' : ''} aria-label="Bonne réponse ${J.LETTRES[i]}">
          <span class="champ pousse"><input name="choix${i}" maxlength="80" placeholder="Réponse ${J.LETTRES[i]}${i > 1 ? ' (facultative)' : ''}" value="${x && x.choix[i] !== undefined ? esc(x.choix[i]) : ''}"></span></label>`).join('')}</div>
        <p class="doux">Coche la bonne réponse.</p>
        <label class="champ"><span>Explication (facultative)</span><input name="explication" maxlength="240" value="${x && x.explication ? esc(x.explication) : ''}"></label>
        <label class="champ"><span>Difficulté</span><select name="difficulte">${['facile', 'moyen', 'difficile'].map(v => `<option value="${v}" ${(x ? x.difficulte : 'moyen') === v ? 'selected' : ''}>${v[0].toUpperCase() + v.slice(1)}</option>`).join('')}</select></label>
        <div class="actions"><button class="btn" type="submit">${x ? (x.verifiee ? 'Enregistrer' : 'Valider cette question') : 'Ajouter'}</button>
          ${x ? '<button class="btn btn-discret" type="button" data-supprimer="1">Retirer</button>' : ''}</div></form>`;
    vue.innerHTML = `<p><a href="#/quiz">← Mes quiz</a></p><h1>${esc(quiz.titre)}</h1>
      <p class="sous-titre">${quiz.statut === 'pret' ? '<span class="pastille pastille-succes">Prêt à jouer</span>' : `<span class="pastille">Brouillon</span> ${reste > 0 ? `encore ${esc(reste)} question${reste > 1 ? 's' : ''} au moins` : ''}${aRelire ? ` · ${esc(aRelire)} question${aRelire > 1 ? 's' : ''} à relire` : ''}`}</p>
      ${quiz.origine === 'ia' && aRelire ? '<div class="carte carte-teinte"><p>Ces questions ont été proposées par l’IA : elle peut se tromper. Vérifie chaque réponse avant de la valider.</p></div>' : ''}
      <form class="carte" id="infos" novalidate><h2>Infos</h2>
        <label class="champ"><span>Titre</span><input name="titre" required maxlength="80" value="${esc(quiz.titre)}"></label>
        <label class="champ"><span>Thème</span><input name="theme" required maxlength="40" value="${esc(quiz.theme)}"></label>
        <label class="champ"><span>Icône</span><select name="icone">${Object.keys(J.ICONES).map(k => `<option value="${esc(k)}" ${quiz.icone === k ? 'selected' : ''}>${J.ICONES[k]} ${esc(J.NOMS_ICONES[k] || k)}</option>`).join('')}</select></label>
        <div class="actions"><button class="btn btn-secondaire" type="submit">Enregistrer</button>
          ${quiz.statut === 'pret' ? `<a class="btn" href="#/lancer/${esc(quiz.id)}">Lancer ce quiz</a>` : ''}</div></form>
      <h2>Questions (${esc(quiz.questions.length)})</h2>
      ${quiz.questions.map((x, i) => formQuestion(x, i + 1)).join('')}
      ${formQuestion(null)}
      <p class="centre"><button class="btn btn-discret" type="button" id="archiver">Supprimer ce quiz</button></p>`;
    const lire = d => ({ texte: d.texte, choix: [0, 1, 2, 3].map(i => (d['choix' + i] || '').trim()).filter(Boolean), bonne: Number(d.bonne || 0),
      explication: d.explication, difficulte: d.difficulte });
    formulaire($('#infos'), async d => { await api('PUT', `/api/quiz/${encodeURIComponent(id)}`, d); toast('Enregistré.'); aller(location.hash); });
    vue.querySelectorAll('form[data-question]').forEach(f => {
      formulaire(f, async d => {
        const c = lire(d);
        // la bonne réponse est rangée parmi les réponses remplies
        const remplies = [0, 1, 2, 3].filter(i => (d['choix' + i] || '').trim());
        c.bonne = remplies.indexOf(Number(d.bonne || 0));
        if (c.bonne < 0) throw new Error('La bonne réponse cochée est vide.');
        if (f.dataset.question) await api('PATCH', `/api/questions/${encodeURIComponent(f.dataset.question)}`, Object.assign(c, { verifiee: true }));
        else await api('POST', `/api/quiz/${encodeURIComponent(id)}/questions`, c);
        toast('Question enregistrée.'); aller(location.hash);
      });
      const sup = f.querySelector('[data-supprimer]');
      if (sup) sup.onclick = async () => { try { await api('DELETE', `/api/questions/${encodeURIComponent(f.dataset.question)}`); toast('Question retirée.'); aller(location.hash); } catch (e) { toast(e.message, true); } };
    });
    $('#archiver').onclick = async () => { try { await api('DELETE', `/api/quiz/${encodeURIComponent(id)}`); toast('Quiz supprimé.'); aller('#/quiz'); } catch (e) { toast(e.message, true); } };
  });

  /* ================= Packs (thèmes) ================= */
  ecran('#/packs', { titre: 'Thèmes', onglet: 'Thèmes', icone: 'etoile' }, async vue => {
    const { packs, echantillon } = await api('GET', '/api/packs');
    vue.innerHTML = `<h1>Thèmes</h1>
      <p class="sous-titre">${echantillon ? 'Avec l’offre Gratuite : 3 thèmes et un échantillon de 50 questions. Premium ouvre tous les thèmes et toutes leurs questions.' : 'Tous les thèmes et toutes leurs questions sont à toi.'}</p>
      <div class="themes">${packs.map(p => `<a class="carte carte-cliquable" href="#/packs/${esc(p.id)}">
        <span class="theme-icone" aria-hidden="true">${icone(p.icone)}</span><strong>${esc(p.titre)}</strong><br>
        <span class="doux">${p.accessible && p.jouables < p.total ? esc(J.nombre(p.jouables)) + ' questions sur ' + esc(J.nombre(p.total)) : esc(J.nombre(p.total)) + ' questions'}</span>${p.accessible ? '' : ' <span class="pastille pastille-offre">Premium</span>'}</a>`).join('') || '<p class="vide">Aucun thème.</p>'}</div>`;
  });

  ecran('#/packs/:id', { titre: 'Thème' }, async (vue, { id }) => {
    const { pack, exemples } = await api('GET', `/api/packs/${encodeURIComponent(id)}/apercu`);
    vue.innerHTML = `<p><a href="#/packs">← Thèmes</a></p><h1>${icone(pack.icone)} ${esc(pack.titre)}</h1>
      <p class="sous-titre">${esc(pack.description || '')}</p>
      <div class="chiffres"><div class="carte"><span class="doux">Faciles</span><span class="chiffre">${esc(pack.facile)}</span></div>
        <div class="carte"><span class="doux">Moyennes</span><span class="chiffre">${esc(pack.moyen)}</span></div>
        <div class="carte"><span class="doux">Difficiles</span><span class="chiffre">${esc(pack.difficile)}</span></div></div>
      <h2>Pour te donner une idée</h2>
      <ul class="liste carte">${exemples.map(x => `<li><strong>${esc(x.texte)}</strong><br><span class="doux">${x.choix.map(esc).join(' · ')}</span></li>`).join('')}</ul>
      <p>${pack.accessible ? `<a class="btn btn-large" href="#/lancer/${esc(pack.id)}">Lancer une partie</a>` : '<a class="btn btn-large" href="#/abonnement">Débloquer avec Premium</a>'}</p>`;
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);
})();
