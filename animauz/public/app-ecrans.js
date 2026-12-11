/* app-ecrans.js — écrans d'Animauz (kit « App complète », KIT.md § 8).
   Mes animaux · Fiche animal · Ajouter un soin · Poids · Documents · Partage · À venir (rappels et notifications).
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; dates par fr.* (affichage.js) ;
   chaque formulaire par appli.formulaire (erreurs du serveur affichées en français). Aucun conseil médical :
   l'app enregistre ce que le vétérinaire a prescrit et rappelle la date. */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = s => document.querySelector(s);

  /* ---------- Libellés et petits outils ---------- */
  const ESPECES = { chien: ['Chien', '🐶'], chat: ['Chat', '🐱'], lapin: ['Lapin', '🐰'], rongeur: ['Rongeur', '🐹'], furet: ['Furet', '🦦'],
    oiseau: ['Oiseau', '🐦'], reptile: ['Reptile', '🦎'], autre: ['Autre', '🐾'] };
  const SOINS = { vaccin: ['Vaccin', '💉'], vermifuge: ['Vermifuge', '💊'], antiparasitaire: ['Antiparasitaire', '🛡️'], traitement: ['Traitement', '🩹'],
    visite: ['Visite', '🩺'], autre: ['Autre soin', '📋'] };
  const DOCS = { ordonnance: ['Ordonnance', '📝'], facture: ['Facture', '🧾'], analyse: ['Analyse', '🔬'], certificat: ['Certificat', '📄'], autre: ['Document', '📎'] };
  const PERIODES = [['', 'Aucune'], ['30', '1 mois'], ['90', '3 mois'], ['180', '6 mois'], ['365', '1 an'], ['1095', '3 ans']];
  const MENTION = 'Animauz rappelle, votre vétérinaire prescrit.';
  const espece = e => ESPECES[e] || ESPECES.autre;
  const soinL = t => SOINS[t] || SOINS.autre;
  const docL = t => DOCS[t] || DOCS.autre;
  const jour = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
  const plusJours = (iso, n) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + Number(n)); return d.toISOString().slice(0, 10); };
  const ecartJours = iso => Math.round((Date.parse(iso + 'T00:00:00Z') - Date.parse(jour() + 'T00:00:00Z')) / 864e5);
  const dateCourte = iso => iso ? fr.date(iso) : '';
  const kg = g => g == null ? '' : (g / 1000).toLocaleString('fr-FR', { maximumFractionDigits: g < 10000 ? 2 : 1 }) + ' kg';
  function age(iso) {
    if (!iso) return '';
    const n = new Date(iso + 'T00:00:00'), a = new Date();
    let mois = (a.getFullYear() - n.getFullYear()) * 12 + a.getMonth() - n.getMonth() - (a.getDate() < n.getDate() ? 1 : 0);
    if (mois < 0) return '';
    if (mois < 1) return 'moins d’un mois';
    if (mois < 24) return mois + ' mois';
    return Math.floor(mois / 12) + ' ans';
  }
  const quand = j => j < 0 ? `en retard de ${-j} j` : j === 0 ? 'aujourd’hui' : j === 1 ? 'demain' : j <= 30 ? `dans ${j} j` : '';
  /** Pastille d'échéance : rouge en retard, orangée dans les 7 jours, neutre ensuite. */
  function pastilleEcheance(iso) {
    const j = ecartJours(iso);
    const cls = j < 0 ? 'pastille pastille-danger' : j <= 7 ? 'pastille pastille-3 pastille-alerte' : 'pastille pastille-2';
    return `<span class="${cls}">${esc(j < 0 || j <= 30 ? quand(j) : 'le ' + dateCourte(iso))}</span>`;
  }
  const options = (obj, choisi) => Object.entries(obj).map(([v, [l]]) => `<option value="${esc(v)}"${v === choisi ? ' selected' : ''}>${esc(l)}</option>`).join('');
  const retour = (href, texte) => `<a class="az-retour" href="${esc(href)}">← ${esc(texte)}</a>`;
  const mention = () => `<p class="az-mention"><span aria-hidden="true">🩺</span><span>${esc(MENTION)} Animauz ne donne aucun conseil médical : en cas de doute, appelez votre vétérinaire.</span></p>`;
  const id = s => encodeURIComponent(s);

  /* ======================= Mes animaux ======================= */
  function carteAnimal(a) {
    const [lib, ico] = espece(a.espece);
    const ps = a.prochain_soin;
    const sous = [lib, a.race, age(a.naissance)].filter(Boolean).join(' · ');
    return `<a class="carte az-animal" href="#/animaux/${esc(a.id)}"><span class="az-avatar" aria-hidden="true">${esc(ico)}</span>
      <span class="pousse"><h2>${esc(a.nom)}</h2><span class="doux">${esc(sous)}</span>
      <span class="az-infos">${ps ? `<span class="pastille pastille-2">${esc(soinL(ps.type)[1])} ${esc(ps.produit)}</span>${pastilleEcheance(ps.prochain_le)}` : '<span class="doux">Aucun soin prévu</span>'}
      ${a.dernier_poids ? `<span class="pastille">⚖️ ${esc(kg(a.dernier_poids.poids_g))}</span>` : ''}</span></span></a>`;
  }

  ecran('#/animaux', { titre: 'Mes animaux', onglet: 'Animaux' }, async vue => {
    const { animaux, limite } = await api('GET', '/api/animaux');
    const plein = limite !== null && animaux.length >= limite;
    vue.innerHTML = `<div class="az-entete"><h1>Mes animaux</h1><a class="btn" href="#/animaux/nouveau" id="ajouter">+ Ajouter</a></div>
      ${limite !== null ? `<p class="az-limite"><span>${esc(animaux.length)} / ${esc(limite)} animaux avec l’offre Gratuit</span>${plein ? '<a href="#/abonnement">Passer à Premium</a>' : ''}</p>` : ''}
      ${animaux.length ? animaux.map(carteAnimal).join('') : `<div class="carte"><p class="vide">Ajoutez votre premier compagnon : chien, chat, lapin, oiseau…<br>Animauz vous rappellera ses vaccins et traitements.</p>
        <div class="actions"><a class="btn" href="#/animaux/nouveau">Ajouter un animal</a></div></div>`}
      <p class="az-pied"><a href="#/archives">Animaux archivés</a></p>`;
    if (plein) $('#ajouter').addEventListener('click', ev => { ev.preventDefault(); window.appli.inviter('premium', `Limite atteinte : ${limite} animaux avec l’offre Gratuit.`); });
  });

  ecran('#/archives', { titre: 'Animaux archivés' }, async vue => {
    const { animaux } = await api('GET', '/api/animaux?archives=1');
    vue.innerHTML = `${retour('#/animaux', 'Mes animaux')}<h1>Animaux archivés</h1>
      <p class="doux">Un animal décédé ou donné est archivé : son carnet est gardé, il ne reçoit plus de rappel.</p>
      ${animaux.length ? animaux.map(carteAnimal).join('') : '<div class="carte"><p class="vide">Aucun animal archivé.</p></div>'}`;
  });

  /* ---------- Ajouter / modifier un animal ---------- */
  function formAnimal(a) {
    a = a || {};
    const ster = a.sterilise === true ? 'oui' : a.sterilise === false ? 'non' : '';
    return `<form class="carte" id="f-animal" novalidate>
      <label class="champ"><span>Nom</span><input name="nom" required maxlength="60" value="${esc(a.nom)}" autocomplete="off"></label>
      <div class="az-deux"><label class="champ"><span>Espèce</span><select name="espece" required><option value="">Choisir…</option>${options(ESPECES, a.espece)}</select></label>
        <label class="champ"><span>Race (facultatif)</span><input name="race" maxlength="80" value="${esc(a.race)}"></label></div>
      <div class="az-deux"><label class="champ"><span>Sexe</span><select name="sexe">${options({ inconnu: ['Non renseigné'], male: ['Mâle'], femelle: ['Femelle'] }, a.sexe || 'inconnu')}</select></label>
        <label class="champ"><span>Stérilisé(e)</span><select name="sterilise">${options({ '': ['Non renseigné'], oui: ['Oui'], non: ['Non'] }, ster)}</select></label></div>
      <div class="az-deux"><label class="champ"><span>Date de naissance</span><input name="naissance" type="date" max="${esc(jour())}" value="${esc(a.naissance)}"></label>
        <label class="champ"><span>N° de puce ou tatouage</span><input name="puce" maxlength="30" inputmode="numeric" value="${esc(a.puce)}"></label></div>
      <label class="champ"><span>Vétérinaire (nom, téléphone)</span><input name="veterinaire" maxlength="160" value="${esc(a.veterinaire)}" placeholder="Clinique des Tilleuls · 01 23 45 67 89"></label>
      <label class="champ"><span>Habitudes et consignes (pour le gardien)</span><textarea name="notes" maxlength="1000" rows="3" placeholder="Croquettes matin et soir, peur de l’orage…">${esc(a.notes)}</textarea></label>
      <button class="btn" type="submit">${a.id ? 'Enregistrer' : 'Ajouter'}</button></form>`;
  }
  const lireAnimal = d => Object.assign({}, d, { sterilise: d.sterilise === 'oui' ? true : d.sterilise === 'non' ? false : '' });

  ecran('#/animaux/nouveau', { titre: 'Nouvel animal' }, async vue => {
    vue.innerHTML = `${retour('#/animaux', 'Mes animaux')}<h1>Nouvel animal</h1>${formAnimal()}`;
    formulaire($('#f-animal'), async d => { const { animal } = await api('POST', '/api/animaux', lireAnimal(d)); toast(animal.nom + ' est ajouté.'); aller(`#/animaux/${id(animal.id)}`); });
  });

  ecran('#/animaux/:id/modifier', { titre: 'Modifier' }, async (vue, p) => {
    const { animal } = await api('GET', `/api/animaux/${id(p.id)}`);
    vue.innerHTML = `${retour('#/animaux/' + p.id, animal.nom)}<h1>Modifier ${esc(animal.nom)}</h1>${formAnimal(animal)}
      <div class="carte"><h3>${animal.archive_le ? 'Animal archivé' : 'Archiver'}</h3>
        <p class="doux">${animal.archive_le ? 'Il ne reçoit plus de rappel. Vous pouvez le remettre dans vos animaux, ou effacer définitivement son carnet.' : 'Animal décédé ou donné : son carnet est gardé, les rappels s’arrêtent.'}</p>
        <div class="actions">${animal.archive_le ? '<button class="btn btn-secondaire" id="desarchiver">Remettre dans mes animaux</button><button class="btn btn-danger" id="effacer">Effacer définitivement</button>'
          : '<button class="btn btn-secondaire" id="archiver">Archiver</button>'}</div></div>`;
    formulaire($('#f-animal'), async d => { await api('PUT', `/api/animaux/${id(p.id)}`, lireAnimal(d)); toast('Fiche enregistrée.'); aller(`#/animaux/${id(p.id)}`); });
    const clic = (sel, fn) => { const b = $(sel); if (b) b.addEventListener('click', () => fn().catch(e => toast(e.message, true))); };
    clic('#archiver', async () => { if (!confirm('Archiver ' + animal.nom + ' ? Les rappels s’arrêtent, le carnet est gardé.')) return; await api('DELETE', `/api/animaux/${id(p.id)}`); toast(animal.nom + ' est archivé.'); aller('#/animaux'); });
    clic('#desarchiver', async () => { await api('PUT', `/api/animaux/${id(p.id)}`, { archive: false }); toast(animal.nom + ' est de retour.'); aller(`#/animaux/${id(p.id)}`); });
    clic('#effacer', async () => { if (!confirm('Effacer définitivement ' + animal.nom + ', ses soins, pesées et documents ? C’est irréversible.')) return;
      await api('DELETE', `/api/animaux/${id(p.id)}?definitif=1`); toast('Carnet effacé.'); aller('#/archives'); });
  });

  /* ======================= Fiche animal ======================= */
  function ligneSoin(s, animalId, avecActions) {
    const [lib, ico] = soinL(s.type);
    const attente = s.prochain_le && !s.fait_le;
    return `<li class="az-soin"><span class="az-ico" aria-hidden="true">${esc(ico)}</span><span class="pousse">
      <strong>${esc(s.produit)}</strong> <span class="doux">· ${esc(lib)}</span><br>
      <span class="doux">${s.date_le ? 'Fait le ' + esc(dateCourte(s.date_le)) : ''}${s.prochain_le ? ` · prochain le ${esc(dateCourte(s.prochain_le))}` : ''}</span>
      ${s.note ? `<br><span class="doux">${esc(s.note)}</span>` : ''}
      ${avecActions && attente ? `<span class="az-infos">${pastilleEcheance(s.prochain_le)}</span><span class="actions">
        <a class="btn" href="#/animaux/${esc(animalId)}/soin/${esc(s.id)}">C’est fait</a><a class="btn btn-discret" href="#/soins/${esc(s.id)}">Modifier</a></span>`
        : `<span class="actions"><a class="btn btn-discret" href="#/soins/${esc(s.id)}">Modifier</a></span>`}</span></li>`;
  }

  ecran('#/animaux/:id', { titre: 'Fiche animal' }, async (vue, p) => {
    const { animal: a, soins, pesees, documents, partages } = await api('GET', `/api/animaux/${id(p.id)}`);
    const [lib, ico] = espece(a.espece);
    const aVenir = soins.filter(s => s.prochain_le && !s.fait_le).sort((x, y) => x.prochain_le.localeCompare(y.prochain_le));
    const poids = pesees[0];
    const ecart = pesees[1] ? poids.poids_g - pesees[1].poids_g : 0;
    const details = [['Espèce', lib], ['Race', a.race], ['Sexe', a.sexe === 'male' ? 'Mâle' : a.sexe === 'femelle' ? 'Femelle' : ''],
      ['Stérilisé(e)', a.sterilise === true ? 'Oui' : a.sterilise === false ? 'Non' : ''], ['Naissance', a.naissance ? `${dateCourte(a.naissance)} (${age(a.naissance)})` : ''],
      ['Identification', a.puce], ['Vétérinaire', a.veterinaire]].filter(x => x[1]);
    vue.innerHTML = `${retour('#/animaux', 'Mes animaux')}
      <div class="az-entete"><span class="az-avatar az-grand" aria-hidden="true">${esc(ico)}</span><h1>${esc(a.nom)}</h1><a class="btn btn-secondaire" href="#/animaux/${esc(a.id)}/modifier">Modifier</a></div>
      ${a.archive_le ? '<p class="carte carte-teinte">Animal archivé : plus de rappel.</p>' : ''}
      <div class="az-grille">
        <a class="carte az-tuile" href="#/animaux/${esc(a.id)}/poids"><span class="az-ico" aria-hidden="true">⚖️</span><strong>${poids ? esc(kg(poids.poids_g)) : '—'}</strong>
          <span class="doux">${poids ? (ecart ? esc((ecart > 0 ? '+' : '−') + kg(Math.abs(ecart))) : 'Poids') : 'Ajouter un poids'}</span></a>
        <a class="carte az-tuile" href="#/animaux/${esc(a.id)}/documents"><span class="az-ico" aria-hidden="true">📄</span><strong>${esc(documents)}</strong><span class="doux">Document${documents > 1 ? 's' : ''}</span></a>
        <a class="carte az-tuile" href="#/animaux/${esc(a.id)}/partage"><span class="az-ico" aria-hidden="true">🔗</span><strong>${esc(partages)}</strong><span class="doux">Partage${partages > 1 ? 's' : ''} actif${partages > 1 ? 's' : ''}</span></a>
      </div>
      <div class="carte"><div class="ligne"><h2 class="pousse">À venir</h2>${a.archive_le ? '' : `<a class="btn" href="#/animaux/${esc(a.id)}/soin">+ Soin</a>`}</div>
        ${aVenir.length ? `<ul class="liste">${aVenir.map(s => ligneSoin(s, a.id, true)).join('')}</ul>` : '<p class="vide sans-image">Aucun soin prévu. Ajoutez un vaccin ou un traitement avec sa périodicité : Animauz vous préviendra.</p>'}</div>
      ${details.length ? `<div class="carte"><h2>Identité</h2><dl class="az-details">${details.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        ${a.notes ? `<h3 class="az-groupe">Habitudes et consignes</h3><p>${esc(a.notes)}</p>` : ''}</div>` : ''}
      <div class="carte"><h2>Historique des soins</h2>${soins.length ? `<ul class="liste">${soins.map(s => ligneSoin(s, a.id, false)).join('')}</ul>` : '<p class="vide sans-image">Aucun soin enregistré.</p>'}</div>
      ${mention()}`;
  });

  /* ======================= Ajouter / modifier un soin ======================= */
  function formSoin(s, rappelDefaut) {
    s = s || {};
    const perio = s.periodicite_jours ? String(s.periodicite_jours) : '';
    return `<form class="carte" id="f-soin" novalidate>
      <div class="az-deux"><label class="champ"><span>Type</span><select name="type" required>${options(SOINS, s.type || 'vaccin')}</select></label>
        <label class="champ"><span>Date du soin</span><input name="date_le" type="date" required value="${esc(s.date_le || jour())}"></label></div>
      <label class="champ"><span>Vaccin, produit ou visite (tel que prescrit)</span><input name="produit" required maxlength="120" value="${esc(s.produit)}" placeholder="Rage, CHPPiL, vermifuge…" autocomplete="off"></label>
      <span class="doux">À refaire tous les…</span>
      <div class="az-raccourcis" id="periodes">${PERIODES.map(([v, l]) => `<button type="button" data-v="${esc(v)}" aria-pressed="${v === perio}">${esc(l)}</button>`).join('')}</div>
      <div class="az-deux"><label class="champ"><span>Périodicité (jours)</span><input name="periodicite_jours" type="number" min="1" max="3650" inputmode="numeric" value="${esc(perio)}"></label>
        <label class="champ"><span>Prochain soin le</span><input name="prochain_le" type="date" value="${esc(s.prochain_le || '')}"></label></div>
      <label class="champ"><span>Me prévenir (jours avant)</span><input name="rappel_jours" type="number" min="0" max="30" inputmode="numeric" value="${esc(s.rappel_jours != null ? s.rappel_jours : rappelDefaut)}"></label>
      <label class="champ"><span>Note (facultatif)</span><textarea name="note" maxlength="500" rows="2" placeholder="Lot, clinique, posologie notée par le vétérinaire…">${esc(s.note)}</textarea></label>
      ${mention()}
      <button class="btn" type="submit">${s.id ? 'Enregistrer' : 'Ajouter le soin'}</button></form>`;
  }
  /** Raccourcis de périodicité et calcul du prochain soin pendant la saisie (modifiable à la main). */
  function brancherSoin(form) {
    let prochainManuel = !!form.prochain_le.value && !!form.periodicite_jours.value === false;
    const calculer = () => {
      const n = Number(form.periodicite_jours.value);
      if (!prochainManuel && form.date_le.value && n > 0) form.prochain_le.value = plusJours(form.date_le.value, n);
      $('#periodes').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.v === form.periodicite_jours.value)));
    };
    $('#periodes').addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      form.periodicite_jours.value = b.dataset.v; prochainManuel = false;
      if (!b.dataset.v) form.prochain_le.value = '';
      calculer();
    });
    form.periodicite_jours.addEventListener('input', () => { prochainManuel = false; calculer(); });
    form.date_le.addEventListener('change', calculer);
    form.prochain_le.addEventListener('input', () => { prochainManuel = true; });
  }

  async function ecranSoin(vue, p) {
    const { animal } = await api('GET', `/api/animaux/${id(p.id)}`);
    let base = null;
    if (p.depuis) {   // « C'est fait » : le nouveau soin reprend le précédent et remplace son rappel
      const { soins } = await api('GET', `/api/soins?animal=${id(p.id)}`);
      const s = soins.find(x => x.id === p.depuis);
      if (s) base = { type: s.type, produit: s.produit, periodicite_jours: s.periodicite_jours, rappel_jours: s.rappel_jours, note: '' };
    }
    vue.innerHTML = `${retour('#/animaux/' + p.id, animal.nom)}<h1>${base ? 'Soin fait' : 'Ajouter un soin'} · ${esc(animal.nom)}</h1>${formSoin(base, 3)}`;
    const form = $('#f-soin');
    brancherSoin(form);
    if (base && base.periodicite_jours) form.prochain_le.value = plusJours(form.date_le.value, base.periodicite_jours);
    formulaire(form, async d => {
      await api('POST', '/api/soins', Object.assign(d, { animal_id: p.id }, p.depuis ? { remplace_id: p.depuis } : {}));
      toast(d.prochain_le ? 'Soin enregistré. Rappel ' + d.rappel_jours + ' j avant le ' + dateCourte(d.prochain_le) + '.' : 'Soin enregistré.');
      aller(`#/animaux/${id(p.id)}`);
    });
  }
  ecran('#/animaux/:id/soin', { titre: 'Ajouter un soin' }, ecranSoin);
  ecran('#/animaux/:id/soin/:depuis', { titre: 'Soin fait' }, ecranSoin);

  ecran('#/soins/:sid', { titre: 'Modifier le soin' }, async (vue, p) => {
    const { soin: s } = await api('GET', `/api/soins/${id(p.sid)}`);
    const animalId = s.animal_id;
    vue.innerHTML = `${retour(`#/animaux/${animalId}`, 'Fiche')}<h1>Modifier le soin</h1>${formSoin(s, 3)}
      <div class="carte"><div class="actions">${s.prochain_le && !s.fait_le ? '<button class="btn btn-secondaire" id="ignorer">Ne plus rappeler</button>' : ''}<button class="btn btn-danger" id="supprimer">Supprimer ce soin</button></div></div>`;
    const form = $('#f-soin');
    brancherSoin(form);
    formulaire(form, async d => { await api('PUT', `/api/soins/${id(p.sid)}`, d); toast('Soin enregistré.'); aller(`#/animaux/${id(animalId)}`); });
    if ($('#ignorer')) $('#ignorer').addEventListener('click', () => api('PUT', `/api/soins/${id(p.sid)}`, { fait: true }).then(() => { toast('Rappel arrêté.'); aller(`#/animaux/${id(animalId)}`); }).catch(e => toast(e.message, true)));
    $('#supprimer').addEventListener('click', () => { if (!confirm('Supprimer ce soin de l’historique ?')) return;
      api('DELETE', `/api/soins/${id(p.sid)}`).then(() => { toast('Soin supprimé.'); aller(`#/animaux/${id(animalId)}`); }).catch(e => toast(e.message, true)); });
  });

  /* ======================= Poids ======================= */
  /** Courbe de poids en SVG (classes d'app.css : couleurs de l'univers). */
  function courbe(pesees) {
    if (pesees.length < 2) return '';
    const L = 360, H = 190, g = 34, d = 8, h = 10, b = 24;
    const xs = pesees.map(p => Date.parse(p.date_le + 'T00:00:00Z')), ys = pesees.map(p => p.poids_g);
    let x0 = Math.min(...xs), x1 = Math.max(...xs); if (x1 === x0) x1 = x0 + 864e5;
    let y0 = Math.min(...ys), y1 = Math.max(...ys); const marge = Math.max((y1 - y0) * 0.15, y1 * 0.03, 50); y0 = Math.max(0, y0 - marge); y1 += marge;
    const X = t => g + (t - x0) / (x1 - x0) * (L - g - d), Y = v => h + (1 - (v - y0) / (y1 - y0)) * (H - h - b);
    const pts = pesees.map((p, i) => [X(xs[i]), Y(ys[i])]);
    const ligne = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
    const graduations = [0, 1, 2, 3].map(k => y0 + (y1 - y0) * k / 3);
    const dates = [0, 0.5, 1].map(k => x0 + (x1 - x0) * k);
    const fmtD = t => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    return `<svg class="az-courbe" viewBox="0 0 ${L} ${H}" role="img" aria-label="Courbe de poids">
      ${graduations.map(v => `<line class="az-grille-l" x1="${g}" x2="${L - d}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="az-axe" x="${g - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${esc((v / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 }))}</text>`).join('')}
      ${dates.map((t, i) => `<text class="az-axe" x="${X(t).toFixed(1)}" y="${H - 6}" text-anchor="${i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}">${esc(fmtD(t))}</text>`).join('')}
      <path class="az-aire" d="${ligne} L${pts[pts.length - 1][0].toFixed(1)} ${H - b} L${pts[0][0].toFixed(1)} ${H - b} Z"/>
      <path class="az-ligne" d="${ligne}"/>
      ${pts.map(([x, y], i) => `<circle class="${i === pts.length - 1 ? 'az-point az-dernier' : 'az-point'}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${pts.length > 40 ? 2 : 3.5}"><title>${esc(dateCourte(pesees[i].date_le) + ' : ' + kg(pesees[i].poids_g))}</title></circle>`).join('')}
    </svg>`;
  }

  ecran('#/animaux/:id/poids', { titre: 'Poids' }, async (vue, p) => {
    const { animal, pesees, historique_mois: mois, masquees } = await api('GET', `/api/pesees?animal=${id(p.id)}`);
    const dernier = pesees[pesees.length - 1], avant = pesees[pesees.length - 2];
    const ecart = dernier && avant ? dernier.poids_g - avant.poids_g : 0;
    const desc = pesees.slice().reverse();
    vue.innerHTML = `${retour('#/animaux/' + p.id, animal.nom)}<h1>Poids · ${esc(animal.nom)}</h1>
      <div class="carte">${dernier ? `<p class="az-poids">${esc(kg(dernier.poids_g))}</p><p class="doux">le ${esc(dateCourte(dernier.date_le))}${ecart ? ` · <span class="${ecart > 0 ? 'az-ecart-plus' : 'az-ecart-moins'}">${esc((ecart > 0 ? '+' : '−') + kg(Math.abs(ecart)))}</span> depuis le ${esc(dateCourte(avant.date_le))}` : ''}</p>` : '<p class="doux">Aucune pesée pour l’instant.</p>'}
        ${courbe(pesees)}
        ${mois ? `<p class="az-limite"><span>Courbe des ${esc(mois)} derniers mois${masquees ? ` (${esc(masquees)} pesée${masquees > 1 ? 's' : ''} plus ancienne${masquees > 1 ? 's' : ''} masquée${masquees > 1 ? 's' : ''})` : ''}.</span><a href="#/abonnement">Historique complet avec Premium</a></p>` : ''}</div>
      <form class="carte" id="f-poids" novalidate><h2>Nouvelle pesée</h2>
        <div class="az-deux"><label class="champ"><span>Poids (kg)</span><input name="poids_kg" required inputmode="decimal" placeholder="4,2" autocomplete="off"></label>
          <label class="champ"><span>Date</span><input name="date_le" type="date" required max="${esc(jour())}" value="${esc(jour())}"></label></div>
        <button class="btn" type="submit">Enregistrer</button></form>
      ${desc.length ? `<div class="carte"><h2>Pesées</h2><ul class="liste">${desc.map((x, i) => { const prec = desc[i + 1]; const e = prec ? x.poids_g - prec.poids_g : 0;
        return `<li class="ligne"><span class="pousse"><strong>${esc(kg(x.poids_g))}</strong>${e ? ` <span class="doux">${esc((e > 0 ? '+' : '−') + kg(Math.abs(e)))}</span>` : ''}<br><span class="doux">${esc(dateCourte(x.date_le))}</span></span>
          <button class="btn btn-discret" data-suppr="${esc(x.id)}" aria-label="Supprimer la pesée du ${esc(dateCourte(x.date_le))}">Supprimer</button></li>`; }).join('')}</ul></div>` : ''}
      <p class="doux">Un écart de poids inhabituel ? Parlez-en à votre vétérinaire.</p>`;
    formulaire($('#f-poids'), async d => { await api('POST', '/api/pesees', Object.assign(d, { animal_id: p.id })); toast('Pesée enregistrée.'); aller(location.hash); });
    vue.querySelectorAll('[data-suppr]').forEach(b => b.addEventListener('click', () => { if (!confirm('Supprimer cette pesée ?')) return;
      api('DELETE', `/api/pesees/${id(b.dataset.suppr)}`).then(() => { toast('Pesée supprimée.'); aller(location.hash); }).catch(e => toast(e.message, true)); }));
  });

  /* ======================= Documents ======================= */
  const lireFichier = f => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).replace(/^data:[^,]*,/, '')); r.onerror = () => ko(new Error('Fichier illisible.')); r.readAsDataURL(f); });

  ecran('#/animaux/:id/documents', { titre: 'Documents' }, async (vue, p) => {
    const { animal, documents, total, limite, taille_max_mo: mo } = await api('GET', `/api/animaux/${id(p.id)}/documents`);
    const plein = limite !== null && total >= limite;
    vue.innerHTML = `${retour('#/animaux/' + p.id, animal.nom)}<h1>Documents · ${esc(animal.nom)}</h1>
      ${limite !== null ? `<p class="az-limite"><span>${esc(total)} / ${esc(limite)} documents avec l’offre Gratuit (tous animaux)</span>${plein ? '<a href="#/abonnement">Passer à Premium</a>' : ''}</p>` : ''}
      <form class="carte" id="f-doc" novalidate><h2>Ajouter un document</h2>
        <label class="champ"><span>Fichier (photo ou PDF, ${esc(mo)} Mo au plus)</span><input name="fichier" type="file" required accept="application/pdf,image/jpeg,image/png,image/webp"></label>
        <div class="az-deux"><label class="champ"><span>Type</span><select name="type">${options(DOCS, 'ordonnance')}</select></label>
          <label class="champ"><span>Date</span><input name="date_le" type="date" value="${esc(jour())}"></label></div>
        <label class="champ"><span>Titre</span><input name="titre" maxlength="120" placeholder="Ordonnance otite, facture vaccin…"></label>
        <label class="az-case"><input type="checkbox" name="partage" value="1"><span>Visible sur la fiche partagée au gardien</span></label>
        <button class="btn" type="submit">Envoyer</button></form>
      <div class="carte"><h2>Tous les documents</h2>${documents.length ? `<ul class="liste">${documents.map(d => `<li class="az-soin"><span class="az-doc-ico" aria-hidden="true">${esc(docL(d.type)[1])}</span>
        <span class="pousse"><a class="az-titre-doc" href="/api/documents/${esc(d.id)}" target="_blank" rel="noopener">${esc(d.titre)}</a><br>
          <span class="doux">${esc(docL(d.type)[0])} · ${esc(dateCourte(d.date_le))} · ${esc(fr.taille(d.taille))}</span>
          <label class="az-case"><input type="checkbox" data-partage="${esc(d.id)}"${d.partage ? ' checked' : ''}><span class="doux">Visible par le gardien</span></label>
          <span class="actions"><a class="btn btn-secondaire" href="/api/documents/${esc(d.id)}" target="_blank" rel="noopener">Ouvrir</a><a class="btn btn-discret" href="/api/documents/${esc(d.id)}?telecharger=1">Télécharger</a><button class="btn btn-discret" data-suppr="${esc(d.id)}">Supprimer</button></span></span></li>`).join('')}</ul>`
        : '<p class="vide sans-image">Gardez ici les ordonnances, factures et résultats d’analyses : tout est au même endroit chez le vétérinaire.</p>'}</div>`;
    const form = $('#f-doc');
    formulaire(form, async d => {
      const f = form.fichier.files[0];
      if (!f) throw new Error('Choisissez un fichier.');
      if (f.size > mo * 1048576) throw new Error(`Fichier trop lourd : ${mo} Mo au plus.`);
      if (plein) { window.appli.inviter('premium', `Limite atteinte : ${limite} documents avec l’offre Gratuit.`); return; }
      await api('POST', `/api/animaux/${id(p.id)}/documents`, { type: d.type, date_le: d.date_le, titre: d.titre || f.name.replace(/\.[a-z0-9]+$/i, ''),
        nom_fichier: f.name, mime: f.type, contenu: await lireFichier(f), partage: !!d.partage });
      toast('Document ajouté.'); aller(location.hash);
    });
    vue.querySelectorAll('[data-partage]').forEach(c => c.addEventListener('change', () => api('PATCH', `/api/documents/${id(c.dataset.partage)}`, { partage: c.checked })
      .then(() => toast(c.checked ? 'Visible sur la fiche partagée.' : 'Retiré de la fiche partagée.')).catch(e => { c.checked = !c.checked; toast(e.message, true); })));
    vue.querySelectorAll('[data-suppr]').forEach(b => b.addEventListener('click', () => { if (!confirm('Supprimer ce document ?')) return;
      api('DELETE', `/api/documents/${id(b.dataset.suppr)}`).then(() => { toast('Document supprimé.'); aller(location.hash); }).catch(e => toast(e.message, true)); }));
  });

  /* ======================= Partage (Premium) ======================= */
  ecran('#/animaux/:id/partage', { titre: 'Partage' }, async (vue, p) => {
    const r = await api('GET', `/api/animaux/${id(p.id)}/partage`);
    const premium = window.appli.aPalier('premium');
    const actifs = r.partages.filter(x => x.actif), anciens = r.partages.filter(x => !x.actif);
    const ligne = x => `<li><div class="ligne"><span class="pousse"><strong>${esc(x.destinataire || 'Lien sans nom')}</strong><br>
        <span class="doux">${x.actif ? `jusqu’au ${esc(fr.date(x.expire_le))}` : x.revoque_le ? `coupé le ${esc(fr.date(x.revoque_le))}` : `expiré le ${esc(fr.date(x.expire_le))}`} · ${esc(x.vues)} ouverture${x.vues > 1 ? 's' : ''}${x.vu_le ? `, la dernière ${esc(fr.relatif(x.vu_le))}` : ''}</span></span>
        ${x.actif ? `<button class="btn btn-discret" data-couper="${esc(x.id)}">Couper</button>` : ''}</div>
        ${x.actif ? `<div class="az-lien"><input readonly value="${esc(x.lien)}" aria-label="Lien de partage"><button class="btn btn-secondaire" data-copier="${esc(x.lien)}">Copier</button>${navigator.share ? `<button class="btn btn-secondaire" data-envoyer="${esc(x.lien)}">Envoyer</button>` : ''}</div>` : ''}</li>`;
    vue.innerHTML = `${retour('#/animaux/' + p.id, r.animal.nom)}<h1>Partager la fiche de ${esc(r.animal.nom)}</h1>
      <div class="carte carte-teinte"><p>Le gardien (pension, pet-sitter, voisin) ouvre un lien, <strong>sans compte</strong>, et voit : l’identité de ${esc(r.animal.nom)}, ses habitudes et consignes, son vétérinaire, ses soins à venir, son poids et les documents que vous avez cochés (${esc(r.documents_partages)} sur ${esc(r.documents)} — <a href="#/animaux/${esc(p.id)}/documents">choisir</a>).</p>
        <p class="doux">Le lien s’arrête tout seul à la date choisie (${esc(r.jours_max)} jours au plus), et vous pouvez le couper à tout moment.</p></div>
      ${premium ? `<form class="carte" id="f-partage" novalidate><h2>Nouveau lien</h2>
        <label class="champ"><span>Pour qui ? (facultatif)</span><input name="destinataire" maxlength="80" placeholder="Pension Les Pins, Julie (pet-sitter)…"></label>
        <label class="champ"><span>Valable jusqu’au</span><input name="expire_le" type="date" required min="${esc(jour())}" max="${esc(plusJours(jour(), r.jours_max))}" value="${esc(plusJours(jour(), Math.min(r.jours_defaut, r.jours_max)))}"></label>
        <button class="btn" type="submit">Créer le lien</button></form>`
        : `<div class="carte centre"><span class="pastille pastille-offre">Premium</span><h2>La fiche à partager fait partie de l’offre Premium.</h2><div class="actions"><button class="btn" id="voir-offre">Voir l’offre Premium</button></div></div>`}
      ${actifs.length ? `<div class="carte"><h2>Liens actifs</h2><ul class="liste">${actifs.map(ligne).join('')}</ul></div>` : ''}
      ${anciens.length ? `<div class="carte"><h2>Anciens liens</h2><ul class="liste">${anciens.map(ligne).join('')}</ul></div>` : ''}`;
    if ($('#voir-offre')) $('#voir-offre').addEventListener('click', () => window.appli.exiger('premium'));
    if ($('#f-partage')) formulaire($('#f-partage'), async d => {
      const { partage } = await api('POST', `/api/animaux/${id(p.id)}/partage`, d);
      try { await navigator.clipboard.writeText(partage.lien); toast('Lien créé et copié : collez-le dans un SMS ou un e-mail.'); } catch (_) { toast('Lien créé.'); }
      aller(location.hash);
    });
    vue.querySelectorAll('[data-copier]').forEach(b => b.addEventListener('click', () => navigator.clipboard.writeText(b.dataset.copier).then(() => toast('Lien copié.'), () => { b.previousElementSibling.select(); toast('Sélectionnez le lien pour le copier.'); })));
    vue.querySelectorAll('[data-envoyer]').forEach(b => b.addEventListener('click', () => navigator.share({ title: `Fiche de ${r.animal.nom}`, text: `La fiche de ${r.animal.nom} sur Animauz :`, url: b.dataset.envoyer }).catch(() => {})));
    vue.querySelectorAll('[data-couper]').forEach(b => b.addEventListener('click', () => { if (!confirm('Couper ce lien ? Le gardien ne pourra plus ouvrir la fiche.')) return;
      api('DELETE', `/api/partages/${id(b.dataset.couper)}`).then(() => { toast('Lien coupé.'); aller(location.hash); }).catch(e => toast(e.message, true)); }));
  });

  /* ======================= À venir : rappels et notifications ======================= */
  const b64 = s => { const t = (s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/'); return Uint8Array.from(atob(t), c => c.charCodeAt(0)); };
  const appareil = () => { const u = navigator.userAgent; const nav = /Edg\//.test(u) ? 'Edge' : /Firefox\//.test(u) ? 'Firefox' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : 'Navigateur';
    const os = /Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone' : /Mac OS/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows' : 'Linux'; return `${nav} · ${os}`; };
  async function abonnementPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? reg.pushManager.getSubscription() : null;
  }

  ecran('#/rappels', { titre: 'À venir', onglet: 'À venir' }, async vue => {
    const [{ soins }, pr] = await Promise.all([api('GET', '/api/rappels'), api('GET', '/api/preferences')]);
    const groupes = [['En retard', s => s.dans_jours < 0], ['Cette semaine', s => s.dans_jours >= 0 && s.dans_jours <= 7], ['Ce mois-ci', s => s.dans_jours > 7 && s.dans_jours <= 31], ['Plus tard', s => s.dans_jours > 31]];
    const carte = s => `<li class="az-soin"><span class="az-ico" aria-hidden="true">${esc(espece(s.espece)[1])}</span><span class="pousse">
      <strong>${esc(s.animal_nom)}</strong> · ${esc(soinL(s.type)[0])} « ${esc(s.produit)} »<br><span class="doux">le ${esc(dateCourte(s.prochain_le))}</span> ${pastilleEcheance(s.prochain_le)}
      <span class="actions"><a class="btn" href="#/animaux/${esc(s.animal_id)}/soin/${esc(s.id)}">C’est fait</a><a class="btn btn-discret" href="#/animaux/${esc(s.animal_id)}">Fiche</a></span></span></li>`;
    const pushOk = pr.push.disponible && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const abo = pushOk ? await abonnementPush().catch(() => null) : null;
    vue.innerHTML = `<h1>À venir</h1>
      ${soins.length ? groupes.map(([titre, f]) => { const l = soins.filter(f); return l.length ? `<h2 class="az-groupe">${esc(titre)}</h2><div class="carte"><ul class="liste">${l.map(carte).join('')}</ul></div>` : ''; }).join('')
        : `<div class="carte"><p class="vide">Rien de prévu. Ajoutez un soin avec sa périodicité sur la fiche d’un animal : il apparaîtra ici.</p><div class="actions"><a class="btn" href="#/animaux">Mes animaux</a></div></div>`}
      <div class="carte"><h2>Mes rappels</h2>
        <label class="az-case"><input type="checkbox" id="p-email"${pr.preferences.rappels_email ? ' checked' : ''}><span>Par e-mail${pr.email ? ` (${esc(pr.email)})` : ''}, quelques jours avant chaque soin</span></label>
        ${pushOk ? `<label class="az-case"><input type="checkbox" id="p-push"${pr.preferences.rappels_push ? ' checked' : ''}><span>En notification sur mes appareils</span></label>
          <div class="actions">${abo ? '<button class="btn btn-secondaire" id="push-essai">Envoyer une notification d’essai</button><button class="btn btn-discret" id="push-off">Désactiver sur cet appareil</button>'
            : '<button class="btn" id="push-on">Activer les notifications sur cet appareil</button>'}</div>
          ${pr.appareils.length ? `<p class="doux">Appareils : ${pr.appareils.map(a => esc(a.libelle || 'appareil')).join(', ')}</p>` : ''}`
          : '<p class="doux">Les notifications s’activent depuis l’app installée sur votre téléphone (ou un navigateur récent).</p>'}
      </div>${mention()}`;
    const pref = (cle, el) => el.addEventListener('change', () => api('PUT', '/api/preferences', { [cle]: el.checked }).then(() => toast('Préférence enregistrée.')).catch(e => { el.checked = !el.checked; toast(e.message, true); }));
    pref('rappels_email', $('#p-email'));
    if ($('#p-push')) pref('rappels_push', $('#p-push'));
    if ($('#push-on')) $('#push-on').addEventListener('click', async () => {
      try {
        if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications refusées : autorisez-les dans les réglages du navigateur.');
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(pr.push.cle) });
        const j = sub.toJSON();
        await api('POST', '/api/push', { endpoint: j.endpoint, keys: j.keys, libelle: appareil() });
        toast('Notifications activées sur cet appareil.'); aller(location.hash);
      } catch (e) { toast(e.message, true); }
    });
    if ($('#push-off')) $('#push-off').addEventListener('click', async () => {
      try { const s = await abonnementPush(); if (s) { await api('DELETE', '/api/push', { endpoint: s.endpoint }); await s.unsubscribe(); } toast('Notifications désactivées sur cet appareil.'); aller(location.hash); }
      catch (e) { toast(e.message, true); }
    });
    if ($('#push-essai')) $('#push-essai').addEventListener('click', () => api('POST', '/api/push/essai', {}).then(() => toast('Notification envoyée.')).catch(e => toast(e.message, true)));
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte' }, null);   // onglet vers l'écran du socle
})();
