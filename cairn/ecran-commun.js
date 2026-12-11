/* ecran-commun.js — Cairn : morceaux partagés par les écrans (profil de dénivelé, cartes d'itinéraire, import GPX,
   téléchargement de zone, rappel de sécurité, bandeau de pub). */
(function () {
  'use strict';
  const C = window.cairn = window.cairn || {};
  const A = window.appli = window.appli || {};
  const K = window.CAIRN_CONFIG;
  const g = () => C.geo;
  const ui = C.ui = {};

  /* ---------- Carte d'itinéraire (listes) ---------- */
  ui.carteItineraire = (it, horsLigne, epingle) => `<a class="carte carte-cliquable it-carte" href="#/itineraire/${encodeURIComponent(it.id)}">
      <span class="it-nom">${A.esc(it.nom)}</span>
      <span class="it-chiffres">${A.icone('sport')}<b>${g().km(it.distance)}</b><span aria-hidden="true">·</span>${A.icone('montagne')}<b>${it.denivele.plus} m</b><span class="sr">de dénivelé positif</span><span aria-hidden="true">·</span>${A.icone('horloge')}<b>${g().duree(it.duree_estimee)}</b></span>
      <span class="it-pastilles">${epingle ? '<span class="pastille">Prochaine rando</span>' : ''}${horsLigne ? '<span class="pastille pastille-2">Hors ligne</span>' : ''}${it.source === 'trace' ? '<span class="pastille pastille-3">Tracé main</span>' : ''}${it.altitudes < 0.9 ? '<span class="pastille pastille-alerte">Altitudes à compléter</span>' : ''}</span>
    </a>`;

  ui.carteSortie = s => `<a class="carte carte-cliquable it-carte" href="#/sortie/${encodeURIComponent(s.id)}">
      <span class="it-nom">${A.esc(s.nom)}</span>
      <span class="doux">${A.esc(g().dateLongue(s.debut))}</span>
      <span class="it-chiffres">${A.icone('sport')}<b>${g().km(s.distance)}</b><span aria-hidden="true">·</span>${A.icone('montagne')}<b>${s.denivele ? s.denivele.plus : 0} m</b><span aria-hidden="true">·</span>${A.icone('horloge')}<b>${g().duree((s.duree || 0) / 60)}</b></span>
    </a>`;

  /* ---------- Profil de dénivelé (SVG, couleurs par classes) ---------- */
  const L_SVG = 340, H_SVG = 150, M = { g: 38, d: 8, h: 10, b: 22 };
  /** Dessine le profil dans conteneur. options : { fait (m), surCurseur(index|null) }. Renvoie { majFait(m), montrer(index) }. */
  ui.profil = function (conteneur, points, options = {}) {
    const avecAlt = points.filter(p => p.ele != null);
    if (avecAlt.length < 2) {
      conteneur.innerHTML = `<p class="doux profil-vide">Pas d'altitudes pour ce tracé. ${navigator.onLine ? '' : 'Connecte-toi puis '}touche « Compléter les altitudes ».</p>`;
      return { majFait() {}, montrer() {} };
    }
    const cum = g().cumuls(points);
    const tot = cum[cum.length - 1] || 1;
    const eles = avecAlt.map(p => p.ele);
    let min = Math.min(...eles), max = Math.max(...eles);
    const marge = Math.max(20, (max - min) * 0.12); min = Math.floor((min - marge) / 10) * 10; max = Math.ceil((max + marge) / 10) * 10;
    const X = d => M.g + (d / tot) * (L_SVG - M.g - M.d);
    const Y = e => M.h + (1 - (e - min) / (max - min)) * (H_SVG - M.h - M.b);
    // Point toutes les ~1,5 px au plus
    const pas = Math.max(1, Math.floor(points.length / 400));
    const lig = [];
    let derE = avecAlt[0].ele;
    for (let i = 0; i < points.length; i += pas) { const e = points[i].ele != null ? points[i].ele : derE; derE = e; lig.push([X(cum[i]), Y(e)]); }
    const fin = points[points.length - 1].ele != null ? points[points.length - 1].ele : derE;
    lig.push([X(tot), Y(fin)]);
    const d = 'M' + lig.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    const aire = d + `L${X(tot).toFixed(1)} ${H_SVG - M.b}L${M.g} ${H_SVG - M.b}Z`;
    const grad = [];
    const pasAlt = [50, 100, 200, 250, 500, 1000].find(s => (max - min) / s <= 4) || 1000;
    for (let a = Math.ceil(min / pasAlt) * pasAlt; a <= max; a += pasAlt) grad.push(`<line class="profil-grille" x1="${M.g}" x2="${L_SVG - M.d}" y1="${Y(a).toFixed(1)}" y2="${Y(a).toFixed(1)}"/><text class="profil-texte" x="${M.g - 4}" y="${(Y(a) + 4).toFixed(1)}" text-anchor="end">${a}</text>`);
    const pasKm = [0.5, 1, 2, 5, 10, 20, 50].find(s => tot / 1000 / s <= 6) || 50;
    for (let k = pasKm; k * 1000 < tot; k += pasKm) grad.push(`<text class="profil-texte" x="${X(k * 1000).toFixed(1)}" y="${H_SVG - 6}" text-anchor="middle">${String(k).replace('.', ',')}</text>`);
    grad.push(`<text class="profil-texte" x="${L_SVG - M.d}" y="${H_SVG - 6}" text-anchor="end">km</text>`);
    conteneur.innerHTML = `<svg class="profil" viewBox="0 0 ${L_SVG} ${H_SVG}" role="img" aria-label="Profil de dénivelé : de ${Math.round(Math.min(...eles))} à ${Math.round(Math.max(...eles))} mètres sur ${A.esc(g().km(tot))}">
      <defs><clipPath id="profil-fait"><rect x="0" y="0" width="0" height="${H_SVG}" data-fait-rect/></clipPath></defs>
      ${grad.join('')}
      <path class="profil-aire" d="${aire}"/>
      <path class="profil-aire-faite" d="${aire}" clip-path="url(#profil-fait)"/>
      <path class="profil-ligne" d="${d}"/>
      <g data-curseur hidden><line class="profil-curseur" y1="${M.h}" y2="${H_SVG - M.b}"/><circle class="profil-point" r="5"/></g>
    </svg><p class="profil-info doux" aria-live="polite" data-info>Glisse le doigt sur le profil pour lire l'altitude.</p>`;
    const svg = conteneur.querySelector('svg'), cur = svg.querySelector('[data-curseur]'), info = conteneur.querySelector('[data-info]');
    const rect = svg.querySelector('[data-fait-rect]');
    const montrer = i => {
      if (i == null) { cur.setAttribute('hidden', ''); return; }
      const p = points[i]; const e = p.ele != null ? p.ele : null;
      cur.removeAttribute('hidden');
      cur.querySelector('line').setAttribute('x1', X(cum[i])); cur.querySelector('line').setAttribute('x2', X(cum[i]));
      cur.querySelector('circle').setAttribute('cx', X(cum[i])); cur.querySelector('circle').setAttribute('cy', e != null ? Y(e) : H_SVG - M.b);
      info.textContent = `${g().km(cum[i])} · ${e != null ? Math.round(e) + ' m d’altitude' : 'altitude inconnue'}`;
    };
    const indexDe = ev => {
      const b = svg.getBoundingClientRect();
      const dist = ((ev.clientX - b.left) / b.width * L_SVG - M.g) / (L_SVG - M.g - M.d) * tot;
      let lo = 0, hi = cum.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < dist) lo = mid + 1; else hi = mid; }
      return Math.max(0, Math.min(points.length - 1, lo));
    };
    svg.onpointerdown = svg.onpointermove = ev => { const i = indexDe(ev); montrer(i); if (options.surCurseur) options.surCurseur(i); };
    svg.onpointerleave = () => { if (options.garder) return; montrer(null); if (options.surCurseur) options.surCurseur(null); };
    const majFait = m => { rect.setAttribute('width', Math.max(0, X(Math.min(m || 0, tot)))); };
    majFait(options.fait || 0);
    return { majFait, montrer };
  };

  /* ---------- Import GPX ---------- */
  /** Ouvre le sélecteur de fichiers puis importe. Renvoie la liste des itinéraires créés. */
  ui.choisirGpx = () => new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file'; input.accept = '.gpx,application/gpx+xml,application/xml,text/xml'; input.multiple = true;
    input.onchange = () => ui.importer(Array.from(input.files || []), resolve);
    input.click();
  });
  /** Importe des fichiers GPX ; suite(crees) est appelée une fois les erreurs éventuelles lues. */
  ui.importer = async function (fichiers, suite) {
    const crees = [], erreurs = [];
    for (const f of fichiers) {
      try {
        if (f.size > 15e6) throw new Error('fichier trop lourd (15 Mo au plus)');
        const lus = C.gpx.lire(await f.text(), f.name);
        for (const r of lus) {
          const manque = r.points.filter(p => p.ele == null).length / r.points.length;
          if (manque > 0.1) {
            try { A.toast('Altitudes demandées à l’IGN…'); await C.ign.completerAltitudes(r.points); } catch (e) { A.toast(e.message); }
          }
          crees.push(await C.enregistrerItineraire({ nom: r.nom, description: r.description, points: r.points, source: 'gpx' }));
        }
      } catch (e) { erreurs.push(`${f.name} : ${e.message}`); }
    }
    if (erreurs.length) {
      document.getElementById('toast').hidden = true;
      A.feuille('Import incomplet', `<p>${crees.length ? `${crees.length} itinéraire${crees.length > 1 ? 's' : ''} importé${crees.length > 1 ? 's' : ''}. ` : ''}Ces fichiers n'ont pas pu être lus :</p><ul>${erreurs.map(e => `<li>${A.esc(e)}</li>`).join('')}</ul><div class="actions"><button type="button" class="btn" data-fermer data-focus>OK</button></div>`,
        null, { apres: () => { if (suite) suite(crees); } });
    } else {
      if (crees.length) A.toast(crees.length > 1 ? `${crees.length} itinéraires importés. En route !` : 'Itinéraire importé. En route !');
      if (suite) suite(crees);
    }
    return crees;
  };

  /* ---------- Télécharger une zone ---------- */
  ui.proposerZone = function (zone) {
    if (C.telechargement) { A.toast('Un téléchargement est déjà en cours.'); location.hash = '#/zones'; return; }
    const html = `<p class="doux">Pour voir la carte sans réseau. Zooms ${K.ZONE_ZOOM_MIN} à ${K.ZONE_ZOOM_MAX}, sur ${A.esc(zone.nom)}.</p>
      <fieldset class="choix-fonds"><legend class="doux">Fonds de carte</legend>
        <label class="case"><input type="checkbox" name="plan" checked> Plan IGN</label>
        <label class="case"><input type="checkbox" name="photo"> Photos aériennes</label></fieldset>
      <p class="carte carte-teinte" data-estimation aria-live="polite"></p>
      <div class="actions"><button type="button" class="btn" data-go>${A.icone('zone')}Télécharger</button><button type="button" class="btn btn-discret" data-fermer>Annuler</button></div>`;
    A.feuille('Télécharger la zone', html, f => {
      const fonds = () => ['plan', 'photo'].filter(n => f.querySelector(`[name=${n}]`).checked);
      const maj = () => {
        const fs = fonds();
        const est = fs.length ? C.ign.estimer(zone.bbox, fs) : null;
        f.querySelector('[data-estimation]').innerHTML = est ? `<b>${est.nb.toLocaleString('fr-FR')} tuiles</b> · environ ${g().octets(est.octets)} · ${est.secondes < 90 ? est.secondes + ' s' : Math.ceil(est.secondes / 60) + ' min'}${est.reduit ? `<br><span class="doux">Zone grande : détail limité au zoom ${est.zMax}.</span>` : ''}` : 'Choisis au moins un fond.';
        f.querySelector('[data-go]').disabled = !est;
      };
      f.querySelectorAll('input').forEach(i => { i.onchange = maj; });
      maj();
      f.querySelector('[data-go]').onclick = () => {
        const z = Object.assign({}, zone, { fonds: fonds() });
        A.fermerFeuille();
        ui.lancerTelechargement(z);
        location.hash = '#/zones';
      };
    });
  };
  ui.lancerTelechargement = function (z, maj) {
    C.ign.telechargerZone(z, maj).then(r => {
      if (r.annule) A.toast('Téléchargement arrêté.');
      else if (r.erreurs) A.toast(`Zone gardée, mais ${r.erreurs} tuiles manquent. Relance « Mettre à jour » avec du réseau.`);
      else A.toast(`« ${r.fiche.nom} » est prête hors ligne. Bonne rando !`);
    }).catch(e => A.toast(e.message));
  };

  /* ---------- Rappel de sécurité ---------- */
  ui.TEXTE_SECURITE = 'Cairn ne remplace pas une carte papier ni une boussole. Le GPS et la batterie peuvent lâcher : prends une carte, préviens un proche de ton itinéraire, vérifie la météo. En cas d’urgence, appelle le 112.';
  /** Affiche le rappel la première fois ; la promesse se résout quand il est lu. */
  ui.avertissement = function () {
    if (C.reglages().avertissement_lu) return Promise.resolve(true);
    return new Promise(resolve => {
      A.feuille('Avant de partir', `<p class="securite">${A.icone('alerte')}<span>${A.esc(ui.TEXTE_SECURITE)}</span></p>
        <div class="actions"><button type="button" class="btn btn-large" data-ok data-focus>J'ai compris</button></div>`,
      f => { f.querySelector('[data-ok]').onclick = async () => { await C.regler({ avertissement_lu: true }); A.fermerFeuille(); resolve(true); }; }, { bloquee: true });
    });
  };

  /* ---------- Bandeau de pub (éteint par défaut : config.js, PUB_ACTIVE) ---------- */
  ui.pub = function () {
    if (!K.PUB_ACTIVE || !K.PUBS.length) return '';
    const p = K.PUBS[Math.floor(Math.random() * K.PUBS.length)];
    return `<aside class="pub" aria-label="Publicité"><span class="pastille">Pub</span><a href="${A.esc(p.lien)}" rel="noopener" target="_blank">${A.esc(p.texte)}</a></aside>`;
  };

  /** Branche les boutons « Importer » et « Tracer » d'un écran. */
  ui.brancherAjout = function (racine) {
    racine.querySelectorAll('[data-importer]').forEach(b => {
      b.onclick = async () => {
        const l = await ui.choisirGpx();
        if (l.length === 1) location.hash = '#/itineraire/' + encodeURIComponent(l[0].id); else if (l.length) A.router();
      };
    });
  };
})();
