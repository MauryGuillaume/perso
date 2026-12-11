/* app-ecrans.js — écrans d'Escouade (kit « App complète », KIT.md § 8 ; ambiance Sport, UNIVERS.md).
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; dates et nombres par fr.* (affichage.js) ;
   formulaires par appli.formulaire ; aucun style ni script en ligne (CSP).
   App mobile (Capacitor) : lecture de Santé / Health Connect par le plugin @capgo/capacitor-health s'il est présent,
   notifications par @capacitor/push-notifications ; sur le web, saisie manuelle. */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

  /* ------------------------------------------------------------------ outils */
  const CLE_INVITATION = 'escouade_invitation';
  const TYPES = { pas: 'Pas', distance: 'Distance', minutes: 'Minutes actives', regularite: 'Régularité' };
  const REGLES = { cumul: 'Le plus haut total gagne', objectif: 'Tous ceux qui atteignent l’objectif gagnent' };
  const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const isoJour = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const aujourdhui = () => isoJour(new Date());
  const decaler = (iso, n) => { const [a, m, j] = iso.split('-').map(Number); return isoJour(new Date(a, m - 1, j + n)); };
  const nb = n => fr.nombre(Number(n) || 0, 0);
  const km = m => fr.nombre((Number(m) || 0) / 1000, (Number(m) || 0) < 10000 ? 1 : 0) + ' km';
  const valeur = (type, v) => type === 'distance' ? km(v) : type === 'minutes' ? `${nb(v)} min` : type === 'regularite' ? fr.pluriel(v, 'jour') : `${nb(v)} pas`;
  const rangTexte = r => r === 1 ? '1er' : `${r}e`;
  const jourCourt = iso => fr.date(iso, 'abrege');
  const plugin = nom => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[nom];
  const sante = () => plugin('Health') || plugin('CapacitorHealth');
  const plateforme = () => (window.Capacitor && window.Capacitor.getPlatform && window.Capacitor.getPlatform()) || 'web';
  const lienInvitation = jeton => location.origin + '/#/rejoindre/' + jeton;
  const barre = (el, part) => { const i = el && el.querySelector('i'); if (i) i.style.width = Math.max(0, Math.min(100, Math.round(part * 100))) + '%'; };
  const minuteurs = new Set();
  const repeter = (fn, s) => { const t = setInterval(fn, s * 1000); minuteurs.add(t); return t; };
  window.addEventListener('hashchange', () => { minuteurs.forEach(clearInterval); minuteurs.clear(); });

  /* Lien d'invitation ouvert sans être connecté : gardé le temps de la connexion ou de l'inscription. */
  const mInv = /^#\/rejoindre\/([A-Za-z0-9_-]{32})$/.exec(location.hash);
  if (mInv) { try { localStorage.setItem(CLE_INVITATION, mInv[1]); } catch (e) { /* stockage indisponible */ } }
  const invitationEnAttente = () => { try { const j = localStorage.getItem(CLE_INVITATION); localStorage.removeItem(CLE_INVITATION); return j; } catch (e) { return null; } };

  /* Feuille du bas (même aspect que l'invitation du socle). */
  function feuille(titre, contenu, apres) {
    const fond = document.createElement('div');
    fond.className = 'feuille-fond';
    fond.innerHTML = `<div class="feuille" role="dialog" aria-modal="true" aria-labelledby="feuille-titre"><h2 id="feuille-titre">${esc(titre)}</h2>${contenu}
      <div class="actions"><button type="button" class="btn btn-discret" data-fermer>Fermer</button></div></div>`;
    const fermer = () => { fond.remove(); document.removeEventListener('keydown', echap); };
    const echap = e => { if (e.key === 'Escape') fermer(); };
    fond.addEventListener('click', e => { if (e.target === fond || e.target.closest('[data-fermer]')) fermer(); });
    document.addEventListener('keydown', echap);
    window.addEventListener('hashchange', fermer, { once: true });
    document.body.appendChild(fond);
    const premier = $('input, select, button:not([data-fermer])', fond); if (premier) premier.focus();
    if (apres) apres($('.feuille', fond), fermer);
    return fermer;
  }

  function annoncerTrophees(t) { (t || []).forEach((x, i) => setTimeout(() => toast(x.icone + ' Trophée débloqué : ' + x.libelle + ' !'), i * 3200)); }

  async function partager(jeton, titre) {
    const url = lienInvitation(jeton);
    const texte = `Rejoins mon défi « ${titre} » sur Escouade !`;
    try {
      const P = plugin('Share');
      if (P) { await P.share({ title: titre, text: texte, url }); return; }
      if (navigator.share) { await navigator.share({ title: titre, text: texte, url }); return; }
      await navigator.clipboard.writeText(url); toast('Lien copié : colle-le dans ta conversation.');
    } catch (e) { if (e && e.name !== 'AbortError') feuille('Lien d’invitation', `<p class="doux">Copie ce lien et envoie-le :</p><p class="lien-invitation">${esc(url)}</p>`); }
  }

  /* ------------------------------------------------------------------ Santé / Health Connect (app mobile) */
  async function synchroniserSante(jours = 7) {
    const H = sante();
    if (!H) throw new Error('La lecture des données de santé n’est possible que dans l’app mobile.');
    const fin = new Date(); const debut = new Date(fin.getFullYear(), fin.getMonth(), fin.getDate() - (jours - 1));
    const lire = async dataType => { try { const r = await H.queryAggregated({ dataType, startDate: debut.toISOString(), endDate: fin.toISOString(), bucket: 'day', aggregation: 'sum' }); return r.samples || []; } catch (e) { return []; } };
    const [pas, dist, min] = await Promise.all([lire('steps'), lire('distance'), plateforme() === 'ios' ? lire('exerciseTime') : Promise.resolve([])]);
    const parJour = {};
    const ajouter = (liste, cle, conv) => liste.forEach(s => { const j = isoJour(new Date(s.startDate)); parJour[j] = parJour[j] || { jour: j, pas: 0, distance_m: 0, minutes: 0 }; parJour[j][cle] += conv(Number(s.value) || 0, s.unit); });
    ajouter(pas, 'pas', v => Math.round(v));
    ajouter(dist, 'distance_m', (v, u) => Math.round(/km|kilo/i.test(u || '') ? v * 1000 : v));
    ajouter(min, 'minutes', (v, u) => Math.round(/sec/i.test(u || '') ? v / 60 : /hour|heure/i.test(u || '') ? v * 60 : v));
    const activites = Object.values(parJour).map(a => Object.assign(a, { minutes: Math.min(1440, a.minutes) }));
    if (!activites.length) return { activites: [], trophees: [] };
    return api('POST', '/api/activites', { source: plateforme() === 'ios' ? 'sante' : 'health_connect', activites });
  }

  /* ------------------------------------------------------------------ notifications (app mobile) */
  let pushBranche = false;
  async function brancherNotifications(demander) {
    const P = plugin('PushNotifications');
    if (!P || pushBranche) return false;
    const perm = demander ? await P.requestPermissions() : await P.checkPermissions();
    if (!perm || perm.receive !== 'granted') return false;
    pushBranche = true;
    P.addListener('registration', t => { api('POST', '/api/appareils', { jeton: t.value, plateforme: plateforme() }).catch(() => {}); });
    P.addListener('pushNotificationActionPerformed', a => { const l = a && a.notification && a.notification.data && a.notification.data.lien; if (l && /^#\/[\w/-]*$/.test(l)) aller(l); });
    await P.register();
    return true;
  }

  /* ================================================================== Accueil */
  ecran('#/accueil', { titre: 'Accueil', onglet: 'Accueil', icone: 'accueil' }, async vue => {
    const attente = invitationEnAttente();
    if (attente) { aller('#/rejoindre/' + attente); return; }
    if (sante() && plateforme() !== 'web') synchroniserSante(3).then(r => annoncerTrophees(r.trophees)).catch(() => {});
    brancherNotifications(false).catch(() => {});
    const a = await api('GET', '/api/accueil?jour=' + aujourdhui());
    const p = a.profil;
    const part = p.objectif_jour ? a.activite.pas / p.objectif_jour : 0;
    vue.innerHTML = `<h1>Salut ${esc(p.pseudo)} <span aria-hidden="true">${esc(p.avatar)}</span></h1>
      <p class="serie">🔥 ${esc(a.serie ? fr.pluriel(a.serie, 'jour') + ' d’affilée' : 'Lance ta série aujourd’hui')}</p>
      <div class="semaine" aria-label="Ta semaine">${a.semaine.map((j, i) => `<span class="${j.fait ? 'fait' : ''}${j.auj ? ' auj' : ''}" title="${esc(nb(j.pas))} pas">${esc(LETTRES[i])}<b>${esc(j.futur ? '·' : j.fait ? '✓' : String(Number(j.jour.slice(8))))}</b></span>`).join('')}</div>
      <section class="carte carte-teinte">
        <p class="sous-titre">Aujourd’hui</p>
        <p class="chiffre-cle">${esc(nb(a.activite.pas))} <small>/ ${esc(nb(p.objectif_jour))} pas</small></p>
        <div class="progres" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${esc(Math.min(100, Math.round(part * 100)))}" aria-label="Objectif du jour"><i></i></div>
        <p class="doux">${esc(part >= 1 ? 'Objectif atteint, bravo ! Chaque pas de plus compte pour tes défis.' : `Encore ${nb(p.objectif_jour - a.activite.pas)} pas pour ton objectif.`)}</p>
        <button class="btn btn-large" type="button" id="ajouter-pas">${esc(sante() ? 'Synchroniser mes pas' : 'Ajouter mes pas')}</button>
      </section>
      <h2>Mes défis en cours</h2>
      <div id="defis-accueil">${a.defis.length ? a.defis.map(d => `<a class="carte carte-cliquable defi-ligne" href="#/defis/${esc(d.id)}">
          <span class="pousse"><strong>${esc(d.titre)}</strong><br><span class="doux">${esc(TYPES[d.type])} · jusqu’au ${esc(jourCourt(d.fin))} · ${esc(fr.pluriel(d.participants, 'participant'))}</span></span>
          <span class="rang-pastille">${esc(d.rang ? rangTexte(d.rang) : '–')}</span></a>`).join('')
        : `<div class="carte centre"><span class="illustration" aria-hidden="true"></span><p>Aucun défi en cours. Lance-toi avec tes proches !</p><a class="btn" href="#/defis/nouveau">Créer un défi</a></div>`}</div>
      <p class="centre"><a class="btn btn-discret" href="#/reglages">Profil, données de santé et notifications</a></p>`;
    barre($('.progres', vue), part);
    $('#ajouter-pas').onclick = async () => {
      if (!sante()) { aller('#/activite'); return; }
      try { const r = await synchroniserSante(7); toast('Pas synchronisés.'); annoncerTrophees(r.trophees); aller('#/accueil'); }
      catch (e) { toast(e.message, true); }
    };
  });

  /* ================================================================== Mes défis */
  ecran('#/defis', { titre: 'Mes défis', onglet: 'Défis', icone: 'sport' }, async vue => {
    const d = await api('GET', '/api/defis');
    const carte = x => `<a class="carte carte-cliquable defi-ligne" href="#/defis/${esc(x.id)}">
      <span class="pousse"><strong>${esc(x.titre)}</strong>${x.public ? ` <span class="pastille pastille-2">${esc(x.saison || 'Public')}</span>` : ''}<br>
      <span class="doux">${esc(TYPES[x.type])} · ${esc(jourCourt(x.debut))} → ${esc(jourCourt(x.fin))} · ${esc(fr.pluriel(x.participants, 'participant'))}</span></span>
      ${x.role === 'organisateur' ? '<span class="pastille">Orga</span>' : ''}</a>`;
    const bloc = (titre, liste) => liste.length ? `<h2>${esc(titre)}</h2>${liste.map(carte).join('')}` : '';
    vue.innerHTML = `<h1>Mes défis</h1>
      <a class="btn btn-large" href="#/defis/nouveau">Créer un défi</a>
      ${bloc('En cours', d.en_cours)}${bloc('À venir', d.a_venir)}
      ${d.publics.length ? `<h2>Défis publics de la saison</h2>${d.publics.map(x => `<div class="carte defi-ligne"><span class="pousse"><strong>${esc(x.titre)}</strong> <span class="pastille pastille-2">${esc(x.saison || 'Public')}</span><br>
        <span class="doux">${esc(TYPES[x.type])} · ${esc(jourCourt(x.debut))} → ${esc(jourCourt(x.fin))} · ${esc(fr.pluriel(x.participants, 'participant'))}</span></span>
        <button class="btn btn-secondaire" type="button" data-rejoindre="${esc(x.id)}">Rejoindre</button></div>`).join('')}` : ''}
      ${bloc('Terminés', d.termines)}
      ${!d.en_cours.length && !d.a_venir.length && !d.termines.length ? '<p class="vide">Pas encore de défi. Crée le premier et invite ta bande !</p>' : ''}`;
    $$('[data-rejoindre]', vue).forEach(b => { b.onclick = async () => { b.disabled = true; try { const r = await api('POST', `/api/defis/${encodeURIComponent(b.dataset.rejoindre)}/rejoindre`, {}); toast('C’est parti !'); aller('#/defis/' + r.defi_id); } catch (e) { toast(e.message, true); b.disabled = false; } }; });
  });

  /* ================================================================== Créer / modifier un défi */
  function formulaireDefi(d, admin) {
    const auj = aujourdhui();
    const v = d || { titre: '', type: 'pas', regle: 'cumul', objectif: 70000, objectif_jour: 8000, debut: auj, fin: decaler(auj, 6), equipes: [] };
    return `<form class="carte" id="form-defi" novalidate>
      <label class="champ"><span>Nom du défi</span><input name="titre" required minlength="2" maxlength="60" value="${esc(v.titre)}" placeholder="Les 10 000 de la coloc"></label>
      <fieldset class="champ"><legend>Ce qu’on compte</legend><div class="segments" role="radiogroup">${Object.entries(TYPES).map(([k, l]) => `<label class="choix"><input type="radio" name="type" value="${esc(k)}"${v.type === k ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}</div></fieldset>
      <label class="champ"><span id="libelle-objectif">Objectif</span><input name="objectif" inputmode="numeric" required value="${esc(v.type === 'distance' ? Math.round(v.objectif / 1000) : v.objectif)}"></label>
      <label class="champ" id="champ-objectif-jour"><span>Pas à faire chaque jour</span><input name="objectif_jour" inputmode="numeric" value="${esc(v.objectif_jour || 8000)}"></label>
      <label class="champ"><span>Règle</span><select name="regle">${Object.entries(REGLES).map(([k, l]) => `<option value="${esc(k)}"${v.regle === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <div class="champs-ligne"><label class="champ"><span>Début</span><input name="debut" type="date" required value="${esc(v.debut)}"></label>
      <label class="champ"><span>Fin</span><input name="fin" type="date" required value="${esc(v.fin)}"></label></div>
      <label class="champ"><span>Équipes (facultatif, noms séparés par des virgules)</span><input name="equipes" maxlength="250" value="${esc((v.equipes || []).join(', '))}" placeholder="Les Lièvres, Les Tortues"></label>
      ${admin ? `<label class="champ case-ligne"><input type="checkbox" name="public"${d ? ' disabled' : ''}><span>Défi public saisonnier (ouvert à tous)</span></label>
      <label class="champ" id="champ-saison" hidden><span>Saison</span><input name="saison" maxlength="40" placeholder="Hiver 2027"></label>` : ''}
      <button class="btn btn-large" type="submit">${esc(d ? 'Enregistrer' : 'Créer le défi')}</button></form>`;
  }
  function brancherFormulaireDefi(vue, envoyer) {
    const form = $('#form-defi', vue);
    const DEFAUTS = { pas: '70000', distance: '50', minutes: '300', regularite: '5' };
    let typePrec = form.type.value;
    const maj = () => {
      const t = form.type.value;
      if (t !== typePrec) { if (form.objectif.value === DEFAUTS[typePrec] || !form.objectif.value || !form.objectif.dataset.touche) form.objectif.value = DEFAUTS[t]; typePrec = t; }
      $('#libelle-objectif', form).textContent = { pas: 'Objectif total en pas', distance: 'Objectif total en km', minutes: 'Objectif total en minutes actives', regularite: 'Nombre de jours à atteindre' }[t];
      $('#champ-objectif-jour', form).hidden = t !== 'regularite';
      if (form.public) $('#champ-saison', form).hidden = !form.public.checked;
    };
    form.objectif.addEventListener('input', () => { form.objectif.dataset.touche = '1'; });
    form.addEventListener('change', maj); maj();
    formulaire(form, async donnees => {
      const c = Object.assign({}, donnees);
      c.objectif = String(c.objectif || '').replace(/\s/g, '').replace(',', '.');
      if (c.type === 'distance') c.objectif = String(Math.round(Number(c.objectif) * 1000));
      if (c.type !== 'regularite') delete c.objectif_jour;
      const pub = c.public === 'on'; delete c.public;
      await envoyer(c, pub);
    });
  }

  ecran('#/defis/nouveau', { titre: 'Créer un défi' }, async vue => {
    const admin = window.appli.utilisateur && window.appli.utilisateur.role === 'admin';
    vue.innerHTML = `<p><a href="#/defis">← Mes défis</a></p><h1>Créer un défi</h1><p class="doux">Fixe l’objectif, la durée et la règle, puis invite ta bande avec un lien.</p>${formulaireDefi(null, admin)}`;
    brancherFormulaireDefi(vue, async (c, pub) => {
      const r = pub ? await api('POST', '/api/defis-publics', c) : await api('POST', '/api/defis', c);
      toast('Défi créé !');
      if (pub) { aller('#/defis'); return; }
      aller('#/defis/' + r.defi.id + '?nouveau');
    });
  });

  ecran('#/defis/:id/modifier', { titre: 'Modifier le défi' }, async (vue, { id }) => {
    const { defi } = await api('GET', `/api/defis/${encodeURIComponent(id)}`);
    vue.innerHTML = `<p><a href="#/defis/${esc(id)}">← Classement</a></p><h1>Modifier</h1>${formulaireDefi(defi, false)}
      <div class="carte"><h2>Zone sensible</h2><p class="doux">Le défi disparaît pour tout le monde (les trophées restent).</p><button class="btn btn-secondaire" type="button" id="archiver">Retirer le défi</button></div>`;
    brancherFormulaireDefi(vue, async c => { await api('PATCH', `/api/defis/${encodeURIComponent(id)}`, c); toast('Défi mis à jour.'); aller('#/defis/' + id); });
    $('#archiver').onclick = () => feuille('Retirer ce défi ?', '<p>Plus personne ne le verra. Cette action ne se défait pas depuis l’app.</p><button class="btn" type="button" id="confirmer">Retirer le défi</button>', (f, fermer) => {
      $('#confirmer', f).onclick = async () => { try { await api('DELETE', `/api/defis/${encodeURIComponent(id)}`); fermer(); toast('Défi retiré.'); aller('#/defis'); } catch (e) { toast(e.message, true); } };
    });
  });

  /* ================================================================== Défi : classement */
  ecran('#/defis/:id', { titre: 'Classement' }, async (vue, { id: brut }) => {
    const [id, requete] = brut.split('?');
    const base = `/api/defis/${encodeURIComponent(id)}`;
    const info = await api('GET', base);
    const d = info.defi;
    const orga = info.moi && info.moi.role === 'organisateur';
    let vueJour = d.fin >= info.aujourdhui && d.debut <= info.aujourdhui;
    let jour = info.aujourdhui;
    vue.innerHTML = `<p><a href="#/defis">← Mes défis</a></p>
      <h1>${esc(d.titre)}</h1>
      <p class="sous-titre">${esc(TYPES[d.type])} · objectif ${esc(valeur(d.type, d.objectif))}${d.type === 'regularite' ? ` à ${esc(nb(d.objectif_jour))} pas` : ''} · ${esc(jourCourt(d.debut))} → ${esc(jourCourt(d.fin))}${d.public ? ` · ${esc(d.saison || 'Défi public')}` : ''}</p>
      ${!info.moi ? `<div class="carte carte-teinte"><p>Ce défi public est ouvert à tous.</p><button class="btn" type="button" id="rejoindre-public">Rejoindre le défi</button></div>` : ''}
      <div class="segments" role="tablist"><button type="button" id="voir-jour" aria-pressed="false">Du jour</button><button type="button" id="voir-periode" aria-pressed="false">Toute la période</button></div>
      <div class="navigation-jour" id="nav-jour"><button class="btn btn-discret" type="button" id="jour-avant" aria-label="Jour précédent">‹</button><strong id="jour-titre"></strong><button class="btn btn-discret" type="button" id="jour-apres" aria-label="Jour suivant">›</button></div>
      <div id="podium"></div>
      <ol class="liste carte classement" id="classement"></ol>
      <div id="equipes"></div>
      <p class="doux">${esc(REGLES[d.regle])}.</p>
      <div class="actions actions-defi">
        ${info.moi && !d.public ? '<button class="btn" type="button" id="inviter">Inviter</button>' : ''}
        <a class="btn btn-secondaire" href="#/defis/${esc(id)}/fil">Fil d’encouragements</a>
        ${orga ? `<a class="btn btn-discret" href="#/defis/${esc(id)}/modifier">Modifier</a>` : ''}
      </div>
      ${info.moi ? `<p class="centre"><button class="btn btn-discret" type="button" id="quitter">Quitter le défi</button></p>` : ''}
      <p class="doux centre" id="maj"></p>`;

    async function charger() {
      const c = await api('GET', `${base}/classement?jour=${encodeURIComponent(jour)}`);
      jour = c.jour;
      $('#voir-jour').setAttribute('aria-pressed', String(vueJour)); $('#voir-periode').setAttribute('aria-pressed', String(!vueJour));
      $('#nav-jour').hidden = !vueJour;
      $('#jour-titre').textContent = jour === c.aujourdhui ? 'Aujourd’hui' : fr.date(jour, 'jour');
      $('#jour-avant').disabled = jour <= c.defi.debut; $('#jour-apres').disabled = jour >= c.defi.fin || jour >= c.aujourdhui;
      const lignes = vueJour ? c.du_jour.map(l => Object.assign({}, l, { affiche: c.defi.type === 'regularite' ? `${nb(l.valeur)} pas${l.fait ? ' ✓' : ''}` : valeur(c.defi.type === 'regularite' ? 'pas' : c.defi.type, l.valeur), v: l.valeur }))
        : c.periode.map(l => Object.assign({}, l, { affiche: valeur(c.defi.type, l.total) + (c.defi.regle === 'objectif' && l.atteint ? ` · atteint le ${jourCourt(l.atteint)}` : ''), v: l.total }));
      const top = lignes.slice(0, 3).filter(l => l.v > 0);
      $('#podium').innerHTML = top.length ? `<div class="podium">${[top[1], top[0], top[2]].filter(Boolean).map(l => `<div class="marche marche-${esc(l.rang)}"><span class="podium-avatar" aria-hidden="true">${esc(l.avatar)}</span>
        <strong>${esc(l.pseudo)}</strong><span class="doux">${esc(l.affiche)}</span><span class="marche-socle">${esc(l.rang)}</span></div>`).join('')}</div>` : '<div class="carte centre"><span class="illustration" aria-hidden="true"></span><p>Personne n’a encore bougé. Sois la première ou le premier !</p></div>';
      const max = Math.max(1, ...lignes.map(l => l.v));
      $('#classement').innerHTML = lignes.map(l => { const moi = info.moi && l.compte_id === window.appli.utilisateur.id; return `<li class="ligne-classement${moi ? ' moi' : ''}">
        <span class="rang">${esc(l.rang)}</span><span class="avatar" aria-hidden="true">${esc(l.avatar)}</span>
        <span class="pousse"><strong>${esc(l.pseudo)}${moi ? ' (toi)' : ''}</strong>${l.equipe ? ` <span class="pastille pastille-3">${esc(l.equipe)}</span>` : ''}<br><span class="doux">${esc(l.affiche)}</span>
          <span class="progres progres-fin" data-part="${esc(l.v / max)}"><i></i></span></span>
        ${info.moi && !moi ? `<span class="reagir"><button class="btn-discret btn-emoji" type="button" data-cible="${esc(l.compte_id)}" data-pseudo="${esc(l.pseudo)}" aria-label="Encourager ${esc(l.pseudo)}">👏</button>
          <button class="btn-discret btn-plus" type="button" data-menu="${esc(l.compte_id)}" data-pseudo="${esc(l.pseudo)}" aria-label="Plus d’actions pour ${esc(l.pseudo)}">⋯</button></span>` : ''}</li>`; }).join('') || '<li class="vide">Aucun participant.</li>';
      $$('#classement .progres-fin').forEach(el => barre(el, Number(el.dataset.part)));
      $('#equipes').innerHTML = c.equipes.length > 1 ? `<h2>Équipes</h2><ol class="liste carte">${c.equipes.map((e, i) => `<li class="ligne-classement"><span class="rang">${esc(i + 1)}</span>
        <span class="pousse"><strong>${esc(e.nom)}</strong><br><span class="doux">${esc(fr.pluriel(e.membres, 'membre'))} · moyenne ${esc(valeur(c.defi.type, e.moyenne))}</span></span></li>`).join('')}</ol>` : '';
      $('#maj').textContent = `Mis à jour à ${fr.heure(new Date())}` + (c.rafraichir ? ' · se met à jour toutes les ' + c.rafraichir + ' s' : '');
      $$('[data-cible]', vue).forEach(b => { b.onclick = () => reagir(b.dataset.cible, b.dataset.pseudo); });
      $$('[data-menu]', vue).forEach(b => { b.onclick = () => menu(b.dataset.menu, b.dataset.pseudo); });
      return c;
    }
    function reagir(cible, pseudo) {
      feuille(`Encourager ${pseudo}`, `<div class="humeurs emojis">${['👏', '🔥', '💪', '🏆', '😂', '🚀'].map(e => `<button type="button" data-emoji="${esc(e)}" aria-label="Envoyer ${esc(e)}">${esc(e)}</button>`).join('')}</div>`, (f, fermer) => {
        $$('[data-emoji]', f).forEach(b => { b.onclick = async () => { try { await api('POST', '/api/reactions', { defi_id: id, cible_id: cible, emoji: b.dataset.emoji }); fermer(); toast(`${b.dataset.emoji} envoyé à ${pseudo} !`); } catch (e) { toast(e.message, true); } }; });
      });
    }
    function menu(cible, pseudo) {
      const jours = []; for (let j = d.debut; j <= d.fin && j <= info.aujourdhui; j = decaler(j, 1)) jours.unshift(j);
      feuille(pseudo, `<form id="signaler" novalidate><p class="doux">Un total te paraît impossible ? Signale le jour : l’équipe d’Escouade vérifie et peut l’exclure du classement.</p>
        <label class="champ"><span>Jour contesté</span><select name="jour">${jours.map(j => `<option value="${esc(j)}">${esc(fr.date(j, 'jour'))}</option>`).join('')}</select></label>
        <button class="btn btn-secondaire" type="submit">Signaler ce jour</button></form>
        ${orga ? '<button class="btn btn-discret" type="button" id="retirer">Retirer du défi</button>' : ''}`, (f, fermer) => {
        formulaire($('#signaler', f), async x => { const r = await api('POST', '/api/signalements', { defi_id: id, cible_id: cible, jour: x.jour }); fermer(); toast(r.deja ? 'Déjà signalé.' : 'Merci, c’est signalé.'); });
        const b = $('#retirer', f);
        if (b) b.onclick = async () => { try { await api('DELETE', `${base}/participants/${encodeURIComponent(cible)}`); fermer(); toast(`${pseudo} a été retiré.`); charger(); } catch (e) { toast(e.message, true); } };
      });
    }
    $('#voir-jour').onclick = () => { vueJour = true; charger().catch(e => toast(e.message, true)); };
    $('#voir-periode').onclick = () => { vueJour = false; charger().catch(e => toast(e.message, true)); };
    $('#jour-avant').onclick = () => { jour = decaler(jour, -1); charger().catch(e => toast(e.message, true)); };
    $('#jour-apres').onclick = () => { jour = decaler(jour, 1); charger().catch(e => toast(e.message, true)); };
    const inv = $('#inviter');
    if (inv) inv.onclick = () => feuille('Invite ta bande', `<p>Envoie ce lien à tes proches : ils créent leur compte et rejoignent le défi.</p>
      ${orga ? `<p class="lien-invitation">${esc(lienInvitation(d.jeton_invitation))}</p>` : '<p class="doux">Seul l’organisateur a le lien. Demande-le-lui !</p>'}
      ${orga ? '<div class="actions"><button class="btn" type="button" id="partager">Partager le lien</button><button class="btn btn-discret" type="button" id="nouveau-lien">Changer le lien</button></div>' : ''}`, (f) => {
      const p = $('#partager', f); if (p) p.onclick = () => partager(d.jeton_invitation, d.titre);
      const n = $('#nouveau-lien', f); if (n) n.onclick = async () => { try { const r = await api('POST', `${base}/lien`, {}); d.jeton_invitation = r.jeton_invitation; $('.lien-invitation', f).textContent = lienInvitation(r.jeton_invitation); toast('Nouveau lien prêt : l’ancien ne marche plus.'); } catch (e) { toast(e.message, true); } };
    });
    const rej = $('#rejoindre-public');
    if (rej) rej.onclick = async () => { try { await api('POST', `${base}/rejoindre`, {}); toast('Bienvenue dans le défi !'); aller('#/defis/' + id); } catch (e) { toast(e.message, true); } };
    const q = $('#quitter');
    if (q) q.onclick = () => feuille('Quitter le défi ?', '<p>Tu sors du classement. Tu pourras revenir avec le lien d’invitation.</p><button class="btn" type="button" id="confirmer">Quitter</button>', (f, fermer) => {
      $('#confirmer', f).onclick = async () => { try { await api('POST', `${base}/quitter`, {}); fermer(); toast('Tu as quitté le défi.'); aller('#/defis'); } catch (e) { toast(e.message, true); } };
    });
    const c = await charger();
    if (requete === 'nouveau' && orga && inv) inv.click();
    if (c.rafraichir > 0 && d.fin >= info.aujourdhui) repeter(() => { if (!document.hidden && !$('.feuille-fond')) charger().catch(() => {}); }, c.rafraichir);
  });

  /* ================================================================== Fil du défi */
  ecran('#/defis/:id/fil', { titre: 'Fil du défi' }, async (vue, { id }) => {
    const f = await api('GET', `/api/defis/${encodeURIComponent(id)}/fil`);
    vue.innerHTML = `<p><a href="#/defis/${esc(id)}">← Classement</a></p><h1>Fil</h1><p class="doux">${esc(f.defi.titre)} : les encouragements de la bande. Touche 👏 dans le classement pour en envoyer.</p>
      <ul class="liste carte fil">${f.reactions.length ? f.reactions.map(r => `<li class="ligne"><span class="avatar" aria-hidden="true">${esc(r.auteur_avatar)}</span>
        <span class="pousse"><strong>${esc(r.de_moi ? 'Toi' : r.auteur)}</strong> → <strong>${esc(r.pour_moi ? 'toi' : r.cible)}</strong><br><span class="doux">${esc(fr.relatif(r.cree_le))}</span></span>
        <span class="emoji-grand" aria-label="Réaction">${esc(r.emoji)}</span>${r.de_moi ? `<button class="btn-discret" type="button" data-suppr="${esc(r.id)}" aria-label="Retirer ma réaction">✕</button>` : ''}</li>`).join('')
        : '<li class="vide"><span class="illustration" aria-hidden="true"></span>Pas encore d’encouragement. Lance le premier !</li>'}</ul>`;
    $$('[data-suppr]', vue).forEach(b => { b.onclick = async () => { try { await api('DELETE', `/api/reactions/${encodeURIComponent(b.dataset.suppr)}`); aller(location.hash); } catch (e) { toast(e.message, true); } }; });
  });

  /* ================================================================== Rejoindre par lien */
  ecran('#/rejoindre/:jeton', { titre: 'Rejoindre un défi' }, async (vue, { jeton }) => {
    try { localStorage.removeItem(CLE_INVITATION); } catch (e) { /* rien */ }
    const i = await api('GET', `/api/invitations/${encodeURIComponent(jeton)}`);
    const d = i.defi;
    if (i.deja) { aller('#/defis/' + d.id); return; }
    vue.innerHTML = `<h1>Rejoins le défi</h1>
      <div class="carte carte-teinte"><p class="sous-titre">${esc(i.organisateur ? `${i.organisateur.avatar} ${i.organisateur.pseudo} t’invite` : 'Tu es invité')}</p>
        <h2>${esc(d.titre)}</h2>
        <p>${esc(TYPES[d.type])} · objectif ${esc(valeur(d.type, d.objectif))}<br>Du ${esc(fr.date(d.debut, 'long'))} au ${esc(fr.date(d.fin, 'long'))} · ${esc(fr.pluriel(i.participants, 'participant'))}</p>
      </div>
      ${i.termine ? '<p class="vide">Ce défi est terminé.</p>' : `<form class="carte" id="rejoindre" novalidate>
        ${d.equipes.length ? `<label class="champ"><span>Ton équipe</span><select name="equipe"><option value="">Au hasard (équipe la moins nombreuse)</option>${d.equipes.map(e => `<option value="${esc(e)}">${esc(e)}</option>`).join('')}</select></label>` : ''}
        <button class="btn btn-large" type="submit">Je relève le défi</button></form>`}`;
    const f = $('#rejoindre', vue);
    if (f) formulaire(f, async x => { await api('POST', `/api/invitations/${encodeURIComponent(jeton)}`, x); toast('Bienvenue dans l’escouade !'); aller('#/defis/' + d.id); });
  });

  /* ================================================================== Mon activité */
  ecran('#/activite', { titre: 'Mon activité', onglet: 'Activité', icone: 'stats' }, async vue => {
    const a = await api('GET', '/api/activites?jours=30');
    const parJour = Object.fromEntries(a.activites.map(x => [x.jour, x]));
    const jours = Array.from({ length: 30 }, (_, i) => decaler(aujourdhui(), i - 29));
    const max = Math.max(a.profil.objectif_jour, ...jours.map(j => (parJour[j] || {}).pas || 0));
    const saisie = (j, x) => `<form class="carte" id="saisie" novalidate><h2>Saisir une journée</h2>
      <label class="champ"><span>Jour</span><input name="jour" type="date" required value="${esc(j)}" max="${esc(aujourdhui())}" min="${esc(decaler(aujourdhui(), -92))}"></label>
      <div class="champs-ligne"><label class="champ"><span>Pas</span><input name="pas" inputmode="numeric" value="${esc(x.pas || '')}" placeholder="8 000"></label>
      <label class="champ"><span>Distance (km)</span><input name="distance" inputmode="decimal" value="${esc(x.distance_m ? fr.nombre(x.distance_m / 1000, 1) : '')}" placeholder="5,2"></label>
      <label class="champ"><span>Minutes actives</span><input name="minutes" inputmode="numeric" value="${esc(x.minutes || '')}" placeholder="30"></label></div>
      <button class="btn btn-large" type="submit">Enregistrer</button></form>`;
    vue.innerHTML = `<h1>Mon activité</h1>
      <div class="chiffres"><div class="carte"><span class="chiffre">${esc(nb(a.totaux.pas))}</span><span class="doux">pas au total</span></div>
        <div class="carte"><span class="chiffre">${esc(km(a.totaux.distance_m))}</span><span class="doux">parcourus</span></div>
        <div class="carte"><span class="chiffre">${esc(nb(a.totaux.minutes))}</span><span class="doux">minutes actives</span></div></div>
      ${sante() ? '<button class="btn btn-large" type="button" id="synchro">Synchroniser avec ' + esc(plateforme() === 'ios' ? 'Santé' : 'Health Connect') + '</button>' : ''}
      ${saisie(aujourdhui(), parJour[aujourdhui()] || {})}
      <h2>30 derniers jours</h2>
      <div class="carte"><div class="histogramme" role="img" aria-label="Pas des 30 derniers jours">${jours.map(j => { const x = parJour[j] || {}; return `<button type="button" class="baton${(x.pas || 0) >= a.profil.objectif_jour ? ' atteint' : ''}" data-jour="${esc(j)}" data-part="${esc((x.pas || 0) / max)}" title="${esc(fr.date(j, 'abrege'))} : ${esc(nb(x.pas || 0))} pas"><i></i></button>`; }).join('')}</div>
        <p class="doux">Objectif : ${esc(nb(a.profil.objectif_jour))} pas par jour. Touche un jour pour le corriger.</p></div>
      <ul class="liste carte">${a.activites.slice(0, 30).map(x => `<li class="ligne"><span class="pousse"><strong>${esc(fr.date(x.jour, 'jour'))}</strong><br>
        <span class="doux">${esc(nb(x.pas))} pas · ${esc(km(x.distance_m))} · ${esc(nb(x.minutes))} min${x.plafonne ? ' · ramené au plafond' : ''}</span></span>
        <span class="pastille">${esc({ manuel: 'Saisie', sante: 'Santé', health_connect: 'Health Connect' }[x.source] || x.source)}</span></li>`).join('') || '<li class="vide">Rien d’enregistré pour l’instant.</li>'}</ul>
      <p class="doux">Plafonds anti-triche : ${esc(nb(a.plafonds.pas))} pas, ${esc(km(a.plafonds.distance_m))} et ${esc(nb(a.plafonds.minutes))} min par jour. Tes activités sont gardées ${esc(a.conservation_mois)} mois.</p>`;
    $$('.baton', vue).forEach(b => { const i = $('i', b); i.style.height = Math.max(3, Math.round(Number(b.dataset.part) * 100)) + '%'; b.onclick = () => {
      const x = parJour[b.dataset.jour] || {}; const f = $('#saisie'); f.jour.value = b.dataset.jour; f.pas.value = x.pas || ''; f.distance.value = x.distance_m ? fr.nombre(x.distance_m / 1000, 1) : ''; f.minutes.value = x.minutes || ''; f.pas.focus(); }; });
    formulaire($('#saisie'), async x => {
      const ent = v => String(v || '').replace(/[\s  ]/g, '');
      const dist = x.distance ? Math.round(Number(String(x.distance).replace(/\s/g, '').replace(',', '.')) * 1000) : 0;
      if (Number.isNaN(dist)) throw new Error('Distance : un nombre en km, par exemple 5,2.');
      const r = await api('POST', '/api/activites', { source: 'manuel', activites: [{ jour: x.jour, pas: ent(x.pas) || 0, distance_m: dist, minutes: ent(x.minutes) || 0 }] });
      toast(r.activites[0].plafonne ? 'Enregistré, ramené au plafond du jour.' : 'Bien joué, c’est enregistré !'); annoncerTrophees(r.trophees); aller('#/activite');
    });
    const s = $('#synchro');
    if (s) s.onclick = async () => { s.disabled = true; try { const r = await synchroniserSante(30); toast(`${fr.pluriel(r.activites.length, 'jour')} synchronisé${r.activites.length > 1 ? 's' : ''}.`); annoncerTrophees(r.trophees); aller('#/activite'); } catch (e) { toast(e.message, true); s.disabled = false; } };
  });

  /* ================================================================== Trophées */
  ecran('#/trophees', { titre: 'Trophées', onglet: 'Trophées', icone: 'etoile' }, async vue => {
    const t = await api('GET', '/api/trophees');
    vue.innerHTML = `<h1>Trophées</h1><p class="doux">${esc(fr.pluriel(t.obtenus.length, 'badge'))} gagné${t.obtenus.length > 1 ? 's' : ''}. Chaque progrès se voit !</p>
      <div class="trophees">${t.catalogue.map(x => `<div class="carte trophee${x.obtenu ? ' obtenu' : ''}"><span class="trophee-icone" aria-hidden="true">${esc(x.icone)}</span>
        <strong>${esc(x.libelle)}</strong><span class="doux">${esc(x.description)}</span>${x.obtenu ? `<span class="pastille">${esc(x.obtenu > 1 ? '× ' + x.obtenu : 'Obtenu')}</span>` : '<span class="pastille pastille-3">À gagner</span>'}</div>`).join('')}</div>
      ${t.obtenus.length ? `<h2>Derniers badges</h2><ul class="liste carte">${t.obtenus.slice(0, 20).map(o => `<li class="ligne"><span class="avatar" aria-hidden="true">${esc(o.icone)}</span><span class="pousse"><strong>${esc(o.libelle)}</strong>${o.defi ? `<br><span class="doux">${esc(o.defi)}</span>` : ''}</span><span class="doux">${esc(fr.date(o.obtenu_le, 'abrege'))}</span></li>`).join('')}</ul>` : ''}`;
  });

  /* ================================================================== Réglages : profil, données de santé, notifications */
  ecran('#/reglages', { titre: 'Réglages' }, async vue => {
    const { profil: p, avatars } = await api('GET', '/api/profil');
    const H = sante();
    const P = plugin('PushNotifications');
    const nomSource = { manuel: 'Saisie à la main', sante: 'Santé (iPhone)', health_connect: 'Health Connect (Android)' };
    vue.innerHTML = `<p><a href="#/accueil">← Accueil</a></p><h1>Réglages</h1>
      <form class="carte" id="profil" novalidate><h2>Mon profil</h2>
        <label class="champ"><span>Pseudo (vu par les autres participants)</span><input name="pseudo" required minlength="2" maxlength="24" value="${esc(p.pseudo)}"></label>
        <fieldset class="champ"><legend>Avatar</legend><div class="avatars">${avatars.map(a => `<label class="choix-avatar"><input type="radio" name="avatar" value="${esc(a)}"${a === p.avatar ? ' checked' : ''}><span>${esc(a)}</span></label>`).join('')}</div></fieldset>
        <label class="champ"><span>Mon objectif de pas par jour</span><input name="objectif_jour" inputmode="numeric" value="${esc(p.objectif_jour)}"></label>
        <label class="champ case-ligne"><input type="checkbox" name="notifications"${p.notifications ? ' checked' : ''}><span>Recevoir les notifications (encouragements, nouveaux participants, trophées, fin des défis)</span></label>
        <button class="btn" type="submit">Enregistrer</button></form>
      <section class="carte" id="sante"><h2>Données de santé</h2>
        <p>Source actuelle : <strong>${esc(nomSource[p.source_sante] || p.source_sante)}</strong>${p.sante_autorise_le ? ` · autorisée le ${esc(fr.date(p.sante_autorise_le, 'long'))}` : ''}</p>
        <p class="doux">Escouade lit seulement <strong>le total de chaque jour</strong> : pas, distance et minutes actives. Jamais ta fréquence cardiaque, ta position ni le détail de tes heures.
          Ces totaux sont hébergés dans l’Union européenne, visibles seulement des participants de tes défis, et effacés au bout de 13 mois.</p>
        ${H ? `<div class="actions"><button class="btn" type="button" id="autoriser">${esc(p.source_sante === 'manuel' ? 'Autoriser la lecture' : 'Synchroniser maintenant')}</button>
          ${p.source_sante !== 'manuel' ? '<button class="btn btn-secondaire" type="button" id="manuel">Revenir à la saisie à la main</button>' : ''}</div>`
          : `<p class="doux">Sur le web, tu saisis tes pas dans « Activité ». La lecture automatique de Santé (iPhone) ou de Health Connect (Android) arrive avec l’app mobile.</p>`}
        <button class="btn btn-discret" type="button" id="effacer">Effacer toutes mes activités</button></section>
      ${P ? `<section class="carte"><h2>Notifications sur ce téléphone</h2><button class="btn btn-secondaire" type="button" id="notif">Activer les notifications</button></section>` : ''}`;
    formulaire($('#profil'), async x => {
      await api('PUT', '/api/profil', { pseudo: x.pseudo, avatar: x.avatar, objectif_jour: String(x.objectif_jour || '').replace(/\s/g, ''), notifications: x.notifications === 'on' });
      toast('Profil enregistré.');
    });
    const au = $('#autoriser');
    if (au) au.onclick = async () => {
      au.disabled = true;
      try {
        const dispo = await H.isAvailable();
        if (dispo && dispo.available === false) throw new Error(dispo.reason || 'Données de santé indisponibles sur ce téléphone.');
        await H.requestAuthorization({ read: plateforme() === 'ios' ? ['steps', 'distance', 'exerciseTime'] : ['steps', 'distance'], write: [] });
        await api('PUT', '/api/donnees-sante', { source: plateforme() === 'ios' ? 'sante' : 'health_connect' });
        const r = await synchroniserSante(30);
        toast(`C’est branché : ${fr.pluriel(r.activites.length, 'jour')} lu${r.activites.length > 1 ? 's' : ''}.`); annoncerTrophees(r.trophees); aller('#/reglages');
      } catch (e) { toast(e.message || 'Autorisation refusée.', true); au.disabled = false; }
    };
    const ma = $('#manuel');
    if (ma) ma.onclick = async () => { try { await api('PUT', '/api/donnees-sante', { source: 'manuel' }); toast('Saisie à la main. Tu peux aussi retirer l’accès dans les réglages du téléphone.'); aller('#/reglages'); } catch (e) { toast(e.message, true); } };
    $('#effacer').onclick = () => feuille('Effacer toutes tes activités ?', '<p>Tous tes totaux de pas, distance et minutes sont supprimés, et les classements de tes défis recalculés. Ça ne se défait pas.</p><button class="btn" type="button" id="confirmer">Tout effacer</button>', (f, fermer) => {
      $('#confirmer', f).onclick = async () => { try { const r = await api('DELETE', '/api/activites'); fermer(); toast(`${fr.pluriel(r.effacees, 'jour')} effacé${r.effacees > 1 ? 's' : ''}.`); } catch (e) { toast(e.message, true); } };
    });
    const n = $('#notif');
    if (n) n.onclick = async () => { try { toast(await brancherNotifications(true) ? 'Notifications activées.' : 'Autorise les notifications dans les réglages du téléphone.'); } catch (e) { toast(e.message, true); } };
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);   // onglet vers l'écran du socle
})();
