/* apogee-photo.js — Apogée : réduit la photo de l'étiquette dans l'appareil (JPEG 800 px, ~80 Ko) et sa vignette (160 px,
   en data: pour des listes instantanées). Rien n'est envoyé : pas de serveur. */
(function () {
  'use strict';
  const P = window.apogee = window.apogee || {};
  const K = window.APOGEE_CONFIG;

  function chargerImage(fichier) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(fichier);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Cette image ne peut pas être lue. Essayez une photo JPEG ou PNG.')); };
      img.src = url;
    });
  }
  function dessiner(img, cote, carre) {
    const w = img.naturalWidth, h = img.naturalHeight;
    const toile = document.createElement('canvas');
    if (carre) {
      // Vignette carrée : on garde le centre (l'étiquette est en général au milieu)
      const c = Math.min(w, h);
      toile.width = toile.height = cote;
      toile.getContext('2d').drawImage(img, (w - c) / 2, (h - c) / 2, c, c, 0, 0, cote, cote);
    } else {
      const k = Math.min(1, cote / Math.max(w, h));
      toile.width = Math.round(w * k); toile.height = Math.round(h * k);
      toile.getContext('2d').drawImage(img, 0, 0, toile.width, toile.height);
    }
    return toile;
  }
  /** Fichier choisi → { blob (JPEG réduit), vignette (data:image/jpeg) }. */
  P.reduirePhoto = async function (fichier) {
    if (!fichier || !/^image\//.test(fichier.type || 'image/')) throw new Error('Choisissez une image.');
    if (fichier.size > 25 * 1024 * 1024) throw new Error('Image trop lourde (25 Mo au plus).');
    const img = await chargerImage(fichier);
    const grande = dessiner(img, K.PHOTO_COTE_MAX, false);
    const blob = await new Promise(r => grande.toBlob(r, 'image/jpeg', K.PHOTO_QUALITE));
    if (!blob) throw new Error('La photo n’a pas pu être réduite.');
    const vignette = dessiner(img, K.VIGNETTE_COTE, true).toDataURL('image/jpeg', 0.72);
    return { blob, vignette };
  };
})();
