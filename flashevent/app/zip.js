/* app/zip.js — écriture d'un ZIP en flux, sans dépendance ni fichier temporaire.
   Méthode « stockée » (photos et vidéos sont déjà compressées), descripteurs de données (taille et CRC écrits après
   chaque fichier), noms en UTF-8, ZIP64 seulement quand c'est nécessaire (fichier ou archive de plus de 4 Go). */
'use strict';
const zlib = require('zlib');

const TABLE = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = typeof zlib.crc32 === 'function' ? (buf, prec) => zlib.crc32(buf, prec)
  : (buf, prec = 0) => { let c = (prec ^ 0xFFFFFFFF) >>> 0; for (let i = 0; i < buf.length; i++) c = TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };

const MAX32 = 0xFFFFFFFF;
function dosDate(d) {
  const t = (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2);
  const j = ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  return { t, j };
}
const u64 = (buf, v, o) => { buf.writeUInt32LE(v % 0x100000000, o); buf.writeUInt32LE(Math.floor(v / 0x100000000), o + 4); };

/** sortie(buffer) : async, reçoit les octets du ZIP dans l'ordre. */
function creer(sortie) {
  let position = 0;
  const entrees = [];
  const ecrire = async b => { position += b.length; await sortie(b); };

  return {
    /** Ajoute un fichier : contenu = Buffer ou itérable asynchrone de morceaux ; tailleMax : taille annoncée (ZIP64 au-delà de 4 Go). */
    async ajouter(nom, contenu, { date = new Date(), tailleMax = 0 } = {}) {
      const nomBuf = Buffer.from(nom, 'utf8');
      const z64 = tailleMax >= MAX32;
      const { t, j } = dosDate(date);
      const debut = position;
      const extra = z64 ? Buffer.alloc(20) : Buffer.alloc(0);
      if (z64) { extra.writeUInt16LE(0x0001, 0); extra.writeUInt16LE(16, 2); }
      const h = Buffer.alloc(30);
      h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(z64 ? 45 : 20, 4); h.writeUInt16LE(0x0808, 6); h.writeUInt16LE(0, 8);
      h.writeUInt16LE(t, 10); h.writeUInt16LE(j, 12); h.writeUInt32LE(0, 14);
      h.writeUInt32LE(z64 ? MAX32 : 0, 18); h.writeUInt32LE(z64 ? MAX32 : 0, 22);
      h.writeUInt16LE(nomBuf.length, 26); h.writeUInt16LE(extra.length, 28);
      await ecrire(Buffer.concat([h, nomBuf, extra]));
      let crc = 0, taille = 0;
      const morceaux = Buffer.isBuffer(contenu) ? [contenu] : contenu;
      for await (const m of morceaux) { const b = Buffer.isBuffer(m) ? m : Buffer.from(m); crc = crc32(b, crc); taille += b.length; await ecrire(b); }
      if (!z64 && taille >= MAX32) throw new Error(`${nom} : taille réelle supérieure à la taille annoncée`);
      const d = Buffer.alloc(z64 ? 24 : 16);
      d.writeUInt32LE(0x08074b50, 0); d.writeUInt32LE(crc >>> 0, 4);
      if (z64) { u64(d, taille, 8); u64(d, taille, 16); } else { d.writeUInt32LE(taille, 8); d.writeUInt32LE(taille, 12); }
      await ecrire(d);
      entrees.push({ nomBuf, crc: crc >>> 0, taille, debut, t, j, z64 });
    },
    /** Répertoire central et fin d'archive ; renvoie la taille totale. */
    async fin() {
      const debutCd = position;
      for (const e of entrees) {
        const grandeTaille = e.z64 || e.taille >= MAX32, grandDebut = e.debut >= MAX32;
        const champs = [];
        if (grandeTaille) champs.push(e.taille, e.taille);
        if (grandDebut) champs.push(e.debut);
        const extra = Buffer.alloc(champs.length ? 4 + champs.length * 8 : 0);
        if (champs.length) { extra.writeUInt16LE(0x0001, 0); extra.writeUInt16LE(champs.length * 8, 2); champs.forEach((v, i) => u64(extra, v, 4 + i * 8)); }
        const c = Buffer.alloc(46);
        c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x033F, 4); c.writeUInt16LE(champs.length ? 45 : 20, 6);
        c.writeUInt16LE(0x0808, 8); c.writeUInt16LE(0, 10); c.writeUInt16LE(e.t, 12); c.writeUInt16LE(e.j, 14);
        c.writeUInt32LE(e.crc, 16); c.writeUInt32LE(grandeTaille ? MAX32 : e.taille, 20); c.writeUInt32LE(grandeTaille ? MAX32 : e.taille, 24);
        c.writeUInt16LE(e.nomBuf.length, 28); c.writeUInt16LE(extra.length, 30); c.writeUInt16LE(0, 32); c.writeUInt16LE(0, 34); c.writeUInt16LE(0, 36);
        c.writeUInt32LE((0o100644 << 16) >>> 0, 38); c.writeUInt32LE(grandDebut ? MAX32 : e.debut, 42);
        await ecrire(Buffer.concat([c, e.nomBuf, extra]));
      }
      const tailleCd = position - debutCd;
      const z64 = entrees.length >= 0xFFFF || debutCd >= MAX32 || tailleCd >= MAX32;
      if (z64) {
        const r = Buffer.alloc(56);
        r.writeUInt32LE(0x06064b50, 0); u64(r, 44, 4); r.writeUInt16LE(45, 12); r.writeUInt16LE(45, 14);
        r.writeUInt32LE(0, 16); r.writeUInt32LE(0, 20); u64(r, entrees.length, 24); u64(r, entrees.length, 32); u64(r, tailleCd, 40); u64(r, debutCd, 48);
        const debutR = position;
        await ecrire(r);
        const l = Buffer.alloc(20);
        l.writeUInt32LE(0x07064b50, 0); l.writeUInt32LE(0, 4); u64(l, debutR, 8); l.writeUInt32LE(1, 16);
        await ecrire(l);
      }
      const f = Buffer.alloc(22);
      f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(0, 4); f.writeUInt16LE(0, 6);
      f.writeUInt16LE(z64 ? 0xFFFF : entrees.length, 8); f.writeUInt16LE(z64 ? 0xFFFF : entrees.length, 10);
      f.writeUInt32LE(z64 ? MAX32 : tailleCd, 12); f.writeUInt32LE(z64 ? MAX32 : debutCd, 16); f.writeUInt16LE(0, 20);
      await ecrire(f);
      return position;
    }
  };
}

module.exports = { creer, crc32 };
