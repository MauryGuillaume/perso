/* ecran-cave.js — Apogée : Cave (inventaire). Segments Liste · Plan.
   Liste : recherche, filtres (couleur, état, rangement), tri. Plan : chaque rangement en grille (une bouteille par case,
   colorée selon l'état) ou en zone libre ; toucher une case ouvre la bouteille ou y range une bouteille.
   Adresses : #/cave · #/cave/plan · #/cave/plan/<rangement> · #/cave/placer/<bouteille> (choisir la case d'une bouteille). */
(function () {
  'use strict';
  const A = window.appli, P = window.apogee, G = window.APOGEE_GARDE, ui = window.ui;

  const TRIS = [['urgence', 'Urgence'], ['millesime', 'Millésime'], ['nom', 'Nom'], ['entree', 'Entrée en cave']];
  const ETATS = [['', 'Tous les états'], ['passee', 'Passées'], ['vite', 'À boire vite'], ['apogee', 'À leur apogée'], ['prete', 'Prêtes'], ['jeune', 'Trop jeunes']];

  window.ECRANS_APP.cave = {
    titre: 'Cave', onglet: 'Cave', icone: 'liste',
    rendre(racine, params) {
      const placer = params[0] === 'placer' ? P.bouteille(params[1]) : null;
      const vue = placer || params[0] === 'plan' ? 'plan' : params[0] === 'liste' ? 'liste' : (P.reglages().vue_cave || 'liste');
      racine.innerHTML = `<h1>${placer ? 'Ranger la bouteille' : 'Votre cave'}</h1>
        ${placer ? '' : ui.segments('vue', [['liste', 'Liste'], ['plan', 'Plan']], vue, 'Affichage')}
        <div data-contenu></div>`;
      const contenu = racine.querySelector('[data-contenu]');
      ui.brancherSegments(racine, 'vue', v => { P.regler({ vue_cave: v }); history.replaceState(null, '', '#/cave/' + v); afficher(v); });
      function afficher(v) { if (v === 'plan') plan(contenu, placer, params[0] === 'plan' ? params[1] : null); else liste(contenu); }
      afficher(vue);
    }
  };

  /* ---------- Liste ---------- */
  function liste(racine) {
    const vins = P.vinsEnCave();
    if (!vins.length) {
      racine.innerHTML = `<p class="vide">Votre cave est vide.</p><p class="actions actions-centre"><a class="btn" href="#/ajouter">${A.icone('photo')}Ajouter une bouteille</a></p>${ui.pub()}`;
      return;
    }
    const R = P.reglages();
    const couleurs = [...new Set(vins.map(v => v.couleur))];
    const rangements = P.rangements();
    racine.innerHTML = `
      <form class="filtres" data-filtres role="search" novalidate>
        <label class="champ champ-recherche"><span class="sr">Rechercher</span>${A.icone('recherche')}<input type="search" name="q" placeholder="Domaine, appellation, millésime…" autocomplete="off" enterkeyhint="search"></label>
        <div class="filtres-ligne">
          <label class="champ"><span>Couleur</span><select name="couleur"><option value="">Toutes</option>${couleurs.map(c => `<option value="${A.esc(c)}">${A.esc(G.COULEURS[c])}</option>`).join('')}</select></label>
          <label class="champ"><span>État</span><select name="etat">${ETATS.map(([v, l]) => `<option value="${v}">${A.esc(l)}</option>`).join('')}</select></label>
          ${rangements.length ? `<label class="champ"><span>Rangement</span><select name="rangement"><option value="">Partout</option>${rangements.map(r => `<option value="${A.esc(r.id)}">${A.esc(r.nom)}</option>`).join('')}<option value="-">Non rangées</option></select></label>` : ''}
          <label class="champ"><span>Tri</span><select name="tri">${TRIS.map(([v, l]) => `<option value="${v}"${v === R.tri_cave ? ' selected' : ''}>${A.esc(l)}</option>`).join('')}</select></label>
        </div>
      </form>
      <p class="doux resume" data-resume aria-live="polite"></p>
      <ul class="liste carte" data-liste></ul>
      ${ui.pub()}
      ${ui.fab()}`;
    const form = racine.querySelector('[data-filtres]');
    form.onsubmit = e => { e.preventDefault(); const champ = form.q; if (champ) champ.blur(); };
    function filtrer() {
      const q = ui.normaliser(form.q.value), c = form.couleur.value, e = form.etat.value, r = form.rangement ? form.rangement.value : '', tri = form.tri.value;
      let l = P.vinsEnCave().filter(v => {
        if (c && v.couleur !== c) return false;
        if (e && P.garde.etat(v).code !== e) return false;
        if (r === '-' && !P.enCave(v.id).some(b => !b.rangement_id)) return false;
        if (r && r !== '-' && !P.enCave(v.id).some(b => b.rangement_id === r)) return false;
        if (q && !ui.normaliser([v.domaine, v.cuvee, v.appellation, v.region, v.millesime, v.offert_par, G.COULEURS[v.couleur]].join(' ')).includes(q)) return false;
        return true;
      });
      const cmp = { urgence: P.garde.parUrgence, millesime: (a, b) => (a.millesime || 9999) - (b.millesime || 9999), nom: (a, b) => P.nomVin(a).localeCompare(P.nomVin(b), 'fr'), entree: (a, b) => (b.entree_le || '').localeCompare(a.entree_le || '') }[tri];
      l.sort(cmp);
      const n = l.reduce((s, v) => s + P.quantite(v.id), 0);
      racine.querySelector('[data-resume]').textContent = `${l.length} vin${l.length > 1 ? 's' : ''} · ${ui.bouteilles(n)}`;
      racine.querySelector('[data-liste]').innerHTML = l.length ? l.map(v => {
        const empl = [...new Set(P.enCave(v.id).map(b => P.rangement(b.rangement_id)).filter(Boolean).map(x => x.nom))].join(', ');
        return ui.ligneVin(v, `× ${P.quantite(v.id)}`, empl || (v.millesime ? '' : 'sans année'));
      }).join('') : '<li class="doux">Aucun vin ne correspond.</li>';
    }
    form.oninput = filtrer;
    form.tri.onchange = () => { P.regler({ tri_cave: form.tri.value }); filtrer(); };
    filtrer();
  }

  /* ---------- Plan ---------- */
  function plan(racine, placer, rangementVoulu) {
    const rangements = P.rangements();
    if (!rangements.length) {
      racine.innerHTML = `<section class="carte vide-carte"><span class="illustration" aria-hidden="true"></span><h2>Dessinez votre cave</h2>
        <p class="doux">Créez un casier ou une cave à vin en grille (lignes × colonnes), ou une zone libre (carton, étagère). Chaque case prend la couleur de l’état du vin.</p>
        <a class="btn" href="#/rangement/nouveau">${A.icone('ajouter')}Créer un rangement</a></section>`;
      return;
    }
    let actif = (rangementVoulu && P.rangement(rangementVoulu)) || (placer && placer.rangement_id && P.rangement(placer.rangement_id)) || rangements[0];
    const vinPlace = placer ? P.vin(placer.vin_id) : null;
    racine.innerHTML = `
      ${placer && vinPlace ? `<div class="carte carte-teinte placer">${ui.vignette(vinPlace)}<span class="pousse"><b>${A.esc(P.nomVin(vinPlace))}</b><span class="doux">Touchez une case libre (ou occupée : les bouteilles échangent leur place).</span></span></div>` : ''}
      ${rangements.length > 1 ? `<label class="champ"><span>Rangement</span><select data-rangement>${rangements.map(r => `<option value="${A.esc(r.id)}"${r.id === actif.id ? ' selected' : ''}>${A.esc(r.nom)}</option>`).join('')}</select></label>` : ''}
      <div data-plan></div>
      ${placer ? `<div class="actions"><a class="btn btn-discret" href="#/vin/${encodeURIComponent(placer.vin_id)}">Annuler</a>${placer.rangement_id ? '<button type="button" class="btn btn-secondaire" data-sortir-rangement>Ne plus ranger</button>' : ''}</div>`
        : `<div class="legende" aria-label="Légende">${Object.entries(P.garde.ETATS).map(([, e]) => `<span><i class="case-temoin ${e.classe}"></i>${A.esc(e.libelle)}</span>`).join('')}<span><i class="case-temoin"></i>Libre</span></div>
        <div class="actions"><a class="btn btn-secondaire btn-petit" href="#/rangement/nouveau">${A.icone('ajouter')}Nouveau rangement</a><a class="btn btn-discret btn-petit" data-modifier href="#">${A.icone('crayon')}Modifier ce rangement</a></div>
        <div data-non-ranges></div>`}`;
    const sel = racine.querySelector('[data-rangement]');
    if (sel) sel.onchange = () => { actif = P.rangement(sel.value); dessiner(); };
    const sortir = racine.querySelector('[data-sortir-rangement]');
    if (sortir) sortir.onclick = async () => { await P.placer(placer.id, null, null); A.toast('Bouteille retirée du plan.'); location.hash = '#/vin/' + encodeURIComponent(placer.vin_id); };

    function dessiner() {
      const mod = racine.querySelector('[data-modifier]');
      if (mod) mod.href = '#/rangement/' + encodeURIComponent(actif.id);
      const zone = racine.querySelector('[data-plan]');
      const bs = P.dansRangement(actif.id);
      if (actif.type === 'zone') {
        zone.innerHTML = `<section class="carte"><h2>${A.esc(actif.nom)}</h2><p class="doux">Zone libre · ${ui.bouteilles(bs.length)}</p>
          ${placer ? `<button type="button" class="btn" data-ici>Ranger ici</button>` : ''}
          <ul class="liste">${regrouper(bs).map(([v, n]) => ui.ligneVin(v, `× ${n}`)).join('') || '<li class="doux">Aucune bouteille ici.</li>'}</ul></section>`;
        const ici = zone.querySelector('[data-ici]');
        if (ici) ici.onclick = async () => { await P.placer(placer.id, actif.id, null); A.toast(`Rangée : ${actif.nom}.`); location.hash = '#/vin/' + encodeURIComponent(placer.vin_id); };
      } else {
        const cases = [];
        for (let l = 0; l < actif.lignes; l++) {
          cases.push(`<span class="plan-entete" aria-hidden="true">${String.fromCharCode(65 + l)}</span>`);
          for (let c = 0; c < actif.colonnes; c++) {
            const nom = P.nomCase(l, c);
            const b = bs.find(x => x.case === nom);
            const v = b && P.vin(b.vin_id);
            if (v) {
              const e = P.garde.etat(v);
              const moi = placer && b.id === placer.id;
              cases.push(`<button type="button" class="plan-case ${e.classe}${moi ? ' plan-moi' : ''}" data-case="${nom}" aria-label="${A.esc(`${nom} : ${P.nomVin(v)}, ${e.libelle}`)}">${v.vignette ? `<img src="${A.esc(v.vignette)}" alt="">` : `<span class="coul-${A.esc(v.couleur)}">${A.icone('bouteille')}</span>`}</button>`);
            } else cases.push(`<button type="button" class="plan-case plan-libre" data-case="${nom}" aria-label="${nom} : libre">${placer ? A.icone('ajouter') : ''}</button>`);
          }
        }
        const libres = actif.lignes * actif.colonnes - bs.length;
        zone.innerHTML = `<section class="carte plan-carte"><div class="entete-liste"><h2>${A.esc(actif.nom)}</h2><span class="montant">${bs.length} / ${actif.lignes * actif.colonnes}</span></div>
          <div class="plan-defile"><div class="plan" data-css="--colonnes:${actif.colonnes}">
            <span class="plan-entete" aria-hidden="true"></span>${Array.from({ length: actif.colonnes }, (_, c) => `<span class="plan-entete" aria-hidden="true">${c + 1}</span>`).join('')}
            ${cases.join('')}</div></div>
          <p class="doux">${ui.bouteilles(bs.length)} · ${libres} case${libres > 1 ? 's' : ''} libre${libres > 1 ? 's' : ''}</p></section>`;
        ui.appliquerStyles(zone);
        zone.querySelectorAll('[data-case]').forEach(btn => { btn.onclick = () => toucher(btn.dataset.case); });
      }
      if (!placer) nonRanges();
    }

    async function toucher(cas) {
      const b = P.dansCase(actif.id, cas);
      if (placer) {
        if (b && b.id === placer.id) { location.hash = '#/vin/' + encodeURIComponent(placer.vin_id); return; }
        await P.placer(placer.id, actif.id, cas);
        A.toast(b ? `Échangée avec ${P.nomVin(P.vin(b.vin_id))}.` : `Rangée en ${cas}.`);
        location.hash = '#/vin/' + encodeURIComponent(placer.vin_id);
        return;
      }
      if (b) { location.hash = '#/vin/' + encodeURIComponent(b.vin_id); return; }
      // Case libre : proposer une bouteille non rangée
      const libres = P.bouteilles().filter(x => x.etat === 'en_cave' && !x.rangement_id);
      if (!libres.length) { A.toast(`Case ${cas} libre. Ajoutez une bouteille pour la ranger ici.`); return; }
      A.feuille(`Ranger en ${cas}`, `<p class="doux">Bouteilles pas encore rangées :</p><div class="choix-liste">${regrouper(libres).map(([v, n]) =>
        `<button type="button" class="choix" data-vin="${A.esc(v.id)}">${ui.vignette(v)}<span class="pousse"><b>${A.esc(P.nomVin(v))}</b><span class="doux">${A.esc(v.appellation)} · × ${n}</span></span></button>`).join('')}</div>`,
      f => f.querySelectorAll('[data-vin]').forEach(btn => {
        btn.onclick = async () => {
          const bt = libres.find(x => x.vin_id === btn.dataset.vin);
          A.fermerFeuille();
          await P.placer(bt.id, actif.id, cas);
          A.toast(`Rangée en ${cas}.`);
          dessiner();
        };
      }));
    }

    function nonRanges() {
      const el = racine.querySelector('[data-non-ranges]');
      const libres = P.bouteilles().filter(x => x.etat === 'en_cave' && !x.rangement_id);
      el.innerHTML = libres.length ? `<section class="carte"><h2>Pas encore rangées</h2><p class="doux">Touchez une case libre du plan pour y ranger l’une d’elles.</p>
        <ul class="liste">${regrouper(libres).map(([v, n]) => ui.ligneVin(v, `× ${n}`)).join('')}</ul></section>` : '';
    }
    dessiner();
  }

  /** [vin, nombre de bouteilles] pour une liste de bouteilles, par urgence. */
  function regrouper(bs) {
    const m = new Map();
    bs.forEach(b => m.set(b.vin_id, (m.get(b.vin_id) || 0) + 1));
    return [...m.entries()].map(([id, n]) => [P.vin(id), n]).filter(([v]) => v).sort((a, b) => P.garde.parUrgence(a[0], b[0]));
  }
  window.ui.regrouper = regrouper;
})();
