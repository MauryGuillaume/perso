/* app-ecrans.js — écrans de Dozo (kit « App complète », KIT.md § 8).
   Aujourd'hui (la gélule à ouvrir) · Bienvenue · Pilulier (mois, secours) · Souvenir d'une dose · Collection · Boîte du mois
   · Cures · Tribus · Réglages. Règles : toute donnée venue de la base passe par esc() avant innerHTML ; dates par fr.*
   (affichage.js) ; formulaires par appli.formulaire. Ton : tutoiement, doux, jamais culpabilisant. */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));

  /* ---------- Libellés ---------- */
  const UNIV = { lien: ['Lien', '💬', 'pastille-2'], calme: ['Calme', '🍃', 'pastille-3'], corps: ['Corps', '🚶', 'pastille-2'], curiosite: ['Curiosité', '🔭', 'pastille-3'],
    maison: ['Chez moi', '🏠', 'pastille-2'], planete: ['Planète', '🌍', 'pastille-3'], audace: ['Audace', '🦁', 'pastille-2'], gratitude: ['Gratitude', '🙏', 'pastille-3'] };
  const RESSENTIS = { 1: ['😐', 'Bof'], 2: ['🙂', 'Bien'], 3: ['😄', 'Très bien'], 4: ['🤩', 'Génial'] };
  const NIVEAUX = { 1: ['Légère', '2 minutes'], 2: ['Normale', '10 minutes'], 3: ['Forte', 'un peu de courage'] };
  const RETOURS = { facile: 'Facile', juste: 'Juste bien', difficile: 'Difficile' };
  const REACTIONS = { coeur: '❤️', rire: '😂', bravo: '👏' };
  const LETTRES = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const SAISONS = { hiver: '❄️', printemps: '🌸', 'été': '☀️', automne: '🍂' };
  const u = id => UNIV[id] || ['Dose', '💊', 'pastille'];
  const id = s => encodeURIComponent(s);
  const pluriel = (n, mot, pl) => `${n} ${n > 1 ? (pl || mot + 's') : mot}`;
  const dateLongue = iso => { const d = new Date(iso + 'T12:00:00'); return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };
  const nomMois = m => `${MOIS[Number(m.slice(5, 7)) - 1]} ${m.slice(0, 4)}`;
  const decaleMois = (m, n) => { const d = new Date(Date.UTC(Number(m.slice(0, 4)), Number(m.slice(5, 7)) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
  const retour = (href, texte) => `<a class="dz-retour" href="${esc(href)}">← ${esc(texte)}</a>`;
  const clic = (sel, fn) => { const b = typeof sel === 'string' ? $(sel) : sel; if (b) b.addEventListener('click', ev => { ev.preventDefault(); Promise.resolve(fn(ev)).catch(e => toast(e.message, true)); }); };
  const premium = () => window.appli.aPalier('premium');
  const pastillePremium = () => premium() ? '' : '<span class="pastille pastille-offre">Premium</span>';

  /** La gélule du logo, en deux moitiés qui s'écartent à l'ouverture. */
  const gelule = (cls = '') => `<span class="dz-gelule ${esc(cls)}" aria-hidden="true"><img class="dz-demi dz-bleue" src="/img/gelule-bleue.svg" alt=""><img class="dz-demi dz-jaune" src="/img/gelule-jaune.svg" alt=""></span>`;

  /** Photo réduite dans le navigateur (1280 px, JPEG) avant l'envoi : quelques centaines de Ko au lieu de plusieurs Mo. */
  async function reduirePhoto(fichier) {
    if (!fichier || !/^image\//.test(fichier.type)) throw new Error('Choisis une image.');
    const bmp = await createImageBitmap(fichier);
    const r = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * r); c.height = Math.round(bmp.height * r);
    c.className = 'dz-apercu';
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/jpeg', 0.82);
    return { canvas: c, photo: url.slice(url.indexOf(',') + 1), photo_mime: 'image/jpeg' };
  }

  /** Partage natif (téléphone) ou copie dans le presse-papiers. */
  async function partager(texte, titre) {
    if (navigator.share) { try { await navigator.share({ title: titre || 'Dozo', text: texte }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    await navigator.clipboard.writeText(texte);
    toast('Copié : tu n’as plus qu’à le coller dans un message.');
  }

  /* ======================= Aujourd'hui ======================= */
  function semaine(e) {
    return `<div class="semaine" aria-label="Mon pilulier de la semaine">${e.semaine.map((j, i) => {
      const cls = [j.statut === 'faite' ? 'fait' : '', j.aujourdhui ? 'auj' : '', j.statut === 'passee' ? 'dz-passee' : '', j.futur ? 'dz-futur' : ''].join(' ');
      const signe = j.statut === 'faite' ? '💊' : j.statut === 'passee' ? '–' : esc(Number(j.jour.slice(8)));
      return `<span class="${cls}" title="${esc(dateLongue(j.jour))}">${esc(LETTRES[i])}<b>${signe}</b></span>`;
    }).join('')}</div>`;
  }

  function carteDose(e) {
    const d = e.dose;
    const [nom, emoji, cls] = u(d.univers);
    const restants = e.jokers.max === null ? null : Math.max(0, e.jokers.max - e.jokers.utilises);
    const joker = `<button class="btn btn-secondaire" id="autre" type="button">🔄 Une autre${restants === null ? '' : ` <span class="dz-petit">(${esc(restants)} joker${restants > 1 ? 's' : ''})</span>`}</button>`;
    let bas = '';
    if (d.statut === 'tiree') bas = `<button class="btn btn-large" id="accepter" type="button">Je le fais 💪</button>
      <div class="actions dz-actions-centre">${d.cure_suivie_id ? '' : joker}<button class="btn btn-discret" id="passer" type="button">Pas aujourd’hui</button></div>`;
    else if (d.statut === 'acceptee') bas = `<button class="btn btn-large" id="fait" type="button">C’est fait ! ✓</button>
      <div class="actions dz-actions-centre">${d.cure_suivie_id ? '' : joker}<button class="btn btn-discret" id="passer" type="button">Pas aujourd’hui</button></div><div id="zone-fait"></div>`;
    else if (d.statut === 'faite') bas = `<div class="dz-bravo"><span class="dz-bravo-ico" aria-hidden="true">${d.ressenti ? esc(RESSENTIS[d.ressenti][0]) : '✨'}</span>
        <div><strong>Dose du jour faite, bravo !</strong><br><span class="doux">Ta case du pilulier est remplie. À demain pour la suivante.</span></div></div>
      ${d.note ? `<p class="dz-note">« ${esc(d.note)} »</p>` : ''}${d.photo ? `<img class="dz-photo" src="/api/doses/${esc(d.id)}/photo" alt="Photo souvenir">` : ''}
      <div class="actions dz-actions-centre"><a class="btn btn-discret" href="#/doses/${esc(d.id)}">${d.note || d.photo ? 'Modifier mon souvenir' : 'Ajouter un souvenir'}</a></div>`;
    else bas = `<p class="dz-passee-texte">Pas aujourd’hui : c’est noté. Une pause par semaine ne casse pas ta série.</p>
      <div class="actions dz-actions-centre"><button class="btn btn-secondaire" id="accepter" type="button">Finalement, je la fais</button>${d.cure_suivie_id ? '' : joker}</div>`;
    return `<article class="carte dz-dose${d.statut === 'faite' ? ' dz-faite' : ''}" id="dose">
      <div class="dz-dose-tete"><span class="pastille ${esc(cls)}">${esc(emoji)} ${esc(nom)}</span>
        <span class="pastille">${esc('💊'.repeat(d.niveau))} ${esc(NIVEAUX[d.niveau][0])}</span>
        ${d.tribu_nom ? `<span class="pastille pastille-3">👥 ${esc(d.tribu_nom)}</span>` : ''}${d.cure_jour ? `<span class="pastille pastille-3">Cure · jour ${esc(d.cure_jour)}</span>` : ''}</div>
      <p class="dz-defi">${esc(d.texte)}</p>
      ${d.astuce && d.statut !== 'faite' ? `<p class="dz-astuce"><span aria-hidden="true">💡</span> ${esc(d.astuce)}</p>` : ''}
      ${bas}</article>`;
  }

  function formFait(d) {
    return `<form id="f-fait" class="dz-fait" novalidate>
      <h2>Comment tu te sens ?</h2>
      <div class="humeurs" role="group" aria-label="Ressenti">${Object.entries(RESSENTIS).map(([v, [e, l]]) => `<button type="button" data-ressenti="${esc(v)}" aria-pressed="false">${esc(e)} ${esc(l)}</button>`).join('')}</div>
      <h3 class="dz-h3">C’était…</h3>
      <div class="segments" role="group" aria-label="Difficulté">${Object.entries(RETOURS).map(([v, l]) => `<button type="button" data-retour="${esc(v)}" aria-pressed="false">${esc(l)}</button>`).join('')}</div>
      <input type="hidden" name="ressenti"><input type="hidden" name="retour">
      <label class="champ"><span>Un souvenir ? (facultatif)</span><textarea name="note" maxlength="500" rows="2" placeholder="Ce que tu as fait, ce que ça t’a fait…"></textarea></label>
      <div class="dz-photo-zone"><label class="btn btn-secondaire dz-fichier">📷 Ajouter une photo<input type="file" accept="image/*" id="photo"></label><span id="apercu"></span></div>
      ${d.tribu_id ? '<label class="dz-case"><input type="checkbox" name="partage" checked><span>Montrer ma note et ma photo à ma tribu</span></label>' : ''}
      <button class="btn btn-large" type="submit">Valider ma dose</button></form>`;
  }

  /** Brancher les boutons « humeurs » et « segments » sur leurs champs cachés. */
  function choixUniques(form) {
    for (const [attr, champ] of [['data-ressenti', 'ressenti'], ['data-retour', 'retour']]) {
      Array.from(form.querySelectorAll(`[${attr}]`)).forEach(b => b.addEventListener('click', () => {
        Array.from(form.querySelectorAll(`[${attr}]`)).forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
        form.elements[champ].value = b.getAttribute(attr);
      }));
    }
  }
  function brancherPhoto(form, etat) {
    const input = form.querySelector('#photo');
    if (!input) return;
    input.addEventListener('change', async () => {
      try {
        const p = await reduirePhoto(input.files[0]);
        etat.photo = p;
        const z = form.querySelector('#apercu'); z.textContent = ''; z.appendChild(p.canvas);
      } catch (e) { toast(e.message, true); }
    });
  }

  async function afficherJour(vue, e, revele) {
    const d = e.dose;
    vue.innerHTML = `<h1>Ta dose du jour</h1><p class="sous-titre">${esc(dateLongue(e.aujourdhui))}</p>
      <div class="dz-haut">${e.serie ? `<span class="serie">🔥 ${esc(pluriel(e.serie, 'jour'))} d’affilée</span>` : '<span class="serie">✨ Ta série commence aujourd’hui</span>'}</div>
      ${semaine(e)}
      ${e.cure ? `<a class="carte carte-teinte carte-cliquable dz-cure" href="#/cures"><span class="dz-cure-ico" aria-hidden="true">${esc(e.cure.emoji)}</span><span class="dz-pousse">
        <strong>${esc(e.cure.titre)}</strong> <span class="doux">· ${e.cure.jour >= 1 ? `jour ${esc(e.cure.jour)} sur ${esc(e.cure.jours)}` : 'commence demain'}</span>
        <span class="progres"><i class="dz-l-${esc(Math.round(Math.max(0, Math.min(1, (e.cure.jour - 1) / e.cure.jours)) * 20) * 5)}"></i></span></span></a>` : ''}
      <div id="zone-dose">${d ? carteDose(e) : `<div class="dz-ouvrir"><button class="dz-bouton-gelule" id="ouvrir" type="button" aria-label="Ouvrir ma gélule du jour">${gelule('dz-attend')}</button>
        <p class="dz-invite">Touche la gélule pour découvrir ta dose du jour</p></div>`}</div>
      ${e.suggestion ? `<div class="carte carte-teinte"><p><strong>${e.suggestion.sens === 'monter' ? 'Tes dernières doses étaient faciles.' : 'Tes dernières doses étaient difficiles.'}</strong>
        ${e.suggestion.sens === 'monter' ? 'Envie de passer' : 'Tu veux passer'} à la dose <strong>${esc(NIVEAUX[e.suggestion.niveau][0].toLowerCase())}</strong> (${esc(NIVEAUX[e.suggestion.niveau][1])}) ? ${e.suggestion.sens === 'monter' ? pastillePremium() : ''}</p>
        <div class="actions"><button class="btn btn-secondaire" id="niveau-suggere" type="button">Oui, à partir de demain</button></div></div>` : ''}
      <div class="dz-raccourcis">
        <a class="carte carte-cliquable" href="#/cures"><span aria-hidden="true">💊</span><strong>Cures</strong><span class="doux">7 ou 21 jours sur un thème</span>${pastillePremium()}</a>
        <a class="carte carte-cliquable" href="#/tribu"><span aria-hidden="true">👥</span><strong>Tribu</strong><span class="doux">La même dose, à plusieurs</span></a>
      </div>`;
    if (revele) { const c = $('#dose'); if (c) c.classList.add('dz-revele'); }
    const recharger = async (chemin, corps, message) => { const e2 = await api('POST', chemin, corps || {}); await afficherJour(vue, e2); if (message) toast(message); return e2; };
    clic('#ouvrir', async () => {
      const g = $('#ouvrir .dz-gelule');
      g.classList.remove('dz-attend'); g.classList.add('dz-ouverte');
      const [e2] = await Promise.all([api('POST', '/api/aujourdhui/ouvrir', {}), new Promise(ok => setTimeout(ok, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650))]);
      await afficherJour(vue, e2, true);
    });
    clic('#accepter', () => recharger('/api/aujourdhui/accepter', {}, 'C’est parti ! Reviens cocher quand c’est fait.'));
    clic('#passer', () => recharger('/api/aujourdhui/passer', {}, 'Pas de souci, à demain.'));
    clic('#autre', async () => { await recharger('/api/aujourdhui/autre'); const c = $('#dose'); if (c) c.classList.add('dz-revele'); });
    clic('#niveau-suggere', async () => { await api('PUT', '/api/preferences', { niveau: e.suggestion.niveau }); toast('C’est noté : nouvelle dose dès demain.'); aller('#/aujourdhui'); });
    clic('#fait', async () => {
      const z = $('#zone-fait'); $('#fait').hidden = true;
      z.innerHTML = formFait(d);
      const form = $('#f-fait'), etat = {};
      choixUniques(form); brancherPhoto(form, etat);
      form.scrollIntoView({ behavior: 'smooth', block: 'start' });
      formulaire(form, async v => {
        const corps = { ressenti: v.ressenti || null, retour: v.retour || null, note: v.note, partage: form.elements.partage ? form.elements.partage.checked : true };
        if (etat.photo) Object.assign(corps, { photo: etat.photo.photo, photo_mime: etat.photo.photo_mime });
        const e2 = await api('POST', '/api/aujourdhui/fait', corps);
        await afficherJour(vue, e2);
        const semaineComplete = e2.semaine.every(j => j.statut === 'faite');
        toast(semaineComplete ? 'Semaine complète : gélule dorée gagnée ✨' : 'Bravo ! Une case de plus dans ton pilulier 💊');
      });
    });
  }

  ecran('#/aujourdhui', { titre: 'Aujourd’hui', onglet: 'Aujourd’hui', icone: 'accueil' }, async vue => {
    const e = await api('GET', '/api/aujourdhui');
    if (!e.preferences.bienvenue_vue) { aller('#/bienvenue'); return; }
    await afficherJour(vue, e);
  });

  /* ======================= Bienvenue : 3 questions ======================= */
  const heures = (de, a, choisi) => Array.from({ length: a - de + 1 }, (_, i) => de + i).map(h => `<option value="${esc(h)}"${h === choisi ? ' selected' : ''}>${esc(h)} h</option>`).join('');
  function champsReglages(p, pr, inclure) {
    return `<div class="dz-deux"><label class="champ"><span>Ma dose le matin à</span><select name="heure_matin">${heures(5, 12, p.heure_matin)}</select></label>
        <label class="champ"><span>Rappel doux le soir à</span><select name="heure_soir">${heures(16, 23, p.heure_soir)}</select></label></div>
      <fieldset class="dz-groupe-champs"><legend>${inclure ? 'Univers de mes doses' : 'Des univers à éviter ?'}</legend>
        ${pr.univers.map(x => { const bloque = x.premium && !pr.univers_premium; const exclu = (p.univers_exclus || []).includes(x.id);
          return `<label class="dz-case${bloque ? ' dz-bloque' : ''}"><input type="checkbox" name="u_${esc(x.id)}"${inclure ? (!exclu && !bloque ? ' checked' : '') : (exclu ? ' checked' : '')}${bloque ? ' disabled' : ''}>
            <span>${esc(u(x.id)[1])} ${esc(x.nom)} ${bloque ? '<span class="pastille pastille-offre">Premium</span>' : ''}</span></label>`; }).join('')}</fieldset>
      <fieldset class="dz-groupe-champs"><legend>Ma dose</legend>
        ${[1, 2, 3].map(n => `<label class="dz-case${n > pr.niveau_max ? ' dz-bloque' : ''}"><input type="radio" name="niveau" value="${esc(n)}"${n === p.niveau ? ' checked' : ''}${n > pr.niveau_max ? ' disabled' : ''}>
          <span>${esc('💊'.repeat(n))} <strong>${esc(NIVEAUX[n][0])}</strong> · ${esc(NIVEAUX[n][1])} ${n > pr.niveau_max ? '<span class="pastille pastille-offre">Premium</span>' : ''}</span></label>`).join('')}</fieldset>`;
  }
  function lireReglages(form, pr, inclure) {
    const exclus = pr.univers.filter(x => { const c = form.elements['u_' + x.id]; if (!c || c.disabled) return false; return inclure ? !c.checked : c.checked; }).map(x => x.id);
    const niveau = form.querySelector('input[name="niveau"]:checked');
    return { heure_matin: Number(form.elements.heure_matin.value), heure_soir: Number(form.elements.heure_soir.value), univers_exclus: exclus, niveau: niveau ? Number(niveau.value) : 1 };
  }

  ecran('#/bienvenue', { titre: 'Bienvenue' }, async vue => {
    const pr = await api('GET', '/api/preferences');
    vue.innerHTML = `<div class="dz-bienvenue">${gelule('dz-attend dz-grande')}<h1>Bienvenue sur Dozo</h1>
        <p>Chaque jour, une gélule à ouvrir et <strong>un seul mini-défi</strong> de 2 minutes. Rien à planifier : on choisit pour toi. Tu peux toujours passer, sans culpabiliser.</p></div>
      <form class="carte" id="f-bienvenue" novalidate><h2>Trois petites questions</h2>${champsReglages(pr.preferences, pr, false)}
        <button class="btn btn-large" type="submit">C’est parti 💊</button></form>`;
    const form = $('#f-bienvenue');
    formulaire(form, async () => {
      await api('PUT', '/api/preferences', Object.assign(lireReglages(form, pr, false), { bienvenue_vue: true }));
      aller('#/aujourdhui');
    });
  });

  /* ======================= Pilulier ======================= */
  async function pilulier(vue, p) {
    const [r, e] = await Promise.all([api('GET', '/api/doses' + (p.mois ? '?mois=' + id(p.mois) : '')), api('GET', '/api/aujourdhui')]);
    const parJour = new Map(r.doses.map(d => [d.jour, d]));
    const premier = new Date(r.mois + '-01T12:00:00');
    const decalage = (premier.getDay() + 6) % 7;
    const nbJours = new Date(premier.getFullYear(), premier.getMonth() + 1, 0).getDate();
    const cases = [];
    for (let i = 0; i < decalage; i++) cases.push('<span class="dz-jour dz-vide-jour"></span>');
    for (let j = 1; j <= nbJours; j++) {
      const iso = r.mois + '-' + String(j).padStart(2, '0');
      const d = parJour.get(iso);
      const etat = d ? (d.statut === 'faite' ? (d.secours ? 'secours' : 'faite') : d.statut === 'passee' ? 'passee' : 'ouverte') : (iso > r.aujourdhui ? 'futur' : 'rien');
      const signe = { faite: d ? u(d.univers)[1] : '', secours: '🛟', passee: '–', ouverte: '💊', futur: '', rien: '' }[etat];
      const contenu = `<b>${esc(j)}</b><i aria-hidden="true">${esc(signe)}</i>`;
      const titre = `${dateLongue(iso)}${d ? ' : ' + d.texte : ''}`;
      cases.push(d ? `<a class="dz-jour dz-c-${esc(etat)}${iso === r.aujourdhui ? ' dz-auj' : ''}" href="#/doses/${esc(d.id)}" title="${esc(titre)}">${contenu}</a>`
        : `<span class="dz-jour dz-c-${esc(etat)}${iso === r.aujourdhui ? ' dz-auj' : ''}" title="${esc(titre)}">${contenu}</span>`);
    }
    const faites = r.doses.filter(d => d.statut === 'faite').length;
    const precedent = decaleMois(r.mois, -1), suivant = decaleMois(r.mois, 1);
    const precedentBloque = r.mois_min && precedent < r.mois_min;
    const souvenirs = r.doses.filter(d => d.statut === 'faite' && (d.note || d.photo)).reverse();
    const s = r.secours;
    vue.innerHTML = `<h1>Mon pilulier</h1>
      <div class="chiffres"><div class="carte"><span class="doux">Série</span><span class="chiffre">🔥 ${esc(e.serie)}</span></div>
        <div class="carte"><span class="doux">Doses en ${esc(MOIS[Number(r.mois.slice(5)) - 1])}</span><span class="chiffre">💊 ${esc(faites)}</span></div>
        <div class="carte"><span class="doux">Depuis le début</span><span class="chiffre">${esc(e.total_faites)}</span></div></div>
      <div class="carte">
        <div class="dz-mois-nav"><a class="btn btn-discret" href="#/pilulier/${esc(precedent)}" id="mois-precedent" aria-label="Mois précédent">‹</a>
          <h2>${esc(nomMois(r.mois))}</h2>${r.mois < r.aujourdhui.slice(0, 7) ? `<a class="btn btn-discret" href="#/pilulier/${esc(suivant)}" aria-label="Mois suivant">›</a>` : '<span class="dz-nav-vide"></span>'}</div>
        <div class="dz-calendrier">${LETTRES.map(l => `<span class="dz-entete">${esc(l)}</span>`).join('')}${cases.join('')}</div>
        <p class="doux dz-legende">💬🍃🚶… dose faite (son univers) · 🛟 rattrapée · – pas aujourd’hui · touche un jour pour son souvenir</p>
      </div>
      ${s.jours_rattrapables.length ? `<div class="carte carte-teinte"><h2>🛟 Gélule de secours</h2>
        <p>Un jour oublié ? Rattrape-le pour garder ta série. ${s.restantes === null ? '' : `Il t’en reste <strong>${esc(s.restantes)}</strong> sur ${esc(s.max)} pour 30 jours.`}</p>
        <div class="actions">${s.jours_rattrapables.slice(0, 3).map(j => `<button class="btn btn-secondaire" type="button" data-secours="${esc(j)}">${esc(dateLongue(j))}</button>`).join('')}</div></div>` : ''}
      <div class="dz-raccourcis">
        <a class="carte carte-cliquable" href="#/collection"><span aria-hidden="true">✨</span><strong>Ma collection</strong><span class="doux">Gélules gagnées</span></a>
        <a class="carte carte-cliquable" href="#/bilan/${esc(r.mois)}"><span aria-hidden="true">🎁</span><strong>Boîte du mois</strong><span class="doux">Ton bilan de ${esc(MOIS[Number(r.mois.slice(5)) - 1])}</span></a>
      </div>
      <h2 class="dz-section">Souvenirs du mois</h2>
      ${souvenirs.length ? `<div class="carte"><ul class="liste">${souvenirs.map(d => `<li><a class="dz-souvenir" href="#/doses/${esc(d.id)}">
          ${d.photo ? `<img src="/api/doses/${esc(d.id)}/photo" alt="" loading="lazy">` : `<span class="dz-souvenir-ico" aria-hidden="true">${esc(u(d.univers)[1])}</span>`}
          <span class="dz-pousse"><span class="doux">${esc(dateLongue(d.jour))}${d.ressenti ? ' · ' + esc(RESSENTIS[d.ressenti][0]) : ''}</span><br>${esc(d.note || d.texte)}</span></a></li>`).join('')}</ul></div>`
        : '<div class="carte"><p class="vide">Pas encore de souvenir ce mois-ci. Après une dose, ajoute une note ou une photo : elles apparaîtront ici.</p></div>'}`;
    if (precedentBloque) clic('#mois-precedent', () => window.appli.inviter('premium', 'L’historique complet fait partie de l’offre Premium.'));
    $$('[data-secours]').forEach(b => clic(b, async () => {
      if (!confirm(`Utiliser une gélule de secours pour ${dateLongue(b.dataset.secours)} ?`)) return;
      await api('POST', '/api/secours', { jour: b.dataset.secours });
      toast('Jour rattrapé : ta série est sauve 🛟');
      aller(location.hash);
    }));
  }
  ecran('#/pilulier', { titre: 'Pilulier', onglet: 'Pilulier', icone: 'agenda' }, pilulier);
  ecran('#/pilulier/:mois', { titre: 'Pilulier' }, pilulier);

  /* ---------- Une dose : le souvenir ---------- */
  ecran('#/doses/:id', { titre: 'Souvenir' }, async (vue, p) => {
    const { dose: d } = await api('GET', `/api/doses/${id(p.id)}`);
    const [nom, emoji, cls] = u(d.univers);
    const statut = { faite: d.secours ? '🛟 Rattrapée avec une gélule de secours' : '✓ Faite', passee: '– Pas ce jour-là', tiree: '💊 Ouverte', acceptee: '💪 En cours' }[d.statut];
    vue.innerHTML = `${retour('#/pilulier/' + d.jour.slice(0, 7), 'Mon pilulier')}<h1>${esc(dateLongue(d.jour))}</h1>
      <article class="carte dz-dose"><div class="dz-dose-tete"><span class="pastille ${esc(cls)}">${esc(emoji)} ${esc(nom)}</span><span class="pastille">${esc(statut)}</span></div>
        <p class="dz-defi">${esc(d.texte)}</p></article>
      ${d.statut === 'faite' ? `<form class="carte" id="f-souvenir" novalidate><h2>Mon souvenir</h2>
        <div class="humeurs" role="group" aria-label="Ressenti">${Object.entries(RESSENTIS).map(([v, [e, l]]) => `<button type="button" data-ressenti="${esc(v)}" aria-pressed="${String(d.ressenti) === v}">${esc(e)} ${esc(l)}</button>`).join('')}</div>
        <input type="hidden" name="ressenti" value="${esc(d.ressenti || '')}">
        <label class="champ"><span>Note</span><textarea name="note" maxlength="500" rows="3">${esc(d.note || '')}</textarea></label>
        ${d.photo ? `<figure class="dz-figure"><img class="dz-photo" src="/api/doses/${esc(d.id)}/photo?v=${esc(Date.now())}" alt="Photo souvenir"><button class="btn btn-discret" type="button" id="retirer-photo">Retirer la photo</button></figure>` : ''}
        <div class="dz-photo-zone"><label class="btn btn-secondaire dz-fichier">📷 ${d.photo ? 'Changer la photo' : 'Ajouter une photo'}<input type="file" accept="image/*" id="photo"></label><span id="apercu"></span></div>
        ${d.tribu_id ? `<label class="dz-case"><input type="checkbox" name="partage"${d.partage ? ' checked' : ''}><span>Visible par ma tribu</span></label>` : ''}
        <button class="btn" type="submit">Enregistrer</button></form>` : ''}`;
    const form = $('#f-souvenir');
    if (!form) return;
    const etat = {};
    choixUniques(form); brancherPhoto(form, etat);
    formulaire(form, async v => {
      const corps = { note: v.note, ressenti: v.ressenti || null };
      if (form.elements.partage) corps.partage = form.elements.partage.checked;
      if (etat.photo) Object.assign(corps, { photo: etat.photo.photo, photo_mime: etat.photo.photo_mime });
      await api('PUT', `/api/doses/${id(d.id)}`, corps);
      toast('Souvenir enregistré.'); aller('#/pilulier/' + d.jour.slice(0, 7));
    });
    clic('#retirer-photo', async () => { await api('PUT', `/api/doses/${id(d.id)}`, { photo: null }); toast('Photo retirée.'); aller(location.hash); });
  });

  /* ======================= Collection ======================= */
  ecran('#/collection', { titre: 'Ma collection' }, async vue => {
    const c = await api('GET', '/api/collection');
    vue.innerHTML = `${retour('#/pilulier', 'Mon pilulier')}<h1>Ma collection</h1>
      <p class="sous-titre">${esc(pluriel(c.total, 'dose faite', 'doses faites'))} · meilleure série : ${esc(pluriel(c.meilleure_serie, 'jour'))}</p>
      <h2 class="dz-section">Une gélule par univers</h2>
      <div class="dz-vitrine">${c.univers.map(x => `<div class="carte dz-vignette${x.debloquee ? '' : ' dz-verrou'}">${gelule(x.debloquee ? (x.brillante ? 'dz-mini dz-brille' : 'dz-mini') : 'dz-mini dz-eteinte')}
        <strong>${esc(u(x.id)[1])} ${esc(x.nom)}</strong><span class="doux">${x.debloquee ? `${esc(pluriel(x.faites, 'dose'))}${x.brillante ? ' · ✨' : ''}` : x.premium && !premium() ? 'Univers Premium' : 'À découvrir'}</span></div>`).join('')}</div>
      <h2 class="dz-section">Gélules dorées</h2>
      <div class="carte carte-teinte dz-ligne-gelule">${gelule('dz-mini dz-doree')}<p><strong>${esc(c.dorees)}</strong> semaine${c.dorees > 1 ? 's' : ''} complète${c.dorees > 1 ? 's' : ''} : 7 doses du lundi au dimanche.</p></div>
      <h2 class="dz-section">Gélules rares</h2>
      <div class="carte">${c.rares.length ? `<div class="cercles">${c.rares.map(r => `<figure><i>${esc(SAISONS[r.saison] || '💎')}</i><figcaption class="doux">${esc(nomMois(r.mois))}</figcaption></figure>`).join('')}</div>`
        : '<p class="doux">Un mois entier sans en manquer une = une gélule rare aux couleurs de la saison.</p>'}</div>
      <h2 class="dz-section">Séries</h2>
      <div class="chiffres">${c.series.map(s => `<div class="carte${s.atteinte ? '' : ' dz-verrou'}"><span class="doux">${esc(s.jours)} jours d’affilée</span><span class="chiffre">${s.atteinte ? '🏅' : '🔒'}</span></div>`).join('')}</div>`;
  });

  /* ======================= Boîte du mois ======================= */
  async function bilan(vue, p) {
    const b = await api('GET', '/api/bilan' + (p.mois ? '?mois=' + id(p.mois) : ''));
    const c = b.chiffres;
    const max = Math.max(1, ...b.univers.map(x => x.n));
    const moisNom = MOIS[Number(b.mois.slice(5)) - 1];
    const resume = `En ${moisNom}, j’ai pris ${pluriel(c.faites, 'dose')} de mieux sur Dozo 💊${b.univers[0] ? ` Mon univers préféré : ${u(b.univers[0].univers)[0]} ${u(b.univers[0].univers)[1]}.` : ''}`;
    vue.innerHTML = `${retour('#/pilulier/' + b.mois, 'Mon pilulier')}<h1>Ta boîte de ${esc(moisNom)}</h1><p class="sous-titre">${esc(b.mois.slice(0, 4))}</p>
      <div class="carte carte-teinte dz-boite">${gelule('dz-attend')}<p class="chiffre-cle">${esc(c.faites)} <span class="dz-sur">/ ${esc(b.jours_ecoules)}</span></p><p>doses prises ce mois-ci${c.secours ? ` (dont ${esc(c.secours)} rattrapée${c.secours > 1 ? 's' : ''})` : ''}</p></div>
      <div class="chiffres"><div class="carte"><span class="doux">Ressenti moyen</span><span class="chiffre">${c.ressenti ? esc(RESSENTIS[Math.round(c.ressenti)][0]) + ' ' + esc(String(c.ressenti).replace('.', ',')) : '–'}</span></div>
        <div class="carte"><span class="doux">Pauses</span><span class="chiffre">${esc(c.passees)}</span></div></div>
      ${b.univers.length ? `<div class="carte"><h2>Tes univers</h2>${b.univers.map(x => `<div class="dz-barre"><span>${esc(u(x.univers)[1])} ${esc(u(x.univers)[0])}</span><span class="doux">${esc(x.n)}</span>
        <span class="progres"><i class="dz-l-${esc(Math.round(x.n / max * 20) * 5)}"></i></span></div>`).join('')}</div>` : ''}
      ${b.souvenir ? `<div class="carte"><h2>Le souvenir du mois</h2>${b.souvenir.photo ? `<img class="dz-photo" src="/api/doses/${esc(b.souvenir.id)}/photo" alt="Photo souvenir">` : ''}
        <p class="doux">${esc(dateLongue(b.souvenir.jour))}</p><p>${esc(b.souvenir.note || b.souvenir.texte)}</p></div>` : ''}
      <div class="actions"><button class="btn" type="button" id="partager">Partager ma boîte</button>${b.mois_min && decaleMois(b.mois, -1) < b.mois_min ? '' : `<a class="btn btn-discret" href="#/bilan/${esc(decaleMois(b.mois, -1))}">Mois précédent</a>`}</div>`;
    clic('#partager', () => partager(resume, 'Ma boîte du mois Dozo'));
  }
  ecran('#/bilan', { titre: 'Boîte du mois' }, bilan);
  ecran('#/bilan/:mois', { titre: 'Boîte du mois' }, bilan);

  /* ======================= Cures ======================= */
  ecran('#/cures', { titre: 'Cures' }, async vue => {
    const { cures, en_cours: ec } = await api('GET', '/api/cures');
    vue.innerHTML = `${retour('#/aujourdhui', 'Aujourd’hui')}<h1>Cures</h1>
      <p class="sous-titre">Pendant une cure, ta dose du jour suit un thème, jour après jour.</p>
      ${ec ? `<div class="carte carte-teinte"><h2>${esc(ec.emoji)} ${esc(ec.titre)}</h2><p>${ec.jour >= 1 ? `Jour ${esc(ec.jour)} sur ${esc(ec.jours)} · ${esc(pluriel(ec.faites, 'dose faite', 'doses faites'))}` : 'Elle commence demain matin.'}</p>
        <span class="progres"><i class="dz-l-${esc(Math.round(Math.max(0, Math.min(1, (ec.jour - 1) / ec.jours)) * 20) * 5)}"></i></span>
        <div class="actions"><a class="btn" href="#/aujourdhui">Ma dose du jour</a><button class="btn btn-discret" type="button" id="arreter">Arrêter la cure</button></div></div>` : ''}
      ${cures.map(c => `<div class="carte dz-cure-carte"><div class="dz-cure-titre"><span class="dz-cure-ico" aria-hidden="true">${esc(c.emoji)}</span><div class="dz-pousse"><h2>${esc(c.titre)}</h2>
          <span class="doux">${esc(c.jours)} jours${c.terminee ? ` · terminée ${c.terminee > 1 ? esc(c.terminee) + ' fois' : ''} ✓` : ''}</span></div></div>
        <p>${esc(c.description)}</p>
        ${ec ? '' : `<div class="actions"><button class="btn" type="button" data-cure="${esc(c.code)}">Commencer ${pastillePremium()}</button></div>`}</div>`).join('')}`;
    clic('#arreter', async () => { if (!confirm('Arrêter la cure en cours ? Tes doses faites restent dans ton pilulier.')) return; await api('POST', '/api/cures/arreter', {}); toast('Cure arrêtée.'); aller('#/cures'); });
    $$('[data-cure]').forEach(b => clic(b, async () => {
      if (!window.appli.exiger('premium')) return;
      const r = await api('POST', `/api/cures/${id(b.dataset.cure)}/commencer`, {});
      toast(r.demain ? 'Cure prête : elle commence demain matin.' : 'Cure commencée : ta dose du jour est le jour 1 !');
      aller(r.demain ? '#/cures' : '#/aujourdhui');
    }));
  });

  /* ======================= Tribus ======================= */
  ecran('#/tribu', { titre: 'Tribu', onglet: 'Tribu', icone: 'coeur' }, async vue => {
    const { tribus, tribu_du_jour: tdj, limite } = await api('GET', '/api/tribus');
    const nom = (window.appli.utilisateur && window.appli.utilisateur.nom) || '';
    vue.innerHTML = `<h1>Ma tribu</h1><p class="sous-titre">Le même défi, le même jour, pour tout le groupe. Pas de classement : juste ensemble.</p>
      ${tribus.length ? tribus.map(t => `<a class="carte carte-cliquable dz-tribu" href="#/tribus/${esc(t.id)}"><span class="dz-tribu-ico" aria-hidden="true">👥</span>
        <span class="dz-pousse"><strong>${esc(t.nom)}</strong>${t.id === tdj ? ' <span class="pastille pastille-3">Ma dose du jour</span>' : ''}<br>
        <span class="doux">${esc(t.membres)} / ${esc(t.max_membres)} personnes · ${esc(t.faites_auj)} dose${t.faites_auj > 1 ? 's' : ''} faite${t.faites_auj > 1 ? 's' : ''} aujourd’hui</span></span></a>`).join('')
        : `<div class="carte"><p class="vide">Pas encore de tribu. Crée un duo avec ton ou ta partenaire, un ami, un collègue… et faites la même dose chaque jour.</p></div>`}
      ${limite !== null && tribus.length >= limite ? `<p class="doux">Avec l’offre Gratuit, tu fais partie d’une tribu à la fois. <a href="#/abonnement">Premium</a> : jusqu’à 5 tribus de 10 personnes.</p>` : `
      <form class="carte" id="f-creer" novalidate><h2>Créer une tribu</h2>
        <label class="champ"><span>Nom de la tribu</span><input name="nom" maxlength="40" required placeholder="Les Martin, Team compta, Duo du matin…"></label>
        <label class="champ"><span>Ton prénom dans la tribu</span><input name="pseudo" maxlength="30" value="${esc(nom)}"></label>
        <p class="doux">${premium() ? 'Jusqu’à 10 personnes.' : 'Offre Gratuit : un duo (2 personnes). Premium : jusqu’à 10.'}</p>
        <button class="btn" type="submit">Créer</button></form>
      <form class="carte" id="f-rejoindre" novalidate><h2>Rejoindre avec un code</h2>
        <label class="champ"><span>Code reçu (8 caractères)</span><input name="code" maxlength="12" required autocomplete="off" autocapitalize="characters" placeholder="ABCD2345"></label>
        <label class="champ"><span>Ton prénom dans la tribu</span><input name="pseudo" maxlength="30" value="${esc(nom)}"></label>
        <button class="btn btn-secondaire" type="submit">Rejoindre</button></form>`}`;
    if ($('#f-creer')) formulaire($('#f-creer'), async d => { const { tribu } = await api('POST', '/api/tribus', d); toast('Tribu créée : invite tes proches avec le code.'); aller('#/tribus/' + id(tribu.id)); });
    if ($('#f-rejoindre')) formulaire($('#f-rejoindre'), async d => { const { tribu } = await api('POST', '/api/tribus/rejoindre', d); toast('Bienvenue dans « ' + tribu.nom + ' » !'); aller('#/tribus/' + id(tribu.id)); });
  });

  ecran('#/tribus/:id', { titre: 'Tribu' }, async (vue, p) => {
    const r = await api('GET', `/api/tribus/${id(p.id)}`);
    const t = r.tribu;
    const etatMembre = m => !m.statut ? '<span class="doux">pas encore ouverte</span>' : m.statut === 'faite' ? `<span class="pastille pastille-2">✓ Fait ${m.ressenti ? esc(RESSENTIS[m.ressenti][0]) : ''}</span>`
      : m.statut === 'passee' ? '<span class="doux">pause aujourd’hui</span>' : '<span class="doux">en cours 💪</span>';
    const invitation = 'Rejoins ma tribu « ' + t.nom + ' » sur Dozo : chaque jour la même petite dose de mieux, ensemble. Code : ' + t.code;
    vue.innerHTML = `${retour('#/tribu', 'Mes tribus')}<h1>${esc(t.nom)}</h1>
      <p class="sous-titre">${esc(pluriel(r.membres.length, 'personne'))} sur ${esc(t.max_membres)} · ${esc(pluriel(r.faites_semaine, 'dose faite', 'doses faites'))} ensemble cette semaine</p>
      <div class="carte carte-teinte"><h2>La dose de la tribu</h2>${r.defi ? `<p class="dz-defi">${esc(u(r.defi.univers)[1])} ${esc(r.defi.texte)}</p>`
        : '<p class="doux">Pas encore tirée : la première personne qui ouvre sa gélule la découvre pour tout le monde.</p>'}
        ${r.tribu_du_jour ? '<p class="doux">C’est ta dose du jour.</p>' : '<div class="actions"><button class="btn btn-secondaire" type="button" id="choisir">En faire ma dose du jour</button></div>'}</div>
      <div class="carte"><ul class="liste">${r.membres.map(m => `<li class="dz-membre"><span class="dz-initiale" aria-hidden="true">${esc((m.pseudo || '?').slice(0, 1).toUpperCase())}</span><div class="dz-pousse">
          <strong>${esc(m.pseudo)}${m.moi ? ' (moi)' : ''}</strong> ${etatMembre(m)}
          ${m.note ? `<p class="dz-note">« ${esc(m.note)} »</p>` : ''}${m.photo ? `<img class="dz-photo" src="/api/doses/${esc(m.dose_id)}/photo" alt="Photo de ${esc(m.pseudo)}" loading="lazy">` : ''}
          ${m.dose_id && m.statut === 'faite' ? `<div class="dz-reactions">${Object.entries(REACTIONS).map(([k, e]) => `<button type="button" class="dz-reaction"${m.moi ? ' disabled' : ` data-dose="${esc(m.dose_id)}" data-emoji="${esc(k)}"`} aria-pressed="${m.ma_reaction === k}">
            ${esc(e)} <span>${esc((m.reactions || {})[k] || '')}</span></button>`).join('')}</div>` : ''}</div></li>`).join('')}</ul></div>
      ${r.membres.length < t.max_membres ? `<div class="carte"><h2>Inviter</h2><p>Donne ce code à tes proches : ils l’entrent dans Dozo › Tribu › Rejoindre.</p>
        <p class="dz-code">${esc(t.code)}</p><div class="actions"><button class="btn" type="button" id="inviter">Envoyer l’invitation</button></div></div>`
        : `<p class="doux">La tribu est complète.${t.max_membres === 2 ? ' En Premium, son créateur peut ouvrir une tribu jusqu’à 10 personnes.' : ''}</p>`}
      <form class="carte" id="f-tribu" novalidate><h2>Réglages de la tribu</h2>
        ${t.createur ? `<label class="champ"><span>Nom de la tribu</span><input name="nom" maxlength="40" value="${esc(t.nom)}"></label>` : ''}
        <label class="champ"><span>Mon prénom dans la tribu</span><input name="pseudo" maxlength="30" value="${esc((r.membres.find(m => m.moi) || {}).pseudo || '')}"></label>
        <div class="actions"><button class="btn btn-secondaire" type="submit">Enregistrer</button><button class="btn btn-discret" type="button" id="quitter">Quitter la tribu</button></div></form>`;
    clic('#inviter', () => partager(invitation, 'Invitation Dozo'));
    clic('#choisir', async () => { await api('PUT', '/api/preferences', { tribu_id: t.id }); toast('À partir de ta prochaine gélule, tu fais la dose de la tribu.'); aller(location.hash); });
    $$('[data-emoji]').forEach(b => clic(b, async () => {
      await api('POST', `/api/doses/${id(b.dataset.dose)}/reaction`, { emoji: b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.emoji });
      aller(location.hash);
    }));
    formulaire($('#f-tribu'), async d => { await api('PUT', `/api/tribus/${id(t.id)}`, d); toast('Enregistré.'); aller(location.hash); });
    clic('#quitter', async () => { if (!confirm('Quitter « ' + t.nom + ' » ?')) return; await api('DELETE', `/api/tribus/${id(t.id)}`); toast('Tu as quitté la tribu.'); aller('#/tribu'); });
  });

  /* ======================= Réglages ======================= */
  const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(r, c => c.charCodeAt(0)); };
  const appareil = () => { const a = navigator.userAgent; const nav = /Edg\//.test(a) ? 'Edge' : /Firefox/.test(a) ? 'Firefox' : /Chrome/.test(a) ? 'Chrome' : /Safari/.test(a) ? 'Safari' : 'Navigateur';
    const os = /Android/.test(a) ? 'Android' : /iPhone|iPad/.test(a) ? 'iPhone' : /Mac/.test(a) ? 'Mac' : /Windows/.test(a) ? 'Windows' : 'Linux'; return `${nav} · ${os}`; };
  async function abonnementPush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg ? reg.pushManager.getSubscription() : null;
  }

  ecran('#/reglages', { titre: 'Réglages', onglet: 'Réglages', icone: 'reglages' }, async vue => {
    const [pr, tr] = await Promise.all([api('GET', '/api/preferences'), api('GET', '/api/tribus')]);
    const p = pr.preferences;
    const pushOk = pr.push.disponible && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
    const abo = pushOk ? await abonnementPush().catch(() => null) : null;
    vue.innerHTML = `<h1>Réglages</h1>
      <form class="carte" id="f-reglages" novalidate><h2>Mes doses</h2>${champsReglages(p, pr, true)}
        ${tr.tribus.length ? `<label class="champ"><span>Dose du jour</span><select name="tribu_id"><option value="">Ma dose personnelle</option>
          ${tr.tribus.map(t => `<option value="${esc(t.id)}"${t.id === p.tribu_id ? ' selected' : ''}>La dose de la tribu « ${esc(t.nom)} »</option>`).join('')}</select></label>` : ''}
        <button class="btn" type="submit">Enregistrer</button><p class="doux">Les changements valent à partir de ta prochaine gélule.</p></form>
      <div class="carte"><h2>Notifications</h2>
        ${pushOk ? `<label class="dz-case"><input type="checkbox" id="p-push"${p.rappels_push ? ' checked' : ''}><span>Le matin quand ma dose est prête, et un rappel doux le soir si elle attend encore</span></label>
          <div class="actions">${abo ? '<button class="btn btn-secondaire" id="push-essai" type="button">Notification d’essai</button><button class="btn btn-discret" id="push-off" type="button">Désactiver sur cet appareil</button>'
            : '<button class="btn" id="push-on" type="button">Activer sur cet appareil</button>'}</div>
          ${pr.appareils.length ? `<p class="doux">Appareils : ${pr.appareils.map(a => esc(a.libelle || 'appareil')).join(', ')}</p>` : ''}`
          : '<p class="doux">Les notifications s’activent depuis l’app installée sur ton téléphone (ou un navigateur récent, en HTTPS).</p>'}</div>
      <div class="carte"><h2>Et aussi</h2><ul class="liste"><li><a href="#/cures">💊 Les cures de 7 et 21 jours</a></li><li><a href="#/collection">✨ Ma collection de gélules</a></li>
        <li><a href="#/bienvenue">👋 Revoir l’accueil</a></li></ul>
        <p class="doux dz-mention">Dozo propose des micro-actions du quotidien, sans effort intense ni privation. Écoute-toi : tu peux toujours passer une dose.</p></div>`;
    const form = $('#f-reglages');
    formulaire(form, async () => {
      const corps = lireReglages(form, pr, true);
      if (form.elements.tribu_id) corps.tribu_id = form.elements.tribu_id.value || null;
      await api('PUT', '/api/preferences', corps); toast('Réglages enregistrés.');
    });
    if ($('#p-push')) $('#p-push').addEventListener('change', ev => api('PUT', '/api/preferences', { rappels_push: ev.target.checked }).then(() => toast('Préférence enregistrée.')).catch(e => { ev.target.checked = !ev.target.checked; toast(e.message, true); }));
    clic('#push-on', async () => {
      if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications refusées : autorise-les dans les réglages du navigateur.');
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(pr.push.cle) });
      const j = sub.toJSON();
      await api('POST', '/api/push', { endpoint: j.endpoint, keys: j.keys, libelle: appareil() });
      toast('Notifications activées sur cet appareil.'); aller(location.hash);
    });
    clic('#push-off', async () => { const s = await abonnementPush(); if (s) { await api('DELETE', '/api/push', { endpoint: s.endpoint }); await s.unsubscribe(); } toast('Notifications désactivées sur cet appareil.'); aller(location.hash); });
    clic('#push-essai', () => api('POST', '/api/push/essai', {}).then(() => toast('Notification envoyée.')));
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte' }, null);   // onglet vers l'écran du socle
})();
