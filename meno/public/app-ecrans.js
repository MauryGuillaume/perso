/* app-ecrans.js — écrans de l'hôte de Meno (avec compte). Kit « App complète » : KIT.md § 8.
   Accueil (chiffre clé des parties, segments, dernières parties), Rôles (catalogue et rôles maison), Compositions,
   Réglages (voix, ambiance, durées), Partie (salon puis partie en direct, via jeu.js). Les joueurs sans compte jouent
   sur /jouer.html. Toute donnée affichée passe par esc() ; aucune couleur en dur (app.css n'utilise que les jetons). */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const R = window.menoRoles, S = window.menoSon, JEU = window.menoJeu;
  const $ = s => document.querySelector(s);
  const CAMPS = { village: '🏠 Village', loups: '🐺 Loups', solitaire: '⭐ Solitaire' };
  const NIVEAUX = { 1: 'Découverte', 2: 'Confirmé', 3: 'Expert' };
  const GAGNANTS = { village: 'Village', loups: 'Loups', amoureux: 'Amoureux', personne: 'Personne' };
  const EMOJIS = ['🦊', '🐻', '🦉', '🐺', '🐗', '🦌', '🐇', '🦔', '🐸', '🐈', '🐴', '🐮', '🐔', '🦄', '🐲', '🌻', '🍄', '🌙', '⭐', '🔥'];
  const premium = () => window.appli.aPalier('premium');
  let catalogue = null;
  const chargerCatalogue = async (forcer) => { if (!catalogue || forcer) catalogue = await api('GET', '/api/catalogue'); return catalogue; };
  const defs = () => Object.assign({}, R.ROLES, Object.fromEntries((catalogue ? catalogue.maisons : []).map(m => [m.id, m])));
  const nomRole = id => (defs()[id] || { nom: id }).nom;
  const dateCourte = d => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

  /* ================================================================== Accueil */
  let periodeAccueil = 'mois';
  ecran('#/accueil', { titre: 'Accueil', onglet: 'Accueil', icone: 'accueil' }, async vue => {
    const d = await api('GET', '/api/parties?periode=' + encodeURIComponent(periodeAccueil));
    const LIB = { semaine: 'cette semaine', mois: 'ce mois-ci', annee: 'cette année' };
    vue.innerHTML = `<h1>Meno</h1><p class="sous-titre">Le jeu de rôle où tout le monde participe.</p>
      <p class="chiffre-cle">${esc(d.jouees)} partie${d.jouees > 1 ? 's' : ''}</p><p class="doux">jouée${d.jouees > 1 ? 's' : ''} ${esc(LIB[d.periode])} · ${esc(d.joueurs)} joueurs au total</p>
      <div class="segments" role="group" aria-label="Période">${['semaine', 'mois', 'annee'].map(k => `<button type="button" data-periode="${k}" aria-pressed="${k === d.periode}">${{ semaine: 'Semaine', mois: 'Mois', annee: 'Année' }[k]}</button>`).join('')}</div>
      ${d.ouverte ? `<a class="carte carte-cliquable carte-teinte reprendre" href="#/partie/${esc(d.ouverte.id)}"><strong>Reprendre la partie ${esc(d.ouverte.code)}</strong><br><span class="doux">${d.ouverte.statut === 'salon' ? 'Salon ouvert, en attente des joueurs' : 'Partie en cours'}</span></a>` : ''}
      <div class="actions actions-pleines"><a class="btn btn-large" href="#/nouvelle">🌙 Lancer une partie</a><a class="btn btn-secondaire btn-large" href="/jouer.html">Rejoindre avec un code</a></div>
      <h2>Dernières parties</h2>
      ${d.parties.length ? `<ul class="liste carte">${d.parties.map(x => `<li class="ligne"><span class="pousse"><strong>${esc(dateCourte(x.cree_le))}</strong> · ${x.statut === 'finie' ? `${esc(GAGNANTS[x.camp_gagnant] || nomRole(x.camp_gagnant) || '—')} gagne` : x.statut === 'en_cours' ? 'en cours' : 'salon'}
        <br><span class="doux">${x.tours ? `${esc(x.tours)} nuit${x.tours > 1 ? 's' : ''}` : ''}${x.duree_s ? ` · ${esc(Math.round(x.duree_s / 60))} min` : ''}</span></span><span class="montant">${esc(x.nb_joueurs)} joueurs</span></li>`).join('')}</ul>`
        : '<div class="vide"><p>Aucune partie sur cette période.</p><p class="doux">Lancez la première : chacun rejoint avec son téléphone.</p></div>'}`;
    vue.querySelectorAll('[data-periode]').forEach(b => b.addEventListener('click', () => { periodeAccueil = b.dataset.periode; aller('#/accueil'); }));
  });

  /* ================================================================== Nouvelle partie */
  ecran('#/nouvelle', { titre: 'Nouvelle partie', pub: false }, async vue => {
    const reg = S.reglages();
    let emoji = reg.emoji || '🦉';
    vue.innerHTML = `<p><a href="#/accueil">← Accueil</a></p><h1>Nouvelle partie</h1><p class="sous-titre">Vous ouvrez le salon ; les joueurs rejoignent avec le code.</p>
      <form class="carte" id="f" novalidate>
        <label class="bascule"><input type="checkbox" name="hote_joue" checked> <span>Je joue aussi (conseillé : l’app fait le meneur)</span></label>
        <label class="champ"><span>Votre prénom dans la partie</span><input name="prenom" maxlength="20" required value="${esc(reg.prenom || (window.appli.utilisateur && window.appli.utilisateur.nom) || '')}"></label>
        <p class="doux">Votre emoji</p><div class="emojis" role="group" aria-label="Emoji">${EMOJIS.map(a => `<button type="button" data-emoji="${esc(a)}" aria-pressed="${a === emoji}" aria-label="${esc(a)}">${esc(a)}</button>`).join('')}</div>
        <p class="doux">Votre téléphone sera le <strong>narrateur</strong> : montez le son et posez-le au milieu de la table si vous voulez.</p>
        <button class="btn btn-large" type="submit">Ouvrir le salon</button></form>`;
    const f = $('#f');
    f.querySelector('.emojis').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; emoji = b.dataset.emoji; f.querySelectorAll('[data-emoji]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    formulaire(f, async d => {
      S.debloquer();
      S.enregistrer({ prenom: d.prenom, emoji });
      const r = await api('POST', '/api/parties', { hote_joue: !!f.hote_joue.checked, prenom: d.prenom, emoji });
      aller('#/partie/' + r.partie.id);
    });
  });

  /* ================================================================== Éditeur de composition (salon et Compositions) */
  /** Monte l'éditeur dans `el`. etat = { roles, n } ; surChange(etat) à chaque modification. */
  function editeurCompo(el, etat, surChange) {
    const filtre = { camp: '', famille: '' };
    const D = () => defs();
    const ids = () => Object.keys(D()).filter(id => (!filtre.camp || D()[id].camp === filtre.camp) && (!filtre.famille || D()[id].famille === filtre.famille));
    // Sans composition, la proposition « Équilibrée » est appliquée et suit le nombre de joueurs
    // tant que l'hôte n'a rien retouché à la main (etat.auto = numéro de la proposition suivie).
    if (etat.auto === undefined) etat.auto = Object.keys(etat.roles || {}).length ? null : 1;
    function rendre() {
      const propositions = R.compositions(etat.n, premium());
      if (etat.auto != null && propositions[etat.auto] && JSON.stringify(etat.roles) !== JSON.stringify(propositions[etat.auto].roles)) {
        etat.roles = Object.assign({}, propositions[etat.auto].roles);
        setTimeout(() => surChange(etat), 0);
      }
      const c = R.controler(etat.roles, etat.n, D());
      const choisis = Object.entries(etat.roles).filter(([, n]) => n > 0);
      el.innerHTML = `<label class="champ champ-nombre"><span>Nombre de joueurs</span><input type="number" min="5" max="30" id="compo-n" value="${esc(etat.n)}"></label>
        <h3>3 compositions proposées</h3><div class="propositions">${propositions.map((x, i) => `<button type="button" class="carte carte-cliquable proposition" data-prop="${i}" aria-pressed="${etat.auto === i}">
          <strong>${esc(x.nom)}</strong><span class="doux">${esc(x.texte)}</span><span class="proposition-roles">${Object.entries(x.roles).map(([id, n]) => `${esc(D()[id].emoji)}${n > 1 ? '×' + esc(n) : ''}`).join(' ')}</span></button>`).join('')}</div>
        <div class="controle ${c.ok ? 'controle-ok' : ''}" role="status"><strong>${esc(c.cartes)} rôle${c.cartes > 1 ? 's' : ''} pour ${esc(etat.n)} joueurs</strong>
          ${c.ok ? '<span class="pastille pastille-succes">Prêt</span>' : `<span class="doux">${esc(c.messages.join(' '))}</span>`}</div>
        ${choisis.length ? `<p class="compo-choisie">${choisis.map(([id, n]) => `<span class="pastille">${esc(D()[id] ? D()[id].emoji : '')} ${esc(nomRole(id))} × ${esc(n)}</span>`).join(' ')}</p>` : ''}
        <details class="tous-roles" ${filtre.ouvert ? 'open' : ''}><summary class="btn btn-secondaire">Ajuster rôle par rôle (${esc(Object.keys(D()).length)} rôles)</summary>
        <div class="segments" role="group" aria-label="Camp">${[['', 'Tous'], ['village', 'Village'], ['loups', 'Loups'], ['solitaire', 'Solitaires']].map(([k, l]) => `<button type="button" data-camp="${k}" aria-pressed="${filtre.camp === k}">${l}</button>`).join('')}</div>
        <label class="champ"><span>Famille</span><select id="compo-famille"><option value="">Toutes</option>${Object.entries(R.FAMILLES).filter(([k]) => k !== 'maison' || (catalogue && catalogue.maisons.length)).map(([k, l]) => `<option value="${k}" ${filtre.famille === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <ul class="liste carte compteurs">${ids().map(id => {
          const r = D()[id], n = etat.roles[id] || 0, bloque = !r.base && !premium();
          const pas = r.groupe || 1;
          return `<li class="ligne"><span class="role-mini" aria-hidden="true">${esc(r.emoji)}</span><span class="pousse"><strong>${esc(r.nom)}</strong>${bloque ? ' <span class="pastille pastille-offre">Premium</span>' : ''}
            <br><span class="doux">${esc(CAMPS[r.camp])} · ${esc(NIVEAUX[r.niveau] || '')}${r.groupe ? ` · ${esc(r.min ? r.min + ' à ' : '')}${esc(r.groupe)} joueurs` : ''}</span></span>
            <span class="compteur"><button type="button" class="btn btn-secondaire" data-moins="${esc(id)}" aria-label="Retirer un ${esc(r.nom)}" ${n ? '' : 'disabled'}>−</button>
            <span class="montant" aria-live="polite">${esc(n)}</span><button type="button" class="btn btn-secondaire" data-plus="${esc(id)}" data-pas="${pas}" aria-label="Ajouter un ${esc(r.nom)}">+</button></span></li>`;
        }).join('')}</ul></details>`;
      el.querySelector('.tous-roles').addEventListener('toggle', e => { filtre.ouvert = e.target.open; });
      const ni = el.querySelector('#compo-n');
      ni.addEventListener('change', () => { etat.n = Math.max(5, Math.min(30, parseInt(ni.value, 10) || 8)); etat.nModifie = true; rendre(); surChange(etat); });
      el.querySelectorAll('[data-prop]').forEach(b => b.addEventListener('click', () => { etat.auto = +b.dataset.prop; etat.roles = Object.assign({}, propositions[+b.dataset.prop].roles); rendre(); surChange(etat); toast(`Composition « ${propositions[+b.dataset.prop].nom} » appliquée : modifiez-la si vous voulez.`); }));
      el.querySelectorAll('[data-camp]').forEach(b => b.addEventListener('click', () => { filtre.camp = b.dataset.camp; rendre(); }));
      el.querySelector('#compo-famille').addEventListener('change', e => { filtre.famille = e.target.value; rendre(); });
      el.querySelectorAll('[data-plus]').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.plus, r = D()[id];
        if (!r.base && !window.appli.exiger('premium')) return;
        etat.auto = null;
        const actuel = etat.roles[id] || 0;
        const max = r.groupe ? r.groupe : r.max;
        if (r.groupe && actuel === 0) etat.roles[id] = r.min || r.groupe;
        else if (actuel + 1 > max) return toast(r.nom + ` : ${max} au plus.`);
        else etat.roles[id] = actuel + 1;
        rendre(); surChange(etat);
        const x = el.querySelector(`[data-plus="${CSS.escape(id)}"]`); if (x) x.focus();
      }));
      el.querySelectorAll('[data-moins]').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.moins, r = D()[id];
        etat.auto = null;
        const actuel = etat.roles[id] || 0;
        etat.roles[id] = r.groupe && actuel <= (r.min || r.groupe) ? 0 : actuel - 1;
        if (!etat.roles[id]) delete etat.roles[id];
        rendre(); surChange(etat);
        const x = el.querySelector(`[data-moins="${CSS.escape(id)}"]`); if (x && !x.disabled) x.focus();
      }));
    }
    rendre();
    return { rendre };
  }

  /* ================================================================== Partie (salon + jeu) */
  let partieEnCours = null;
  window.addEventListener('hashchange', () => { if (partieEnCours && !location.hash.startsWith('#/partie/')) { partieEnCours.fermer(); partieEnCours = null; document.querySelectorAll('.en-jeu').forEach(e => e.classList.remove('en-jeu')); } });

  ecran('#/partie/:id', { titre: 'Partie', pub: false }, async (vue, { id }) => {
    await chargerCatalogue(true);
    const { partie: salon0 } = await api('GET', `/api/parties/${encodeURIComponent(id)}`);
    if (['finie', 'abandonnee'].includes(salon0.statut) && !salon0.partie) { vue.innerHTML = '<p><a href="#/accueil">← Accueil</a></p><h1>Partie terminée</h1><p>Cette partie est fermée.</p>'; return; }
    if (partieEnCours) partieEnCours.fermer();
    const reg = S.reglages();
    // État local du salon (composition, options) : envoyé au serveur, jamais écrasé par le flux
    const local = {
      roles: Object.assign({}, salon0.composition || {}), n: Math.max(5, (salon0.joueurs || []).length || 8),
      options: Object.assign({ capitaine: true, votePublic: true, reveler: 'role', egalite: 'revote' }, salon0.options || {}),
      durees: Object.assign({ nuit: catalogue.durees.nuit, debat: catalogue.durees.debat, vote: catalogue.durees.vote, roles: {} }, reg.durees || {}, (salon0.options && salon0.options.durees) || {})
    };
    let monte = false, envoi = null, dernier = null;
    const sauver = () => { clearTimeout(envoi); envoi = setTimeout(() => api('PUT', `/api/parties/${id}/salon`, { composition: local.roles, durees: local.durees, capitaine: local.options.capitaine, votePublic: local.options.votePublic, reveler: local.options.reveler, egalite: local.options.egalite, ordre: dernier ? dernier.joueurs.map(j => j.id) : undefined }).catch(e => toast(e.message, true)), 400); };

    function salonHote(etat) {
      dernier = etat;
      if (!monte) {
        monte = true;
        const lien = location.origin + '/jouer.html?code=' + encodeURIComponent(etat.code);
        vue.innerHTML = `<p><a href="#/accueil">← Accueil</a></p><h1>Salon ${esc(etat.code)}</h1><p class="sous-titre">Les joueurs rejoignent avec ce code ou le QR code.</p>
          <div class="carte salon-code"><span class="code-grand" aria-label="Code ${esc(etat.code.split('').join(' '))}">${esc(etat.code)}</span>
            <span class="qr" aria-hidden="true">${window.qrSvg ? window.qrSvg(lien, { marge: 2 }) : ''}</span><p class="doux salon-lien">${esc(lien)}</p>
            <div class="actions"><button class="btn btn-secondaire" type="button" id="partager">Partager le lien</button></div></div>
          <section class="carte"><h2>Joueurs <span class="doux" id="nb-joueurs"></span></h2><p class="doux">Rangez-les dans l’ordre où ils sont assis (utile pour les rôles qui regardent leurs voisins).</p><ol class="liste ordre" id="salon-joueurs"></ol></section>
          <section class="carte"><h2>Composition</h2><div id="editeur"></div></section>
          <section class="carte"><h2>Options</h2>
            <label class="bascule"><input type="checkbox" id="o-capitaine" ${local.options.capitaine ? 'checked' : ''}> <span>Élire un capitaine (voix double)</span></label>
            <label class="bascule"><input type="checkbox" id="o-public" ${local.options.votePublic ? 'checked' : ''}> <span>Vote public (on voit qui vote pour qui)</span></label>
            <label class="champ"><span>À la mort d’un joueur</span><select id="o-reveler"><option value="role">On révèle son rôle</option><option value="camp">On révèle seulement son camp</option><option value="rien">On ne révèle rien</option></select></label>
            <label class="champ"><span>En cas d’égalité au vote</span><select id="o-egalite"><option value="revote">Second tour entre les ex aequo</option><option value="personne">Personne n’est éliminé</option></select></label>
            <h3>Durées</h3>
            <div class="durees"><label class="champ"><span>Chaque étape de nuit (s)</span><input type="number" min="8" max="120" id="d-nuit" value="${esc(local.durees.nuit)}"></label>
            <label class="champ"><span>Débat (s)</span><input type="number" min="30" max="900" step="15" id="d-debat" value="${esc(local.durees.debat)}"></label>
            <label class="champ"><span>Vote (s)</span><input type="number" min="15" max="300" step="5" id="d-vote" value="${esc(local.durees.vote)}"></label></div>
            <details><summary>Durée propre à un rôle</summary><p class="doux">Laissez vide pour garder la durée de nuit. Toutes les étapes d’un même rôle durent pareil, qu’il soit vivant ou non : personne ne peut deviner qui joue.</p>
              <div class="durees" id="d-roles"></div></details></section>
          <div class="actions actions-pleines"><button class="btn btn-large" type="button" id="lancer">Lancer la partie</button></div>
          <p class="centre"><button class="btn btn-discret" type="button" id="fermer-salon">Fermer le salon</button></p>`;
        $('#o-reveler').value = local.options.reveler; $('#o-egalite').value = local.options.egalite;
        $('#partager').onclick = async () => { try { if (navigator.share) await navigator.share({ title: 'Meno', text: 'Rejoignez ma partie de Meno avec le code ' + etat.code, url: lien }); else { await navigator.clipboard.writeText(lien); toast('Lien copié.'); } } catch (e) { /* annulé */ } };
        const ed = editeurCompo($('#editeur'), local, () => { sauver(); });
        local.editeur = ed;
        const opt = () => { local.options.capitaine = $('#o-capitaine').checked; local.options.votePublic = $('#o-public').checked; local.options.reveler = $('#o-reveler').value; local.options.egalite = $('#o-egalite').value; sauver(); };
        ['#o-capitaine', '#o-public', '#o-reveler', '#o-egalite'].forEach(s => $(s).addEventListener('change', opt));
        const dur = () => { local.durees.nuit = +$('#d-nuit').value || 20; local.durees.debat = +$('#d-debat').value || 180; local.durees.vote = +$('#d-vote').value || 60; sauver(); };
        ['#d-nuit', '#d-debat', '#d-vote'].forEach(s => $(s).addEventListener('change', dur));
        $('#d-roles').innerHTML = catalogue.etapes.map(e => `<label class="champ"><span>${esc(e.nom.charAt(0).toUpperCase() + e.nom.slice(1))}</span><input type="number" min="8" max="180" data-duree="${esc(e.id)}" value="${esc(local.durees.roles[e.id] || '')}" placeholder="${esc(local.durees.nuit)}"></label>`).join('');
        $('#d-roles').addEventListener('change', e => { const i = e.target.closest('[data-duree]'); if (!i) return; if (i.value) local.durees.roles[i.dataset.duree] = +i.value; else delete local.durees.roles[i.dataset.duree]; sauver(); });
        $('#lancer').onclick = async () => {
          const c = R.controler(local.roles, dernier.joueurs.length, defs());
          if (!c.ok) return toast(c.messages.join(' '), true);
          S.debloquer();
          clearTimeout(envoi);
          try {
            await api('PUT', `/api/parties/${id}/salon`, { composition: local.roles, durees: local.durees, capitaine: local.options.capitaine, votePublic: local.options.votePublic, reveler: local.options.reveler, egalite: local.options.egalite, ordre: dernier.joueurs.map(j => j.id) });
            await api('POST', `/api/parties/${id}/lancer`);
          } catch (e) { if (e.statut !== 402) toast(e.message, true); }
        };
        $('#fermer-salon').onclick = async () => { if (!confirm('Fermer le salon ? Les joueurs seront déconnectés.')) return; await api('POST', `/api/parties/${id}/terminer`); aller('#/accueil'); };
      }
      // Joueurs (mis à jour à chaque arrivée)
      const n = etat.joueurs.length;
      $('#nb-joueurs').textContent = n + ' / ' + etat.joueurs_max;
      $('#salon-joueurs').innerHTML = etat.joueurs.map((j, i) => `<li class="ligne"><span class="joueur-avatar petit" aria-hidden="true">${esc(j.emoji)}</span><span class="pousse"><strong>${esc(j.prenom)}</strong>${j.hote ? ' <span class="doux">(vous)</span>' : ''}</span>
        <button class="btn btn-discret" type="button" data-monter="${i}" aria-label="Monter ${esc(j.prenom)}" ${i ? '' : 'disabled'}>↑</button>
        <button class="btn btn-discret" type="button" data-descendre="${i}" aria-label="Descendre ${esc(j.prenom)}" ${i < n - 1 ? '' : 'disabled'}>↓</button>
        ${j.hote ? '' : `<button class="btn btn-discret" type="button" data-exclure="${esc(j.id)}" aria-label="Retirer ${esc(j.prenom)}">✕</button>`}</li>`).join('') || '<li class="vide">Personne pour l’instant.</li>';
      const deplacer = (i, k) => { const l = dernier.joueurs; if (k < 0 || k >= l.length) return; [l[i], l[k]] = [l[k], l[i]]; salonHote(dernier); sauver(); };
      vue.querySelectorAll('[data-monter]').forEach(b => b.onclick = () => deplacer(+b.dataset.monter, +b.dataset.monter - 1));
      vue.querySelectorAll('[data-descendre]').forEach(b => b.onclick = () => deplacer(+b.dataset.descendre, +b.dataset.descendre + 1));
      vue.querySelectorAll('[data-exclure]').forEach(b => b.onclick = async () => { if (confirm('Retirer ce joueur du salon ?')) await api('POST', `/api/parties/${id}/exclure`, { joueur: b.dataset.exclure }).catch(e => toast(e.message, true)); });
      if (local.n !== Math.max(5, n) && n >= 5 && !local.nModifie) { local.n = n; local.editeur.rendre(); }
    }

    vue.innerHTML = '';
    partieEnCours = JEU.monter(vue, {
      code: salon0.code, flux: `/api/parties/${encodeURIComponent(id)}/flux`, hote: true, partieId: id,
      surSalon: salonHote,
      surRejouer: (code, nouvelId) => { if (nouvelId) aller('#/partie/' + nouvelId); },
      surFermee: () => aller('#/accueil')
    });
  });

  /* ================================================================== Rôles */
  ecran('#/roles', { titre: 'Rôles', onglet: 'Rôles', icone: 'liste' }, async vue => {
    await chargerCatalogue(true);
    const filtre = { camp: '', famille: '', q: '' };
    function rendre() {
      const D = defs();
      const l = Object.values(D).filter(r => (!filtre.camp || r.camp === filtre.camp) && (!filtre.famille || r.famille === filtre.famille)
        && (!filtre.q || (r.nom + ' ' + r.resume).toLowerCase().includes(filtre.q.toLowerCase())));
      $('#liste-roles').innerHTML = l.length ? l.map(r => `<li><details><summary class="ligne"><span class="role-mini" aria-hidden="true">${esc(r.emoji)}</span><span class="pousse"><strong>${esc(r.nom)}</strong>
        ${!r.base && !premium() ? ' <span class="pastille pastille-offre">Premium</span>' : ''}<br><span class="doux">${esc(CAMPS[r.camp])} · ${esc(R.FAMILLES[r.famille] || '')}${r.niveau ? ' · ' + esc(NIVEAUX[r.niveau]) : ''}</span></span></summary>
        ${JEU.carteRole(r, r.maison ? `<p class="doux">Pouvoir : ${esc(R.POUVOIRS[r.pouvoir] || '')}</p><div class="actions"><button class="btn btn-discret" type="button" data-modifier="${esc(r.id.replace('maison_', ''))}">Modifier</button><button class="btn btn-discret" type="button" data-supprimer="${esc(r.id.replace('maison_', ''))}">Supprimer</button></div>` : '')}</details></li>`).join('')
        : '<li class="vide">Aucun rôle ne correspond.</li>';
      vue.querySelectorAll('[data-modifier]').forEach(b => b.onclick = () => formMaison(catalogue.maisons.find(m => m.id === 'maison_' + b.dataset.modifier), b.dataset.modifier));
      vue.querySelectorAll('[data-supprimer]').forEach(b => b.onclick = async () => { if (!confirm('Supprimer ce rôle maison ?')) return; await api('DELETE', '/api/roles-maison/' + b.dataset.supprimer); await chargerCatalogue(true); rendre(); toast('Rôle supprimé.'); });
    }
    vue.innerHTML = `<h1>Rôles</h1><p class="sous-titre">${esc(Object.keys(R.ROLES).length)} rôles${catalogue.maisons.length ? ` et ${esc(catalogue.maisons.length)} rôle${catalogue.maisons.length > 1 ? 's' : ''} maison` : ''}. Touchez un rôle pour lire ce qu’il fait.</p>
      <p class="chiffre-cle">${esc(premium() ? Object.keys(R.ROLES).length + catalogue.maisons.length : R.BASE.length)}</p><p class="doux">rôles jouables avec votre offre${premium() ? '' : ` (${esc(Object.keys(R.ROLES).length)} en Premium)`}</p>
      <div class="segments" role="group" aria-label="Camp">${[['', 'Tous'], ['village', 'Village'], ['loups', 'Loups'], ['solitaire', 'Solitaires']].map(([k, l]) => `<button type="button" data-camp="${k}" aria-pressed="${!k}">${l}</button>`).join('')}</div>
      <div class="durees"><label class="champ"><span>Rechercher</span><input type="search" id="q" placeholder="Voyante, protège…"></label>
      <label class="champ"><span>Famille</span><select id="famille"><option value="">Toutes</option>${Object.entries(R.FAMILLES).map(([k, l]) => `<option value="${k}">${esc(l)}</option>`).join('')}</select></label></div>
      <div class="actions"><button class="btn btn-secondaire" type="button" id="nouveau-maison">✨ Créer un rôle maison${premium() ? '' : ' <span class="pastille pastille-offre">Premium</span>'}</button></div>
      <div id="form-maison"></div>
      <ul class="liste carte" id="liste-roles"></ul>`;
    vue.querySelectorAll('[data-camp]').forEach(b => b.addEventListener('click', () => { filtre.camp = b.dataset.camp; vue.querySelectorAll('[data-camp]').forEach(x => x.setAttribute('aria-pressed', x === b)); rendre(); }));
    $('#famille').addEventListener('change', e => { filtre.famille = e.target.value; rendre(); });
    $('#q').addEventListener('input', e => { filtre.q = e.target.value.trim(); rendre(); });
    $('#nouveau-maison').onclick = () => { if (window.appli.exiger('premium')) formMaison(null); };
    function formMaison(m, idBrut) {
      const el = $('#form-maison');
      el.innerHTML = `<form class="carte" id="f-maison" novalidate><h2>${m ? 'Modifier le rôle' : 'Nouveau rôle maison'}</h2>
        <div class="durees"><label class="champ"><span>Nom</span><input name="nom" maxlength="30" required value="${esc(m ? m.nom : '')}"></label>
        <label class="champ"><span>Emoji</span><input name="emoji" maxlength="8" value="${esc(m ? m.emoji : '✨')}"></label></div>
        <label class="champ"><span>Camp</span><select name="camp">${Object.entries(CAMPS).map(([k, l]) => `<option value="${k}" ${m && m.camp === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label class="bascule"><input type="checkbox" name="meute" ${m && m.meute ? 'checked' : ''}> <span>Dévore avec la meute (camp des loups seulement)</span></label>
        <label class="champ"><span>Pouvoir</span><select name="pouvoir">${Object.entries(R.POUVOIRS).map(([k, l]) => `<option value="${k}" ${m && m.pouvoir === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <label class="champ"><span>Explication pour le joueur</span><textarea name="texte" maxlength="600" rows="4" required>${esc(m ? m.resume : '')}</textarea></label>
        <div class="actions"><button class="btn" type="submit">Enregistrer</button><button class="btn btn-discret" type="button" id="annuler-maison">Annuler</button></div></form>`;
      $('#annuler-maison').onclick = () => { el.innerHTML = ''; };
      const f = $('#f-maison');
      f.nom.focus();
      formulaire(f, async d => {
        d.meute = !!f.meute.checked;
        if (m) await api('PUT', '/api/roles-maison/' + idBrut, d); else await api('POST', '/api/roles-maison', d);
        el.innerHTML = ''; await chargerCatalogue(true); rendre(); toast('Rôle enregistré.');
      });
    }
    rendre();
  });

  /* ================================================================== Compositions */
  ecran('#/compositions', { titre: 'Compositions', onglet: 'Compositions', icone: 'document' }, async vue => {
    await chargerCatalogue(true);
    const { compositions } = await api('GET', '/api/compositions');
    const lim = catalogue.limites.compositions;
    vue.innerHTML = `<h1>Compositions</h1><p class="sous-titre">Préparez vos parties : les rôles et leur nombre.</p>
      <p class="chiffre-cle">${esc(compositions.length)}</p><p class="doux">composition${compositions.length > 1 ? 's' : ''} enregistrée${compositions.length > 1 ? 's' : ''}${lim != null && lim < 1e9 && !premium() ? ` sur ${esc(lim)} en Gratuit` : ''}</p>
      <div class="actions"><button class="btn" type="button" id="nouvelle-compo">Nouvelle composition</button></div>
      <div id="edition"></div>
      ${compositions.length ? `<ul class="liste carte">${compositions.map(c => `<li class="ligne"><span class="pousse"><strong>${esc(c.nom)}</strong><br><span class="doux">${Object.entries(c.roles).map(([id, n]) => `${esc(nomRole(id))}${n > 1 ? ' ×' + esc(n) : ''}`).join(', ')}</span></span>
        <span class="montant">${esc(c.nb_joueurs)} joueurs</span><button class="btn btn-discret" type="button" data-ouvrir="${esc(c.id)}">Modifier</button></li>`).join('')}</ul>`
        : '<div class="vide"><p>Aucune composition enregistrée.</p><p class="doux">Le salon vous en propose 3 à chaque partie ; enregistrez ici celles que vous aimez.</p></div>'}`;
    const editer = c => {
      const etat = { roles: Object.assign({}, c ? c.roles : R.compositions(8, premium())[0].roles), n: c ? c.nb_joueurs : 8 };
      $('#edition').innerHTML = `<form class="carte" id="f-compo" novalidate><h2>${c ? 'Modifier' : 'Nouvelle composition'}</h2>
        <label class="champ"><span>Nom</span><input name="nom" maxlength="60" required value="${esc(c ? c.nom : '')}" placeholder="Soirée du samedi"></label><div id="ed"></div>
        <div class="actions"><button class="btn" type="submit">Enregistrer</button>${c ? '<button class="btn btn-discret" type="button" id="suppr">Supprimer</button>' : ''}<button class="btn btn-discret" type="button" id="annuler">Annuler</button></div></form>`;
      editeurCompo($('#ed'), etat, () => {});
      $('#annuler').onclick = () => { $('#edition').innerHTML = ''; };
      if (c) $('#suppr').onclick = async () => { if (!confirm('Supprimer cette composition ?')) return; await api('DELETE', '/api/compositions/' + c.id); aller('#/compositions'); };
      formulaire($('#f-compo'), async d => {
        const corps = { nom: d.nom, nb_joueurs: etat.n, roles: etat.roles };
        if (c) await api('PUT', '/api/compositions/' + c.id, corps); else await api('POST', '/api/compositions', corps);
        toast('Composition enregistrée.');
        aller('#/compositions');
      });
      $('#f-compo').nom.focus();
    };
    $('#nouvelle-compo').onclick = () => editer(null);
    vue.querySelectorAll('[data-ouvrir]').forEach(b => b.onclick = () => editer(compositions.find(x => x.id === b.dataset.ouvrir)));
  });

  /* ================================================================== Réglages */
  ecran('#/reglages', { titre: 'Réglages', onglet: 'Réglages', icone: 'reglages' }, async vue => {
    await chargerCatalogue();
    const r = S.reglages();
    const d = Object.assign({ nuit: catalogue.durees.nuit, debat: catalogue.durees.debat, vote: catalogue.durees.vote, roles: {} }, r.durees || {});
    const voixListe = () => S.voix().map(v => `<option value="${esc(v.name)}" ${v.name === r.voix ? 'selected' : ''}>${esc(v.name)} (${esc(v.lang)})</option>`).join('');
    vue.innerHTML = `<h1>Réglages</h1><p class="sous-titre">Ils restent sur ce téléphone et servent de valeurs par défaut à vos parties.</p>
      <form class="carte" id="f-voix" novalidate><h2>Narration</h2>
        <label class="bascule"><input type="checkbox" name="narration" ${r.narration ? 'checked' : ''}> <span>Voix du narrateur sur ce téléphone</span></label>
        <label class="champ"><span>Voix</span><select name="voix" id="voix"><option value="">Voix française par défaut</option>${voixListe()}</select></label>
        <label class="champ"><span>Vitesse</span><input type="range" name="vitesse" min="0.7" max="1.3" step="0.05" value="${esc(r.vitesse)}"></label>
        <div class="actions"><button class="btn btn-secondaire" type="button" id="tester">🔊 Écouter</button></div>
        <h2>Ambiance de la nuit</h2>
        <div class="options" role="group" aria-label="Ambiance">${[['foret', '🌲 Forêt', true], ['orage', '⛈️ Orage', false], ['village', '🏡 Village endormi', false], ['', '🔇 Aucune', true]].map(([k, l, libre]) => `<button type="button" class="btn ${r.ambiance === k ? '' : 'btn-secondaire'}" data-ambiance="${k}" aria-pressed="${r.ambiance === k}">${l}${!libre && !premium() ? ' <span class="pastille pastille-offre">Premium</span>' : ''}</button>`).join('')}</div>
        <label class="champ"><span>Volume de l’ambiance</span><input type="range" name="volume" min="0" max="1" step="0.05" value="${esc(r.volume)}"></label>
        <label class="bascule"><input type="checkbox" name="vibration" ${r.vibration ? 'checked' : ''}> <span>Vibrer quand c’est à moi de jouer</span></label>
        <h2>Durées par défaut</h2>
        <div class="durees"><label class="champ"><span>Chaque étape de nuit (s)</span><input type="number" name="nuit" min="8" max="120" value="${esc(d.nuit)}"></label>
        <label class="champ"><span>Débat (s)</span><input type="number" name="debat" min="30" max="900" step="15" value="${esc(d.debat)}"></label>
        <label class="champ"><span>Vote (s)</span><input type="number" name="vote" min="15" max="300" step="5" value="${esc(d.vote)}"></label></div>
        <details><summary>Durée propre à un rôle</summary><div class="durees">${catalogue.etapes.map(e => `<label class="champ"><span>${esc(e.nom.charAt(0).toUpperCase() + e.nom.slice(1))}</span><input type="number" min="8" max="180" data-duree="${esc(e.id)}" value="${esc(d.roles[e.id] || '')}" placeholder="${esc(d.nuit)}"></label>`).join('')}</div></details>
        <div class="actions"><button class="btn" type="submit">Enregistrer</button></div></form>`;
    if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = () => { const s = $('#voix'); if (s) s.innerHTML = `<option value="">Voix française par défaut</option>${voixListe()}`; };
    let ambiance = r.ambiance;
    vue.querySelectorAll('[data-ambiance]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.ambiance && b.dataset.ambiance !== 'foret' && !window.appli.exiger('premium')) return;
      ambiance = b.dataset.ambiance;
      vue.querySelectorAll('[data-ambiance]').forEach(x => { x.setAttribute('aria-pressed', x === b); x.classList.toggle('btn-secondaire', x !== b); });
      S.ambiance(ambiance || null); setTimeout(() => S.ambiance(null), 6000);
    }));
    const f = $('#f-voix');
    $('#tester').onclick = () => { S.enregistrer({ voix: f.voix.value, vitesse: +f.vitesse.value }); S.dire('La nuit tombe sur le village. La Voyante se réveille.', true); };
    f.addEventListener('submit', ev => {
      ev.preventDefault();
      const roles = {};
      f.querySelectorAll('[data-duree]').forEach(i => { if (i.value) roles[i.dataset.duree] = Math.max(8, Math.min(180, +i.value)); });
      S.enregistrer({ narration: f.narration.checked, voix: f.voix.value, vitesse: +f.vitesse.value, ambiance, volume: +f.volume.value, vibration: f.vibration.checked,
        durees: { nuit: Math.max(8, Math.min(120, +f.nuit.value || 20)), debat: Math.max(30, Math.min(900, +f.debat.value || 180)), vote: Math.max(15, Math.min(300, +f.vote.value || 60)), roles } });
      S.ambiance(null);
      toast('Réglages enregistrés.');
    });
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);
})();
