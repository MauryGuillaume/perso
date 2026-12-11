/* animations.js — Respiraly : les trois animations de séance (cercle, vague, carré).
   Chaque animation reçoit le « niveau » des poumons (0 vides, 1 pleins, jusqu'à 1,12 au soupir) et l'avancement du cycle.
   Tout est dessiné en SVG ou CSS et mis à jour par JavaScript (CSSOM) : compatible avec la CSP. */
(function () {
  'use strict';
  const R = window.respi = window.respi || {};
  const NS = 'http://www.w3.org/2000/svg';
  const el = (nom, attrs, parent) => { const e = document.createElementNS(NS, nom); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); if (parent) parent.appendChild(e); return e; };
  const reduit = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  R.ANIMATIONS = { auto: 'Automatique', cercle: 'Cercle', vague: 'Vague', carre: 'Carré' };
  /** « auto » : le carré pour la respiration carrée, le cercle sinon. */
  R.animationPour = (choix, exercice) => (choix && choix !== 'auto' && R.ANIMATIONS[choix]) ? choix : (exercice === 'carre' ? 'carre' : 'cercle');

  const CREER = {
    cercle(boite) {
      boite.className = 'souffle';
      boite.innerHTML = '<div class="souffle-guide"></div><div class="souffle-cercle"></div><div class="souffle-coeur"></div>';
      const c = boite.querySelector('.souffle-cercle');
      return (niveau) => {
        const e = 0.55 + 0.45 * Math.min(1.12, niveau);
        if (reduit()) c.style.opacity = String(0.35 + Math.min(1, niveau) * 0.6);
        else c.style.transform = `scale(${e.toFixed(4)})`;
      };
    },
    vague(boite) {
      boite.className = 'souffle souffle-svg';
      const svg = el('svg', { viewBox: '0 0 300 300', 'aria-hidden': 'true' }, boite);
      const defs = el('defs', {}, svg);
      const clip = el('clipPath', { id: 'clip-vague' }, defs); el('circle', { cx: 150, cy: 150, r: 140 }, clip);
      el('circle', { cx: 150, cy: 150, r: 146, class: 'anim-contour' }, svg);
      const g = el('g', { 'clip-path': 'url(#clip-vague)' }, svg);
      el('rect', { x: 0, y: 0, width: 300, height: 300, class: 'anim-fond' }, g);
      const arriere = el('path', { class: 'anim-eau-2' }, g), avant = el('path', { class: 'anim-eau' }, g);
      const vague = (y, amp, dec) => {
        let d = `M0 ${y}`;
        for (let x = 0; x <= 300; x += 10) d += ` L${x} ${(y + Math.sin(x / 300 * Math.PI * 2 + dec) * amp).toFixed(1)}`;
        return d + ' L300 300 L0 300 Z';
      };
      return (niveau, _avance, temps) => {
        const y = 285 - Math.min(1.12, niveau) * 225;
        const dec = reduit() ? 0 : temps / 1400;
        avant.setAttribute('d', vague(y, 7, dec));
        arriere.setAttribute('d', vague(y - 6, 6, -dec * 0.8 + 1.5));
      };
    },
    carre(boite) {
      boite.className = 'souffle souffle-svg';
      const svg = el('svg', { viewBox: '0 0 300 300', 'aria-hidden': 'true' }, boite);
      el('rect', { x: 40, y: 40, width: 220, height: 220, rx: 18, class: 'anim-contour' }, svg);
      const rempli = el('rect', { x: 150, y: 150, width: 0, height: 0, rx: 14, class: 'anim-remplissage' }, svg);
      const trace = el('rect', { x: 40, y: 40, width: 220, height: 220, rx: 18, class: 'anim-trace', pathLength: 100 }, svg);
      const point = el('circle', { r: 11, class: 'anim-point' }, svg);
      // Le tracé part du coin bas gauche et monte (inspiration), puis va à droite, descend, revient : un côté par phase
      const position = a => {
        const c = 220, x0 = 40, y0 = 260, p = (a % 1) * 4, cote = Math.floor(p), f = p - cote;
        if (cote === 0) return [x0, y0 - f * c];
        if (cote === 1) return [x0 + f * c, y0 - c];
        if (cote === 2) return [x0 + c, y0 - c + f * c];
        return [x0 + c - f * c, y0];
      };
      return (niveau, avanceCycle) => {
        const [x, y] = position(avanceCycle);
        point.setAttribute('cx', x.toFixed(1)); point.setAttribute('cy', y.toFixed(1));
        // Le contour se dessine depuis le coin haut gauche du rectangle SVG : on décale d'un quart pour partir du bas gauche
        const a = (avanceCycle % 1) * 100;
        trace.setAttribute('stroke-dasharray', `${a.toFixed(2)} ${(100 - a).toFixed(2)}`);
        trace.setAttribute('stroke-dashoffset', '-75');
        const t = 40 + Math.min(1.1, niveau) * 140;
        rempli.setAttribute('x', (150 - t / 2).toFixed(1)); rempli.setAttribute('y', (150 - t / 2).toFixed(1));
        rempli.setAttribute('width', t.toFixed(1)); rempli.setAttribute('height', t.toFixed(1));
      };
    }
  };

  /** Crée l'animation dans « boite » ; renvoie maj(niveau, avanceCycle, tempsMs). */
  R.creerAnimation = (boite, nom) => (CREER[nom] || CREER.cercle)(boite);

  /** Niveau des poumons selon la phase (0 → 1). La seconde inspiration du soupir part de 0,85. */
  const doux = p => 0.5 - Math.cos(Math.PI * p) / 2;
  R.niveau = (type, avance, suivantType, precedentType) => {
    if (type === 0) return (suivantType === 4 ? 0.85 : 1) * doux(avance);
    if (type === 4) return 0.85 + 0.27 * doux(avance);
    if (type === 1) return 1;
    if (type === 2) return (precedentType === 4 ? 1.12 : 1) * (1 - doux(avance));
    return 0;
  };
})();

/* Anneau de progression (objectif du jour) : SVG statique, seul le pourcentage varie. */
(function () {
  'use strict';
  const R = window.respi;
  R.anneau = (pct, centre, legende) => {
    const p = Math.max(0, Math.min(100, Number(pct) || 0));
    return `<svg class="anneau" viewBox="0 0 120 120" role="img" aria-label="${window.appli.esc(legende || p + ' %')}">
      <circle cx="60" cy="60" r="50" class="anneau-fond"/>
      <circle cx="60" cy="60" r="50" class="anneau-plein${p >= 100 ? ' atteint' : ''}" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 60 60)"/>
      <text x="60" y="58" class="anneau-texte">${window.appli.esc(centre)}</text>
      <text x="60" y="78" class="anneau-sous">${p >= 100 ? 'atteint' : 'objectif'}</text></svg>`;
  };
})();
