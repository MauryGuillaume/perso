/* app-ecrans.js — écrans de Relevo. Kit « App complète » : KIT.md § 8.
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; dates et nombres par fr.* (affichage.js) ;
   chaque formulaire par appli.formulaire ; fonctions Premium par appli.aPalier / appli.exiger. */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = s => document.querySelector(s);

  const TYPES = { electricite: 'Électricité', gaz: 'Gaz', eau: 'Eau', solaire: 'Production solaire' };
  const CHAUFFAGES = { electrique: 'Électrique (radiateurs)', pac: 'Pompe à chaleur', gaz: 'Gaz', fioul: 'Fioul', bois: 'Bois ou granulés', reseau: 'Réseau de chaleur', autre: 'Autre' };
  const OPTIONS = { base: 'Base', hc: 'Heures creuses', tempo: 'Tempo' };
  const KVA = [3, 6, 9, 12, 15, 18, 24, 30, 36];
  const unite = u => u === 'm3' ? 'm³' : u;
  const qte = (v, u, d) => v == null ? '—' : `${fr.nombre(v, d === undefined ? (u === 'm3' ? 2 : 1) : d)} ${unite(u)}`;
  const options = (liste, choisi) => Object.entries(liste).map(([v, l]) => `<option value="${esc(v)}"${String(v) === String(choisi) ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const premium = () => window.appli.aPalier('premium');
  const pastillePremium = '<span class="pastille pastille-offre">Premium</span>';
  /** Date et heure locales pour un champ datetime-local. */
  const maintenantLocal = () => { const d = new Date(); d.setSeconds(0, 0); return new Date(d.getTime() - d.getTimezoneOffset() * 60e3).toISOString().slice(0, 16); };
  const versIso = v => v ? new Date(v).toISOString() : undefined;
  const nomMois = m => fr.date(m + '-01', 'mois');
  /** Écart en % : rouge si hausse, vert si baisse, neutre sous 0,5 %. */
  const ecart = x => Math.abs(x || 0) < 0.005 ? '<span>stable</span>' : `<span class="${x > 0 ? 'hausse' : 'baisse'}">${esc((x > 0 ? '+' : '') + fr.pourcent(x, 0))}</span>`;

  /** Barres SVG : points [{ periode, valeur }], serie2 facultative (même longueur). Couleurs par classes (app.css). */
  function graphe(points, etiquette, serie2) {
    const L = 640, H = 220, bas = 190, haut = 12, n = points.length || 1;
    const max = Math.max(1e-9, ...points.map(p => p.valeur || 0), ...(serie2 || []).map(p => (p && p.valeur) || 0));
    const pasX = L / n, larg = Math.max(2, pasX * (serie2 ? 0.38 : 0.7));
    const hauteur = v => Math.max(v > 0 ? 1.5 : 0, (bas - haut) * (v || 0) / max);
    let barres = '';
    points.forEach((p, i) => {
      const x = i * pasX + (pasX - larg * (serie2 ? 2 : 1)) / 2;
      if (serie2 && serie2[i] && serie2[i].valeur != null) { const h = hauteur(serie2[i].valeur); barres += `<rect class="barre-n1" x="${(x).toFixed(1)}" y="${(bas - h).toFixed(1)}" width="${larg.toFixed(1)}" height="${h.toFixed(1)}" rx="2"><title>${esc(serie2[i].titre || '')}</title></rect>`; }
      const xn = serie2 ? x + larg : x;
      if (p.valeur == null) barres += `<rect class="barre-vide" x="${xn.toFixed(1)}" y="${bas - 2}" width="${larg.toFixed(1)}" height="2"></rect>`;
      else { const h = hauteur(p.valeur); barres += `<rect class="barre-n" x="${xn.toFixed(1)}" y="${(bas - h).toFixed(1)}" width="${larg.toFixed(1)}" height="${h.toFixed(1)}" rx="2"><title>${esc(p.titre || '')}</title></rect>`; }
    });
    const pasEtiq = Math.ceil(n / 8);
    const etiquettes = points.map((p, i) => i % pasEtiq ? '' : `<text x="${(i * pasX + pasX / 2).toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(etiquette(p.periode))}</text>`).join('');
    return `<svg class="graphe" viewBox="0 0 ${L} ${H}" role="img" aria-label="Graphique de consommation">
      <line class="axe" x1="0" y1="${bas}" x2="${L}" y2="${bas}"></line>${barres}${etiquettes}
      <text x="4" y="${haut + 4}">${esc(fr.nombre(max, max < 10 ? 1 : 0))}</text></svg>`;
  }

  /* ---------- Formulaires partagés ---------- */
  const champsLogement = (l) => `
    <label class="champ"><span>Nom du logement</span><input name="nom" maxlength="60" value="${esc(l.nom || 'Mon logement')}" required></label>
    <div class="grille-2">
      <label class="champ"><span>Code postal</span><input name="code_postal" inputmode="numeric" maxlength="5" pattern="[0-9]{5}" value="${esc(l.code_postal || '')}" placeholder="69003"></label>
      <label class="champ"><span>Surface (m²)</span><input name="surface" inputmode="numeric" value="${esc(l.surface == null ? '' : l.surface)}" placeholder="85"></label>
    </div>
    <label class="champ"><span>Chauffage principal</span><select name="chauffage">${options(CHAUFFAGES, l.chauffage || 'electrique')}</select></label>
    <div class="cases">
      <label><input type="checkbox" name="vehicule_electrique"${l.vehicule_electrique ? ' checked' : ''}> Voiture électrique</label>
      <label><input type="checkbox" name="panneaux_solaires"${l.panneaux_solaires ? ' checked' : ''}> Panneaux solaires</label>
    </div>
    <p class="doux">Le code postal sert uniquement à récupérer la température du jour, pour comparer d’une année sur l’autre.</p>`;
  const lireCases = (d, form) => { d.vehicule_electrique = form.vehicule_electrique.checked; d.panneaux_solaires = form.panneaux_solaires.checked; return d; };

  const champsCompteur = (c, logements) => `
    ${c.id ? '' : `<label class="champ"><span>Type</span><select name="type" id="type-compteur">${options(TYPES, c.type || 'electricite')}</select></label>`}
    <label class="champ"><span>Nom</span><input name="nom" maxlength="60" value="${esc(c.nom || '')}" placeholder="Ex. Compteur Linky"></label>
    ${logements && logements.length > 1 ? `<label class="champ"><span>Logement</span><select name="logement_id">${options(Object.fromEntries(logements.map(l => [l.id, l.nom])), c.logement_id)}</select></label>` : ''}
    <div class="elec"${!c.type || c.type === 'electricite' ? '' : ' hidden'}>
      <div class="grille-2">
        <label class="champ"><span>Option tarifaire actuelle</span><select name="option_tarifaire">${options(OPTIONS, c.option_tarifaire || 'base')}</select></label>
        <label class="champ"><span>Puissance souscrite</span><select name="puissance_kva">${options(Object.fromEntries(KVA.map(k => [k, k + ' kVA'])), c.puissance_kva || 6)}</select></label>
      </div>
      <label class="champ"><span>Heures creuses de votre contrat</span><input name="plages_hc" value="${esc(c.plages_hc || '22:00-06:00')}" placeholder="22:00-06:00"></label>
    </div>`;
  function brancherType(form) {
    const t = form.querySelector('#type-compteur');
    if (t) t.addEventListener('change', () => { form.querySelector('.elec').hidden = t.value !== 'electricite'; });
  }
  const nettoyerCompteur = (d, form) => {
    const type = d.type || (form.dataset.type || 'electricite');
    if (type !== 'electricite') { delete d.option_tarifaire; delete d.puissance_kva; delete d.plages_hc; }
    return d;
  };

  /* ---------- Tableau de bord ---------- */
  ecran('#/accueil', { titre: 'Tableau de bord', onglet: 'Accueil' }, async vue => {
    const t = await api('GET', '/api/tableau-de-bord');
    if (!t.logements) {
      vue.innerHTML = `<h1>Bienvenue</h1><div class="carte carte-teinte"><p>Deux minutes pour commencer : décrivez votre logement, puis ajoutez votre premier compteur.</p></div>
        <form class="carte" id="f-logement" novalidate><h2>1. Votre logement</h2>${champsLogement({})}<button class="btn" type="submit">Continuer</button></form>`;
      formulaire($('#f-logement'), async (d, form) => { await api('POST', '/api/logements', lireCases(d, form)); toast('Logement enregistré.'); aller('#/accueil'); });
      return;
    }
    if (!t.compteurs.length) {
      const { logements } = await api('GET', '/api/logements');
      vue.innerHTML = `<h1>Votre premier compteur</h1><form class="carte" id="f-compteur" novalidate><h2>2. Votre compteur</h2>${champsCompteur({}, logements)}
        <input type="hidden" name="logement_id" value="${esc(logements[0].id)}"><button class="btn" type="submit">Ajouter le compteur</button></form>`;
      const f = $('#f-compteur'); brancherType(f);
      formulaire(f, async d => { const { compteur } = await api('POST', '/api/compteurs', nettoyerCompteur(d, f)); toast('Compteur ajouté.'); aller('#/releve/' + compteur.id); });
      return;
    }
    vue.innerHTML = `<h1>${esc(fr.date(t.mois + '-01', 'mois'))}</h1>
      ${t.alertes.length ? `<a class="carte carte-cliquable non-lue" href="#/alertes"><strong>${esc(fr.pluriel(t.alertes.length, 'alerte'))} à lire</strong><br><span class="doux">${esc(t.alertes[0].message)}</span></a>` : ''}
      <div class="grille-2">${t.compteurs.map(c => `<a class="carte carte-cliquable" href="#/mes-compteurs/${esc(c.id)}">
        <span class="pastille">${esc(TYPES[c.type] || c.type)}</span> <strong>${esc(c.nom)}</strong>
        <p class="chiffre">${esc(qte(c.mois, c.unite))} <small>ce mois-ci</small></p>
        <p class="doux">${c.tendance == null ? `Mois précédent : ${esc(qte(c.mois_precedent, c.unite))}`
          : `${ecart(c.tendance)} par rapport au même moment le mois dernier`}<br>
          ${c.dernier_le ? 'Dernier relevé ' + esc(fr.relatif(c.dernier_le)) : 'Aucun relevé pour l’instant'}</p></a>`).join('')}</div>
      <div class="actions"><a class="btn" href="#/releve">Saisir un relevé</a><a class="btn btn-secondaire" href="#/import">Importer un fichier</a>
        <a class="btn btn-discret" href="#/alertes">Alertes</a><a class="btn btn-discret" href="#/logement">Logement</a></div>`;
  });

  /* ---------- Compteurs ---------- */
  ecran('#/mes-compteurs', { titre: 'Compteurs', onglet: 'Compteurs' }, async vue => {
    const [{ compteurs }, { logements }] = await Promise.all([api('GET', '/api/compteurs'), api('GET', '/api/logements')]);
    const parLogement = logements.map(l => ({ l, c: compteurs.filter(c => c.logement_id === l.id) }));
    vue.innerHTML = `<h1>Compteurs</h1>
      ${parLogement.map(({ l, c }) => `<section class="carte"><div class="ligne"><h2 class="pousse">${esc(l.nom)}</h2><a class="btn btn-discret" href="#/logement/${esc(l.id)}">Logement</a></div>
        <ul class="liste">${c.length ? c.map(x => `<li><a class="ligne" href="#/mes-compteurs/${esc(x.id)}"><span class="pousse"><strong>${esc(x.nom)}</strong><br>
          <span class="doux">${esc(TYPES[x.type])}${x.option_tarifaire ? ' · ' + esc(OPTIONS[x.option_tarifaire]) + ' · ' + esc(x.puissance_kva) + ' kVA' : ''}</span></span>
          <span class="doux">${x.dernier_le ? esc(qte(x.dernier_index, x.unite, 0)) + '<br>' + esc(fr.date(x.dernier_le, 'abrege')) : 'pas de relevé'}</span></a></li>`).join('')
          : '<li class="vide">Aucun compteur.</li>'}</ul></section>`).join('')}
      <form class="carte" id="f-compteur" novalidate><h2>Ajouter un compteur</h2>${champsCompteur({ logement_id: logements[0] && logements[0].id }, logements)}
        ${logements.length === 1 ? `<input type="hidden" name="logement_id" value="${esc(logements[0].id)}">` : ''}
        <button class="btn" type="submit">Ajouter</button></form>
      <p><a href="#/logement/nouveau">Ajouter un autre logement</a></p>`;
    const f = $('#f-compteur'); brancherType(f);
    formulaire(f, async d => { const { compteur } = await api('POST', '/api/compteurs', nettoyerCompteur(d, f)); toast('Compteur ajouté.'); aller('#/mes-compteurs/' + compteur.id); });
  });

  ecran('#/mes-compteurs/:id', { titre: 'Compteur' }, async (vue, { id }) => {
    const [{ compteur: c, derniers }, { logements }] = await Promise.all([api('GET', `/api/compteurs/${encodeURIComponent(id)}`), api('GET', '/api/logements')]);
    let pas = 'jour';
    vue.innerHTML = `<p><a href="#/mes-compteurs">← Compteurs</a></p><h1>${esc(c.nom)}</h1>
      <p class="doux">${esc(TYPES[c.type])} · ${esc(c.logement_nom)}${derniers.length ? ' · dernier index ' + derniers.map(x => (x.registre === 'total' ? '' : x.registre.toUpperCase() + ' ') + qte(x.valeur, c.unite, 0)).map(esc).join(', ') : ''}</p>
      <div class="actions"><a class="btn" href="#/releve/${esc(c.id)}">Saisir un relevé</a><a class="btn btn-secondaire" href="#/import/${esc(c.id)}">Importer un fichier</a>
        ${c.type === 'electricite' ? `<a class="btn btn-discret" href="#/tarifs/${esc(c.id)}">Comparer les tarifs</a>` : ''}</div>
      <section class="carte"><div class="bascule" role="group" aria-label="Pas du graphique"><button type="button" data-pas="jour" aria-pressed="true">Par jour</button><button type="button" data-pas="mois" aria-pressed="false">Par mois</button></div>
        <div id="graphe"><p class="doux">Chargement…</p></div></section>
      <section class="carte" id="comparaison"></section>
      <section class="carte"><h2>Relevés</h2><ul class="liste" id="releves"></ul></section>
      <form class="carte" id="f-reglages" novalidate><h2>Réglages du compteur</h2>${champsCompteur(c, logements)}
        <div class="actions"><button class="btn" type="submit">Enregistrer</button><button class="btn btn-danger" type="button" id="archiver">Archiver le compteur</button></div></form>`;

    async function chargerGraphe() {
      const zone = $('#graphe');
      try {
        const d = await api('GET', `/api/conso?compteur=${encodeURIComponent(id)}&pas=${pas}`);
        const pts = d.points.map(p => Object.assign({ titre: (pas === 'jour' ? fr.date(p.periode, 'abrege') : nomMois(p.periode)) + ' : ' + qte(p.valeur, c.unite) }, p));
        const mesures = d.points.filter(p => p.valeur != null).length;
        zone.innerHTML = mesures ? `<p class="chiffre">${esc(qte(d.total, c.unite))} <small>${pas === 'jour' ? 'sur 31 jours' : 'sur 12 mois'}</small></p>
          ${graphe(pts, p => pas === 'jour' ? fr.date(p, 'abrege') : fr.date(p + '-01', 'abrege').replace(/^\d+\s/, ''))}
          ${d.historique_limite ? '<p class="doux">Offre Gratuite : 12 derniers mois. L’historique complet fait partie de Premium.</p>' : ''}`
          : '<div class="vide illustration"><p>Il faut au moins deux relevés pour calculer une consommation.</p></div>';
      } catch (e) { zone.innerHTML = `<p class="erreur">${esc(e.message)}</p>`; }
    }
    vue.querySelectorAll('[data-pas]').forEach(b => b.addEventListener('click', () => {
      pas = b.dataset.pas; vue.querySelectorAll('[data-pas]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); chargerGraphe();
    }));

    async function chargerComparaison() {
      const zone = $('#comparaison');
      if (c.type === 'solaire') { zone.hidden = true; return; }
      if (!premium()) {
        zone.innerHTML = `<h2>Comparer avec l’an dernier ${pastillePremium}</h2><p class="doux">Mois par mois, votre consommation face à celle de l’an dernier, corrigée de la météo.</p>
          <button class="btn btn-secondaire" type="button" id="voir-n1">Voir la comparaison</button>`;
        $('#voir-n1').addEventListener('click', () => window.appli.exiger('premium'));
        return;
      }
      try {
        const d = await api('GET', `/api/comparaison?compteur=${encodeURIComponent(id)}`);
        if (!d.total.mois) { zone.innerHTML = '<h2>Comparer avec l’an dernier</h2><p class="doux">Pas encore de données sur la même période l’an dernier. Importez votre historique depuis votre espace client pour comparer tout de suite.</p>'; return; }
        const pts = d.lignes.map(l => ({ periode: l.mois, valeur: l.n, titre: nomMois(l.mois) + ' : ' + qte(l.n, c.unite) }));
        const n1 = d.lignes.map(l => ({ valeur: l.n1_corrige, titre: nomMois(l.mois) + ' l’an dernier' + (d.correction && d.meteo ? ' (corrigé météo)' : '') + ' : ' + qte(l.n1_corrige, c.unite) }));
        zone.innerHTML = `<h2>Comparer avec l’an dernier</h2>
          <p class="chiffre">${ecart(d.total.ecart)}
            <small>sur ${esc(fr.pluriel(d.total.mois, 'mois', 'mois'))} comparables</small></p>
          ${graphe(pts, p => fr.date(p + '-01', 'abrege').replace(/^\d+\s/, ''), n1)}
          <p class="legende"><span class="l-n">Cette année</span><span class="l-n1">L’an dernier${d.correction && d.meteo ? ', corrigé de la météo' : ''}</span></p>
          <p class="doux">${d.correction ? (d.meteo ? 'La part chauffage de l’an dernier est ajustée selon les degrés-jours : un hiver plus froid compte pour ce qu’il est.' : 'Correction météo en attente : indiquez le code postal du logement.') : 'Pas de correction météo pour ce compteur (il ne sert pas au chauffage).'}</p>`;
      } catch (e) { zone.innerHTML = `<p class="erreur">${esc(e.message)}</p>`; }
    }

    async function chargerReleves() {
      const { releves } = await api('GET', `/api/releves?compteur=${encodeURIComponent(id)}&limite=60`);
      const ul = $('#releves');
      ul.innerHTML = releves.length ? releves.map(r => `<li class="ligne ligne-releve" data-id="${esc(r.id)}"><span class="pousse"><strong>${esc(qte(r.valeur, c.unite, r.nature === 'index' ? 0 : 2))}</strong>
          ${r.registre !== 'total' ? `<span class="pastille">${esc(r.registre.toUpperCase())}</span>` : ''}${r.nature === 'conso' ? '<span class="pastille pastille-2">conso du jour</span>' : ''}<br>
          <span class="doux">${esc(fr.dateHeure(r.horodatage))}${r.source === 'import' ? ' · importé' : ''}</span></span>
          ${r.nature === 'index' ? `<button class="btn btn-discret" type="button" data-modifier="${esc(r.id)}" data-valeur="${esc(r.valeur)}">Modifier</button>` : ''}
          <button class="btn btn-discret" type="button" data-supprimer="${esc(r.id)}">Supprimer</button></li>`).join('')
        : '<li class="vide">Aucun relevé.</li>';
      ul.querySelectorAll('[data-supprimer]').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('Supprimer ce relevé ?')) return;
        try { await api('DELETE', '/api/releves/' + encodeURIComponent(b.dataset.supprimer)); toast('Relevé supprimé.'); await Promise.all([chargerReleves(), chargerGraphe()]); } catch (e) { toast(e.message, true); }
      }));
      ul.querySelectorAll('[data-modifier]').forEach(b => b.addEventListener('click', () => {
        const li = b.closest('li');
        li.innerHTML = `<form novalidate><label class="champ pousse"><span>Nouvel index (${esc(unite(c.unite))})</span><input name="valeur" inputmode="decimal" value="${esc(b.dataset.valeur)}" required></label>
          <button class="btn" type="submit">Enregistrer</button></form>`;
        formulaire(li.querySelector('form'), async d => { await api('PUT', '/api/releves/' + encodeURIComponent(b.dataset.modifier), d); toast('Relevé modifié.'); await Promise.all([chargerReleves(), chargerGraphe()]); });
      }));
    }

    const f = $('#f-reglages'); f.dataset.type = c.type;
    formulaire(f, async d => { await api('PUT', `/api/compteurs/${encodeURIComponent(id)}`, nettoyerCompteur(d, f)); toast('Compteur enregistré.'); aller(location.hash); });
    $('#archiver').addEventListener('click', async () => {
      if (!confirm('Archiver ce compteur ? Il disparaîtra des listes ; ses relevés sont gardés.')) return;
      try { await api('DELETE', `/api/compteurs/${encodeURIComponent(id)}`); toast('Compteur archivé.'); aller('#/mes-compteurs'); } catch (e) { toast(e.message, true); }
    });
    await Promise.all([chargerGraphe(), chargerComparaison(), chargerReleves()]);
  });

  /* ---------- Saisir un relevé ---------- */
  async function ecranReleve(vue, id) {
    const { compteurs } = await api('GET', '/api/compteurs');
    if (!compteurs.length) { aller('#/accueil'); return; }
    const choisi = compteurs.find(c => c.id === id) || compteurs[0];
    vue.innerHTML = `<h1>Saisir un relevé</h1>
      <form class="carte" id="f-releve" novalidate>
        <label class="champ"><span>Compteur</span><select name="compteur_id" id="choix-compteur">${options(Object.fromEntries(compteurs.map(c => [c.id, c.nom + ' · ' + c.logement_nom])), choisi.id)}</select></label>
        <p class="doux" id="dernier"></p>
        <div id="valeurs"></div>
        <label class="champ"><span>Date et heure du relevé</span><input type="datetime-local" name="horodatage" value="${esc(maintenantLocal())}" max="${esc(maintenantLocal())}"></label>
        <button class="btn" type="submit">Enregistrer le relevé</button>
      </form>
      <p class="doux">Notez l’index affiché sur le compteur, sans les chiffres après la virgule pour l’électricité. Avec un compteur à deux cadrans (heures pleines et heures creuses), saisissez les deux.</p>`;
    const sel = $('#choix-compteur');
    const majChamps = async () => {
      const c = compteurs.find(x => x.id === sel.value);
      const { derniers } = await api('GET', `/api/compteurs/${encodeURIComponent(c.id)}`);
      const deuxCadrans = c.type === 'electricite' && (c.option_tarifaire === 'hc' || c.option_tarifaire === 'tempo');
      $('#valeurs').innerHTML = deuxCadrans
        ? `<div class="grille-2"><label class="champ"><span>Index heures pleines (${esc(unite(c.unite))})</span><input name="valeur_hp" inputmode="decimal" required></label>
           <label class="champ"><span>Index heures creuses (${esc(unite(c.unite))})</span><input name="valeur_hc" inputmode="decimal" required></label></div>`
        : `<label class="champ"><span>Index (${esc(unite(c.unite))})</span><input name="valeur" inputmode="decimal" required autofocus></label>`;
      $('#dernier').textContent = derniers.length ? 'Dernier relevé : ' + derniers.map(x => (x.registre === 'total' ? '' : x.registre.toUpperCase() + ' ') + qte(x.valeur, c.unite, 0)).join(', ') + ' (' + fr.relatif(derniers[0].horodatage) + ')' : 'Premier relevé de ce compteur.';
    };
    sel.addEventListener('change', () => majChamps().catch(e => toast(e.message, true)));
    await majChamps();
    formulaire($('#f-releve'), async d => {
      d.horodatage = versIso(d.horodatage);
      await api('POST', '/api/releves', d);
      toast('Relevé enregistré.');
      aller('#/mes-compteurs/' + d.compteur_id);
    });
  }
  ecran('#/releve', { titre: 'Saisir un relevé', onglet: 'Saisir' }, vue => ecranReleve(vue, null));
  ecran('#/releve/:id', { titre: 'Saisir un relevé' }, (vue, { id }) => ecranReleve(vue, id));

  /* ---------- Importer un fichier ---------- */
  async function ecranImport(vue, id) {
    const { compteurs } = await api('GET', '/api/compteurs');
    if (!compteurs.length) { aller('#/accueil'); return; }
    if (!premium()) {
      vue.innerHTML = `<h1>Importer un fichier</h1><div class="carte">${pastillePremium}<h2>Tout votre historique en un instant</h2>
        <p>Téléchargez le fichier de consommation depuis l’espace client de votre fournisseur ou de votre gestionnaire de réseau (format CSV), puis importez-le ici : consommation par jour, courbe de charge à la demi-heure ou liste d’index.</p>
        <div class="actions"><button class="btn" type="button" id="voir-offre">Voir l’offre Premium</button></div></div>`;
      $('#voir-offre').addEventListener('click', () => window.appli.exiger('premium'));
      return;
    }
    const choisi = compteurs.find(c => c.id === id) || compteurs[0];
    vue.innerHTML = `<h1>Importer un fichier</h1>
      <form class="carte" id="f-import" novalidate>
        <label class="champ"><span>Compteur</span><select name="compteur" id="imp-compteur">${options(Object.fromEntries(compteurs.map(c => [c.id, c.nom + ' · ' + c.logement_nom])), choisi.id)}</select></label>
        <label class="champ"><span>Fichier CSV</span><input type="file" name="fichier" id="imp-fichier" accept=".csv,.txt,text/csv" required></label>
        <label class="champ"><span>Contenu du fichier</span><select name="format">${options({ auto: 'Consommations (reconnaissance automatique)', index: 'Liste d’index du compteur' }, 'auto')}</select></label>
        <div class="actions"><button class="btn btn-secondaire" type="button" id="imp-apercu">Aperçu</button><button class="btn" type="submit">Importer</button></div>
        <div id="imp-resultat"></div>
      </form>
      <section class="carte"><h2>Imports précédents</h2><ul class="liste" id="imports"></ul></section>
      <p class="doux">Formats reconnus : une colonne de dates (2025-01-31, 31/01/2025 ou avec l’heure) et une colonne de valeurs en Wh, kWh, W (courbe de charge), m³ ou litres. Les lignes déjà importées sont ignorées.</p>`;
    const lireFichier = () => new Promise((ok, ko) => {
      const f = $('#imp-fichier').files[0];
      if (!f) return ko(new Error('Choisissez un fichier.'));
      const r = new FileReader(); r.onload = () => ok({ nom: f.name, contenu: r.result }); r.onerror = () => ko(new Error('Lecture du fichier impossible.')); r.readAsText(f);
    });
    const envoyer = async (apercu) => {
      const f = await lireFichier();
      const form = $('#f-import');
      return api('POST', `/api/compteurs/${encodeURIComponent(form.compteur.value)}/import`, { nom_fichier: f.nom, contenu: f.contenu, format: form.format.value, apercu });
    };
    const LIB_FORMAT = { journalier: 'consommation par jour', courbe: 'courbe de charge', index: 'liste d’index' };
    $('#imp-apercu').addEventListener('click', async () => {
      try {
        const { apercu: a } = await envoyer(true);
        const c = compteurs.find(x => x.id === $('#imp-compteur').value);
        $('#imp-resultat').innerHTML = `<div class="carte carte-teinte"><p><strong>${esc(fr.pluriel(a.lignes, 'ligne'))}</strong> · ${esc(LIB_FORMAT[a.format])} · du ${esc(fr.dateHeure(a.du))} au ${esc(fr.dateHeure(a.au))}</p>
          <ul class="liste">${a.exemples.map(x => `<li class="ligne"><span class="pousse">${esc(fr.dateHeure(x.horodatage))}</span><span>${esc(qte(x.valeur, c.unite, 3))}</span></li>`).join('')}</ul></div>`;
      } catch (e) { $('#imp-resultat').innerHTML = `<p class="erreur">${esc(e.message)}</p>`; }
    });
    formulaire($('#f-import'), async () => {
      const { import: i } = await envoyer(false);
      $('#imp-resultat').innerHTML = `<div class="carte carte-teinte"><p class="succes"><strong>${esc(fr.pluriel(i.lignes_ajoutees, 'relevé ajouté', 'relevés ajoutés'))}</strong>${i.lignes_ignorees ? ', ' + esc(fr.pluriel(i.lignes_ignorees, 'ligne ignorée', 'lignes ignorées')) : ''}.</p>
        <a class="btn btn-secondaire" href="#/mes-compteurs/${esc(i.compteur_id)}">Voir le graphique</a></div>`;
      await chargerImports();
    });
    async function chargerImports() {
      const { imports } = await api('GET', `/api/imports?compteur=${encodeURIComponent($('#imp-compteur').value)}`);
      const ul = $('#imports');
      ul.innerHTML = imports.length ? imports.map(i => `<li class="ligne"><span class="pousse"><strong>${esc(i.nom_fichier)}</strong><br><span class="doux">${esc(fr.dateHeure(i.cree_le))} · ${esc(LIB_FORMAT[i.format])} · ${esc(fr.pluriel(i.lignes_ajoutees, 'relevé'))}</span></span>
        <button class="btn btn-discret" type="button" data-annuler="${esc(i.id)}">Annuler</button></li>`).join('') : '<li class="vide">Aucun import pour ce compteur.</li>';
      ul.querySelectorAll('[data-annuler]').forEach(b => b.addEventListener('click', async () => {
        if (!confirm('Annuler cet import ? Les relevés qu’il a ajoutés seront effacés.')) return;
        try { await api('DELETE', '/api/imports/' + encodeURIComponent(b.dataset.annuler)); toast('Import annulé.'); await chargerImports(); } catch (e) { toast(e.message, true); }
      }));
    }
    $('#imp-compteur').addEventListener('change', () => chargerImports().catch(e => toast(e.message, true)));
    await chargerImports();
  }
  ecran('#/import', { titre: 'Importer un fichier' }, vue => ecranImport(vue, null));
  ecran('#/import/:id', { titre: 'Importer un fichier' }, (vue, { id }) => ecranImport(vue, id));

  /* ---------- Comparer les tarifs ---------- */
  async function ecranTarifs(vue, id) {
    const { compteurs } = await api('GET', '/api/compteurs');
    const elec = compteurs.filter(c => c.type === 'electricite');
    if (!elec.length) { vue.innerHTML = '<h1>Comparer les tarifs</h1><div class="vide illustration"><p>Ajoutez un compteur d’électricité pour comparer les options Base, Heures creuses et Tempo.</p><p><a class="btn" href="#/mes-compteurs">Ajouter un compteur</a></p></div>'; return; }
    const c = elec.find(x => x.id === id) || elec[0];
    vue.innerHTML = `<h1>Comparer les tarifs</h1>
      ${elec.length > 1 ? `<label class="champ"><span>Compteur</span><select id="t-compteur">${options(Object.fromEntries(elec.map(x => [x.id, x.nom + ' · ' + x.logement_nom])), c.id)}</select></label>` : ''}
      <div id="simulation"><p class="doux">Calcul…</p></div>`;
    if (elec.length > 1) $('#t-compteur').addEventListener('change', e => aller('#/tarifs/' + e.target.value));
    const zone = $('#simulation');
    let s;
    try { s = await api('GET', `/api/simulation?compteur=${encodeURIComponent(c.id)}`); }
    catch (e) { zone.innerHTML = `<div class="vide illustration"><p>${esc(e.message)}</p><p><a class="btn" href="#/releve/${esc(c.id)}">Saisir un relevé</a></p></div>`; return; }
    let tempo = null;
    if (premium()) { try { tempo = await api('GET', `/api/simulation/tempo?compteur=${encodeURIComponent(c.id)}`); } catch (e) { tempo = { erreur: e.message }; } }
    const toutes = s.options.filter(o => o.disponible).concat(tempo && tempo.disponible ? [tempo] : []);
    const meilleure = toutes.slice().sort((a, b) => a.cout - b.cout)[0];
    const actuelle = toutes.find(o => o.option === s.compteur.option_tarifaire);
    const METHODE = { courbe: 'répartition réelle, d’après votre courbe de charge', cadrans: 'répartition réelle, d’après vos index heures pleines et heures creuses', estimation: 'part habituelle, faute de mesure heure par heure (estimation)' };
    const carte = o => `<div class="carte option-tarif${meilleure && o.option === meilleure.option ? ' meilleure' : ''}">
      <div class="ligne"><h2 class="pousse">${esc(o.libelle)}</h2>${o.option === s.compteur.option_tarifaire ? '<span class="pastille">Votre option</span>' : ''}${meilleure && o.option === meilleure.option ? '<span class="pastille pastille-succes">La moins chère</span>' : ''}</div>
      <p class="prix">${esc(fr.prix(o.cout))} <span class="doux">/ an</span></p>
      <p class="doux">Abonnement ${esc(fr.prix(o.abonnement))} · consommation ${esc(fr.prix(o.energie))}${o.repartition ? `<br>${esc(fr.nombre(o.repartition.rouge, 0))} kWh en jours rouges, ${esc(fr.nombre(o.repartition.blanc, 0))} kWh en jours blancs` : ''}</p></div>`;
    const economie = actuelle && meilleure && actuelle.cout - meilleure.cout;
    zone.innerHTML = `${economie > 1 ? `<div class="carte carte-teinte"><p class="chiffre">${esc(fr.prix(economie))} <small>d’économie possible par an</small></p><p>En passant à l’option ${esc(meilleure.libelle)}.</p></div>`
      : actuelle ? '<div class="carte carte-teinte"><p><strong>Votre option actuelle est déjà la plus intéressante.</strong></p></div>' : ''}
      <div class="offres">${s.options.filter(o => o.disponible).map(carte).join('')}
        ${tempo && tempo.disponible ? carte(tempo) : tempo && tempo.erreur ? `<div class="carte"><h2>Tempo</h2><p class="erreur">${esc(tempo.erreur)}</p></div>`
          : tempo ? `<div class="carte"><h2>Tempo</h2><p class="doux">${esc(tempo.message)}</p></div>`
          : `<div class="carte"><div class="ligne"><h2 class="pousse">Tempo</h2>${pastillePremium}</div><p class="doux">Jours bleus, blancs et rouges : intéressant si vous pouvez réduire le chauffage 22 jours par an.</p>
            <button class="btn btn-secondaire" type="button" id="voir-tempo">Simuler Tempo</button></div>`}</div>
      <section class="carte"><h2>Hypothèses</h2><ul class="liste">
        <li>Consommation annuelle estimée : <strong>${esc(fr.nombre(s.annuel_kwh, 0))} kWh</strong>, d’après ${esc(fr.pluriel(s.jours_mesures, 'jour'))} mesurés.</li>
        <li>Part en heures creuses (${esc(s.compteur.plages_hc || '22:00-06:00')}) : <strong>${esc(fr.pourcent(s.part_hc, 0))}</strong>, ${esc(METHODE[s.methode])}.</li>
        <li>Puissance souscrite : ${esc(s.compteur.puissance_kva)} kVA.</li>
        ${tempo && tempo.disponible ? `<li>Tempo : ${esc(tempo.jours.rouge)} jours rouges et ${esc(tempo.jours.blanc)} jours blancs en hiver${tempo.hiver_estime ? ', consommation d’hiver estimée' : ''}.</li>` : ''}
      </ul><p class="doux">${esc(s.mention)}</p></section>`;
    const bt = $('#voir-tempo'); if (bt) bt.addEventListener('click', () => window.appli.exiger('premium'));
  }
  ecran('#/tarifs', { titre: 'Comparer les tarifs', onglet: 'Tarifs' }, vue => ecranTarifs(vue, null));
  ecran('#/tarifs/:id', { titre: 'Comparer les tarifs' }, (vue, { id }) => ecranTarifs(vue, id));

  /* ---------- Alertes ---------- */
  ecran('#/alertes', { titre: 'Alertes' }, async vue => {
    const { alertes } = await api('GET', '/api/alertes');
    const ICONES = { surconsommation: 'Surconsommation', fuite_nuit: 'Fuite possible', releve_oublie: 'Relevé à faire' };
    vue.innerHTML = `<h1>Alertes</h1>
      ${premium() ? '' : `<div class="carte carte-teinte">${pastillePremium}<p>Avec Premium, Relevo vous prévient aussi d’une consommation anormale et d’une fuite d’eau suspectée la nuit.</p>
        <button class="btn btn-secondaire" type="button" id="voir-offre">Voir l’offre</button></div>`}
      ${alertes.some(a => !a.lue_le) ? '<div class="actions"><button class="btn btn-discret" type="button" id="tout-lu">Tout marquer comme lu</button></div>' : ''}
      <ul class="liste carte">${alertes.length ? alertes.map(a => `<li class="ligne${a.lue_le ? '' : ' non-lue'}"><span class="pousse"><span class="pastille${a.type === 'releve_oublie' ? '' : ' pastille-3'}">${esc(ICONES[a.type])}</span> <span class="doux">${esc(fr.date(a.jour, 'abrege'))}</span><br>${esc(a.message)}</span>
        ${a.lue_le ? '' : `<button class="btn btn-discret" type="button" data-lue="${esc(a.id)}">Lue</button>`}</li>`).join('') : '<li class="vide illustration">Aucune alerte. Tout va bien.</li>'}</ul>`;
    const vo = $('#voir-offre'); if (vo) vo.addEventListener('click', () => window.appli.exiger('premium'));
    const tl = $('#tout-lu'); if (tl) tl.addEventListener('click', async () => { try { await api('POST', '/api/alertes/lues', {}); aller(location.hash); } catch (e) { toast(e.message, true); } });
    vue.querySelectorAll('[data-lue]').forEach(b => b.addEventListener('click', async () => { try { await api('PATCH', '/api/alertes/' + encodeURIComponent(b.dataset.lue), { lue: true }); aller(location.hash); } catch (e) { toast(e.message, true); } }));
  });

  /* ---------- Logement ---------- */
  async function ecranLogement(vue, id) {
    const { logements } = await api('GET', '/api/logements');
    const nouveau = id === 'nouveau' || !logements.length;
    const l = nouveau ? {} : (logements.find(x => x.id === id) || logements[0]);
    vue.innerHTML = `<h1>${nouveau ? 'Nouveau logement' : 'Logement'}</h1>
      ${logements.length > 1 && !nouveau ? `<label class="champ"><span>Logement</span><select id="choix-logement">${options(Object.fromEntries(logements.map(x => [x.id, x.nom])), l.id)}</select></label>` : ''}
      <form class="carte" id="f-logement" novalidate>${champsLogement(l)}
        ${!nouveau && l.code_postal && !l.localise ? '<p class="doux">Localisation du code postal en attente : elle sera refaite cette nuit.</p>' : ''}
        <div class="actions"><button class="btn" type="submit">Enregistrer</button>${!nouveau ? '<button class="btn btn-danger" type="button" id="archiver">Archiver le logement</button>' : ''}</div></form>
      ${!nouveau ? '<p><a href="#/logement/nouveau">Ajouter un autre logement</a></p>' : ''}`;
    const ch = $('#choix-logement'); if (ch) ch.addEventListener('change', () => aller('#/logement/' + ch.value));
    formulaire($('#f-logement'), async (d, form) => {
      lireCases(d, form);
      if (nouveau) { await api('POST', '/api/logements', d); toast('Logement ajouté.'); aller('#/mes-compteurs'); }
      else { await api('PUT', '/api/logements/' + encodeURIComponent(l.id), d); toast('Logement enregistré.'); aller('#/logement/' + l.id); }
    });
    const ar = $('#archiver');
    if (ar) ar.addEventListener('click', async () => {
      if (!confirm('Archiver ce logement et ses compteurs ?')) return;
      try { await api('DELETE', '/api/logements/' + encodeURIComponent(l.id)); toast('Logement archivé.'); aller('#/accueil'); } catch (e) { toast(e.message, true); }
    });
  }
  ecran('#/logement', { titre: 'Logement' }, vue => ecranLogement(vue, null));
  ecran('#/logement/:id', { titre: 'Logement' }, (vue, { id }) => ecranLogement(vue, id));

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte' }, null);   // onglet vers l'écran du socle
})();
