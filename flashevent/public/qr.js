/* qr.js — QR code en SVG, sans dépendance (norme ISO 18004 : mode octets, correction M, versions 1 à 40).
   window.qrSvg(texte, { marge }) → chaîne SVG (modules en currentColor : la couleur vient de la classe CSS « qr »).
   Sert au QR à imprimer sur les tables et au coin du diaporama. */
'use strict';
(function (racine) {
  const ECC_M = [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  const BLOCS_M = [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];

  const bit = (x, i) => ((x >>> i) & 1) !== 0;
  function modulesBruts(v) {
    let r = (16 * v + 128) * v + 64;
    if (v >= 2) { const n = Math.floor(v / 7) + 2; r -= (25 * n - 10) * n - 55; if (v >= 7) r -= 36; }
    return r;
  }
  const motsDonnees = v => Math.floor(modulesBruts(v) / 8) - ECC_M[v] * BLOCS_M[v];
  function mul(x, y) { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function diviseur(d) {
    const r = new Array(d).fill(0); r[d - 1] = 1; let racineRs = 1;
    for (let i = 0; i < d; i++) { for (let j = 0; j < d; j++) { r[j] = mul(r[j], racineRs); if (j + 1 < d) r[j] ^= r[j + 1]; } racineRs = mul(racineRs, 0x02); }
    return r;
  }
  function reste(donnees, div) {
    const r = div.map(() => 0);
    for (const b of donnees) { const f = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, f); }); }
    return r;
  }
  function alignements(v, taille) {
    if (v === 1) return [];
    const n = Math.floor(v / 7) + 2;
    const pas = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2;
    const r = [6];
    for (let p = taille - 7; r.length < n; p -= pas) r.splice(1, 0, p);
    return r;
  }

  function encoder(texte) {
    const octets = Array.from(new TextEncoder().encode(texte));
    let v = 1;
    for (; v <= 40; v++) { const bits = 4 + (v < 10 ? 8 : 16) + octets.length * 8; if (bits <= motsDonnees(v) * 8) break; }
    if (v > 40) throw new Error('Texte trop long pour un QR code');
    const bits = [];
    const ajouter = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
    ajouter(4, 4); ajouter(octets.length, v < 10 ? 8 : 16); octets.forEach(o => ajouter(o, 8));
    const capacite = motsDonnees(v) * 8;
    ajouter(0, Math.min(4, capacite - bits.length));
    ajouter(0, (8 - bits.length % 8) % 8);
    for (let p = 0xEC; bits.length < capacite; p ^= 0xEC ^ 0x11) ajouter(p, 8);
    const donnees = [];
    for (let i = 0; i < bits.length; i += 8) donnees.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));

    // Correction d'erreurs et entrelacement
    const nBlocs = BLOCS_M[v], lEcc = ECC_M[v], bruts = Math.floor(modulesBruts(v) / 8);
    const courts = nBlocs - bruts % nBlocs, lCourt = Math.floor(bruts / nBlocs);
    const div = diviseur(lEcc), blocs = [];
    for (let i = 0, k = 0; i < nBlocs; i++) {
      const dat = donnees.slice(k, k + lCourt - lEcc + (i < courts ? 0 : 1)); k += dat.length;
      const ecc = reste(dat, div);
      if (i < courts) dat.push(0);
      blocs.push(dat.concat(ecc));
    }
    const mots = [];
    for (let i = 0; i < blocs[0].length; i++) blocs.forEach((b, j) => { if (i !== lCourt - lEcc || j >= courts) mots.push(b[i]); });

    // Motifs fixes
    const taille = v * 4 + 17;
    const m = Array.from({ length: taille }, () => new Array(taille).fill(false));
    const fixe = Array.from({ length: taille }, () => new Array(taille).fill(false));
    const poser = (x, y, noir) => { m[y][x] = noir; fixe[y][x] = true; };
    for (let i = 0; i < taille; i++) { poser(6, i, i % 2 === 0); poser(i, 6, i % 2 === 0); }
    [[3, 3], [taille - 4, 3], [3, taille - 4]].forEach(([x, y]) => {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy)), xx = x + dx, yy = y + dy;
        if (xx >= 0 && xx < taille && yy >= 0 && yy < taille) poser(xx, yy, d !== 2 && d !== 4);
      }
    });
    const al = alignements(v, taille), dernier = al.length - 1;
    al.forEach((ax, i) => al.forEach((ay, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === dernier) || (i === dernier && j === 0)) return;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) poser(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));
    const format = masque => {
      const d = (0 << 3) | masque; let r = d;
      for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      const b = ((d << 10) | r) ^ 0x5412;
      for (let i = 0; i <= 5; i++) poser(8, i, bit(b, i));
      poser(8, 7, bit(b, 6)); poser(8, 8, bit(b, 7)); poser(7, 8, bit(b, 8));
      for (let i = 9; i < 15; i++) poser(14 - i, 8, bit(b, i));
      for (let i = 0; i < 8; i++) poser(taille - 1 - i, 8, bit(b, i));
      for (let i = 8; i < 15; i++) poser(8, taille - 15 + i, bit(b, i));
      poser(8, taille - 8, true);
    };
    format(0);
    if (v >= 7) {
      let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1F25);
      const b = (v << 12) | r;
      for (let i = 0; i < 18; i++) { const a = taille - 11 + i % 3, c = Math.floor(i / 3); poser(a, c, bit(b, i)); poser(c, a, bit(b, i)); }
    }

    // Placement des données en zigzag
    let i = 0;
    for (let droite = taille - 1; droite >= 1; droite -= 2) {
      if (droite === 6) droite = 5;
      for (let vert = 0; vert < taille; vert++) for (let j = 0; j < 2; j++) {
        const x = droite - j, monte = ((droite + 1) & 2) === 0, y = monte ? taille - 1 - vert : vert;
        if (!fixe[y][x] && i < mots.length * 8) { m[y][x] = bit(mots[i >>> 3], 7 - (i & 7)); i++; }
      }
    }

    // Masque : celui qui pénalise le moins
    const MASQUES = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0,
      (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
    const appliquer = k => { for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) if (!fixe[y][x] && MASQUES[k](x, y)) m[y][x] = !m[y][x]; };
    const penalite = () => {
      let p = 0, noirs = 0;
      const lignes = [];
      for (let y = 0; y < taille; y++) { lignes.push(m[y]); lignes.push(m.map(l => l[y])); }
      for (const l of lignes) {
        let n = 1;
        for (let x = 1; x <= taille; x++) { if (x < taille && l[x] === l[x - 1]) n++; else { if (n >= 5) p += n - 2; n = 1; } }
        const s = l.map(b => (b ? '1' : '0')).join('');
        p += 40 * ((s.match(/(?=10111010000)/g) || []).length + (s.match(/(?=00001011101)/g) || []).length);
      }
      for (let y = 0; y < taille; y++) for (let x = 0; x < taille; x++) {
        if (m[y][x]) noirs++;
        if (x < taille - 1 && y < taille - 1 && m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
      }
      return p + 10 * Math.floor(Math.abs(noirs * 20 - taille * taille * 10) / (taille * taille));
    };
    let meilleur = 0, min = Infinity;
    for (let k = 0; k < 8; k++) { appliquer(k); format(k); const p = penalite(); if (p < min) { min = p; meilleur = k; } appliquer(k); }
    appliquer(meilleur); format(meilleur);
    return m;
  }

  function qrSvg(texte, { marge = 4 } = {}) {
    const m = encoder(texte), n = m.length + marge * 2;
    let d = '';
    m.forEach((ligne, y) => ligne.forEach((noir, x) => { if (noir) d += `M${x + marge} ${y + marge}h1v1h-1z`; }));
    return `<svg class="qr" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR code"><rect class="qr-fond" width="${n}" height="${n}"/><path class="qr-modules" d="${d}"/></svg>`;
  }

  racine.qrSvg = qrSvg;
  racine.qrMatrice = encoder;
  if (typeof module === 'object' && module.exports) module.exports = { qrSvg, encoder };
})(typeof window !== 'undefined' ? window : globalThis);
