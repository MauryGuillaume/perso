/* qodo-qr.js — lecture (BarcodeDetector, repli jsQR embarqué) et dessin (qrcode-generator embarqué) des QR codes. */
(function () {
  'use strict';

  /* ---------- Lecture ---------- */
  let detecteur = null, detecteurPret = null, jsqrPret = null;

  /** BarcodeDetector natif s'il sait lire les QR codes, sinon null. */
  function natif() {
    if (detecteurPret) return detecteurPret;
    detecteurPret = (async () => {
      if (!('BarcodeDetector' in window)) return null;
      try {
        const formats = await window.BarcodeDetector.getSupportedFormats();
        if (!formats.includes('qr_code')) return null;
        detecteur = new window.BarcodeDetector({ formats: ['qr_code'] });
        return detecteur;
      } catch (e) { return null; }
    })();
    return detecteurPret;
  }

  /** Charge jsQR (lib/jsqr.js, ~250 Ko) seulement si le navigateur n'a pas de lecteur natif. */
  function chargerJsQR() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (jsqrPret) return jsqrPret;
    jsqrPret = new Promise((ok, ko) => {
      const s = document.createElement('script');
      s.src = 'lib/jsqr.js';
      s.onload = () => (window.jsQR ? ok(window.jsQR) : ko(new Error('Lecteur QR indisponible')));
      s.onerror = () => { jsqrPret = null; ko(new Error('Lecteur QR indisponible')); };
      document.head.appendChild(s);
    });
    return jsqrPret;
  }

  const toile = document.createElement('canvas');
  const ctx = () => toile.getContext('2d', { willReadFrequently: true });

  /** Dessine la source réduite à « max » pixels de côté et lance jsQR. */
  function lireAvecJsQR(jsQR, source, largeur, hauteur, max, insistant) {
    const k = Math.min(1, max / Math.max(largeur, hauteur));
    const w = Math.max(1, Math.round(largeur * k)), h = Math.max(1, Math.round(hauteur * k));
    toile.width = w; toile.height = h;
    const c = ctx();
    c.drawImage(source, 0, 0, w, h);
    const r = jsQR(c.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: insistant ? 'attemptBoth' : 'dontInvert' });
    return r && r.data ? r.data : null;
  }

  /** Lit une image de la vidéo en cours. Renvoie le texte du QR ou null. */
  async function lireVideo(video) {
    if (!video.videoWidth) return null;
    const d = await natif();
    if (d) {
      const codes = await d.detect(video);
      return codes.length ? codes[0].rawValue : null;
    }
    const jsQR = await chargerJsQR();
    return lireAvecJsQR(jsQR, video, video.videoWidth, video.videoHeight, 720, false);
  }

  /** Lit un fichier image (photo, capture d'écran). Renvoie le texte du QR ou null. */
  async function lireFichier(fichier) {
    let image;
    try { image = await createImageBitmap(fichier); } catch (e) { throw new Error('Image illisible. Choisissez une photo JPEG ou PNG.'); }
    try {
      const d = await natif();
      if (d) {
        const codes = await d.detect(image);
        if (codes.length) return codes[0].rawValue;
      }
      const jsQR = await chargerJsQR();
      for (const max of [1024, 1600, 640, 2400]) {
        const t = lireAvecJsQR(jsQR, image, image.width, image.height, max, true);
        if (t) return t;
      }
      return null;
    } finally { if (image.close) image.close(); }
  }

  /* ---------- Dessin ---------- */
  const couleur = (nom, defaut) => (getComputedStyle(document.documentElement).getPropertyValue(nom) || '').trim() || defaut;

  /** Matrice du QR code (UTF-8, correction M). */
  function matrice(texte) {
    window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8'];
    const qr = window.qrcode(0, 'M');
    qr.addData(texte, 'Byte');
    qr.make();
    return qr;
  }

  /** Dessine le QR sur un canvas (marge de 4 modules, couleurs --qr-fonce / --qr-clair de la charte). */
  function dessiner(texte, taille = 1024) {
    const qr = matrice(texte);
    const n = qr.getModuleCount(), marge = 4, total = n + marge * 2;
    const module = Math.max(1, Math.floor(taille / total));
    const cote = module * total;
    const c = document.createElement('canvas');
    c.width = cote; c.height = cote;
    const g = c.getContext('2d');
    g.fillStyle = couleur('--qr-clair', 'white'); g.fillRect(0, 0, cote, cote);
    g.fillStyle = couleur('--qr-fonce', 'black');
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) g.fillRect((x + marge) * module, (y + marge) * module, module, module);
    return c;
  }

  const versPNG = canvas => new Promise((ok, ko) => canvas.toBlob(b => (b ? ok(b) : ko(new Error('Export PNG impossible'))), 'image/png'));

  /** Nom de fichier lisible à partir d'un libellé. */
  const nomFichier = libelle => 'qodo-' + (String(libelle || 'qr').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40) || 'qr') + '.png';

  /** Télécharge un blob sous un nom donné. */
  function telecharger(blob, nom) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nom; a.hidden = true;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  window.qodoQR = { natif, chargerJsQR, lireVideo, lireFichier, dessiner, versPNG, nomFichier, telecharger };
})();
