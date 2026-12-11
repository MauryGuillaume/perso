/* ecran-commun.js — Scoreo : morceaux partagés par les écrans (pastilles de joueurs, champs de points, formats, écran allumé). */
(function () {
  'use strict';
  const S = window.scoreo = window.scoreo || {};
  const A = window.appli = window.appli || {};
  const ui = S.ui = {};
  window.ECRANS_APP = window.ECRANS_APP || {};

  const fmt = new Intl.NumberFormat('fr-FR');
  /** Nombre lisible à la française (1 000 ; −12). */
  ui.nombre = n => (n == null || !Number.isFinite(+n) ? '–' : fmt.format(+n).replace('-', '−'));
  ui.signe = n => (+n > 0 ? '+' + ui.nombre(n) : ui.nombre(n));
  ui.date = iso => { try { return new Date(iso).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return ''; } };
  ui.dateHeure = iso => { try { return new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; } };
  ui.initiale = nom => (String(nom || '?').trim()[0] || '?').toUpperCase();
  ui.pluriel = (n, mot, motPluriel) => ui.nombre(n) + ' ' + (Math.abs(n) > 1 ? (motPluriel || mot + 's') : mot);

  /** Classe de couleur d'un joueur (1 à 8, variables --joueur-N de style.css). */
  ui.c = n => 'j-c' + (n >= 1 && n <= S.COULEURS ? n : 1);
  ui.puce = couleur => `<span class="puce ${ui.c(couleur)}" aria-hidden="true"></span>`;
  ui.avatar = (p, classe) => `<span class="avatar ${ui.c(p.couleur)}${classe ? ' ' + classe : ''}" aria-hidden="true">${A.esc(ui.initiale(p.nom))}</span>`;
  /** Nom d'un participant (joueur ou équipe) avec sa pastille. */
  ui.nomPart = p => `<span class="nom-part">${ui.puce(p.couleur)}<span>${A.esc(p.nom)}</span></span>`;

  /** Texte des règles d'un modèle, en paragraphes. */
  ui.regles = m => String(m.regles || m.court || '').split('\n').filter(Boolean).map(l => `<p>${A.esc(l)}</p>`).join('') || '<p class="doux">Pas de règle écrite.</p>';
  ui.ouvrirRegles = m => A.feuille('Règles : ' + m.nom, `<div class="texte-regles">${ui.regles(m)}</div>`);
  /** Résumé d'une règle : façon de compter, gagnant, fin. */
  ui.resumeModele = function (m, reglages) {
    const r = reglages || {};
    const obj = r.objectif !== undefined ? r.objectif : m.objectif;
    const fin = m.saisie === 'des' ? 'grille' : r.fin || m.fin;
    const morceaux = [];
    if (m.descendre) morceaux.push('Départ ' + ui.nombre(obj || 501) + ', jusqu’à 0 pile');
    else if (fin === 'objectif' && obj != null) morceaux.push((m.exact ? 'Pile ' : 'En ') + ui.nombre(obj) + ' points');
    else if (fin === 'manches') morceaux.push(ui.pluriel(r.manches || m.manches || 0, 'manche'));
    else if (fin === 'grille') morceaux.push('Grille complète');
    else morceaux.push('Fin quand tu veux');
    morceaux.push(m.sens === 'bas' ? 'le plus bas gagne' : 'le plus haut gagne');
    return morceaux.join(' · ');
  };

  /* ---------- Champ de points avec −/+ et boutons rapides ---------- */
  /** opts : { nom, valeur, libelle, min, max, pas, rapides, negatifs, etiquette } */
  ui.champPoints = function (o) {
    const id = 'f-' + o.nom.replace(/[^a-z0-9_-]/gi, '');
    const rapides = (o.rapides || []).filter(v => o.negatifs || v >= 0);
    const remplace = rapides.includes(0) || !!o.remplace;
    return `<div class="champ-points" data-champ="${A.esc(o.nom)}">
      <label class="champ-points-tete" for="${id}">${o.etiquette || A.esc(o.libelle)}</label>
      <div class="champ-points-ligne">
        <button type="button" class="btn-rond btn-pas" data-pas="-1" aria-label="Moins ${A.esc(o.pas || 1)} pour ${A.esc(o.libelle)}">${A.icone('moins')}</button>
        <input id="${id}" name="${A.esc(o.nom)}" type="text" inputmode="${o.negatifs || (o.pas && o.pas < 1) ? 'decimal' : 'numeric'}" autocomplete="off" enterkeyhint="next"
          value="${o.valeur == null ? '' : A.esc(o.valeur)}" placeholder="0" data-min="${o.min == null ? '' : o.min}" data-max="${o.max == null ? '' : o.max}" data-pas="${o.pas || 1}" ${o.negatifs ? 'data-negatifs' : ''}>
        <button type="button" class="btn-rond btn-pas" data-pas="1" aria-label="Plus ${A.esc(o.pas || 1)} pour ${A.esc(o.libelle)}">${A.icone('plus')}</button>
      </div>
      ${rapides.length ? `<div class="rapides" role="group" aria-label="${remplace ? 'Valeurs' : 'Ajouter'} pour ${A.esc(o.libelle)}">${rapides.map(v => `<button type="button" data-rapide="${v}" ${remplace ? 'data-remplace' : ''}>${remplace ? '' : '+'}${ui.nombre(v)}</button>`).join('')}</div>` : ''}
    </div>`;
  };
  /** Lit un champ de points : nombre, ou null si vide, ou NaN si invalide. */
  ui.lireNombre = function (input) {
    const t = String(input.value).replace(/\s/g, '').replace(',', '.').replace('−', '-');
    if (t === '') return null;
    if (!/^-?\d+(\.\d+)?$/.test(t)) return NaN;
    return +t;
  };
  /** Branche les −/+ et les boutons rapides ; apres() est appelé à chaque changement. */
  ui.brancherPoints = function (racine, apres) {
    racine.querySelectorAll('.champ-points').forEach(bloc => {
      const input = bloc.querySelector('input');
      const borne = v => {
        const min = input.dataset.min === '' ? -Infinity : +input.dataset.min;
        const max = input.dataset.max === '' ? Infinity : +input.dataset.max;
        if (!input.hasAttribute('data-negatifs')) v = Math.max(0, v);
        return Math.max(min, Math.min(max, v));
      };
      const poser = v => { input.value = String(borne(Math.round(v * 2) / 2)).replace('.', ','); input.removeAttribute('aria-invalid'); if (apres) apres(input); };
      bloc.querySelectorAll('[data-pas]').forEach(b => { if (b.tagName === 'BUTTON') b.onclick = () => { const n = ui.lireNombre(input); poser((Number.isFinite(n) ? n : 0) + (+b.dataset.pas) * (+input.dataset.pas || 1)); }; });
      bloc.querySelectorAll('[data-rapide]').forEach(b => {
        b.onclick = () => { const n = ui.lireNombre(input); poser(b.hasAttribute('data-remplace') ? +b.dataset.rapide : (Number.isFinite(n) ? n : 0) + (+b.dataset.rapide)); };
      });
      input.addEventListener('input', () => { input.removeAttribute('aria-invalid'); if (apres) apres(input); });
      input.addEventListener('focus', () => { if (input.value === '0') input.select(); });
    });
  };

  /* ---------- Groupe de choix (boutons à bascule, un seul choisi) ---------- */
  /** choix : [{ valeur, libelle, couleur? }] ; affiche des pastilles cliquables (aria-pressed). */
  ui.choix = function (nom, choix, valeur, libelle) {
    return `<div class="choix" role="group" aria-label="${A.esc(libelle)}" data-choix="${A.esc(nom)}">${choix.map(c => `<button type="button" data-valeur="${A.esc(c.valeur)}" aria-pressed="${String(c.valeur) === String(valeur)}">${c.couleur ? ui.puce(c.couleur) : ''}<span>${A.esc(c.libelle)}</span></button>`).join('')}</div>`;
  };
  ui.brancherChoix = function (racine, apres) {
    racine.querySelectorAll('[data-choix]').forEach(g => {
      g.querySelectorAll('button').forEach(b => {
        b.onclick = () => {
          const deja = b.getAttribute('aria-pressed') === 'true';
          if (deja && g.hasAttribute('data-facultatif')) b.setAttribute('aria-pressed', 'false');
          else g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          if (apres) apres(g.dataset.choix, ui.valeurChoix(racine, g.dataset.choix));
        };
      });
    });
  };
  ui.valeurChoix = (racine, nom) => { const b = racine.querySelector(`[data-choix="${CSS.escape(nom)}"] [aria-pressed="true"]`); return b ? b.dataset.valeur : ''; };

  /* ---------- Écran toujours allumé (mode table) ---------- */
  let verrou = null;
  ui.garderAllume = async function (oui) {
    try {
      if (oui && 'wakeLock' in navigator) { verrou = await navigator.wakeLock.request('screen'); }
      else if (!oui && verrou) { await verrou.release(); verrou = null; }
    } catch (e) { verrou = null; }
  };

  /* ---------- Partager un texte (ou le copier) ---------- */
  ui.partager = async function (titre, texte) {
    if (navigator.share) {
      try { await navigator.share({ title: titre, text: texte }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await navigator.clipboard.writeText(texte); A.toast('Résultat copié : tu peux le coller où tu veux.'); }
    catch (e) { A.feuille('Résultat', `<textarea class="texte-copie" readonly rows="8">${A.esc(texte)}</textarea>`); }
  };

  /** Écran vide illustré. */
  ui.vide = (texte, action) => `<div class="carte vide-carte"><span class="illustration" aria-hidden="true"></span><p class="centre-texte">${texte}</p>${action || ''}</div>`;

  /** Si le stockage n'est pas disponible, prévient une fois. */
  let averti = false;
  ui.avertirStockage = function () {
    if (S.sansStockage && !averti) { averti = true; A.toast('Ce navigateur ne garde pas les parties : elles seront perdues à la fermeture.'); }
  };
})();
