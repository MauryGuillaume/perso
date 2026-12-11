/* app-ecrans.js — écrans d'Assiett' (kit « App complète », KIT.md § 8 ; ambiance Famille et souvenirs, UNIVERS.md).
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; montants et dates par fr.* (affichage.js) ;
   formulaires par appli.formulaire ; aucun style ni script en ligne (CSP). */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

  /* ------------------------------------------------------------------ outils */
  const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
  const RAYONS = { 'fruits-legumes': 'Fruits et légumes', 'boucherie-poisson': 'Boucherie et poissonnerie', cremerie: 'Crèmerie et œufs', boulangerie: 'Boulangerie',
    'epicerie-salee': 'Épicerie salée', 'epicerie-sucree': 'Épicerie sucrée', surgeles: 'Surgelés', boissons: 'Boissons', 'hygiene-maison': 'Maison', autre: 'Autres' };
  const UNITES = { g: 'g', kg: 'kg', ml: 'ml', cl: 'cl', l: 'l', piece: '', cac: 'c. à café', cas: 'c. à soupe', pincee: 'pincée', botte: 'botte', sachet: 'sachet', boite: 'boîte', tranche: 'tranche', gousse: 'gousse' };
  const PLURIELS = { pincee: 'pincées', botte: 'bottes', sachet: 'sachets', boite: 'boîtes', tranche: 'tranches', gousse: 'gousses' };
  const nombre = q => { const n = Math.round(Number(q) * 100) / 100; const t = fr.nombre(n, Number.isInteger(n) ? 0 : 2); return t.includes(',') ? t.replace(/0+$/, '').replace(/,$/, '') : t; };
  const quantiteTexte = (q, u) => {
    if (q == null || q === '') return '';
    const n = nombre(q);
    const unite = u && u !== 'piece' ? (Number(q) >= 2 && PLURIELS[u] ? PLURIELS[u] : UNITES[u]) : '';
    return unite ? `${n} ${unite}` : n;
  };
  const ligneIngredient = i => [quantiteTexte(i.quantite, i.unite), i.quantite != null && i.unite && i.unite !== 'piece' && !['g', 'kg', 'ml', 'cl', 'l'].includes(i.unite) ? 'de ' + i.nom : i.nom].filter(Boolean).join(' ');
  const duree = m => !m ? '' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''}`;
  const photo = r => `/api/recettes/${encodeURIComponent(r.recette_id || r.id)}/photo?v=${encodeURIComponent(r.version || '')}`;
  const isoJour = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const lundi = d => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const decaler = (iso, jours) => { const [a, m, j] = iso.split('-').map(Number); const d = new Date(a, m - 1, j + jours); return isoJour(d); };
  const initiales = n => { const m = String(n || '?').trim().split(/[\s._-]+/).filter(Boolean); return ((m[0] || '?')[0] + (m.length > 1 ? m[m.length - 1][0] : (m[0] || '')[1] || '')).toUpperCase(); };
  const prenom = x => String(x.nom || x.pseudo || '').trim().split(/\s+/)[0] || 'Membre';

  /* Feuille du bas (même aspect que l'invitation du socle) */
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

  /* Photo réduite dans le navigateur (1 200 px, JPEG) puis envoyée */
  function reduirePhoto(fichier) {
    return new Promise((resolve, reject) => {
      if (!/^image\//.test(fichier.type)) return reject(new Error('Choisis une image.'));
      const url = URL.createObjectURL(fichier);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1200 / Math.max(img.width, img.height));
        const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Image illisible.')); };
      img.src = url;
    });
  }

  /* Invitation reçue avant connexion : on la garde jusqu'après la connexion */
  const m0 = /^#\/rejoindre\/([A-Za-z0-9]{6})$/.exec(location.hash);
  if (m0) sessionStorage.setItem('assiett-code', m0[1].toUpperCase());

  /* ================================================================== Semaine (accueil) */
  async function ecranSemaine(vue, params) {
    const code = sessionStorage.getItem('assiett-code');
    if (code) { sessionStorage.removeItem('assiett-code'); return aller('#/rejoindre/' + code); }
    const debut = params && params.date ? params.date : isoJour(lundi(new Date()));
    const [p, f, rs] = await Promise.all([api('GET', '/api/planning/' + debut), api('GET', '/api/foyer'), api('GET', '/api/recettes')]);
    let repas = p.repas.map(x => Object.assign({}, x));
    const recettes = rs.recettes;
    const parId = Object.fromEntries(recettes.map(r => [r.id, r]));
    const aujourdhui = p.aujourdhui;
    const demain = decaler(aujourdhui, 1);
    let choisie = null;   // recette choisie pour « toucher puis poser »

    const vedettes = [...repas.filter(x => x.date_le === aujourdhui && x.moment === 'soir'), ...repas.filter(x => x.date_le === demain)].slice(0, 3);
    const ceSoir = repas.filter(x => x.date_le === aujourdhui && x.moment === 'soir');
    vue.innerHTML = `<h1>Qu’est-ce qu’on mange ce soir&nbsp;?</h1>
      <p class="sous-titre">${esc(f.foyer.nom)}</p>
      <nav class="cercles" aria-label="Membres du foyer">${f.membres.map(m => `<a href="#/foyer"><i aria-hidden="true">${esc(initiales(m.nom || m.pseudo))}</i>${esc(prenom(m))}</a>`).join('')}
        <a href="#/foyer" class="ajout"><i aria-hidden="true">+</i>Inviter</a></nav>
      ${p.avance === 0 ? (ceSoir.length ? `<section class="carte carte-teinte" aria-label="Ce soir et demain">
          <p class="ce-soir"><span class="doux">Ce soir :</span> <strong>${ceSoir.map(x => esc(x.titre)).join(' · ')}</strong></p>
          ${vedettes.some(x => x.a_photo) ? `<div class="photos">${vedettes.filter(x => x.a_photo).map(x => `<a href="#/recettes/${esc(x.recette_id)}"><img src="${esc(photo(x))}" alt="${esc(x.titre)}" loading="lazy"></a>`).join('')}</div>` : ''}</section>`
        : `<section class="carte carte-teinte"><p class="sous-titre">Ce soir</p><h2>Rien de prévu pour l’instant</h2>
          <p>Glisse une recette sur « Soir », ou demande une idée avec ce qu’il reste dans le frigo.</p>
          <div class="actions"><a class="btn btn-secondaire" href="#/frigo">Une idée avec le frigo</a></div></section>`) : ''}
      <div class="segments" role="group" aria-label="Semaine">
        <a href="#/semaine/${esc(decaler(p.semaine, -7))}">‹ Précédente</a>
        <a href="#/semaine" ${p.avance === 0 ? 'aria-current="true"' : ''}>${p.avance === 0 ? 'Cette semaine' : 'Du ' + esc(fr.date(p.semaine, 'abrege'))}</a>
        <a href="#/semaine/${esc(decaler(p.semaine, 7))}">Suivante ›</a></div>
      <div id="grille" class="grille-semaine"></div>
      <section class="carte tiroir" aria-labelledby="tiroir-titre">
        <h2 id="tiroir-titre" class="tiroir-titre">Recettes <span class="doux">· glisse par ⠿ ou touche</span></h2>
        ${recettes.length ? `${recettes.length > 12 ? '<label class="champ"><span>Chercher une recette</span><input id="tiroir-q" type="search" autocomplete="off"></label>' : ''}
        <div class="bandeau-recettes" id="tiroir"></div>` : `<p class="vide sans-image">Aucune recette pour l’instant.</p><div class="actions"><a class="btn" href="#/recettes/nouvelle">Ajouter une recette</a><a class="btn btn-secondaire" href="#/importer">Importer d’un site</a></div>`}
      </section>
      <div class="chiffres" id="chiffres"></div>
      <div class="actions actions-pleines"><button class="btn btn-large" id="liste">Faire la liste de courses</button></div>`;

    const tiroir = $('#tiroir');
    const dessinerTiroir = () => {
      if (!tiroir) return;
      const q = ($('#tiroir-q') ? $('#tiroir-q').value : '').toLowerCase();
      tiroir.innerHTML = recettes.filter(r => !q || r.titre.toLowerCase().includes(q)).slice(0, 40).map(r => `<button type="button" class="pastille puce-recette" data-recette="${esc(r.id)}"
        aria-pressed="${choisie === r.id}"><span class="poignee" data-glisser="${esc(r.id)}" aria-hidden="true">⠿</span>${r.favori ? '★ ' : ''}${esc(r.titre)}</button>`).join('') || '<p class="doux">Aucune recette trouvée.</p>';
    };
    const dessinerGrille = () => {
      $('#grille').innerHTML = Array.from({ length: 7 }, (_, i) => {
        const jour = decaler(p.semaine, i);
        return `<section class="carte jour${jour === aujourdhui ? ' jour-auj' : ''}" aria-label="${esc(JOURS[i])}">
          <h3>${esc(JOURS[i])} <span class="doux">${esc(fr.date(jour, 'abrege'))}</span></h3>
          ${['midi', 'soir'].map(moment => {
            const plats = repas.map((x, n) => [x, n]).filter(([x]) => x.date_le === jour && x.moment === moment);
            return `<div class="creneau" data-creneau="${esc(jour)}|${esc(moment)}" aria-label="${esc(JOURS[i])} ${esc(moment)}">
              <span class="creneau-nom">${moment === 'midi' ? 'Midi' : 'Soir'}</span>
              <ul class="plats">${plats.map(([x, n]) => `<li class="plat" data-plat="${esc(n)}">
                <span class="poignee" data-glisser-plat="${esc(n)}" aria-hidden="true">⠿</span>
                <a href="#/recettes/${esc(x.recette_id)}" class="pousse">${esc(x.titre)}</a>
                <span class="portions"><button type="button" class="btn btn-discret" data-moins="${esc(n)}" aria-label="Une portion de moins">−</button>
                  <span>${esc(x.portions)} <span class="doux">pers.</span></span>
                  <button type="button" class="btn btn-discret" data-plus="${esc(n)}" aria-label="Une portion de plus">+</button></span>
                <button type="button" class="btn btn-discret" data-retirer="${esc(n)}" aria-label="Retirer ${esc(x.titre)}">×</button></li>`).join('')}</ul>
              <button type="button" class="btn btn-discret poser" data-poser="${esc(jour)}|${esc(moment)}">${choisie ? 'Poser ici' : '+ Ajouter'}</button></div>`;
          }).join('')}</section>`;
      }).join('');
      const cout = repas.reduce((s, x) => s + (Number(x.cout) || 0), 0);
      const sansCout = repas.filter(x => x.cout == null).length;
      $('#chiffres').innerHTML = `<div class="carte"><span class="doux">Repas prévus</span><span class="chiffre">${esc(repas.length)}</span></div>
        <div class="carte"><span class="doux">Coût estimé${sansCout ? ' (partiel)' : ''}</span><span class="chiffre">${esc(fr.prix(cout))}</span>
        ${p.budget_semaine != null ? `<span class="${cout > Number(p.budget_semaine) ? 'pastille pastille-danger' : 'pastille pastille-succes'}">budget ${esc(fr.prix(p.budget_semaine))}</span>` : '<a href="#/foyer" class="doux">Fixer un budget</a>'}</div>`;
    };
    let attente;
    const enregistrer = () => {
      dessinerGrille();
      clearTimeout(attente);
      attente = setTimeout(async () => {
        try { await api('PUT', '/api/planning/' + p.semaine, { repas: repas.map(x => ({ date_le: x.date_le, moment: x.moment, recette_id: x.recette_id, portions: x.portions })) }); }
        catch (e) { toast(e.message, true); }
      }, 350);
    };
    const poser = (rid, creneau) => {
      const r = parId[rid]; if (!r) return;
      const [date_le, moment] = creneau.split('|');
      repas.push({ date_le, moment, recette_id: r.id, titre: r.titre, portions: r.portions, a_photo: r.a_photo, version: r.version,
        cout: r.cout_estime == null ? null : Number(r.cout_estime) });
      toast(r.titre + ` : ${moment === 'midi' ? 'midi' : 'soir'}, ${fr.date(date_le, 'abrege')}.`);
      enregistrer();
    };
    const deplacer = (n, creneau) => { const [date_le, moment] = creneau.split('|'); const x = repas.splice(n, 1)[0]; Object.assign(x, { date_le, moment }); repas.push(x); enregistrer(); };

    if (tiroir) {
      if ($('#tiroir-q')) $('#tiroir-q').addEventListener('input', dessinerTiroir);
      tiroir.addEventListener('click', e => {
        const b = e.target.closest('[data-recette]'); if (!b || glisse.fini) return;
        choisie = choisie === b.dataset.recette ? null : b.dataset.recette;
        dessinerTiroir(); dessinerGrille();
        if (choisie) toast('Touche maintenant le repas où la poser.');
      });
    }
    $('#grille').addEventListener('click', e => {
      const t = e.target;
      if (t.closest('[data-poser]')) {
        const creneau = t.closest('[data-poser]').dataset.poser;
        if (choisie) { poser(choisie, creneau); choisie = null; dessinerTiroir(); dessinerGrille(); }
        else choisirRecette(recettes, rid => poser(rid, creneau));
      } else if (t.closest('[data-retirer]')) { repas.splice(Number(t.closest('[data-retirer]').dataset.retirer), 1); enregistrer(); }
      else if (t.closest('[data-plus]')) { const x = repas[Number(t.closest('[data-plus]').dataset.plus)]; if (x.portions < 50) { x.portions++; ajusterCout(x, 1); enregistrer(); } }
      else if (t.closest('[data-moins]')) { const x = repas[Number(t.closest('[data-moins]').dataset.moins)]; if (x.portions > 1) { x.portions--; ajusterCout(x, -1); enregistrer(); } }
    });
    const ajusterCout = (x, d) => { const r = parId[x.recette_id]; if (r && r.cout_estime != null) x.cout = Number(r.cout_estime) * x.portions / r.portions; else if (x.cout != null) x.cout = x.cout * x.portions / (x.portions - d); };

    /* Glisser-déposer au pointeur (souris, stylet, doigt sur la poignée) */
    const glisse = { fini: false };
    const creneauSous = (x, y) => {
      const sous = document.elementsFromPoint(x, y).find(el => !el.closest('.toast, .fantome'));
      return sous && !sous.closest('.tiroir') ? sous.closest('[data-creneau]') : null;
    };
    vue.addEventListener('pointerdown', e => {
      const h = e.target.closest('[data-glisser], [data-glisser-plat]'); if (!h) return;
      e.preventDefault();
      const source = h.closest('.puce-recette, .plat');
      Object.assign(glisse, { rid: h.dataset.glisser, plat: h.dataset.glisserPlat, x: e.clientX, y: e.clientY, actif: false, fini: false, source });
      h.setPointerCapture(e.pointerId);
      const bouger = ev => {
        if (!glisse.actif && Math.hypot(ev.clientX - glisse.x, ev.clientY - glisse.y) < 6) return;
        if (!glisse.actif) {
          glisse.actif = true;
          glisse.fantome = source.cloneNode(true); glisse.fantome.classList.add('fantome'); glisse.fantome.setAttribute('aria-hidden', 'true');
          document.body.appendChild(glisse.fantome); document.body.classList.add('en-glisse');
        }
        glisse.fantome.style.transform = `translate(${ev.clientX + 8}px, ${ev.clientY + 8}px)`;
        $$('.creneau.cible').forEach(c => c.classList.remove('cible'));
        const c = creneauSous(ev.clientX, ev.clientY); if (c) c.classList.add('cible');
        if (ev.clientY > innerHeight - 60) scrollBy(0, 12); else if (ev.clientY < 60) scrollBy(0, -12);
      };
      const lacher = ev => {
        h.removeEventListener('pointermove', bouger); h.removeEventListener('pointerup', lacher); h.removeEventListener('pointercancel', lacher);
        if (!glisse.actif) return;
        glisse.fini = true; setTimeout(() => { glisse.fini = false; }, 50);
        glisse.fantome.remove(); document.body.classList.remove('en-glisse');
        $$('.creneau.cible').forEach(c => c.classList.remove('cible'));
        const c = ev.type === 'pointerup' && creneauSous(ev.clientX, ev.clientY);
        if (!c) return;
        if (glisse.rid) poser(glisse.rid, c.dataset.creneau); else deplacer(Number(glisse.plat), c.dataset.creneau);
      };
      h.addEventListener('pointermove', bouger); h.addEventListener('pointerup', lacher); h.addEventListener('pointercancel', lacher);
    });

    $('#liste').addEventListener('click', async e => {
      e.target.disabled = true;
      try {
        const corps = p.avance === 0 ? { depuis: aujourdhui } : {};
        const x = await api('POST', '/api/courses/generer?semaine=' + p.semaine, corps);
        toast(x.articles ? `${fr.pluriel(x.articles, 'article')} dans la liste.` : 'Aucun ingrédient à acheter pour ces repas.');
        aller('#/courses');
      } catch (err) { toast(err.message, true); e.target.disabled = false; }
    });
    dessinerTiroir(); dessinerGrille();
  }
  function choisirRecette(recettes, fn) {
    feuille('Choisir une recette', `<label class="champ"><span>Chercher</span><input id="fq" type="search" autocomplete="off"></label><ul class="liste" id="fl"></ul>`, (f, fermer) => {
      const dessiner = () => {
        const q = $('#fq', f).value.toLowerCase();
        $('#fl', f).innerHTML = recettes.filter(r => !q || r.titre.toLowerCase().includes(q)).slice(0, 30)
          .map(r => `<li><button type="button" class="ligne bouton-ligne" data-r="${esc(r.id)}"><span class="pousse">${r.favori ? '★ ' : ''}${esc(r.titre)}</span><span class="doux">${esc(duree(r.temps_min))}</span></button></li>`).join('')
          || '<li class="vide">Aucune recette. <a href="#/recettes/nouvelle">En ajouter une</a></li>';
      };
      $('#fq', f).addEventListener('input', dessiner);
      $('#fl', f).addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) { fermer(); fn(b.dataset.r); } });
      dessiner();
    });
  }
  ecran('#/semaine', { titre: 'Semaine', onglet: 'Semaine', icone: 'accueil' }, ecranSemaine);
  ecran('#/semaine/:date', { titre: 'Semaine' }, ecranSemaine);

  /* ================================================================== Recettes */
  ecran('#/recettes', { titre: 'Recettes', onglet: 'Recettes', icone: 'liste' }, async vue => {
    let favoris = sessionStorage.getItem('assiett-favoris') === '1';
    vue.innerHTML = `<h1>Recettes</h1>
      <div class="actions"><a class="btn" href="#/recettes/nouvelle">Nouvelle recette</a><a class="btn btn-secondaire" href="#/importer">Importer d’un site</a></div>
      <label class="champ"><span>Chercher</span><input id="q" type="search" placeholder="Titre ou ingrédient" autocomplete="off"></label>
      <div class="segments" role="group" aria-label="Filtre"><button type="button" data-f="0">Toutes</button><button type="button" data-f="1">Favorites ★</button></div>
      <div id="liste" class="grille-recettes"></div>`;
    const charger = async () => {
      $$('[data-f]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === (favoris ? '1' : '0'))));
      const { recettes } = await api('GET', '/api/recettes?q=' + encodeURIComponent($('#q').value) + (favoris ? '&favoris=1' : ''));
      $('#liste').innerHTML = recettes.length ? recettes.map(r => `<a class="carte carte-recette" href="#/recettes/${esc(r.id)}">
          ${r.a_photo ? `<img src="${esc(photo(r))}" alt="" loading="lazy">` : '<span class="sans-photo" aria-hidden="true"></span>'}
          <span class="carte-recette-texte"><strong>${r.favori ? '★ ' : ''}${esc(r.titre)}</strong>
          <span class="doux">${esc([duree(r.temps_min), fr.pluriel(r.portions, 'portion'), r.cout_estime != null ? fr.prix(r.cout_estime) : ''].filter(Boolean).join(' · '))}</span>
          ${r.origine === 'ia' ? '<span class="pastille pastille-3">Idée de l’IA</span>' : r.origine === 'import' ? '<span class="pastille pastille-2">Importée</span>' : ''}</span></a>`).join('')
        : `<p class="vide">${$('#q').value || favoris ? 'Aucune recette ne correspond.' : 'Ta bibliothèque est vide : ajoute une recette de famille ou importe-la d’un site.'}</p>`;
    };
    let attente;
    $('#q').addEventListener('input', () => { clearTimeout(attente); attente = setTimeout(() => charger().catch(e => toast(e.message, true)), 250); });
    vue.querySelector('.segments').addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (!b) return; favoris = b.dataset.f === '1'; sessionStorage.setItem('assiett-favoris', favoris ? '1' : '0'); charger().catch(er => toast(er.message, true)); });
    await charger();
  });

  /* Formulaire de recette (nouvelle ou modification) */
  async function ecranFormulaire(vue, params) {
    const id = params && params.id;
    const r = id ? (await api('GET', '/api/recettes/' + encodeURIComponent(id))).recette
      : { titre: '', portions: 4, temps_min: '', cout_estime: '', etapes: [], ingredients: [], source_url: '' };
    const importee = /importee=1/.test(location.hash) || sessionStorage.getItem('assiett-importee') === id;
    sessionStorage.removeItem('assiett-importee');
    vue.innerHTML = `<p><a href="${id ? '#/recettes/' + esc(id) : '#/recettes'}">← ${id ? 'Recette' : 'Recettes'}</a></p>
      <h1>${id ? 'Modifier la recette' : 'Nouvelle recette'}</h1>
      ${importee ? '<p class="carte carte-teinte">Recette importée : vérifie les ingrédients et les étapes, puis enregistre.</p>' : ''}
      <form class="carte" id="f" novalidate>
        <label class="champ"><span>Titre</span><input name="titre" required maxlength="120" value="${esc(r.titre)}"></label>
        <div class="champs-ligne">
          <label class="champ"><span>Portions</span><input name="portions" type="number" min="1" max="50" required value="${esc(r.portions)}"></label>
          <label class="champ"><span>Temps total (min)</span><input name="temps_min" type="number" min="0" max="1440" value="${esc(r.temps_min == null ? '' : r.temps_min)}"></label>
          <label class="champ"><span>Coût estimé (€)</span><input name="cout_estime" inputmode="decimal" value="${esc(r.cout_estime == null ? '' : String(r.cout_estime).replace('.', ','))}"></label>
        </div>
        <label class="champ"><span>Ingrédients, un par ligne (ex. « 200 g de farine », « 3 œufs »)</span>
          <textarea name="ingredients" rows="8">${esc(r.ingredients.map(ligneIngredient).join('\n'))}</textarea></label>
        <label class="champ"><span>Étapes, une par ligne</span><textarea name="etapes" rows="8">${esc(r.etapes.join('\n'))}</textarea></label>
        <label class="champ"><span>Photo du plat (facultatif)</span><input name="photo" type="file" accept="image/*"></label>
        ${r.a_photo ? `<p class="ligne"><img class="vignette" src="${esc(photo(r))}" alt="Photo actuelle"><label class="ligne"><input type="checkbox" name="sans_photo"> Retirer la photo</label></p>` : ''}
        <label class="champ"><span>Source (adresse web, facultatif)</span><input name="source_url" type="url" maxlength="500" value="${esc(r.source_url || '')}"></label>
        <label class="ligne"><input type="checkbox" name="favori" ${r.favori ? 'checked' : ''}> Favorite</label>
        <button class="btn btn-large" type="submit">Enregistrer</button></form>`;
    formulaire($('#f'), async (d, form) => {
      const corps = { titre: d.titre, portions: d.portions, temps_min: d.temps_min, cout_estime: d.cout_estime ? fr.lireMontant(d.cout_estime) : '',
        ingredients: d.ingredients.split(/\r?\n/).map(s => s.trim()).filter(Boolean), etapes: d.etapes.split(/\r?\n/), source_url: d.source_url, favori: !!d.favori };
      const fichier = form.photo.files[0];
      const image = fichier ? await reduirePhoto(fichier) : null;
      const x = id ? await api('PUT', '/api/recettes/' + encodeURIComponent(id), corps) : await api('POST', '/api/recettes', corps);
      if (image) await api('PUT', `/api/recettes/${encodeURIComponent(x.recette.id)}/photo`, { donnees: image });
      else if (d.sans_photo) await api('PUT', `/api/recettes/${encodeURIComponent(x.recette.id)}/photo`, { supprimer: true });
      toast('Recette enregistrée.');
      aller('#/recettes/' + x.recette.id);
    });
  }
  ecran('#/recettes/nouvelle', { titre: 'Nouvelle recette' }, ecranFormulaire);
  ecran('#/recettes/:id/modifier', { titre: 'Modifier la recette' }, ecranFormulaire);

  ecran('#/recettes/:id', { titre: 'Recette' }, async (vue, { id }) => {
    const { recette: r } = await api('GET', '/api/recettes/' + encodeURIComponent(id));
    let portions = r.portions;
    vue.innerHTML = `<p><a href="#/recettes">← Recettes</a></p>
      ${r.a_photo ? `<img class="photo-recette" src="${esc(photo(r))}" alt="${esc(r.titre)}">` : ''}
      <h1>${esc(r.titre)}</h1>
      <p class="ligne">${r.temps_min ? `<span class="pastille">⏱ ${esc(duree(r.temps_min))}</span>` : ''}
        <span class="pastille pastille-2" id="cout"></span>
        ${r.origine === 'ia' ? '<span class="pastille pastille-3">Idée de l’IA</span>' : ''}
        ${r.source_url ? `<a href="${esc(r.source_url)}" rel="noopener noreferrer" target="_blank" class="doux">Source : ${esc((() => { try { return new URL(r.source_url).hostname.replace(/^www\./, ''); } catch (e) { return 'site'; } })())}</a>` : ''}</p>
      <div class="actions"><button class="btn" id="planifier">Ajouter au planning</button>
        <button class="btn btn-secondaire" id="favori" aria-pressed="${!!r.favori}">${r.favori ? '★ Favorite' : '☆ Favorite'}</button>
        <a class="btn btn-secondaire" href="#/recettes/${esc(r.id)}/modifier">Modifier</a></div>
      <section class="carte"><div class="entete-ingredients"><h2>Ingrédients</h2>
        <span class="portions" role="group" aria-label="Portions"><button type="button" class="btn btn-secondaire" id="moins" aria-label="Une portion de moins">−</button>
        <strong id="nb" aria-live="polite"></strong><button type="button" class="btn btn-secondaire" id="plus" aria-label="Une portion de plus">+</button></span></div>
        <ul class="liste" id="ingr"></ul></section>
      <section class="carte"><h2>Étapes</h2>${r.etapes.length ? `<ol class="etapes-recette">${r.etapes.map(e => `<li>${esc(e)}</li>`).join('')}</ol>` : '<p class="doux">Aucune étape écrite.</p>'}</section>
      <div class="actions"><button class="btn btn-discret" id="retirer">Retirer cette recette</button></div>`;
    const dessiner = () => {
      const k = portions / r.portions;
      $('#nb').textContent = fr.pluriel(portions, 'portion');
      $('#ingr').innerHTML = r.ingredients.length ? r.ingredients.map(i => `<li class="ligne"><span class="pousse">${esc(i.nom)}</span>
        <strong>${esc(quantiteTexte(i.quantite == null ? null : i.quantite * k, i.unite))}</strong></li>`).join('') : '<li class="doux">Aucun ingrédient.</li>';
      const cout = $('#cout'); cout.hidden = r.cout_estime == null;
      if (r.cout_estime != null) cout.textContent = `≈ ${fr.prix(r.cout_estime * k)} · ${fr.prix(r.cout_estime / r.portions)} par personne`;
    };
    $('#moins').addEventListener('click', () => { if (portions > 1) { portions--; dessiner(); } });
    $('#plus').addEventListener('click', () => { if (portions < 50) { portions++; dessiner(); } });
    $('#favori').addEventListener('click', async e => {
      try { r.favori = !r.favori; await api('PATCH', '/api/recettes/' + encodeURIComponent(r.id), { favori: r.favori });
        e.target.textContent = r.favori ? '★ Favorite' : '☆ Favorite'; e.target.setAttribute('aria-pressed', String(r.favori)); } catch (er) { toast(er.message, true); }
    });
    $('#retirer').addEventListener('click', async e => {
      if (e.target.dataset.confirmer !== '1') { e.target.dataset.confirmer = '1'; e.target.textContent = 'Confirmer : retirer la recette et ses repas à venir'; return; }
      try { await api('DELETE', '/api/recettes/' + encodeURIComponent(r.id)); toast('Recette retirée.'); aller('#/recettes'); } catch (er) { toast(er.message, true); }
    });
    $('#planifier').addEventListener('click', () => {
      const auj = new Date();
      const options = Array.from({ length: 14 }, (_, i) => { const d = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + i); return isoJour(d); });
      feuille('Ajouter au planning', `<form id="fp" novalidate>
        <label class="champ"><span>Jour</span><select name="date_le">${options.map((d, i) => `<option value="${esc(d)}">${i === 0 ? 'Aujourd’hui' : i === 1 ? 'Demain' : esc(fr.date(d, 'jour').replace(/ \d{4}$/, ''))}</option>`).join('')}</select></label>
        <div class="segments" role="group" aria-label="Repas"><button type="button" data-m="midi">Midi</button><button type="button" data-m="soir" aria-pressed="true">Soir</button></div>
        <p class="doux">Pour ${esc(fr.pluriel(portions, 'portion'))}.</p>
        <button class="btn btn-large" type="submit">Ajouter</button></form>`, (f, fermer) => {
        let moment = 'soir';
        $('.segments', f).addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; moment = b.dataset.m; $$('[data-m]', f).forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
        formulaire($('#fp', f), async d => {
          await api('POST', '/api/planning', { date_le: d.date_le, moment, recette_id: r.id, portions });
          fermer(); toast(`Ajouté : ${moment}, ${fr.date(d.date_le, 'abrege')}.`);
        });
      });
    });
    dessiner();
  });

  /* ================================================================== Importer */
  ecran('#/importer', { titre: 'Importer une recette' }, async vue => {
    vue.innerHTML = `<p><a href="#/recettes">← Recettes</a></p><h1>Importer une recette</h1>
      <p class="sous-titre">Colle l’adresse d’une page de recette : titre, ingrédients, étapes et photo sont repris.</p>
      <form class="carte" id="f" novalidate>
        <label class="champ"><span>Adresse de la recette</span><input name="url" type="url" inputmode="url" required placeholder="https://…" autocomplete="off"></label>
        <button class="btn btn-large" type="submit">Importer</button></form>
      <p class="doux">Fonctionne avec la plupart des sites de cuisine (ceux qui publient leurs recettes au format standard). Tu pourras tout vérifier avant de cuisiner.</p>`;
    if (navigator.clipboard && navigator.clipboard.readText) { /* lecture du presse-papiers seulement sur action de l'utilisateur */ }
    formulaire($('#f'), async d => {
      const x = await api('POST', '/api/recettes/import', { url: d.url });
      toast(x.photo ? 'Recette importée avec sa photo.' : 'Recette importée.');
      sessionStorage.setItem('assiett-importee', x.recette.id);
      aller(`#/recettes/${x.recette.id}/modifier`);
    });
  });

  /* ================================================================== Courses (mode magasin) */
  ecran('#/courses', { titre: 'Liste de courses', onglet: 'Courses', icone: 'panier', pub: false }, async vue => {
    vue.innerHTML = `<h1>Courses</h1><p class="sous-titre" id="resume"></p>
      <form class="carte ajout-rapide" id="ajout" novalidate><label class="champ"><span>Ajouter un article</span>
        <input name="nom" required maxlength="120" placeholder="ex. 2 kg de pommes" autocomplete="off"></label><button class="btn" type="submit">Ajouter</button></form>
      <div id="liste"></div>
      <div class="actions"><button class="btn btn-secondaire" id="vider">Enlever les articles cochés</button><a class="btn btn-discret" href="#/semaine">Générer depuis la semaine</a></div>
      <p class="doux direct" id="direct" aria-live="polite"></p>`;
    let rayons = [];
    let courses = [];
    const dessiner = () => {
      const restant = courses.filter(c => !c.coche).length;
      $('#resume').textContent = courses.length ? `${fr.pluriel(restant, 'article')} à prendre${courses.length - restant ? ` · ${fr.pluriel(courses.length - restant, 'coché', 'cochés')}` : ''}` : '';
      $('#liste').innerHTML = courses.length ? rayons.map(ry => {
        const lignes = courses.filter(c => c.rayon === ry);
        if (!lignes.length) return '';
        return `<section class="carte rayon"><h2>${esc(RAYONS[ry] || ry)}</h2><ul class="liste">${lignes.map(c => `<li class="article${c.coche ? ' coche' : ''}">
          <button type="button" class="case" data-cocher="${esc(c.id)}" aria-pressed="${!!c.coche}"><span class="coche-boite" aria-hidden="true">${c.coche ? '✓' : ''}</span>
            <span class="pousse"><span class="article-nom">${esc(c.nom)}</span>${c.quantite != null ? ` <strong>${esc(quantiteTexte(c.quantite, c.unite))}</strong>` : ''}
            ${c.coche && c.coche_par_nom ? `<span class="doux"> · ${esc(c.coche_par_nom)}</span>` : ''}</span></button>
          <button type="button" class="btn btn-discret" data-menu="${esc(c.id)}" aria-label="Options pour ${esc(c.nom)}">⋯</button></li>`).join('')}</ul></section>`;
      }).join('') : '<p class="vide">La liste est vide. Prépare la semaine puis touche « Faire la liste de courses », ou ajoute un article ci-dessus.</p>';
    };
    const charger = async () => { const x = await api('GET', '/api/courses'); rayons = x.rayons; courses = x.courses; dessiner(); };
    formulaire($('#ajout'), async (d, form) => { await api('POST', '/api/courses', d); form.reset(); form.nom.focus(); await charger(); });
    $('#liste').addEventListener('click', async e => {
      const b = e.target.closest('[data-cocher]');
      if (b) {
        const c = courses.find(x => x.id === b.dataset.cocher); if (!c) return;
        c.coche = !c.coche; c.coche_par_nom = c.coche ? (window.appli.utilisateur && (window.appli.utilisateur.nom || '').split(' ')[0]) || 'moi' : null; dessiner();
        if (navigator.vibrate && c.coche) navigator.vibrate(15);
        try { await api('PATCH', '/api/courses/' + encodeURIComponent(c.id), { coche: c.coche }); } catch (er) { toast(er.message, true); charger().catch(() => {}); }
        return;
      }
      const m = e.target.closest('[data-menu]');
      if (m) {
        const c = courses.find(x => x.id === m.dataset.menu); if (!c) return;
        feuille(c.nom, `<label class="champ"><span>Rayon</span><select id="ry">${Object.entries(RAYONS).map(([k, v]) => `<option value="${esc(k)}" ${k === c.rayon ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
          <div class="actions"><button type="button" class="btn" id="ok">Enregistrer</button><button type="button" class="btn btn-secondaire" id="sup">Retirer de la liste</button></div>`, (f, fermer) => {
          $('#ok', f).addEventListener('click', async () => { try { await api('PATCH', '/api/courses/' + encodeURIComponent(c.id), { rayon: $('#ry', f).value }); fermer(); await charger(); } catch (er) { toast(er.message, true); } });
          $('#sup', f).addEventListener('click', async () => { try { await api('DELETE', '/api/courses/' + encodeURIComponent(c.id)); fermer(); await charger(); } catch (er) { toast(er.message, true); } });
        });
      }
    });
    $('#vider').addEventListener('click', async () => {
      if (!courses.some(c => c.coche)) return toast('Aucun article coché.');
      try { const x = await api('POST', '/api/courses/vider', {}); toast(`${fr.pluriel(x.retires, 'article retiré', 'articles retirés')}.`); await charger(); } catch (er) { toast(er.message, true); }
    });

    /* Direct : flux du serveur, et relecture toutes les 20 s s'il tombe */
    let attente, secours;
    const recharger = () => { clearTimeout(attente); attente = setTimeout(() => charger().catch(() => {}), 150); };
    const flux = window.EventSource ? new EventSource('/api/courses/flux') : null;
    if (flux) {
      flux.addEventListener('courses', recharger);
      flux.addEventListener('pret', () => { $('#direct').textContent = '● En direct avec le foyer'; clearInterval(secours); secours = null; });
      flux.onerror = () => { $('#direct').textContent = 'Connexion interrompue : la liste se met à jour toutes les 20 secondes.'; if (!secours) secours = setInterval(recharger, 20000); };
    } else secours = setInterval(recharger, 20000);
    const quitter = () => { if (flux) flux.close(); clearInterval(secours); window.removeEventListener('hashchange', quitter); };
    window.addEventListener('hashchange', quitter);
    await charger();
  });

  /* ================================================================== Frigo et suggestions */
  ecran('#/frigo', { titre: 'Frigo et idées', onglet: 'Frigo', icone: 'etoile' }, async vue => {
    const x = await api('GET', '/api/frigo');
    let frigo = x.frigo;
    const reste = x.suggestions.limite == null ? null : Math.max(0, x.suggestions.limite - x.suggestions.utilisees);
    vue.innerHTML = `<h1>Frigo et idées</h1><p class="sous-titre">Ce qu’il reste devient le repas de ce soir.</p>
      <section class="carte"><h2>Il reste…</h2><div class="etiquettes" id="frigo"></div>
        <form id="ajout" class="ajout-rapide" novalidate><label class="champ"><span>Ajouter (séparé par des virgules)</span>
          <input name="nom" maxlength="600" placeholder="3 courgettes, un reste de riz, 2 œufs" autocomplete="off"></label><button class="btn btn-secondaire" type="submit">Ajouter</button></form>
        <div class="actions"><button type="button" class="btn btn-discret" id="vider">Tout enlever</button></div></section>
      <form class="carte" id="idees" novalidate><h2>Que cuisiner&nbsp;?</h2>
        <div class="champs-ligne"><label class="champ"><span>Budget pour ce repas (€)</span><input name="budget" inputmode="decimal" placeholder="ex. 8"></label>
        <label class="champ"><span>Pour combien</span><input name="portions" type="number" min="1" max="12" value="4"></label></div>
        ${x.ia ? `<button class="btn btn-large" type="submit">3 idées avec ce qu’il reste</button>
          ${reste != null ? `<p class="doux centre">${esc(fr.pluriel(reste, 'idée restante', 'idées restantes'))} ce mois-ci <span class="pastille pastille-offre">Premium : 60</span></p>` : ''}`
          : '<p class="doux">Les idées de l’IA arrivent bientôt sur Assiett’.</p>'}</form>
      <div id="resultats" aria-live="polite"></div>`;
    const dessinerFrigo = () => {
      $('#frigo').innerHTML = frigo.length ? frigo.map(i => `<span class="pastille pastille-2">${esc(i.nom)}<button type="button" class="btn btn-discret" data-sup="${esc(i.id)}" aria-label="Enlever ${esc(i.nom)}">×</button></span>`).join('')
        : '<p class="doux">Rien de noté pour l’instant.</p>';
    };
    formulaire($('#ajout'), async (d, form) => { frigo = (await api('POST', '/api/frigo', d)).frigo; form.reset(); dessinerFrigo(); });
    $('#frigo').addEventListener('click', async e => { const b = e.target.closest('[data-sup]'); if (!b) return; try { frigo = (await api('DELETE', '/api/frigo/' + encodeURIComponent(b.dataset.sup))).frigo; dessinerFrigo(); } catch (er) { toast(er.message, true); } });
    $('#vider').addEventListener('click', async () => { try { frigo = (await api('DELETE', '/api/frigo/tout')).frigo; dessinerFrigo(); } catch (er) { toast(er.message, true); } });
    let idees = [];
    formulaire($('#idees'), async d => {
      $('#resultats').innerHTML = '<p class="vide sans-image">Le chef réfléchit… (quelques secondes)</p>';
      try { idees = (await api('POST', '/api/suggestions', { budget: d.budget ? fr.lireMontant(d.budget) : '', portions: d.portions })).idees; }
      catch (e) { $('#resultats').innerHTML = ''; throw e; }
      $('#resultats').innerHTML = idees.map((i, n) => `<article class="carte idee"><h2>${esc(i.titre)}</h2><p>${esc(i.pourquoi)}</p>
        <p class="ligne"><span class="pastille">⏱ ${esc(duree(i.temps_min) || '?')}</span><span class="pastille pastille-2">${i.cout_estime ? '≈ ' + esc(fr.prix(i.cout_estime)) + ' à acheter' : 'Rien à acheter'}</span>
          <span class="pastille">${esc(fr.pluriel(i.portions, 'portion'))}</span></p>
        <details><summary>Ingrédients et étapes</summary><ul class="liste">${i.ingredients.map(g => `<li class="ligne"><span class="pousse">${esc(g.nom)}${g.dans_le_frigo ? ' <span class="pastille pastille-succes">frigo</span>' : ''}</span><strong>${esc(quantiteTexte(g.quantite, g.unite))}</strong></li>`).join('')}</ul>
          <ol class="etapes-recette">${i.etapes.map(s => `<li>${esc(s)}</li>`).join('')}</ol></details>
        <div class="actions"><button type="button" class="btn" data-garder="${esc(n)}">Enregistrer dans mes recettes</button></div></article>`).join('');
    });
    $('#resultats').addEventListener('click', async e => {
      const b = e.target.closest('[data-garder]'); if (!b) return;
      const i = idees[Number(b.dataset.garder)]; b.disabled = true;
      try {
        const x2 = await api('POST', '/api/recettes', { titre: i.titre, portions: i.portions, temps_min: i.temps_min, cout_estime: i.cout_estime, etapes: i.etapes, origine: 'ia',
          ingredients: i.ingredients.map(g => ({ nom: g.nom, quantite: g.quantite, unite: g.unite, rayon: g.rayon })) });
        b.outerHTML = `<a class="btn btn-secondaire" href="#/recettes/${esc(x2.recette.id)}">Voir la recette enregistrée</a>`;
      } catch (er) { b.disabled = false; toast(er.message, true); }
    });
    dessinerFrigo();
  });

  /* ================================================================== Foyer */
  ecran('#/foyer', { titre: 'Foyer' }, async vue => {
    const dessiner = x => {
      const proprio = x.role === 'proprietaire';
      const lien = location.origin + '/#/rejoindre/' + x.foyer.code_invitation;
      vue.innerHTML = `<p><a href="#/semaine">← Semaine</a></p><h1>${esc(x.foyer.nom)}</h1><p class="sous-titre">Recettes, planning et liste de courses partagés</p>
        <nav class="cercles" aria-label="Membres">${x.membres.map(m => `<figure><i aria-hidden="true">${esc(initiales(m.nom || m.pseudo))}</i>${esc(prenom(m))}</figure>`).join('')}</nav>
        <section class="carte carte-teinte"><h2>Inviter un proche</h2><p>Donne ce code ou ce lien : la personne crée son compte puis rejoint le foyer.</p>
          <p class="code-invitation" aria-label="Code d’invitation">${esc(x.foyer.code_invitation)}</p>
          <div class="actions"><button class="btn" id="partager">Partager le lien</button>${proprio ? '<button class="btn btn-discret" id="code">Nouveau code</button>' : ''}</div></section>
        <section class="carte"><h2>Membres</h2><ul class="liste">${x.membres.map(m => `<li class="ligne"><span class="pousse"><strong>${esc(m.nom || m.pseudo)}</strong>
          ${m.role === 'proprietaire' ? ' <span class="pastille pastille-2">propriétaire</span>' : ''}</span>
          ${proprio && m.compte_id !== x.moi ? `<button class="btn btn-discret" data-retirer="${esc(m.id)}">Retirer</button>` : ''}</li>`).join('')}</ul></section>
        <form class="carte" id="reglages" novalidate><h2>Réglages du foyer</h2>
          ${proprio ? `<label class="champ"><span>Nom du foyer</span><input name="nom" maxlength="60" required value="${esc(x.foyer.nom)}"></label>` : ''}
          <label class="champ"><span>Budget courses par semaine (€)</span><input name="budget_semaine" inputmode="decimal" value="${esc(x.foyer.budget_semaine == null ? '' : String(x.foyer.budget_semaine).replace('.', ','))}"></label>
          <button class="btn" type="submit">Enregistrer</button></form>
        <form class="carte" id="rejoindre" novalidate><h2>Rejoindre un autre foyer</h2>
          <label class="champ"><span>Code d’invitation</span><input name="code" maxlength="6" autocomplete="off" autocapitalize="characters" required></label>
          <p class="doux">Tes recettes restent dans ce foyer${x.membres.length > 1 ? '' : ' et sont supprimées si tu es seul'}.</p>
          <button class="btn btn-secondaire" type="submit">Rejoindre</button></form>
        ${x.membres.length > 1 ? '<div class="actions"><button class="btn btn-discret" id="quitter">Quitter ce foyer</button></div>' : ''}`;
      $('#partager').addEventListener('click', async () => {
        const texte = `Rejoins notre foyer sur Assiett’ pour partager les repas et la liste de courses : code ${x.foyer.code_invitation}`;
        try { if (navigator.share) await navigator.share({ title: 'Assiett’', text: texte, url: lien }); else { await navigator.clipboard.writeText(`${texte}\n${lien}`); toast('Lien copié.'); } }
        catch (e) { if (e.name !== 'AbortError') toast('Copie impossible : donne le code ' + x.foyer.code_invitation, true); }
      });
      if (proprio) $('#code').addEventListener('click', async () => { try { dessiner(Object.assign(await api('POST', '/api/foyer/code', {}), { moi: x.moi })); toast('Nouveau code : l’ancien ne marche plus.'); } catch (e) { toast(e.message, true); } });
      vue.addEventListener('click', async e => {
        const b = e.target.closest('[data-retirer]'); if (!b) return;
        if (b.dataset.confirmer !== '1') { b.dataset.confirmer = '1'; b.textContent = 'Confirmer'; return; }
        try { dessiner(Object.assign(await api('DELETE', '/api/foyer/membres/' + encodeURIComponent(b.dataset.retirer)), { moi: x.moi })); toast('Membre retiré.'); } catch (er) { toast(er.message, true); }
      });
      formulaire($('#reglages'), async d => { const y = await api('PATCH', '/api/foyer', Object.assign({}, d, { budget_semaine: d.budget_semaine ? fr.lireMontant(d.budget_semaine) : '' })); toast('Enregistré.'); dessiner(Object.assign(y, { moi: x.moi })); });
      formulaire($('#rejoindre'), async d => { const y = await api('POST', '/api/foyer/rejoindre', d); toast(`Bienvenue dans « ${y.foyer.nom} ».`); aller('#/semaine'); });
      const q = $('#quitter');
      if (q) q.addEventListener('click', async () => {
        if (q.dataset.confirmer !== '1') { q.dataset.confirmer = '1'; q.textContent = 'Confirmer : quitter le foyer'; return; }
        try { dessiner(Object.assign(await api('POST', '/api/foyer/quitter', {}), { moi: x.moi })); toast('Tu as quitté le foyer.'); } catch (er) { toast(er.message, true); }
      });
    };
    dessiner(await api('GET', '/api/foyer'));
  });

  ecran('#/rejoindre/:code', { titre: 'Rejoindre un foyer' }, async (vue, { code }) => {
    vue.innerHTML = `<h1>Rejoindre un foyer</h1><form class="carte" id="f" novalidate>
      <p>Tu as été invité à partager les repas et la liste de courses d’un foyer.</p>
      <label class="champ"><span>Code d’invitation</span><input name="code" maxlength="6" required value="${esc(code.toUpperCase())}"></label>
      <button class="btn btn-large" type="submit">Rejoindre le foyer</button></form><p class="centre"><a href="#/semaine">Plus tard</a></p>`;
    formulaire($('#f'), async d => { const y = await api('POST', '/api/foyer/rejoindre', d); toast(y.deja ? 'Tu fais déjà partie de ce foyer.' : `Bienvenue dans « ${y.foyer.nom} ».`); aller('#/semaine'); });
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);   // onglet vers l'écran du socle
})();
