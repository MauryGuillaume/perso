/* jeu.js — écran d'une partie de Meno, commun à l'hôte (app-ecrans.js) et aux joueurs (jouer.js).
   window.menoJeu.monter(conteneur, { code, flux, hote, partieId, commande, surSalon, surFin }) : se branche sur le flux
   en direct, affiche la phase en cours (rôle, nuit, matin, débat, vote, fin), envoie choix et votes, et garde en bas
   les boutons « Mon rôle » et « Rôles en jeu ». Toute donnée affichée passe par esc(). Couleurs : jetons d'univers.css. */
'use strict';
(function () {
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const R = window.menoRoles;
  const CAMPS = { village: '🏠 Village', loups: '🐺 Loups', solitaire: '⭐ Solitaire' };
  const GAGNANTS = { village: 'Le village gagne', loups: 'Les loups gagnent', amoureux: 'Les amoureux gagnent', personne: 'Personne ne gagne' };
  const PHASES = { revelation: 'Votre rôle', nuit: 'La nuit', matin: 'Le matin', election: 'Élection du capitaine', debat: 'Le débat', vote: 'Le vote', resultat: 'Résultat du vote', interruption: 'Un instant…', fin: 'Fin de la partie' };

  async function api(methode, chemin, corps) {
    const o = { method: methode, credentials: 'same-origin', headers: { 'X-Appli': '1', Accept: 'application/json' } };
    if (corps !== undefined) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(corps); }
    let r;
    try { r = await fetch(chemin, o); } catch (e) { throw new Error('Connexion impossible. Vérifiez votre connexion internet.'); }
    const d = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(d.erreur || `Erreur ${r.status}`); e.statut = r.status; e.palier = d.palier; throw e; }
    return d;
  }
  let minuteurToast;
  function toast(m, erreur) {
    if (window.appli && window.appli.toast) return window.appli.toast(m, erreur);
    const t = document.getElementById('toast'); if (!t) return;
    t.textContent = m; t.className = 'toast' + (erreur ? ' erreur' : ''); t.hidden = false;
    clearTimeout(minuteurToast); minuteurToast = setTimeout(() => { t.hidden = true; }, erreur ? 6000 : 3000);
  }

  /** Définition d'un rôle (catalogue ou rôle maison de la partie). */
  const defDe = (etat, id) => (R.ROLES[id] || (etat && etat.defs && etat.defs[id]) || { id, nom: id, camp: 'village', emoji: '❔', resume: '' });

  /* ---------------------------------------------------------------- feuilles (Mon rôle, Rôles en jeu) */
  function feuille(titre, html) {
    fermerFeuille();
    const f = document.createElement('div');
    f.className = 'feuille-fond'; f.id = 'feuille-jeu';
    f.innerHTML = `<div class="feuille feuille-jeu" role="dialog" aria-modal="true" aria-labelledby="feuille-titre">
      <div class="ligne"><h2 id="feuille-titre" class="pousse">${esc(titre)}</h2><button class="btn btn-discret" type="button" data-fermer>Fermer</button></div>${html}</div>`;
    f.addEventListener('click', e => { if (e.target === f || e.target.closest('[data-fermer]')) fermerFeuille(); });
    document.body.appendChild(f);
    f.querySelector('[data-fermer]').focus();
  }
  function fermerFeuille() { const f = document.getElementById('feuille-jeu'); if (f) f.remove(); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') fermerFeuille(); });

  function carteRole(r, plus) {
    return `<div class="role-carte camp-${esc(r.camp)}"><span class="role-emoji" aria-hidden="true">${esc(r.emoji)}</span>
      <p class="role-nom">${esc(r.nom)}</p><p class="pastille">${esc(CAMPS[r.camp] || r.camp)}</p>
      <p>${esc(r.resume)}</p>${r.quand ? `<p class="doux"><strong>Quand :</strong> ${esc(r.quand)}</p>` : ''}
      ${r.conseil ? `<p class="doux"><strong>Conseil :</strong> ${esc(r.conseil)}</p>` : ''}${plus || ''}</div>`;
  }
  function feuilleRole(etat) {
    const p = etat.partie, moi = p.moi;
    if (!moi) return;
    const r = moi.role;
    const camp = moi.camp !== r.camp ? `<p class="pastille pastille-alerte">Votre camp a changé : ${esc(CAMPS[moi.camp] || moi.camp)}</p>` : '';
    const proches = p.joueurs.filter(j => j.loup || j.amoureux || j.charme);
    const groupe = moi.groupe ? `<p>Votre groupe : <strong>${moi.groupe === 'soleil' ? '☀️ Soleil' : '🌙 Lune'}</strong></p>` : '';
    const infos = moi.infos.length ? `<h3>Ce que vous savez</h3><ul class="liste infos">${moi.infos.slice().reverse().map(i => `<li><span class="doux">${i.tour ? 'Nuit ' + esc(i.tour) : 'Début'} · </span>${esc(i.texte)}</li>`).join('')}</ul>` : '<p class="doux">Aucune information pour l’instant.</p>';
    const comment = `<h3>Sur votre téléphone</h3><p class="doux">${esc(commentJouer(r))}</p>`;
    feuille('Mon rôle', carteRole(r, camp + groupe + (moi.pouvoirsPerdus ? '<p class="pastille pastille-danger">Vous avez perdu votre pouvoir.</p>' : '')
      + (moi.muet ? '<p class="pastille pastille-alerte">Vous ne parlez plus que par gestes.</p>' : '')) + comment
      + (proches.length ? `<h3>Vos alliés</h3><p>${proches.map(j => `${esc(j.emoji)} ${esc(j.prenom)}${j.loup ? ' (meute)' : ''}${j.amoureux ? ' (amoureux)' : ''}${j.charme ? ' (charmé)' : ''}`).join(', ')}</p>` : '') + infos);
  }
  function commentJouer(r) {
    if (r.quand && /Toujours|vote|Au vote/i.test(r.quand) && !/nuit/i.test(r.quand)) return 'Rien à faire la nuit : votre téléphone vous montre la même question que les autres. Votre rôle compte surtout pendant le débat et le vote.';
    if (/matin/i.test(r.quand || '')) return 'Votre information arrive au matin, dans « Ce que vous savez » et à l’écran.';
    if (/débat/i.test(r.quand || '')) return 'Pendant le débat, un bouton apparaît sur votre téléphone.';
    return 'Quand votre tour vient, votre téléphone vibre et affiche vos choix : touchez un prénom puis « Valider ». Le reste du temps, vous répondez à la même question que tout le monde, pour ne pas vous trahir.';
  }
  function feuilleComposition(etat) {
    const p = etat.partie || {};
    const compo = p.composition || Object.entries(etat.composition || {}).map(([id, n]) => Object.assign({}, defDe(etat, id), { nombre: n }));
    feuille('Rôles en jeu', `<p class="doux">La composition de la partie (sans dire qui a quel rôle).</p><ul class="liste">${compo.map(r => `<li><details><summary class="ligne"><span class="role-mini" aria-hidden="true">${esc(r.emoji)}</span>
      <span class="pousse"><strong>${esc(r.nom)}</strong> <span class="doux">${esc(CAMPS[r.camp] || '')}</span></span><span class="montant">× ${esc(r.nombre)}</span></summary><p>${esc(r.resume)}</p></details></li>`).join('')}</ul>`);
  }

  /* ---------------------------------------------------------------- montage */
  function monter(conteneur, o) {
    let etat = null, source = null, minuterie = null, decalage = 0, narrationVue = null, dernierePhase = null, actionVue = null;
    const choix = {};   // sélection en cours, par étape : { cle: [ids] | val }
    let leurre = null;
    const lu = { infos: 0 };
    conteneur.classList.add('en-jeu');   // pas d'animation d'entrée à chaque mise à jour du flux

    const brancher = () => {
      fermer();
      source = new EventSource(o.flux, { withCredentials: true });
      source.addEventListener('etat', e => { etat = JSON.parse(e.data); recaler(); afficher(); });
      source.addEventListener('exclu', () => { fermer(); conteneur.innerHTML = '<div class="carte"><h1>Retiré de la partie</h1><p>L’hôte vous a retiré de cette partie.</p></div>'; });
      source.addEventListener('fermee', () => { fermer(); conteneur.innerHTML = '<div class="carte"><h1>Partie fermée</h1><p>L’hôte a fermé la partie.</p></div>'; if (o.surFermee) o.surFermee(); });
      source.addEventListener('rejouer', e => { const d = JSON.parse(e.data); if (o.surRejouer) o.surRejouer(d.code); });
      source.onerror = () => { const b = document.getElementById('jeu-reseau'); if (b) b.hidden = false; };
      source.onopen = () => { const b = document.getElementById('jeu-reseau'); if (b) b.hidden = true; };
    };
    function fermer() { if (source) { source.close(); source = null; } clearInterval(minuterie); document.body.classList.remove('mode-nuit'); if (window.menoSon) window.menoSon.ambiance(null); }
    const recaler = () => { const m = etat.partie && etat.partie.maintenant; if (m) decalage = m - Date.now(); };
    const maintenant = () => Date.now() + decalage;

    const envoyer = async (chemin, corps) => {
      try { await api('POST', `/api/table/${encodeURIComponent(o.code)}/${chemin}`, corps); return true; }
      catch (e) { toast(e.message, true); return false; }
    };

    /* ----- chrono ----- */
    function chrono() {
      clearInterval(minuterie);
      const p = etat && etat.partie;
      const tic = () => {
        const el = conteneur.querySelectorAll('[data-chrono]');
        if (!p || (p.fin == null && p.pause == null)) { el.forEach(x => { x.textContent = ''; }); return; }
        const reste = p.pause != null ? p.pause : Math.max(0, p.fin - maintenant());
        const s = Math.ceil(reste / 1000);
        el.forEach(x => { x.textContent = p.pause != null ? 'En pause' : s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`; });
      };
      tic();
      minuterie = setInterval(tic, 250);
    }

    /* ----- le son et la voix (téléphone de l'hôte) ----- */
    function sons(p) {
      const S = window.menoSon;
      if (!S) return;
      const reg = S.reglages();
      if (o.hote && p.narration && p.narration.id !== narrationVue) {
        narrationVue = p.narration.id;
        if (p.phase !== dernierePhase && p.phase === 'nuit') S.signal('nuit');
        if (p.phase !== dernierePhase && p.phase === 'matin') S.signal('jour');
        if (p.phase !== dernierePhase && (p.phase === 'vote' || p.phase === 'election')) S.signal('vote');
        S.dire(p.narration.texte);
      }
      if (o.hote) S.ambiance(p.phase === 'nuit' && reg.ambiance && !p.pause ? (reg.ambiance === 'foret' || (window.appli && window.appli.aPalier && window.appli.aPalier('premium')) ? reg.ambiance : 'foret') : null);
      const cle = p.action ? `${p.tour}-${p.action.etape}` : null;
      if (cle && cle !== actionVue && !p.action.fait && reg.vibration && navigator.vibrate) navigator.vibrate([60, 40, 60]);
      actionVue = cle;
      dernierePhase = p.phase;
    }

    /* ----- rendu ----- */
    function afficher() {
      if (!etat) return;
      if (etat.statut === 'salon' || !etat.partie) { document.body.classList.remove('mode-nuit'); if (o.surSalon) return o.surSalon(etat); return salon(); }
      const p = etat.partie;
      document.body.classList.toggle('mode-nuit', p.phase === 'nuit' && !!(p.moi ? p.moi.vivant : true));
      sons(p);
      if (p.phase === 'fin' && o.surFin) o.surFin(etat);
      const focus = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.cle;
      const ouverts = [...conteneur.querySelectorAll('details[open][data-garder]')].map(d => d.dataset.garder);
      conteneur.innerHTML = `<p class="jeu-reseau pastille pastille-alerte" id="jeu-reseau" hidden>Connexion perdue, reconnexion…</p>
        ${entete(p)}${corps(p)}${o.hote ? barreHote(p) : ''}${barreBas(p)}`;
      brancherEvenements(p);
      for (const k of ouverts) { const d = conteneur.querySelector(`details[data-garder="${k}"]`); if (d) d.open = true; }
      chrono();
      if (focus) { const el = conteneur.querySelector(`[data-cle="${CSS.escape(focus)}"]`); if (el) el.focus(); }
    }

    function salon() {
      const n = etat.joueurs.length;
      conteneur.innerHTML = `<h1>Partie ${esc(etat.code)}</h1><p class="sous-titre">En attente du lancement par l’hôte · ${esc(n)} joueur${n > 1 ? 's' : ''}</p>
        <ul class="joueurs">${etat.joueurs.map(j => `<li class="${j.id === etat.moi_id ? 'joueur-moi' : ''}"><span class="joueur-avatar" aria-hidden="true">${esc(j.emoji)}</span>${esc(j.prenom)}${j.id === etat.moi_id ? ' (vous)' : ''}</li>`).join('')}</ul>
        ${Object.keys(etat.composition || {}).length ? `<div class="carte"><h2>Rôles prévus</h2><p>${Object.entries(etat.composition).map(([id, k]) => `${esc(defDe(etat, id).emoji)} ${esc(defDe(etat, id).nom)} × ${esc(k)}`).join(' · ')}</p>
          <button class="btn btn-secondaire" type="button" id="voir-compo">Lire les rôles</button></div>` : '<p class="doux centre">L’hôte choisit les rôles…</p>'}
        <p class="centre doux">Gardez cet écran ouvert : la partie démarrera ici.</p>`;
      const b = document.getElementById('voir-compo'); if (b) b.onclick = () => feuilleComposition(etat);
    }

    function entete(p) {
      const titre = p.phase === 'nuit' ? `Nuit ${p.tour}` : p.phase === 'debat' || p.phase === 'vote' || p.phase === 'election' || p.phase === 'resultat' ? `Jour ${p.tour}` : PHASES[p.phase];
      const sous = p.phase === 'nuit' && p.etape ? `Étape ${p.etape.numero} sur ${p.etape.total}` : p.phase === 'nuit' ? 'Le village s’endort' : PHASES[p.phase] !== titre ? PHASES[p.phase] : '';
      return `<div class="jeu-haut"><div class="pousse"><h1>${esc(titre)}</h1>${sous ? `<p class="sous-titre">${esc(sous)}</p>` : ''}</div>
        ${p.phase !== 'fin' ? '<span class="chrono" data-chrono aria-live="off"></span>' : ''}</div>
        ${p.narration && p.phase !== 'fin' ? `<p class="narration">${esc(p.narration.texte)}</p>` : ''}`;
    }

    function listeJoueurs(p, { cibles, selection, cle, multiple, ordre, votes }) {
      const sel = [].concat(selection || []);
      return `<ul class="cibles" role="group">${p.joueurs.filter(j => !cibles || cibles.includes(j.id)).map(j => {
        const choisi = sel.includes(j.id);
        const rang = ordre && choisi ? sel.indexOf(j.id) + 1 : null;
        const n = votes ? votes[j.id] : null;
        return `<li><button type="button" class="cible${j.vivant ? '' : ' cible-morte'}" data-cle="${esc(cle)}" data-cible="${esc(j.id)}" aria-pressed="${choisi}">
          <span class="cible-emoji" aria-hidden="true">${esc(j.emoji)}</span><span class="pousse">${esc(j.prenom)}${j.id === (p.moi && p.moi.id) ? ' (vous)' : ''}${j.capitaine ? ' 🎖️' : ''}</span>
          ${rang ? `<span class="pastille">${rang}</span>` : ''}${n ? `<span class="montant">${esc(n)}</span>` : ''}</button></li>`;
      }).join('')}</ul>`;
    }

    function champs(p, a) {
      const c = choix[a.etape + p.tour] = choix[a.etape + p.tour] || {};
      return a.champs.map(ch => {
        const l = ch.libelle ? `<h3>${esc(ch.libelle)}</h3>` : '';
        if (ch.type === 'cibles') return l + listeJoueurs(p, { cibles: ch.cibles, selection: c[ch.cle] || [], cle: ch.cle, multiple: ch.nb > 1, ordre: ch.ordre });
        if (ch.type === 'options') return l + `<div class="options">${ch.options.map(x => `<button type="button" class="btn ${c[ch.cle] === x.val ? '' : 'btn-secondaire'}" data-cle="${esc(ch.cle)}" data-option="${esc(x.val)}" aria-pressed="${c[ch.cle] === x.val}">${esc(x.libelle)}</button>`).join('')}</div>`;
        if (ch.type === 'texte') return `<label class="champ"><span>Votre question</span><input data-cle="${esc(ch.cle)}" data-texte maxlength="${esc(ch.max)}" value="${esc(c[ch.cle] || '')}"></label>
          <div class="options">${(ch.suggestions || []).map(s => `<button type="button" class="btn btn-discret" data-cle="${esc(ch.cle)}" data-suggestion="${esc(s)}">${esc(s)}</button>`).join('')}</div>`;
        return '';
      }).join('');
    }

    function resumeFait(p, a) {
      const nomDe = id => { const j = p.joueurs.find(x => x.id === id); return j ? j.prenom : '?'; };
      const parts = [];
      for (const ch of a.champs) {
        const v = a.fait[ch.cle];
        if (ch.type === 'cibles' && v && v.length) parts.push(`${ch.libelle ? ch.libelle + ' : ' : ''}${v.map(nomDe).join(', ')}`);
        if (ch.type === 'options' && v) parts.push((ch.options.find(x => x.val === v) || {}).libelle || v);
        if (ch.type === 'texte' && v) parts.push(`« ${v} »`);
      }
      return parts.length ? parts.join(' · ') : 'Rien cette fois';
    }

    function blocAction(p) {
      const a = p.action;
      if (!a) return '';
      const titre = a.interruption ? 'À vous de jouer' : 'À vous de jouer';
      if (a.fait && !a.commun) return `<div class="carte carte-action"><h2>${esc(titre)}</h2><p>${esc(a.consigne)}</p><p class="pastille pastille-succes">Choix enregistré : ${esc(resumeFait(p, a))}</p></div>`;
      const meute = a.commun && a.meute && a.meute.length ? `<p class="doux">La meute : ${a.meute.map(m => { const j = p.joueurs.find(x => x.id === m.joueur); const c = m.cibles.map(id => (p.joueurs.find(x => x.id === id) || {}).prenom).filter(Boolean); return `${esc(j ? j.prenom : '?')} → ${esc(c.join(', ') || '…')}`; }).join(' · ')}</p>` : '';
      return `<div class="carte carte-action"><h2>${esc(titre)}</h2><p>${esc(a.consigne)}</p>${meute}${champs(p, a)}
        ${a.champs.length ? `<div class="actions"><button class="btn btn-large" type="button" id="valider">${a.fait ? 'Changer mon choix' : 'Valider'}</button></div>` : ''}
        ${a.fait && a.commun ? `<p class="pastille pastille-succes">Votre choix : ${esc(resumeFait(p, a))}</p>` : ''}</div>`;
    }

    function blocLeurre(p) {
      const l = p.leurre;
      if (!l) return '';
      leurre = leurre && leurre.tour === p.tour ? leurre : { tour: p.tour, cible: l.fait };
      return `<div class="carte carte-action"><h2>Le village dort</h2><p>Qui soupçonnez-vous ? Votre réponse reste secrète (elle sert au récit de fin).</p>
        ${listeJoueurs(p, { cibles: l.cibles, selection: leurre.cible ? [leurre.cible] : [], cle: 'soupcon' })}
        <div class="actions"><button class="btn btn-large" type="button" id="valider-leurre">Valider</button></div></div>`;
    }

    function blocAnnonces(p) {
      return p.annonces && p.annonces.length ? `<div class="carte annonces" role="status">${p.annonces.map(a => `<p>${esc(a)}</p>`).join('')}</div>` : '';
    }

    function blocJoueurs(p, titre) {
      return `<h2>${esc(titre || 'Les joueurs')}</h2><ul class="joueurs">${p.joueurs.map(j => `<li class="${j.vivant ? '' : 'joueur-mort'}${j.id === (p.moi && p.moi.id) ? ' joueur-moi' : ''}">
        <span class="joueur-avatar" aria-hidden="true">${j.vivant ? esc(j.emoji) : '💀'}</span>${esc(j.prenom)}${j.capitaine ? ' 🎖️' : ''}
        ${j.roleNom ? `<span class="doux joueur-role">${esc(j.emojiRole || '')} ${esc(j.roleNom)}</span>` : j.camp ? `<span class="doux joueur-role">${esc(CAMPS[j.camp])}</span>` : ''}
        ${j.groupe ? `<span class="doux joueur-role">${j.groupe === 'soleil' ? '☀️' : '🌙'}</span>` : ''}
        ${j.silence ? '<span class="pastille pastille-alerte">Silence</span>' : ''}${j.muet ? '<span class="pastille">Muet</span>' : ''}${j.sansVote && j.vivant ? '<span class="pastille">Sans vote</span>' : ''}
        ${!j.vivant ? '<span class="doux joueur-role">mort</span>' : ''}</li>`).join('')}</ul>`;
    }

    function blocVote(p) {
      const v = p.vote;
      if (!v) return '';
      const compte = {};
      if (p.votesPublics) for (const c of Object.values(p.votesPublics)) if (c) compte[c] = (compte[c] || 0) + 1;
      const n = p.joueurs.filter(j => j.vivant).length;
      if (!v.peut) return `<div class="carte"><h2>${v.election ? 'Élection du capitaine' : 'Le vote'}</h2><p>Vous ne pouvez pas voter${p.moi && !p.moi.vivant ? ' : vous êtes mort' : ''}.</p><p class="doux">${esc(v.aVote.length)} vote${v.aVote.length > 1 ? 's' : ''} reçu${v.aVote.length > 1 ? 's' : ''}.</p>
        ${p.votesPublics ? listeJoueurs(p, { cibles: v.cibles, selection: [], cle: 'rien', votes: compte }) : ''}</div>`;
      return `<div class="carte carte-action"><h2>${v.election ? 'Élisez votre capitaine' : v.parmi ? 'Second tour' : 'Qui éliminer ?'}</h2>
        ${v.pacifiste ? '<p class="pastille">Pacifiste : votre voix comptera « grâce » quoi que vous choisissiez.</p>' : ''}
        ${v.envoute ? '<p class="pastille pastille-alerte">Envoûté : votre voix suivra celle de la Sirène.</p>' : ''}
        ${v.corbeau ? `<p class="doux">🐦‍⬛ Le Corbeau a désigné ${esc((p.joueurs.find(j => j.id === v.corbeau) || {}).prenom)} : 2 voix contre lui.</p>` : ''}
        ${listeJoueurs(p, { cibles: v.cibles, selection: v.monVote ? [v.monVote] : [], cle: 'vote', votes: p.votesPublics ? compte : null })}
        ${v.election ? '' : `<button class="btn btn-secondaire" type="button" data-cle="vote" data-cible="" aria-pressed="${v.monVote === null}">Personne (grâce)</button>`}
        <p class="doux">${esc(v.aVote.length)} sur ${esc(n)} ont voté.${v.monVote !== undefined ? ' Vous pouvez changer d’avis jusqu’à la fin.' : ''}</p>
        ${p.juge ? '<div class="actions"><button class="btn btn-discret" type="button" id="juge">⚖️ Demander un second vote (une fois)</button></div>' : ''}</div>`;
    }

    function blocResultat(p) {
      const r = p.resultat;
      if (!r) return '';
      const nomDe = id => (p.joueurs.find(x => x.id === id) || {}).prenom || '?';
      const lignes = Object.entries(r.compte || {}).sort((a, b) => b[1] - a[1]);
      return `<div class="carte"><h2>Décompte</h2>${lignes.length ? `<ul class="liste">${lignes.map(([id, n]) => `<li class="ligne"><span class="pousse">${esc(nomDe(id))}</span><span class="montant">${esc(n)} voix</span></li>`).join('')}</ul>` : '<p>Aucune voix.</p>'}
        ${r.details ? `<details data-garder="details-vote"><summary>Qui a voté pour qui</summary><ul class="liste">${r.details.map(d => `<li>${d.corbeau ? '🐦‍⬛ Corbeau' : esc(nomDe(d.votant))}${d.poids > 1 ? ` (×${esc(d.poids)})` : ''} → ${d.cible ? esc(nomDe(d.cible)) : 'grâce'}</li>`).join('')}</ul></details>` : ''}</div>`;
    }

    function blocFin(p) {
      const f = p.fini;
      const titre = GAGNANTS[f.camp] || (defDe(etat, f.camp).nom ? `${defDe(etat, f.camp).nom} gagne` : 'Fin');
      const gagnants = new Set([...(f.gagnants || []), ...(f.coGagnants || [])]);
      const moi = p.moi;
      const victoire = moi && gagnants.has(moi.id);
      return `<div class="carte carte-fin ${victoire ? 'fin-victoire' : ''}"><p class="fin-titre">${esc(titre)}</p><p>${esc(f.texte)}</p>
          ${moi ? `<p class="pastille ${victoire ? 'pastille-succes' : ''}">${victoire ? 'Vous avez gagné !' : 'Vous avez perdu.'}</p>` : ''}
          ${p.duree ? `<p class="doux">${esc(Math.round(p.duree / 60000))} min · ${esc(p.tour)} nuit${p.tour > 1 ? 's' : ''}</p>` : ''}</div>
        <h2>Les rôles</h2><ul class="liste carte">${p.joueurs.map(j => `<li class="ligne"><span class="role-mini" aria-hidden="true">${esc(j.emojiRole || '')}</span>
          <span class="pousse"><strong>${esc(j.prenom)}</strong> · ${esc(j.roleNom)} <span class="doux">${esc(CAMPS[j.camp] || '')}</span></span>
          ${gagnants.has(j.id) ? '<span class="pastille pastille-succes">gagne</span>' : ''}${j.vivant ? '' : '<span class="doux">mort</span>'}</li>`).join('')}</ul>
        <h2>Le récit de la partie</h2><ol class="recit carte">${(p.recit || []).map(r => `<li class="${r.secret ? 'recit-secret' : ''}">${esc(r.texte)}</li>`).join('')}</ol>
        ${o.hote ? '' : '<p class="centre doux">Si l’hôte relance une partie, vous la rejoindrez automatiquement.</p>'}`;
    }

    function corps(p) {
      const moi = p.moi;
      const mort = moi && !moi.vivant && p.phase !== 'fin';
      let h = '';
      if (mort) h += `<div class="carte carte-teinte"><h2>💀 Vous êtes mort</h2><p>Ne parlez plus et ne faites aucun signe. ${p.options && etat.partie.joueurs.some(j => j.roleNom) ? 'Vous voyez maintenant le rôle de chacun.' : ''}</p></div>`;
      if (p.question && !p.question.reponse) h += `<div class="carte carte-action"><h2>Le Médium vous interroge</h2><p class="question-medium">« ${esc(p.question.texte)} »</p>
        <div class="actions actions-pleines"><button class="btn" type="button" data-medium="oui">Oui</button><button class="btn btn-secondaire" type="button" data-medium="non">Non</button></div></div>`;
      switch (p.phase) {
        case 'revelation': {
          const r = moi.role;
          h += `<div class="carte revelation"><p>Touchez et maintenez la carte pour voir votre rôle. Relâchez pour la cacher.</p>
            <button type="button" class="carte-cachee" id="carte-cachee" aria-describedby="carte-aide"><span class="carte-dos" aria-hidden="true">🌙</span><span class="carte-face" hidden>${esc(r.emoji)} <strong>${esc(r.nom)}</strong><br><span>${esc(CAMPS[moi.camp])}</span></span></button>
            <p class="doux" id="carte-aide">Au clavier : Entrée affiche ou cache la carte.</p>
            <div class="actions actions-pleines"><button class="btn btn-secondaire" type="button" id="lire-role">Lire mon rôle en détail</button>
              <button class="btn" type="button" id="pret" ${moi.pret ? 'disabled' : ''}>${moi.pret ? 'Prêt ✔' : 'J’ai compris'}</button></div>
            <p class="doux centre">${esc(p.prets)} joueur${p.prets > 1 ? 's' : ''} prêt${p.prets > 1 ? 's' : ''} sur ${esc(p.joueurs.length)}</p></div>`;
          break;
        }
        case 'nuit':
          if (mort) { h += blocJoueurs(p, 'Les rôles'); break; }
          h += p.etape ? (p.action ? blocAction(p) : blocLeurre(p)) : '<div class="carte"><h2>Fermez les yeux…</h2><p>La nuit commence. Gardez votre téléphone devant vous, écran vers vous.</p></div>';
          break;
        case 'matin': h += blocAnnonces(p) + blocJoueurs(p); break;
        case 'election': case 'vote': h += blocVote(p) + (p.phase === 'vote' ? blocAnnonces(p) : ''); break;
        case 'debat':
          h += blocAnnonces(p) + `<div class="carte debat"><p class="debat-chrono" data-chrono></p><p>Débattez à voix haute : qui sont les loups ?</p>
            ${p.accuser ? `<details class="accuser" data-garder="accuser"><summary class="btn btn-secondaire">🎯 Accuser un joueur (Tueur de loups, une fois)</summary>${listeJoueurs(p, { cibles: p.accuser.cibles, selection: [], cle: 'accuser' })}</details>` : ''}</div>` + blocJoueurs(p);
          break;
        case 'resultat': h += blocAnnonces(p) + blocResultat(p) + blocJoueurs(p); break;
        case 'interruption': h += p.action ? blocAction(p) : `<div class="carte"><h2>${esc(p.interruption ? p.interruption.titre : 'Un instant')}</h2><p>${esc((p.joueurs.find(j => p.interruption && j.id === p.interruption.qui) || {}).prenom || '')} fait son choix…</p></div>`;
          h += blocAnnonces(p); break;
        case 'fin': h += blocFin(p); break;
        default: break;
      }
      return h;
    }

    function barreBas(p) {
      if (!p.moi || p.phase === 'fin') return `<nav class="barre-jeu" aria-label="Partie"><button class="btn btn-secondaire" type="button" id="b-compo">📜 Rôles en jeu</button></nav>`;
      const nouv = p.moi.infos.length - lu.infos;
      return `<nav class="barre-jeu" aria-label="Partie"><button class="btn" type="button" id="b-role">🎴 Mon rôle${nouv > 0 ? ` <span class="pastille pastille-alerte">${esc(nouv)}</span>` : ''}</button>
        <button class="btn btn-secondaire" type="button" id="b-compo">📜 Rôles en jeu</button></nav>`;
    }

    function barreHote(p) {
      if (p.phase === 'fin') return `<div class="carte hote"><h2>Hôte</h2><div class="actions"><button class="btn" type="button" data-hote="rejouer">Rejouer avec les mêmes joueurs</button><a class="btn btn-secondaire" href="#/accueil">Retour à l’accueil</a></div></div>`;
      const passer = ['revelation', 'matin', 'debat', 'vote', 'election', 'resultat'].includes(p.phase);
      return `<details class="carte hote" data-garder="hote"><summary><strong>Commandes de l’hôte</strong> <span class="doux">(ne montrent aucun rôle)</span></summary><div class="actions">
        ${p.pause != null ? '<button class="btn" type="button" data-hote="reprendre">▶ Reprendre</button>' : '<button class="btn btn-secondaire" type="button" data-hote="pause">⏸ Pause</button>'}
        ${['debat', 'vote', 'revelation'].includes(p.phase) && p.pause == null ? '<button class="btn btn-secondaire" type="button" data-hote="prolonger">+1 min</button>' : ''}
        ${passer && p.pause == null ? '<button class="btn btn-secondaire" type="button" data-hote="passer">Passer cette étape</button>' : ''}
        <button class="btn btn-discret" type="button" data-hote="redire">🔊 Répéter la narration</button>
        <button class="btn btn-discret" type="button" data-hote="retirer">Retirer un joueur</button>
        <button class="btn btn-discret" type="button" data-hote="terminer">Arrêter la partie</button></div></details>`;
    }

    function brancherEvenements(p) {
      const $ = s => conteneur.querySelector(s);
      const a = p.action;
      const c = a ? (choix[a.etape + p.tour] = choix[a.etape + p.tour] || {}) : null;
      conteneur.querySelectorAll('[data-cible]').forEach(b => b.addEventListener('click', async () => {
        const cle = b.dataset.cle, id = b.dataset.cible;
        if (cle === 'vote') { if (await envoyer('voter', { cible: id || null })) { /* l'état revient par le flux */ } return; }
        if (cle === 'rien') return;
        if (cle === 'accuser') { if (confirm('Accuser ce joueur ? Vous n’avez qu’une seule accusation.')) await envoyer('agir', { type: 'accuser', cible: id }); return; }
        if (cle === 'soupcon') { leurre.cible = leurre.cible === id ? null : id; afficher(); return; }
        if (!a) return;
        const ch = a.champs.find(x => x.cle === cle);
        if (!ch) return;
        let l = (c[cle] || []).slice();
        if (l.includes(id)) l = l.filter(x => x !== id);
        else if (ch.nb === 1) l = [id];
        else if (l.length < ch.nb) l.push(id);
        else { toast(`${ch.nb} joueurs au plus.`); return; }
        c[cle] = l; afficher();
      }));
      conteneur.querySelectorAll('[data-option]').forEach(b => b.addEventListener('click', () => { c[b.dataset.cle] = c[b.dataset.cle] === b.dataset.option ? null : b.dataset.option; afficher(); }));
      conteneur.querySelectorAll('[data-texte]').forEach(i => i.addEventListener('input', () => { c[i.dataset.cle] = i.value; }));
      conteneur.querySelectorAll('[data-suggestion]').forEach(b => b.addEventListener('click', () => { c[b.dataset.cle] = b.dataset.suggestion; afficher(); const i = conteneur.querySelector('[data-texte]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }));
      const v = $('#valider');
      if (v) v.onclick = async () => {
        const corps = {};
        for (const ch of a.champs) corps[ch.cle] = c[ch.cle] == null ? (ch.type === 'cibles' ? [] : null) : c[ch.cle];
        if (a.champs.some(ch => ch.type === 'cibles' && ch.min && (corps[ch.cle] || []).length < ch.min)) return toast('Choisissez ' + a.champs.find(ch => ch.type === 'cibles' && ch.min).min + ' joueurs.', true);
        v.disabled = true;
        if (await envoyer('agir', corps)) toast('Choix enregistré.');
        v.disabled = false;
      };
      const vl = $('#valider-leurre');
      if (vl) vl.onclick = async () => { if (await envoyer('agir', { soupcon: leurre.cible || '' })) toast('Réponse enregistrée.'); };
      conteneur.querySelectorAll('[data-medium]').forEach(b => b.addEventListener('click', () => envoyer('agir', { type: 'medium', reponse: b.dataset.medium })));
      const juge = $('#juge'); if (juge) juge.onclick = async () => { if (confirm('Demander un second vote aujourd’hui ? Vous ne pourrez le faire qu’une fois.')) await envoyer('agir', { type: 'juge' }); };
      // Carte du rôle : visible seulement pendant l'appui
      const cc = $('#carte-cachee');
      if (cc) {
        const montrer = on => { cc.querySelector('.carte-face').hidden = !on; cc.querySelector('.carte-dos').hidden = on; cc.setAttribute('aria-pressed', on); };
        cc.addEventListener('pointerdown', e => { e.preventDefault(); montrer(true); if (window.menoSon && o.hote) window.menoSon.debloquer(); });
        ['pointerup', 'pointerleave', 'pointercancel', 'blur'].forEach(ev => cc.addEventListener(ev, () => montrer(false)));
        cc.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); montrer(cc.querySelector('.carte-face').hidden); } });
        cc.addEventListener('contextmenu', e => e.preventDefault());
      }
      const pret = $('#pret'); if (pret) pret.onclick = () => envoyer('agir', { type: 'pret' });
      const lire = $('#lire-role'); if (lire) lire.onclick = () => feuilleRole(etat);
      const br = $('#b-role'); if (br) br.onclick = () => { lu.infos = p.moi.infos.length; feuilleRole(etat); afficherPlusTard(); };
      const bc = $('#b-compo'); if (bc) bc.onclick = () => feuilleComposition(etat);
      conteneur.querySelectorAll('[data-hote]').forEach(b => b.addEventListener('click', () => commandeHote(b.dataset.hote, p)));
    }
    const afficherPlusTard = () => setTimeout(() => { const b = conteneur.querySelector('#b-role .pastille'); if (b) b.remove(); }, 50);

    async function commandeHote(quoi, p) {
      try {
        if (quoi === 'redire') { if (window.menoSon && p.narration) window.menoSon.dire(p.narration.texte, true); return; }
        if (quoi === 'rejouer') { const r = await api('POST', `/api/parties/${o.partieId}/rejouer`); if (o.surRejouer) o.surRejouer(r.partie.code, r.partie.id); return; }
        if (quoi === 'terminer') { if (!confirm('Arrêter la partie pour tout le monde ?')) return; await api('POST', `/api/parties/${o.partieId}/terminer`); if (o.surFermee) o.surFermee(); return; }
        if (quoi === 'retirer') {
          feuille('Retirer un joueur', `<p>Le joueur quitte la partie (téléphone perdu, départ). Il est compté comme mort, sans déclencher son pouvoir.</p>
            <ul class="liste">${p.joueurs.filter(j => j.vivant).map(j => `<li><button class="btn btn-discret" type="button" data-retirer="${esc(j.id)}">${esc(j.emoji)} ${esc(j.prenom)}</button></li>`).join('')}</ul>`);
          document.querySelectorAll('[data-retirer]').forEach(b => b.addEventListener('click', async () => {
            if (!confirm('Retirer ce joueur de la partie ?')) return;
            await api('POST', `/api/parties/${o.partieId}/exclure`, { joueur: b.dataset.retirer }); fermerFeuille();
          }));
          return;
        }
        await api('POST', `/api/parties/${o.partieId}/commande`, { quoi });
      } catch (e) { toast(e.message, true); }
    }

    brancher();
    return { fermer, etat: () => etat };
  }

  window.menoJeu = { monter, api, esc, feuille, fermerFeuille, carteRole, defDe, CAMPS };
})();
