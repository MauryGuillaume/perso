/* app/pdf.js — mise en page du livre en PDF, sans dépendance (format A5, Helvetica, photos JPEG).
   Utilisé par POST /api/livres/:id/pdf. Les polices standard ne sont pas intégrées : parfait pour lire et imprimer
   chez soi ; le fichier pour un imprimeur professionnel (polices intégrées, fond perdu) viendra avec la commande imprimée. */
'use strict';

const L = 419.53, H = 595.28;            // A5 en points
const MARGE = 46, LARGEUR = L - 2 * MARGE;
const ACCENT = [0x31 / 255, 0x43 / 255, 0x5A / 255];
const DOUX = [0x74 / 255, 0x66 / 255, 0x5B / 255];
const TEXTE = [0x22 / 255, 0x18 / 255, 0x11 / 255];

// Largeurs Helvetica (AFM, millièmes de cadratin) des caractères 32 à 126 ; les lettres accentuées prennent celle de leur base.
const LARG = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556,
  278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722,
  667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556,
  333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
const SPECIAUX = { '’': [0x92, 222], '‘': [0x91, 222], '“': [0x93, 333], '”': [0x94, 333], '…': [0x85, 1000], '–': [0x96, 556], '—': [0x97, 1000],
  'œ': [0x9C, 944], 'Œ': [0x8C, 1000], '€': [0x80, 556], '«': [0xAB, 556], '»': [0xBB, 556], ' ': [0x20, 278], ' ': [0x20, 278], '•': [0x95, 350] };

/** Caractère → [octet WinAnsi, largeur]. */
function glyphe(ch) {
  if (SPECIAUX[ch]) return SPECIAUX[ch];
  const c = ch.charCodeAt(0);
  if (c >= 32 && c <= 126) return [c, LARG[c - 32]];
  if (c >= 0xA0 && c <= 0xFF) {
    const base = ch.normalize('NFD')[0];
    const b = base.charCodeAt(0);
    return [c, b >= 32 && b <= 126 ? LARG[b - 32] : 556];
  }
  return [0x3F, 556];   // « ? » pour ce que Helvetica ne sait pas écrire
}
const largeur = (s, taille, gras) => [...s].reduce((t, ch) => t + glyphe(ch)[1], 0) * taille / 1000 * (gras ? 1.07 : 1);
function chaine(s) {
  let out = '(';
  for (const ch of s) {
    const o = glyphe(ch)[0];
    if (o === 0x28 || o === 0x29 || o === 0x5C) out += '\\' + String.fromCharCode(o);
    else if (o < 32 || o > 126) out += '\\' + o.toString(8).padStart(3, '0');
    else out += String.fromCharCode(o);
  }
  return out + ')';
}
/** Coupe un texte en lignes qui tiennent dans « max » points (paragraphes gardés). */
function couper(texte, taille, max, gras) {
  const lignes = [];
  for (const para of String(texte || '').replace(/\r/g, '').split('\n')) {
    if (!para.trim()) { lignes.push(''); continue; }
    let ligne = '';
    for (const mot of para.split(/\s+/).filter(Boolean)) {
      const essai = ligne ? ligne + ' ' + mot : mot;
      if (largeur(essai, taille, gras) <= max) { ligne = essai; continue; }
      if (ligne) lignes.push(ligne);
      ligne = mot;
      while (largeur(ligne, taille, gras) > max) {   // mot plus long que la ligne
        let n = ligne.length; while (n > 1 && largeur(ligne.slice(0, n), taille, gras) > max) n--;
        lignes.push(ligne.slice(0, n)); ligne = ligne.slice(n);
      }
    }
    lignes.push(ligne);
  }
  while (lignes.length && lignes[lignes.length - 1] === '') lignes.pop();
  return lignes;
}
/** Dimensions et couleurs d'un JPEG (marqueur SOF). */
function infoJpeg(b) {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xFF) { i++; continue; }
    const m = b[i + 1];
    if (m >= 0xC0 && m <= 0xCF && ![0xC4, 0xC8, 0xCC].includes(m)) return { h: b.readUInt16BE(i + 5), l: b.readUInt16BE(i + 7), comp: b[i + 9] };
    if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

function livre({ titre, conteur, auteur, annee, histoires, photos, mention }) {
  const pages = [];
  const images = [];                 // { nom, jpeg, l, h, comp }
  let p = null, y = 0;
  const couleur = c => `${c.map(x => x.toFixed(3)).join(' ')} rg`;
  const nouvellePage = () => { p = []; pages.push(p); y = H - MARGE; };
  const ecrire = (s, x, yy, taille, police, c) => p.push(`BT /${police} ${taille} Tf ${couleur(c || TEXTE)} ${x.toFixed(2)} ${yy.toFixed(2)} Td ${chaine(s)} Tj ET`);
  const centre = (s, yy, taille, police, c) => ecrire(s, (L - largeur(s, taille, police === 'F2')) / 2, yy, taille, police, c);
  const place = h => { if (y - h < MARGE + 18) nouvellePage(); };
  function paragraphe(texte, taille, police, c, interligne) {
    for (const ligne of couper(texte, taille, LARGEUR, police === 'F2')) {
      place(interligne);
      y -= interligne;
      if (ligne) ecrire(ligne, MARGE, y, taille, police, c);
    }
  }
  function photo(ph, hMax) {
    const info = ph.jpeg && infoJpeg(ph.jpeg);
    if (!info || ![1, 3].includes(info.comp)) return;
    const k = Math.min(LARGEUR / info.l, hMax / info.h);
    const w = info.l * k, h = info.h * k;
    const legende = ph.legende ? couper(ph.legende, 9, LARGEUR, false) : [];
    place(h + 14 + legende.length * 12);
    const nom = 'Im' + (images.length + 1);
    images.push({ nom, jpeg: ph.jpeg, l: info.l, h: info.h, comp: info.comp });
    y -= h + 8;
    p.push(`q ${w.toFixed(2)} 0 0 ${h.toFixed(2)} ${((L - w) / 2).toFixed(2)} ${y.toFixed(2)} cm /${nom} Do Q`);
    for (const l of legende) { y -= 12; ecrire(l, (L - largeur(l, 9)) / 2, y, 9, 'F3', DOUX); }
    y -= 10;
  }

  // Couverture
  nouvellePage();
  p.push(`${couleur(ACCENT)} ${MARGE} ${H / 2 + 120} ${LARGEUR} 2 re f`);
  let yt = H / 2 + 80;
  for (const l of couper(titre, 24, LARGEUR, true)) { centre(l, yt, 24, 'F2', ACCENT); yt -= 30; }
  centre(`Racontés par ${conteur}`, yt - 10, 13, 'F1', TEXTE);
  if (auteur) centre(`Recueillis par ${auteur}`, yt - 32, 11, 'F3', DOUX);
  centre(String(annee), MARGE + 30, 11, 'F1', DOUX);

  // Histoires
  const placees = new Set();
  for (const hst of histoires) {
    nouvellePage();
    paragraphe(hst.question, 15, 'F2', ACCENT, 20);
    y -= 10;
    paragraphe(hst.texte, 11, 'F1', TEXTE, 16);
    for (const ph of photos.filter(x => x.question_id === hst.id)) { y -= 10; photo(ph, 220); placees.add(ph.id); }
  }

  // Album : les photos qui ne sont liées à aucune histoire validée
  const reste = photos.filter(x => !placees.has(x.id));
  if (reste.length) {
    nouvellePage();
    paragraphe('Album', 18, 'F2', ACCENT, 24);
    y -= 8;
    for (const ph of reste) photo(ph, 210);
  }

  // Dernière page
  if (mention) { nouvellePage(); centre('Fait avec Mémoires', H / 2, 11, 'F3', DOUX); }

  // Numéros de page (sauf la couverture)
  pages.forEach((c, i) => { if (i) c.push(`BT /F1 9 Tf ${couleur(DOUX)} ${(L / 2 - 6).toFixed(2)} 24 Td ${chaine(String(i + 1))} Tj ET`); });

  // Assemblage
  const objets = [];
  const ajouter = contenu => { objets.push(contenu); return objets.length; };
  const catalogue = ajouter(null), arbre = ajouter(null);
  const polices = ['Helvetica', 'Helvetica-Bold', 'Helvetica-Oblique'].map(n => ajouter(Buffer.from(`<< /Type /Font /Subtype /Type1 /BaseFont /${n} /Encoding /WinAnsiEncoding >>`)));
  const imgRefs = images.map(im => {
    const entete = `<< /Type /XObject /Subtype /Image /Width ${im.l} /Height ${im.h} /ColorSpace /${im.comp === 1 ? 'DeviceGray' : 'DeviceRGB'} /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.jpeg.length} >>\nstream\n`;
    return [im.nom, ajouter(Buffer.concat([Buffer.from(entete, 'latin1'), im.jpeg, Buffer.from('\nendstream', 'latin1')]))];
  });
  const ressources = `<< /Font << /F1 ${polices[0]} 0 R /F2 ${polices[1]} 0 R /F3 ${polices[2]} 0 R >> /XObject << ${imgRefs.map(([n, r]) => `/${n} ${r} 0 R`).join(' ')} >> >>`;
  const kids = pages.map(c => {
    const flux = Buffer.from(c.join('\n'), 'latin1');
    const fluxRef = ajouter(Buffer.concat([Buffer.from(`<< /Length ${flux.length} >>\nstream\n`, 'latin1'), flux, Buffer.from('\nendstream', 'latin1')]));
    return ajouter(Buffer.from(`<< /Type /Page /Parent ${arbre} 0 R /MediaBox [0 0 ${L} ${H}] /Resources ${ressources} /Contents ${fluxRef} 0 R >>`, 'latin1'));
  });
  objets[catalogue - 1] = Buffer.from(`<< /Type /Catalog /Pages ${arbre} 0 R >>`);
  objets[arbre - 1] = Buffer.from(`<< /Type /Pages /Kids [${kids.map(k => k + ' 0 R').join(' ')}] /Count ${kids.length} >>`);
  const morceaux = [Buffer.from('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n', 'latin1')];
  let pos = morceaux[0].length;
  const decalages = [];
  objets.forEach((o, i) => {
    decalages.push(pos);
    const b = Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), o, Buffer.from('\nendobj\n')]);
    morceaux.push(b); pos += b.length;
  });
  const xref = `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${decalages.map(d => String(d).padStart(10, '0') + ' 00000 n \n').join('')}`;
  morceaux.push(Buffer.from(`${xref}trailer\n<< /Size ${objets.length + 1} /Root ${catalogue} 0 R >>\nstartxref\n${pos}\n%%EOF\n`, 'latin1'));
  return Buffer.concat(morceaux);
}

module.exports = { livre, couper, largeur };
