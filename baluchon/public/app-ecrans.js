/* app-ecrans.js — écrans de Baluchon. Kit « App complète » : KIT.md § 8.
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; dates et montants par fr.* (affichage.js) ;
   formulaires par appli.formulaire. Aucun style ni script en ligne (CSP) : la mise en page propre est dans app.css.
   Liens d'entrée gardés avant la connexion (sessionStorage) :
   - ?invitation=<jeton>                      lien d'invitation d'un voyage ;
   - ?titre=…&texte=…&lien=…                   partage depuis une autre app (cible de partage du manifeste). */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const enc = encodeURIComponent;

  /* ---------- Liens d'entrée : gardés jusqu'après la connexion ---------- */
  (function garderEntree() {
    const q = new URLSearchParams(location.search);
    if (!q.toString()) return;
    try {
      if (/^[0-9a-f]{24,64}$/i.test(q.get('invitation') || '')) sessionStorage.setItem('baluchon.invitation', q.get('invitation'));
      if (q.get('lien') || q.get('texte') || q.get('titre')) sessionStorage.setItem('baluchon.partage', JSON.stringify({ titre: q.get('titre') || '', texte: q.get('texte') || '', lien: q.get('lien') || '' }));
    } catch (e) { /* navigation privée : tant pis */ }
    history.replaceState(null, '', location.pathname + location.hash);
  })();
  const lire = cle => { try { return sessionStorage.getItem(cle); } catch (e) { return null; } };
  const oublier = cle => { try { sessionStorage.removeItem(cle); } catch (e) { /* rien */ } };

  /* ---------- Outils d'affichage ---------- */
  const TYPES = { logement: 'Logement', activite: 'Activité', restaurant: 'Restaurant', transport: 'Transport', autre: 'Autre' };
  const CATEGORIES = { logement: 'Logement', transport: 'Transport', repas: 'Repas', courses: 'Courses', activite: 'Activités', autre: 'Autre' };
  const UNITE_PRIX = { total: '', personne: ' / pers.', nuit: ' / nuit' };
  const SITES = [
    [/(^|\.)(airbnb|abritel|booking|vrbo|expedia|hotels|gites-de-france|leboncoin|homeexchange|campings?|huttopia|pierreetvacances|belambra|accor|hostelworld|agoda|trivago)\./i, 'logement'],
    [/(^|\.)(getyourguide|viator|civitatis|klook|musement|tiqets|funbooker|weekendesk)\./i, 'activite'],
    [/(^|\.)(thefork|lafourchette|tripadvisor|yelp|opentable|guide\.michelin)\./i, 'restaurant'],
    [/(^|\.)(sncf-connect|sncf|trainline|ouigo|blablacar|flixbus|ryanair|easyjet|airfrance|transavia|vueling|volotea|skyscanner|kayak|getaround|rentalcars|ferries|brittany-ferries|omio)\./i, 'transport']
  ];
  const hote = l => { try { return new URL(l).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };
  const typeDuLien = l => { const h = hote(l); const s = SITES.find(([re]) => re.test(h + '.')); return s ? s[1] : ''; };
  /** Partage reçu d'une autre app : { lien, titre } (le lien est souvent dans le texte). */
  function lirePartage(p) {
    const dansTexte = String(p.texte || '').match(/https?:\/\/\S+/);
    const lien = p.lien || (dansTexte ? dansTexte[0] : '');
    let titre = String(p.titre || '').trim() || String(p.texte || '').replace(/https?:\/\/\S+/g, '').trim();
    titre = titre.split('\n')[0].slice(0, 120);
    return { lien, titre };
  }
  const initiales = t => String(t || '?').trim().split(/[\s-]+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase() || '?';
  const prix = x => fr.prix(Number(x));
  const jours = (a, b) => Math.round((Date.UTC(...b.split('-').map((n, i) => i === 1 ? n - 1 : +n)) - Date.UTC(...a.split('-').map((n, i) => i === 1 ? n - 1 : +n))) / 864e5);
  function periode(debut, fin) {
    if (!debut) return 'Dates à choisir';
    if (debut === fin) return fr.date(debut, 'long');
    const [a1, m1] = debut.split('-'), [a2, m2] = fin.split('-');
    if (a1 === a2 && m1 === m2) return `du ${Number(debut.slice(8))} au ${fr.date(fin, 'long')}`;
    return `du ${fr.date(debut, a1 === a2 ? 'abrege' : 'long')} au ${fr.date(fin, 'long')}`;
  }
  function etatVoyage(v, auj) {
    if (!v.debut) return { cle: 'prepa', texte: 'En préparation' };
    if (v.fin < auj) return { cle: 'passe', texte: 'Terminé' };
    if (v.debut <= auj) return { cle: 'encours', texte: `Jour ${jours(v.debut, auj) + 1} sur ${jours(v.debut, v.fin) + 1}` };
    const n = jours(auj, v.debut);
    return { cle: 'avenir', texte: n === 1 ? 'Départ demain' : `Départ dans ${n} jours` };
  }
  const soldeCourt = s => s > 0.004 ? 'On vous doit' : s < -0.004 ? 'Vous devez' : 'À jour';
  const soldeTexte = s => s > 0.004 ? `On vous doit ${prix(s)}` : s < -0.004 ? `Vous devez ${prix(-s)}` : 'Vous êtes à jour';
  const soldeClasse = s => s > 0.004 ? 'pastille-succes' : s < -0.004 ? 'pastille-danger' : '';
  const noms = l => l.length ? fr.liste(l) : '';
  /** Bouton en deux temps (pas de fenêtre de confirmation) : 1er appui « Confirmer ? », 2e appui = action. */
  function confirmer(bouton, fn) {
    if (!bouton) return;
    const libelle = bouton.textContent;
    let arme = false, minuterie;
    bouton.addEventListener('click', async () => {
      if (!arme) { arme = true; bouton.textContent = 'Confirmer ?'; minuterie = setTimeout(() => { arme = false; bouton.textContent = libelle; }, 4000); return; }
      clearTimeout(minuterie); bouton.disabled = true;
      try { await fn(); } catch (e) { toast(e.message, true); bouton.disabled = false; arme = false; bouton.textContent = libelle; }
    });
  }
  const largeurs = () => $$('[data-largeur]').forEach(el => { el.style.width = Math.max(0, Math.min(100, Number(el.dataset.largeur))) + '%'; });
  const lienInvitation = v => location.origin + '/?invitation=' + enc(v.jeton_invitation);
  async function partager(titre, texte, lien) {
    if (navigator.share) { try { await navigator.share({ title: titre, text: texte, url: lien }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(lien); toast('Lien copié : collez-le dans votre groupe.'); } catch (e) { toast('Copie impossible : sélectionnez le lien à la main.', true); }
  }

  /** En-tête commun d'un voyage : titre, dates, onglets internes. */
  function enTete(v, actif) {
    const liens = [['', 'Résumé'], ['/dates', 'Dates'], ['/votes', 'Votes'], ['/depenses', 'Frais'], ['/groupe', 'Groupe']];
    return `<p><a href="#/voyages">← Mes voyages</a></p><h1>${esc(v.titre)}</h1>
      <p class="sous-titre">${esc(v.destination)} · ${esc(periode(v.debut, v.fin))}</p>
      <nav class="segments segments-voyage" aria-label="Rubriques du voyage">${liens.map(([s, l]) => `<a href="#/voyages/${esc(v.id)}${esc(s)}"${s === actif ? ' aria-current="page"' : ''}>${esc(l)}</a>`).join('')}</nav>`;
  }
  // L'en-tête a besoin du voyage : petit cache par voyage, rafraîchi à chaque écran « Résumé »
  const cacheVoyages = new Map();
  async function voyageCourt(id) {
    if (!cacheVoyages.has(id)) { const r = await api('GET', `/api/voyages/${enc(id)}`); cacheVoyages.set(id, r.voyage); }
    return cacheVoyages.get(id);
  }

  /* ======================= Mes voyages (accueil) ======================= */
  ecran('#/voyages', { titre: 'Mes voyages', onglet: 'Voyages', icone: 'carte' }, async vue => {
    const invitation = lire('baluchon.invitation');
    if (invitation) { oublier('baluchon.invitation'); return aller('#/rejoindre/' + invitation); }
    const { voyages, aujourdhui: auj, message } = await api('GET', '/api/voyages');
    cacheVoyages.clear();
    const partageBrut = lire('baluchon.partage');
    const partage = partageBrut ? lirePartage(JSON.parse(partageBrut)) : null;
    const actifs = voyages.filter(v => !v.fin || v.fin >= auj), passes = voyages.filter(v => v.fin && v.fin < auj);
    const prochain = actifs.filter(v => v.debut).sort((a, b) => a.debut.localeCompare(b.debut))[0] || actifs[0];
    const carteVoyage = v => {
      const e = etatVoyage(v, auj);
      return `<li><a class="carte carte-cliquable" href="#/voyages/${esc(v.id)}"><div class="ligne"><span class="rond" aria-hidden="true">${esc(initiales(v.destination))}</span>
        <span class="pousse"><strong>${esc(v.titre)}</strong><br><span class="doux">${esc(v.destination)} · ${esc(periode(v.debut, v.fin))}</span></span>
        <span class="pastille${e.cle === 'encours' ? ' pastille-succes' : ''}">${esc(e.texte)}</span></div>
        <p class="doux infos-voyage">${esc(fr.pluriel(v.nb_membres, 'membre'))} · ${esc(fr.pluriel(v.nb_propositions, 'proposition'))}${v.sondages_a_repondre ? ' · <strong>sondage à répondre</strong>' : ''}
          ${Math.abs(v.solde) > 0.004 ? ` · <span class="pastille ${esc(soldeClasse(v.solde))}">${esc(soldeTexte(v.solde))}</span>` : ''}</p></a></li>`;
    };
    vue.innerHTML = `<h1>Mes voyages</h1>${message ? `<p class="sous-titre">${esc(message)}</p>` : ''}
      <nav class="cercles" aria-label="Mes voyages">${actifs.map(v => `<a href="#/voyages/${esc(v.id)}"><i>${esc(initiales(v.destination))}</i>${esc(v.destination.slice(0, 14))}</a>`).join('')}
        <a class="ajout" href="#/voyages/nouveau"><i aria-hidden="true">+</i>Ajouter</a></nav>
      ${partage ? `<section class="carte carte-teinte" id="partage"><h2>Ajouter à quel voyage ?</h2>
          <p><strong>${esc(partage.titre || hote(partage.lien) || 'Lien partagé')}</strong>${partage.lien ? `<br><span class="doux">${esc(hote(partage.lien))}</span>` : ''}</p>
          ${actifs.length ? `<div class="actions">${actifs.map(v => `<button class="btn btn-secondaire" type="button" data-partage="${esc(v.id)}">${esc(v.titre)}</button>`).join('')}</div>` : '<p>Créez d’abord un voyage.</p>'}
          <button class="btn btn-discret" type="button" id="oublier-partage">Ignorer</button></section>` : ''}
      ${prochain ? (() => { const e = etatVoyage(prochain, auj); return `<a class="carte carte-depart" href="#/voyages/${esc(prochain.id)}">
          <span class="depart-etiquette">${e.cle === 'encours' ? 'C’est parti !' : e.cle === 'prepa' ? 'En préparation' : 'Prochain départ'}</span>
          <span class="depart-lieu">${esc(prochain.destination)}</span>
          <span class="depart-quand">${esc(e.cle === 'prepa' ? 'Dates à choisir ensemble' : e.texte)}</span>
          <span class="depart-dates">${esc(prochain.titre)}${prochain.debut ? ' · ' + esc(periode(prochain.debut, prochain.fin)) : ''}</span></a>`; })() : ''}
      ${actifs.length ? `<h2>En préparation et à venir</h2><ul class="liste liste-cartes">${actifs.map(carteVoyage).join('')}</ul>` : `<div class="carte vide-voyage"><span class="illustration" aria-hidden="true"></span>
          <h2>Votre premier voyage</h2><p>Créez-le, invitez la bande par un simple lien, puis choisissez les dates, votez les spots et partagez les frais.</p>
          <p><a class="btn btn-large" href="#/voyages/nouveau">Créer un voyage</a></p><p class="doux">Vous avez reçu un lien d’invitation ? Ouvrez-le simplement : vous arriverez dans le voyage.</p></div>`}
      ${passes.length ? `<h2>Souvenirs</h2><ul class="liste liste-cartes">${passes.map(carteVoyage).join('')}</ul>` : ''}`;
    $$('[data-partage]').forEach(b => b.addEventListener('click', () => aller(`#/voyages/${b.dataset.partage}/votes?partage=1`)));
    if ($('#oublier-partage')) $('#oublier-partage').addEventListener('click', () => { oublier('baluchon.partage'); $('#partage').remove(); });
  });

  /* ======================= Nouveau voyage ======================= */
  ecran('#/voyages/nouveau', { titre: 'Nouveau voyage' }, async vue => {
    const u = window.appli.session().utilisateur || {};
    vue.innerHTML = `<p><a href="#/voyages">← Mes voyages</a></p><h1>Nouveau voyage</h1>
      <form class="carte" id="creer" novalidate>
        <label class="champ"><span>Nom du voyage</span><input name="titre" required maxlength="80" placeholder="Week-end entre amis"></label>
        <label class="champ"><span>Destination</span><input name="destination" required maxlength="120" placeholder="Lisbonne"></label>
        <label class="champ"><span>Un mot pour le groupe (facultatif)</span><textarea name="description" maxlength="500" rows="2" placeholder="On part tous ensemble au printemps !"></textarea></label>
        <fieldset class="champ-groupe"><legend>Dates</legend>
          <p class="doux">Pas encore décidées ? Laissez vide : vous lancerez un sondage de dates.</p>
          <div class="deux-colonnes"><label class="champ"><span>Début</span><input name="debut" type="date"></label>
          <label class="champ"><span>Fin</span><input name="fin" type="date"></label></div></fieldset>
        <label class="champ"><span>Votre nom dans le voyage</span><input name="nom" required maxlength="60" value="${esc(u.nom || '')}" autocomplete="given-name"></label>
        <button class="btn btn-large" type="submit">Créer le voyage</button></form>`;
    formulaire($('#creer'), async d => {
      const { voyage } = await api('POST', '/api/voyages', d);
      toast('Voyage créé. Invitez la bande !'); aller("#/voyages/" + voyage.id + "/groupe");
    });
  });

  /* ======================= Rejoindre par le lien ======================= */
  ecran('#/rejoindre/:jeton', { titre: 'Rejoindre un voyage' }, async (vue, { jeton }) => {
    const r = await api('GET', `/api/invitations/${enc(jeton)}`);
    const v = r.voyage;
    if (r.deja_membre) return aller("#/voyages/" + v.id);
    vue.innerHTML = `<h1>Rejoindre « ${esc(v.titre)} »</h1>
      <div class="carte carte-depart carte-invitation"><span class="depart-etiquette">${esc(r.organisateurs.length ? 'Invitation de ' + noms(r.organisateurs) : 'Invitation')}</span>
        <span class="depart-lieu">${esc(v.destination)}</span><span class="depart-quand">${esc(periode(v.debut, v.fin))}</span>
        <span class="depart-dates">${esc(fr.pluriel(r.nb_membres, 'membre'))} déjà dans le voyage</span></div>
      ${v.description ? `<p class="carte">${esc(v.description)}</p>` : ''}
      ${r.ouverte ? `<form class="carte" id="rejoindre" novalidate>
        ${r.places.length ? `<fieldset class="champ-groupe"><legend>L’organisateur vous a peut-être déjà ajouté</legend>
          <p class="doux">Si c’est vous, choisissez votre nom : vos dépenses et votes vous suivront.</p>
          <div class="humeurs" role="radiogroup">${r.places.map(p => `<button type="button" data-place="${esc(p.id)}" data-nom="${esc(p.nom)}" aria-pressed="false">C’est moi : ${esc(p.nom)}</button>`).join('')}</div></fieldset>` : ''}
        <label class="champ"><span>Votre nom dans le voyage</span><input name="nom" required maxlength="60" value="${esc(r.nom_propose)}" autocomplete="given-name"></label>
        <input type="hidden" name="membre_id" value="">
        <button class="btn btn-large" type="submit">Rejoindre le voyage</button></form>`
        : '<p class="carte erreur">Ce lien d’invitation est fermé pour le moment. Demandez à l’organisateur de le rouvrir.</p>'}`;
    $$('[data-place]').forEach(b => b.addEventListener('click', () => {
      const deja = b.getAttribute('aria-pressed') === 'true';
      $$('[data-place]').forEach(x => x.setAttribute('aria-pressed', 'false'));
      b.setAttribute('aria-pressed', deja ? 'false' : 'true');
      $('[name=membre_id]').value = deja ? '' : b.dataset.place;
      if (!deja) $('[name=nom]').value = b.dataset.nom;
    }));
    if ($('#rejoindre')) formulaire($('#rejoindre'), async d => {
      const res = await api('POST', `/api/invitations/${enc(jeton)}`, { nom: d.nom, membre_id: d.membre_id || undefined });
      toast('Bienvenue dans le voyage !'); aller(`#/voyages/${res.voyage.id}`);
    });
  });

  /* ======================= Résumé d'un voyage ======================= */
  ecran('#/voyages/:id', { titre: 'Voyage' }, async (vue, { id }) => {
    const r = await api('GET', `/api/voyages/${enc(id)}`);
    const v = r.voyage, s = r.sondage, orga = r.moi.orga;
    cacheVoyages.set(id, v);
    const e = etatVoyage(v, r.aujourdhui);
    const actifs = r.membres.filter(m => !m.parti_le);
    vue.innerHTML = `${enTete(v, '')}
      <div class="carte carte-depart"><span class="depart-etiquette">${esc(e.texte)}</span><span class="depart-lieu">${esc(v.destination)}</span>
        <span class="depart-dates">${esc(periode(v.debut, v.fin))}</span></div>
      ${v.description ? `<p class="carte">${esc(v.description)}</p>` : ''}
      <nav class="cercles" aria-label="Membres">${actifs.slice(0, 12).map(m => `<figure><i>${esc(initiales(m.nom))}</i>${esc(m.nom.slice(0, 12))}</figure>`).join('')}
        <a class="ajout" href="#/voyages/${esc(v.id)}/groupe"><i aria-hidden="true">+</i>Inviter</a></nav>
      <div class="chiffres">
        <a class="carte carte-cliquable" href="#/voyages/${esc(v.id)}/depenses"><span class="doux">Dépenses du groupe</span><span class="chiffre">${esc(prix(r.depenses.total))}</span></a>
        <a class="carte carte-cliquable" href="#/voyages/${esc(v.id)}/equilibre"><span class="doux">Mon solde</span><span class="chiffre">${esc(prix(Math.abs(r.depenses.solde)))}</span>
          <span class="pastille ${esc(soldeClasse(r.depenses.solde))}">${esc(soldeCourt(r.depenses.solde))}</span></a></div>
      <a class="carte carte-cliquable" href="#/voyages/${esc(v.id)}/dates"><h2>Dates</h2>
        ${!s ? `<p>${v.debut ? esc(periode(v.debut, v.fin)) : orga ? 'Proposez quelques dates et laissez le groupe répondre.' : 'L’organisateur n’a pas encore proposé de dates.'}</p>`
          : s.clos_le ? `<p>Dates retenues : <strong>${esc(periode(v.debut, v.fin))}</strong></p>`
          : `<p>Sondage en cours : ${esc(fr.nombre(s.nb_reponses))} réponse${s.nb_reponses > 1 ? 's' : ''} sur ${esc(fr.nombre(actifs.length))}</p>
             <div class="progres"><i data-largeur="${esc(Math.round(100 * s.nb_reponses / Math.max(1, actifs.length)))}"></i></div>
             ${s.repondu ? '<p class="doux">Vous avez répondu.</p>' : '<p><span class="btn">Répondre au sondage</span></p>'}`}</a>
      <section class="carte"><div class="ligne"><h2 class="pousse">Propositions en tête</h2><a href="#/voyages/${esc(v.id)}/votes">Tout voir</a></div>
        ${r.propositions.length ? `<ul class="liste">${r.propositions.map(p => `<li class="ligne"><span class="pastille pastille-2">${esc(TYPES[p.type])}</span>
          <span class="pousse">${esc(p.titre)}${p.statut === 'retenue' ? ' <span class="pastille pastille-succes">Retenue</span>' : ''}</span>
          <span class="doux">❤ ${esc(fr.nombre(p.votes))}</span></li>`).join('')}</ul>`
          : `<p>Aucune proposition pour l’instant. Collez un lien de logement ou d’activité, le groupe votera.</p>`}
        <p><a class="btn btn-secondaire" href="#/voyages/${esc(v.id)}/votes">Proposer un spot</a></p></section>
      ${orga ? `<details class="carte"><summary><strong>Modifier le voyage</strong></summary>
        <form id="modifier" novalidate>
          <label class="champ"><span>Nom du voyage</span><input name="titre" required maxlength="80" value="${esc(v.titre)}"></label>
          <label class="champ"><span>Destination</span><input name="destination" required maxlength="120" value="${esc(v.destination)}"></label>
          <label class="champ"><span>Un mot pour le groupe</span><textarea name="description" maxlength="500" rows="2">${esc(v.description || '')}</textarea></label>
          <div class="deux-colonnes"><label class="champ"><span>Début</span><input name="debut" type="date" value="${esc(v.debut || '')}"></label>
          <label class="champ"><span>Fin</span><input name="fin" type="date" value="${esc(v.fin || '')}"></label></div>
          <div class="actions"><button class="btn" type="submit">Enregistrer</button><button class="btn btn-danger" type="button" id="retirer">Retirer le voyage</button></div>
        </form></details>` : ''}`;
    largeurs();
    if (orga) {
      formulaire($('#modifier'), async d => { await api('PATCH', `/api/voyages/${enc(id)}`, d); toast('Voyage enregistré.'); aller(location.hash); });
      confirmer($('#retirer'), async () => { await api('DELETE', `/api/voyages/${enc(id)}`); toast('Voyage retiré.'); aller('#/voyages'); });
    }
  });

  /* ======================= Dates (sondage) ======================= */
  ecran('#/voyages/:id/dates', { titre: 'Dates' }, async (vue, { id }) => {
    const [v, r] = await Promise.all([voyageCourt(id), api('GET', `/api/voyages/${enc(id)}/sondages`)]);
    const orga = r.moi.orga;
    const ouvert = r.sondages.find(s => !s.clos_le);
    const AV = [['oui', 'Oui'], ['si_besoin', 'Si besoin'], ['non', 'Non']];
    const carteSondage = s => {
      const score = o => o.oui.length * 2 + o.si_besoin.length;
      const meilleur = s.options.reduce((a, o) => score(o) > score(a) ? o : a, s.options[0]);
      return `<section class="carte sondage" data-sondage="${esc(s.id)}"><h2>${esc(s.question)}</h2>
        <p class="doux">${s.clos_le ? 'Sondage clos' : `${esc(fr.pluriel(s.nb_reponses, 'réponse'))}${s.sans_reponse.length ? ' · en attente : ' + esc(noms(s.sans_reponse)) : ' · tout le monde a répondu'}`}</p>
        <ul class="liste options-dates">${s.options.map(o => `<li class="option-date${s.option_retenue === o.id ? ' retenue' : ''}${!s.clos_le && score(meilleur) > 0 && o.id === meilleur.id ? ' meilleure' : ''}">
          <div class="ligne"><strong class="pousse">${esc(periode(o.debut, o.fin))}</strong>
            ${s.option_retenue === o.id ? '<span class="pastille pastille-succes">Retenue</span>' : !s.clos_le && score(meilleur) > 0 && o.id === meilleur.id ? '<span class="pastille pastille-2">En tête</span>' : ''}</div>
          ${!s.clos_le ? `<div class="segments avis" role="group" aria-label="Votre avis">${AV.map(([k, l]) => `<button type="button" data-option="${esc(o.id)}" data-avis="${esc(k)}" aria-pressed="${s.mes_choix[o.id] === k}">${esc(l)}</button>`).join('')}</div>` : ''}
          <p class="votants">${o.oui.length ? `<span class="avis-oui">Oui : ${esc(noms(o.oui))}</span>` : ''}${o.si_besoin.length ? `<span class="avis-si">Si besoin : ${esc(noms(o.si_besoin))}</span>` : ''}${o.non.length ? `<span class="avis-non">Non : ${esc(noms(o.non))}</span>` : ''}${!o.oui.length && !o.si_besoin.length && !o.non.length ? '<span class="doux">Pas encore de réponse</span>' : ''}</p>
          ${orga && !s.clos_le ? `<button class="btn btn-discret" type="button" data-clore="${esc(o.id)}">Retenir ces dates</button>` : ''}</li>`).join('')}</ul>
        ${orga && s.clos_le ? `<button class="btn btn-discret" type="button" data-rouvrir="${esc(s.id)}">Rouvrir le sondage</button>` : ''}</section>`;
    };
    vue.innerHTML = `${enTete(v, '/dates')}
      ${v.debut && !ouvert ? `<div class="carte carte-teinte"><span class="doux">Dates du voyage</span><p class="chiffre">${esc(periode(v.debut, v.fin))}</p></div>` : ''}
      ${r.sondages.map(carteSondage).join('')}
      ${!r.sondages.length && !orga ? '<div class="carte vide"><p>L’organisateur n’a pas encore proposé de dates. Vous serez prévenu ici.</p></div>' : ''}
      ${orga && !ouvert ? `<form class="carte" id="sondage" novalidate><h2>${r.sondages.length ? 'Nouveau sondage de dates' : 'Proposer des dates au groupe'}</h2>
        <label class="champ"><span>Question</span><input name="question" maxlength="120" value="Quelles dates vous arrangent ?"></label>
        <div id="options"></div>
        <button class="btn btn-discret" type="button" id="plus">+ Ajouter une option</button>
        <div class="actions"><button class="btn" type="submit">Lancer le sondage</button></div></form>` : ''}`;
    // Réponses : enregistrées à chaque appui
    $$('[data-avis]').forEach(b => b.addEventListener('click', async () => {
      const carte = b.closest('[data-sondage]');
      const groupe = b.parentElement;
      const deja = b.getAttribute('aria-pressed') === 'true';
      groupe.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', 'false'));
      if (!deja) b.setAttribute('aria-pressed', 'true');
      const choix = {};
      carte.querySelectorAll('[data-avis][aria-pressed="true"]').forEach(x => { choix[x.dataset.option] = x.dataset.avis; });
      try { await api('PUT', `/api/sondages/${enc(carte.dataset.sondage)}/reponse`, { choix }); aller(location.hash); } catch (e) { toast(e.message, true); }
    }));
    $$('[data-clore]').forEach(b => confirmer(b, async () => {
      await api('POST', `/api/sondages/${enc(b.closest('[data-sondage]').dataset.sondage)}/clore`, { option: b.dataset.clore });
      cacheVoyages.delete(id); toast('Dates retenues : le voyage est daté.'); aller(location.hash);
    }));
    $$('[data-rouvrir]').forEach(b => confirmer(b, async () => { await api('POST', `/api/sondages/${enc(b.dataset.rouvrir)}/rouvrir`, {}); aller(location.hash); }));
    if ($('#sondage')) {
      const ajouter = () => {
        const n = $$('#options .option-saisie').length + 1;
        if (n > 12) return toast('12 options au plus.', true);
        const div = document.createElement('div');
        div.className = 'option-saisie deux-colonnes';
        div.innerHTML = `<label class="champ"><span>Option ${esc(n)} : du</span><input type="date" data-debut required></label><label class="champ"><span>au</span><input type="date" data-fin></label>`;
        $('#options').appendChild(div);
        div.querySelector('[data-debut]').addEventListener('change', ev => { const f = div.querySelector('[data-fin]'); if (!f.value || f.value < ev.target.value) f.value = ev.target.value; });
      };
      ajouter(); ajouter(); ajouter();
      $('#plus').addEventListener('click', ajouter);
      formulaire($('#sondage'), async d => {
        const options = $$('#options .option-saisie').map(x => ({ debut: x.querySelector('[data-debut]').value, fin: x.querySelector('[data-fin]').value })).filter(o => o.debut);
        await api('POST', `/api/voyages/${enc(id)}/sondages`, { question: d.question, options });
        toast('Sondage lancé : partagez le lien au groupe.'); aller(location.hash);
      });
    }
  });

  /* ======================= Propositions et votes ======================= */
  ecran('#/voyages/:id/votes', { titre: 'Votes' }, async (vue, { id }) => vueVotes(vue, id, ''));
  ecran('#/voyages/:id/votes\\?partage=1', { titre: 'Votes' }, async (vue, { id }) => vueVotes(vue, id, 'partage'));
  async function vueVotes(vue, id, mode) {
    const filtre = (sessionStorage && lire('baluchon.filtre.' + id)) || '';
    const [v, r] = await Promise.all([voyageCourt(id), api('GET', `/api/voyages/${enc(id)}/propositions${filtre ? '?type=' + enc(filtre) : ''}`)]);
    const orga = r.moi.orga;
    const partageBrut = mode === 'partage' ? lire('baluchon.partage') : null;
    const partage = partageBrut ? lirePartage(JSON.parse(partageBrut)) : null;
    const carte = p => `<li class="carte proposition${p.statut === 'ecartee' ? ' ecartee' : ''}" data-id="${esc(p.id)}">
        <div class="ligne"><span class="pastille pastille-2">${esc(TYPES[p.type])}</span>${p.site ? `<span class="doux">${esc(p.site)}</span>` : ''}
          <span class="pousse"></span>${p.statut === 'retenue' ? '<span class="pastille pastille-succes">Retenue</span>' : p.statut === 'ecartee' ? '<span class="pastille">Écartée</span>' : ''}</div>
        <h3>${esc(p.titre)}</h3>
        ${p.prix !== null ? `<p class="montant prix-proposition">${esc(prix(p.prix))}${esc(UNITE_PRIX[p.unite_prix])}</p>` : ''}
        ${p.description ? `<p>${esc(p.description)}</p>` : ''}
        ${p.lien ? `<p><a href="${esc(p.lien)}" target="_blank" rel="noopener noreferrer">Voir sur ${esc(p.site || 'le site')} ↗</a></p>` : ''}
        <div class="ligne vote"><button class="btn${p.j_ai_vote ? '' : ' btn-secondaire'}" type="button" data-voter aria-pressed="${esc(p.j_ai_vote)}"${p.statut === 'ecartee' ? ' disabled' : ''}>❤ ${p.j_ai_vote ? 'J’aime' : 'Voter'} · ${esc(fr.nombre(p.votes))}</button>
          <span class="pousse doux">${esc(fr.pluriel(p.votes, 'vote'))} sur ${esc(fr.pluriel(r.nb_membres, 'membre'))}</span></div>
        <div class="progres"><i data-largeur="${esc(Math.round(100 * p.votes / Math.max(1, r.nb_membres)))}"></i></div>
        <p class="votants">${p.votants.length ? `<span class="avis-oui">${esc(noms(p.votants.map(x => x.id === r.moi.id ? 'vous' : x.nom)))}</span>` : '<span class="doux">Personne n’a encore voté</span>'}</p>
        <p class="doux">Proposé par ${esc(p.membre_id === r.moi.id ? 'vous' : p.auteur || 'un ancien membre')} · ${esc(fr.relatif(p.cree_le))}</p>
        ${orga || p.membre_id === r.moi.id ? `<div class="actions">
          ${orga && p.statut !== 'retenue' ? '<button class="btn btn-discret" type="button" data-statut="retenue">Retenir</button>' : ''}
          ${orga && p.statut !== 'ecartee' ? '<button class="btn btn-discret" type="button" data-statut="ecartee">Écarter</button>' : ''}
          ${orga && p.statut !== 'ouverte' ? '<button class="btn btn-discret" type="button" data-statut="ouverte">Remettre au vote</button>' : ''}
          <button class="btn btn-discret" type="button" data-retirer>Retirer</button></div>` : ''}</li>`;
    const FILTRES = [['', 'Tout'], ['logement', 'Logements'], ['activite', 'Activités'], ['restaurant', 'Restos'], ['transport', 'Transports']];
    vue.innerHTML = `${enTete(v, '/votes')}
      <details class="carte" id="ajout-bloc"${partage ? ' open' : ''}><summary><strong>Proposer un spot</strong></summary>
        <form id="ajout" novalidate>
          <p class="doux">Collez le lien d’une annonce (logement, activité, resto…), ou partagez-la vers Baluchon depuis l’autre app.</p>
          <label class="champ"><span>Lien (facultatif)</span><input name="lien" type="url" inputmode="url" maxlength="1000" placeholder="https://…" value="${esc(partage ? partage.lien : '')}"></label>
          <label class="champ"><span>Titre</span><input name="titre" required maxlength="120" placeholder="Appartement avec terrasse" value="${esc(partage ? partage.titre : '')}"></label>
          <label class="champ"><span>Type</span><select name="type">${Object.entries(TYPES).map(([k, l]) => `<option value="${esc(k)}"${partage && typeDuLien(partage.lien) === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
          <div class="deux-colonnes"><label class="champ"><span>Prix (€, facultatif)</span><input name="prix" inputmode="decimal" placeholder="420"></label>
          <label class="champ"><span>Le prix vaut pour</span><select name="unite_prix"><option value="total">le total</option><option value="personne">une personne</option><option value="nuit">une nuit</option></select></label></div>
          <label class="champ"><span>Pourquoi c’est bien (facultatif)</span><textarea name="description" maxlength="500" rows="2"></textarea></label>
          <button class="btn" type="submit">Proposer au groupe</button></form></details>
      <nav class="humeurs filtres" aria-label="Filtrer par type">${FILTRES.map(([k, l]) => `<button type="button" data-filtre="${esc(k)}" aria-pressed="${k === filtre}">${esc(l)}</button>`).join('')}</nav>
      ${r.propositions.length ? `<ul class="liste liste-cartes">${r.propositions.map(carte).join('')}</ul>`
        : '<div class="carte vide"><p>Aucune proposition. Lancez la première : le groupe vote d’un appui, comme un sondage de discussion.</p></div>'}`;
    largeurs();
    const lien = $('[name=lien]'), type = $('[name=type]');
    lien.addEventListener('change', () => { const t = typeDuLien(lien.value.trim()); if (t) type.value = t; });
    formulaire($('#ajout'), async d => {
      if (d.prix) d.prix = fr.lireMontant(d.prix);
      await api('POST', `/api/voyages/${enc(id)}/propositions`, d);
      if (partage) oublier('baluchon.partage');
      toast('Proposition ajoutée.'); aller(`#/voyages/${id}/votes`);
    });
    $$('[data-filtre]').forEach(b => b.addEventListener('click', () => { try { sessionStorage.setItem('baluchon.filtre.' + id, b.dataset.filtre); } catch (e) { /* rien */ } aller(location.hash); }));
    $$('[data-voter]').forEach(b => b.addEventListener('click', async () => {
      const pid = b.closest('[data-id]').dataset.id;
      b.disabled = true;
      try { await api(b.getAttribute('aria-pressed') === 'true' ? 'DELETE' : 'POST', `/api/propositions/${enc(pid)}/votes`, {}); aller(location.hash); }
      catch (e) { toast(e.message, true); b.disabled = false; }
    }));
    $$('[data-statut]').forEach(b => b.addEventListener('click', async () => {
      try { await api('PATCH', `/api/propositions/${enc(b.closest('[data-id]').dataset.id)}`, { statut: b.dataset.statut }); aller(location.hash); } catch (e) { toast(e.message, true); }
    }));
    $$('[data-retirer]').forEach(b => confirmer(b, async () => { await api('DELETE', `/api/propositions/${enc(b.closest('[data-id]').dataset.id)}`); toast('Proposition retirée.'); aller(location.hash); }));
  }

  /* ======================= Dépenses ======================= */
  ecran('#/voyages/:id/depenses', { titre: 'Dépenses' }, async (vue, { id }) => {
    const [v, r] = await Promise.all([voyageCourt(id), api('GET', `/api/voyages/${enc(id)}/depenses`)]);
    const parJour = {};
    r.depenses.forEach(d => { (parJour[d.date_le] = parJour[d.date_le] || []).push(d); });
    vue.innerHTML = `${enTete(v, '/depenses')}
      <div class="chiffres"><div class="carte"><span class="doux">Total du voyage</span><span class="chiffre">${esc(prix(r.total))}</span></div>
        <a class="carte carte-cliquable" href="#/voyages/${esc(id)}/equilibre"><span class="doux">Mon solde</span><span class="chiffre">${esc(prix(Math.abs(r.solde)))}</span>
          <span class="pastille ${esc(soldeClasse(r.solde))}">${esc(soldeCourt(r.solde))}</span></a></div>
      <div class="actions"><a class="btn" href="#/voyages/${esc(id)}/depense/nouvelle">Ajouter une dépense</a>
        <a class="btn btn-secondaire" href="#/voyages/${esc(id)}/equilibre">Qui doit combien ?</a></div>
      ${r.par_categorie.length ? `<p class="categories">${r.par_categorie.map(c => `<span class="pastille pastille-3">${esc(CATEGORIES[c.categorie])} ${esc(prix(c.total))}</span>`).join(' ')}</p>` : ''}
      ${Object.keys(parJour).length ? Object.entries(parJour).map(([j, l]) => `<h2 class="jour">${esc(fr.date(j, 'jour'))}</h2>
        <ul class="liste carte">${l.map(d => `<li>${d.modifiable ? `<a class="ligne ligne-depense" href="#/voyages/${esc(id)}/depense/${esc(d.id)}">` : '<div class="ligne ligne-depense">'}
          <span class="pousse"><strong>${esc(d.titre)}</strong><br><span class="doux">${d.type === 'remboursement' ? `${esc(d.payeur)} a remboursé ${esc(noms(d.parts.map(p => (r.membres.find(m => m.id === p.membre_id) || {}).nom || '')))}` : `Payé par ${esc(d.payeur_id === r.moi.id ? 'vous' : d.payeur)} · ${esc(CATEGORIES[d.categorie])}`}</span></span>
          <span class="montant">${esc(prix(d.montant))}${d.type === 'depense' && d.ma_part ? `<br><span class="doux">ma part ${esc(prix(d.ma_part))}</span>` : ''}</span>${d.modifiable ? '</a>' : '</div>'}</li>`).join('')}</ul>`).join('')
        : '<div class="carte vide"><p>Aucune dépense. Notez la première : Baluchon calcule qui doit combien à qui.</p></div>'}
      ${r.depenses.length ? `<p><a class="btn btn-discret" href="/api/voyages/${esc(id)}/depenses.csv" download>Exporter les dépenses (CSV)</a></p>` : ''}`;
  });

  /* ---------- Ajouter / modifier une dépense ---------- */
  async function vueDepense(vue, id, did) {
    const [v, r] = await Promise.all([voyageCourt(id), api('GET', `/api/voyages/${enc(id)}/depenses`)]);
    const d = did ? r.depenses.find(x => x.id === did) : null;
    if (did && !d) throw new Error('Dépense introuvable.');
    const presents = r.membres.filter(m => !m.parti || (d && d.parts.some(p => p.membre_id === m.id)) || (d && d.payeur_id === m.id));
    const egal = !d || (() => { const ms = d.parts.map(p => Math.round(p.montant * 100)); return Math.max(...ms) - Math.min(...ms) <= 1; })();
    const partDe = m => d ? d.parts.find(p => p.membre_id === m.id) : null;
    const remb = d && d.type === 'remboursement';
    vue.innerHTML = `<p><a href="#/voyages/${esc(id)}/depenses">← Dépenses</a></p><h1>${d ? 'Modifier la dépense' : 'Nouvelle dépense'}</h1><p class="sous-titre">${esc(v.titre)}</p>
      <form class="carte" id="depense" novalidate>
        <label class="champ"><span>${remb ? 'Libellé' : 'Pour quoi ?'}</span><input name="titre" required maxlength="120" placeholder="Courses du samedi" value="${esc(d ? d.titre : '')}"></label>
        <div class="deux-colonnes"><label class="champ"><span>Montant (€)</span><input name="montant" required inputmode="decimal" placeholder="64,20" value="${esc(d ? String(d.montant).replace('.', ',') : '')}"></label>
        <label class="champ"><span>Date</span><input name="date_le" type="date" value="${esc(d ? d.date_le : fr.dateIso())}"></label></div>
        <label class="champ"><span>${remb ? 'Qui a remboursé' : 'Payé par'}</span><select name="payeur_id">${presents.map(m => `<option value="${esc(m.id)}"${(d ? d.payeur_id === m.id : m.id === r.moi.id) ? ' selected' : ''}>${esc(m.id === r.moi.id ? m.nom + ' (vous)' : m.nom)}</option>`).join('')}</select></label>
        ${remb ? `<label class="champ"><span>À qui</span><select name="vers_id">${presents.map(m => `<option value="${esc(m.id)}"${d.parts[0].membre_id === m.id ? ' selected' : ''}>${esc(m.nom)}</option>`).join('')}</select></label>` : `
        <label class="champ"><span>Catégorie</span><select name="categorie">${Object.entries(CATEGORIES).map(([k, l]) => `<option value="${esc(k)}"${d && d.categorie === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
        <fieldset class="champ-groupe"><legend>Pour qui ?</legend>
          <div class="segments" role="group"><button type="button" data-mode="egal" aria-pressed="${esc(egal)}">Parts égales</button><button type="button" data-mode="montants" aria-pressed="${esc(!egal)}">Montants différents</button></div>
          <ul class="liste parts">${presents.map(m => `<li class="ligne"><label class="case pousse"><input type="checkbox" data-membre="${esc(m.id)}"${!d || partDe(m) ? ' checked' : ''}> <span>${esc(m.id === r.moi.id ? m.nom + ' (vous)' : m.nom)}</span></label>
            <span class="part-calculee montant" data-calcul="${esc(m.id)}"></span>
            <input class="part-saisie" data-part="${esc(m.id)}" inputmode="decimal" aria-label="Part de ${esc(m.nom)}" value="${esc(partDe(m) ? String(partDe(m).montant).replace('.', ',') : '')}"></li>`).join('')}</ul>
          <p class="doux" id="reste" aria-live="polite"></p></fieldset>`}
        <div class="actions"><button class="btn" type="submit">${d ? 'Enregistrer' : 'Ajouter la dépense'}</button>${d ? '<button class="btn btn-danger" type="button" id="supprimer">Supprimer</button>' : ''}</div></form>`;
    const form = $('#depense');
    let mode = egal ? 'egal' : 'montants';
    const lireMontant = s => { const n = fr.lireMontant(String(s || '')); return isFinite(n) ? n : 0; };
    const recalculer = () => {
      if (remb) return;
      form.classList.toggle('mode-montants', mode === 'montants');
      $$('[data-mode]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mode === mode)));
      const total = Math.round(lireMontant(form.montant.value) * 100);
      const coches = $$('[data-membre]').filter(c => c.checked).map(c => c.dataset.membre);
      if (mode === 'egal') {
        $$('[data-calcul]').forEach(s => { s.textContent = coches.includes(s.dataset.calcul) && total ? prix(Math.floor(total / coches.length) / 100) : ''; });
        $('#reste').textContent = !coches.length ? 'Cochez au moins une personne.' : total ? `${fr.pluriel(coches.length, 'personne')} · environ ${prix(total / 100 / coches.length)} chacun` : fr.pluriel(coches.length, 'personne');
      } else {
        const somme = $$('[data-part]').filter(i => coches.includes(i.dataset.part)).reduce((s, i) => s + Math.round(lireMontant(i.value) * 100), 0);
        const reste = total - somme;
        $('#reste').textContent = reste === 0 ? 'Le compte est bon.' : reste > 0 ? `Reste à répartir : ${prix(reste / 100)}` : `Trop réparti de ${prix(-reste / 100)}`;
      }
    };
    $$('[data-mode]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; recalculer(); }));
    form.addEventListener('input', recalculer);
    recalculer();
    formulaire(form, async x => {
      const corps = { titre: x.titre, montant: fr.lireMontant(x.montant), date_le: x.date_le, payeur_id: x.payeur_id };
      if (remb) Object.assign(corps, { type: 'remboursement', vers_id: x.vers_id });
      else {
        const coches = $$('[data-membre]').filter(c => c.checked).map(c => c.dataset.membre);
        Object.assign(corps, { type: 'depense', categorie: x.categorie, mode });
        if (mode === 'egal') corps.membres = coches;
        else corps.parts = coches.map(m => ({ membre_id: m, montant: lireMontant($(`[data-part="${m}"]`).value) }));
      }
      if (d) await api('PATCH', `/api/depenses/${enc(d.id)}`, corps); else await api('POST', `/api/voyages/${enc(id)}/depenses`, corps);
      toast(d ? 'Dépense enregistrée.' : 'Dépense ajoutée.'); aller(`#/voyages/${id}/depenses`);
    });
    if (d) confirmer($('#supprimer'), async () => { await api('DELETE', `/api/depenses/${enc(d.id)}`); toast('Dépense supprimée.'); aller(`#/voyages/${id}/depenses`); });
  }
  ecran('#/voyages/:id/depense/nouvelle', { titre: 'Nouvelle dépense' }, async (vue, { id }) => vueDepense(vue, id, null));
  ecran('#/voyages/:id/depense/:did', { titre: 'Dépense' }, async (vue, { id, did }) => vueDepense(vue, id, did));

  /* ======================= Équilibre ======================= */
  ecran('#/voyages/:id/equilibre', { titre: 'Qui doit combien ?' }, async (vue, { id }) => {
    const [v, r] = await Promise.all([voyageCourt(id), api('GET', `/api/voyages/${enc(id)}/equilibre`)]);
    const actifs = r.soldes.filter(s => !s.parti || Math.abs(s.solde) > 0.004);
    vue.innerHTML = `<p><a href="#/voyages/${esc(id)}/depenses">← Dépenses</a></p><h1>Qui doit combien ?</h1><p class="sous-titre">${esc(v.titre)} · ${esc(prix(r.total))} dépensés</p>
      <section class="carte"><h2>Pour être quittes</h2>
        ${r.virements.length ? `<ul class="liste">${r.virements.map((x, i) => `<li class="virement"><div class="ligne"><span class="pousse"><strong>${esc(x.de === r.moi.id ? 'Vous' : x.de_nom)}</strong> → <strong>${esc(x.vers === r.moi.id ? 'vous' : x.vers_nom)}</strong></span>
            <span class="montant">${esc(prix(x.montant))}</span></div>
            <button class="btn btn-discret" type="button" data-rembourse="${esc(i)}">Marquer comme remboursé</button></li>`).join('')}</ul>
            <p class="doux">Le moins de virements possible. Un remboursement noté ici apparaît dans les dépenses.</p>`
          : '<p class="succes"><strong>Tout le monde est quitte.</strong></p>'}</section>
      <section class="carte"><h2>Soldes</h2><ul class="liste">${actifs.map(s => `<li class="ligne"><span class="pousse">${esc(s.id === r.moi.id ? s.nom + ' (vous)' : s.nom)}<br>
          <span class="doux">a payé ${esc(prix(s.paye))} · sa part ${esc(prix(s.du))}</span></span>
          <span class="pastille ${esc(soldeClasse(s.solde))}">${s.solde > 0.004 ? '+' : ''}${esc(prix(s.solde))}</span></li>`).join('')}</ul></section>`;
    $$('[data-rembourse]').forEach(b => confirmer(b, async () => {
      const x = r.virements[Number(b.dataset.rembourse)];
      await api('POST', `/api/voyages/${enc(id)}/depenses`, { type: 'remboursement', titre: 'Remboursement', montant: x.montant, payeur_id: x.de, vers_id: x.vers });
      toast('Remboursement noté.'); aller(location.hash);
    }));
  });

  /* ======================= Groupe : membres et invitation ======================= */
  ecran('#/voyages/:id/groupe', { titre: 'Groupe' }, async (vue, { id }) => {
    const r = await api('GET', `/api/voyages/${enc(id)}`);
    const v = r.voyage, orga = r.moi.orga;
    cacheVoyages.set(id, v);
    const lien = lienInvitation(v);
    const actifs = r.membres.filter(m => !m.parti_le), partis = r.membres.filter(m => m.parti_le);
    const avecCompte = actifs.filter(m => m.a_compte);
    vue.innerHTML = `${enTete(v, '/groupe')}
      <section class="carte carte-teinte"><h2>Inviter la bande</h2>
        ${!r.invitations ? '<p class="erreur">Les invitations sont suspendues pour le moment.</p>' : v.invitation_active ? `<p>Envoyez ce lien dans votre groupe de discussion : chacun crée son compte et arrive dans le voyage.</p>
          <p class="lien-invitation">${esc(lien)}</p>
          <div class="actions"><button class="btn" type="button" id="partager">Partager le lien</button><button class="btn btn-secondaire" type="button" id="copier">Copier</button></div>`
          : '<p>Le lien d’invitation est fermé : personne ne peut plus rejoindre.</p>'}
        ${orga ? `<div class="actions">${v.invitation_active ? '<button class="btn btn-discret" type="button" data-invitation="fermer">Fermer le lien</button>' : '<button class="btn btn-discret" type="button" data-invitation="ouvrir">Rouvrir le lien</button>'}
          <button class="btn btn-discret" type="button" data-invitation="renouveler">Nouveau lien (l’ancien ne marchera plus)</button></div>` : ''}</section>
      <section class="carte"><h2>${esc(fr.pluriel(actifs.length, 'membre'))}</h2><ul class="liste membres">${actifs.map(m => `<li data-membre="${esc(m.id)}">
          <div class="ligne"><span class="rond" aria-hidden="true">${esc(initiales(m.nom))}</span><span class="pousse"><strong>${esc(m.nom)}</strong>${m.id === r.moi.id ? ' <span class="doux">(vous)</span>' : ''}<br>
            ${m.role === 'organisateur' ? '<span class="pastille pastille-2">Organisateur</span>' : ''}${!m.a_compte ? ' <span class="pastille pastille-3">Sans compte</span>' : ''}</span></div>
          ${orga && m.id !== r.moi.id ? `<div class="actions">
            ${!m.a_compte && avecCompte.length ? `<label class="champ relier"><span>C’est en fait…</span><select data-relier><option value="">Choisir un membre avec compte</option>${avecCompte.filter(x => x.id !== m.id).map(x => `<option value="${esc(x.id)}">${esc(x.nom)}</option>`).join('')}</select></label>` : ''}
            ${m.a_compte ? (m.role === 'organisateur' ? '<button class="btn btn-discret" type="button" data-role="participant">Retirer le rôle d’organisateur</button>' : '<button class="btn btn-discret" type="button" data-role="organisateur">Nommer organisateur</button>') : ''}
            <button class="btn btn-discret" type="button" data-retirer>Retirer du voyage</button></div>` : ''}</li>`).join('')}</ul>
        ${orga ? `<form id="ajout-membre" novalidate class="ajout-membre"><h3>Ajouter quelqu’un sans compte</h3>
          <p class="doux">Pour compter dans les dépenses une personne qui n’utilisera pas l’app (vous pourrez la relier à un compte plus tard).</p>
          <div class="ligne"><label class="champ pousse"><span>Nom</span><input name="nom" required maxlength="60" placeholder="Mamie Jo"></label><button class="btn" type="submit">Ajouter</button></div></form>` : ''}</section>
      ${partis.length ? `<section class="carte"><h2>Ont quitté le voyage</h2><p class="doux">${esc(noms(partis.map(m => m.nom)))} : leurs dépenses restent dans les comptes.</p></section>` : ''}
      <section class="carte"><h2>Moi dans ce voyage</h2>
        <form id="mon-nom" novalidate class="ligne"><label class="champ pousse"><span>Mon nom affiché</span><input name="nom" required maxlength="60" value="${esc(r.moi.nom)}"></label><button class="btn btn-secondaire" type="submit">Changer</button></form>
        <button class="btn btn-danger" type="button" id="quitter">Quitter le voyage</button></section>`;
    if ($('#partager')) {
      $('#partager').addEventListener('click', () => partager(v.titre, "Rejoignez « " + v.titre + " » sur Baluchon pour choisir les dates, voter les spots et partager les frais :", lien));
      $('#copier').addEventListener('click', async () => { try { await navigator.clipboard.writeText(lien); toast('Lien copié.'); } catch (e) { toast('Copie impossible : sélectionnez le lien.', true); } });
    }
    $$('[data-invitation]').forEach(b => (b.dataset.invitation === 'renouveler' ? confirmer : (x, f) => x.addEventListener('click', () => f().catch(e => toast(e.message, true))))(b, async () => {
      await api('POST', `/api/voyages/${enc(id)}/invitation`, { action: b.dataset.invitation }); toast('Lien d’invitation mis à jour.'); aller(location.hash);
    }));
    $$('[data-relier]').forEach(s => s.addEventListener('change', async () => {
      if (!s.value) return;
      try { await api('POST', `/api/membres/${enc(s.closest('[data-membre]').dataset.membre)}/relier`, { membre_id: s.value }); toast('Membre relié : ses dépenses et votes ont suivi.'); aller(location.hash); }
      catch (e) { toast(e.message, true); s.value = ''; }
    }));
    $$('[data-role]').forEach(b => b.addEventListener('click', async () => {
      try { await api('PATCH', `/api/membres/${enc(b.closest('[data-membre]').dataset.membre)}`, { role: b.dataset.role }); aller(location.hash); } catch (e) { toast(e.message, true); }
    }));
    $$('.membres [data-retirer]').forEach(b => confirmer(b, async () => { await api('DELETE', `/api/membres/${enc(b.closest('[data-membre]').dataset.membre)}`); toast('Membre retiré.'); aller(location.hash); }));
    if ($('#ajout-membre')) formulaire($('#ajout-membre'), async d => { await api('POST', `/api/voyages/${enc(id)}/membres`, d); toast('Ajouté au voyage.'); aller(location.hash); });
    formulaire($('#mon-nom'), async d => { await api('PATCH', `/api/membres/${enc(r.moi.id)}`, d); toast('Nom changé.'); aller(location.hash); });
    confirmer($('#quitter'), async () => { await api('DELETE', `/api/membres/${enc(r.moi.id)}`); toast('Vous avez quitté le voyage.'); aller('#/voyages'); });
  });

  /* ======================= À faire ======================= */
  ecran('#/a-faire', { titre: 'À faire', onglet: 'À faire', icone: 'liste' }, async vue => {
    const r = await api('GET', '/api/a-faire');
    const rien = !r.sondages.length && !r.votes.length && !r.rembourser.length && !r.recevoir.length;
    vue.innerHTML = `<h1>À faire</h1>
      ${rien ? '<div class="carte vide"><p>Rien à faire pour l’instant. Profitez du voyage !</p></div>' : ''}
      ${r.sondages.length ? `<section class="carte"><h2>Dates à donner</h2><ul class="liste">${r.sondages.map(s => `<li><a class="ligne" href="#/voyages/${esc(s.voyage_id)}/dates"><span class="pousse"><strong>${esc(s.voyage)}</strong><br><span class="doux">${esc(s.question)}</span></span><span aria-hidden="true">›</span></a></li>`).join('')}</ul></section>` : ''}
      ${r.votes.length ? `<section class="carte"><h2>Propositions à voter</h2><ul class="liste">${r.votes.map(s => `<li><a class="ligne" href="#/voyages/${esc(s.voyage_id)}/votes"><span class="pousse"><strong>${esc(s.voyage)}</strong><br><span class="doux">${esc(fr.pluriel(s.nb, 'proposition'))} sans votre avis</span></span><span aria-hidden="true">›</span></a></li>`).join('')}</ul></section>` : ''}
      ${r.rembourser.length ? `<section class="carte"><h2>À rembourser</h2><ul class="liste">${r.rembourser.map(s => `<li><a class="ligne" href="#/voyages/${esc(s.voyage_id)}/equilibre"><span class="pousse"><strong>${esc(s.vers)}</strong><br><span class="doux">${esc(s.voyage)}</span></span><span class="montant">${esc(prix(s.montant))}</span></a></li>`).join('')}</ul></section>` : ''}
      ${r.recevoir.length ? `<section class="carte"><h2>On vous doit</h2><ul class="liste">${r.recevoir.map(s => `<li><a class="ligne" href="#/voyages/${esc(s.voyage_id)}/equilibre"><span class="pousse"><strong>${esc(s.de)}</strong><br><span class="doux">${esc(s.voyage)}</span></span><span class="montant">${esc(prix(s.montant))}</span></a></li>`).join('')}</ul></section>` : ''}`;
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);   // onglet vers l'écran du socle
})();
