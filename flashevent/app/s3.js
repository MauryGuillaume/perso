/* app/s3.js — stockage objet compatible S3 (Scaleway, Cloudflare R2, AWS…), sans dépendance.
   Signature AWS Signature V4 par URL présignée (UNSIGNED-PAYLOAD) : le navigateur envoie et lit les fichiers
   directement sur le stockage, le serveur ne porte pas les fichiers. Les variables S3_* sont déclarées dans app/app.js
   et lues par env.get(). */
'use strict';
const crypto = require('crypto');

const hmac = (cle, texte) => crypto.createHmac('sha256', cle).update(texte, 'utf8').digest();
const sha256 = texte => crypto.createHash('sha256').update(texte, 'utf8').digest('hex');
/** Encodage RFC 3986 exigé par la signature (tout sauf A-Z a-z 0-9 - _ . ~). */
const enc = s => encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());

function creer(config) {
  const c = Object.assign({ region: 'us-east-1', chemin: true }, config);
  const pret = !!(c.endpoint && c.bucket && c.cle && c.secret);
  const base = pret ? new URL(c.endpoint) : null;

  /** Hôte et chemin de l'objet : « chemin » (endpoint/bucket/clé) ou « hôte virtuel » (bucket.endpoint/clé). */
  function adresse(cle) {
    const segs = cle ? '/' + cle.split('/').map(enc).join('/') : '/';
    if (c.chemin) return { hote: base.host, chemin: '/' + enc(c.bucket) + (cle ? segs : '') || '/' };
    return { hote: c.bucket + '.' + base.host, chemin: segs };
  }

  /** URL présignée (AWS SigV4, en-tête signé : host). maintenant : Date (tests). */
  function presigner(methode, cle, { secondes = 900, query = {}, maintenant } = {}) {
    if (!pret) throw new Error('Stockage S3 non configuré');
    const d = maintenant || new Date();
    const amzDate = d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const jour = amzDate.slice(0, 8);
    const portee = `${jour}/${c.region}/s3/aws4_request`;
    const { hote, chemin } = adresse(cle);
    const q = Object.assign({}, query, {
      'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${c.cle}/${portee}`, 'X-Amz-Date': amzDate,
      'X-Amz-Expires': String(Math.max(1, Math.min(604800, Math.round(secondes)))), 'X-Amz-SignedHeaders': 'host'
    });
    const requete = Object.keys(q).sort().map(k => `${enc(k)}=${enc(String(q[k]))}`).join('&');
    const canonique = [methode, chemin, requete, `host:${hote}\n`, 'host', 'UNSIGNED-PAYLOAD'].join('\n');
    const aSigner = ['AWS4-HMAC-SHA256', amzDate, portee, sha256(canonique)].join('\n');
    const kSign = hmac(hmac(hmac(hmac('AWS4' + c.secret, jour), c.region), 's3'), 'aws4_request');
    const signature = crypto.createHmac('sha256', kSign).update(aSigner, 'utf8').digest('hex');
    return `${base.protocol}//${hote}${chemin}?${requete}&X-Amz-Signature=${signature}`;
  }

  async function appel(methode, cle, { query, corps, entetes, ok = [200, 204] } = {}) {
    const res = await fetch(presigner(methode, cle, { secondes: 300, query }), { method: methode, body: corps, headers: entetes });
    if (!ok.includes(res.status)) {
      const texte = await res.text().catch(() => '');
      const code = (/<Code>([^<]+)<\/Code>/.exec(texte) || [])[1] || res.status;
      const e = new Error(`S3 ${methode} ${cle || ''} : ${code}`); e.s3 = code; e.statut = res.status; throw e;
    }
    return res;
  }
  const balise = (xml, nom) => [...xml.matchAll(new RegExp(`<${nom}>([\\s\\S]*?)</${nom}>`, 'g'))].map(m => m[1]);
  const xmlEsc = s => String(s).replace(/[<>&'"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[ch]));

  return {
    pret,
    presigner,
    /** Taille et type d'un objet, ou null s'il n'existe pas. */
    async tete(cle) {
      const res = await appel('HEAD', cle, { ok: [200, 404] });
      if (res.status === 404) return null;
      return { taille: Number(res.headers.get('content-length')), type: res.headers.get('content-type') || '' };
    },
    async lire(cle) { return (await appel('GET', cle)).body; },
    async ecrire(cle, contenu, type) { await appel('PUT', cle, { corps: contenu, entetes: type ? { 'Content-Type': type } : {} }); },
    async debutMultipart(cle, type) {
      const res = await appel('POST', cle, { query: { uploads: '' }, entetes: type ? { 'Content-Type': type } : {} });
      return balise(await res.text(), 'UploadId')[0];
    },
    urlPartie(cle, uploadId, n, secondes) { return presigner('PUT', cle, { secondes, query: { partNumber: String(n), uploadId } }); },
    async envoyerPartie(cle, uploadId, n, contenu) {
      const res = await appel('PUT', cle, { query: { partNumber: String(n), uploadId }, corps: contenu });
      return res.headers.get('etag');
    },
    /** Parties déjà reçues d'un envoi multipart : [{ n, etag, taille }]. */
    async parties(cle, uploadId) {
      const res = await appel('GET', cle, { query: { uploadId, 'max-parts': '10000' }, ok: [200, 404] });
      if (res.status === 404) return null;
      const xml = await res.text();
      return balise(xml, 'Part').map(p => ({ n: Number(balise(p, 'PartNumber')[0]), etag: balise(p, 'ETag')[0].replace(/&quot;/g, '"'), taille: Number(balise(p, 'Size')[0]) }));
    },
    async finMultipart(cle, uploadId, parties) {
      const corps = '<CompleteMultipartUpload>' + parties.slice().sort((a, b) => a.n - b.n)
        .map(p => `<Part><PartNumber>${Number(p.n)}</PartNumber><ETag>${xmlEsc(p.etag)}</ETag></Part>`).join('') + '</CompleteMultipartUpload>';
      const res = await appel('POST', cle, { query: { uploadId }, corps, entetes: { 'Content-Type': 'application/xml' } });
      const xml = await res.text();
      if (/<Error>/.test(xml)) throw new Error('S3 : envoi multipart non terminé (' + (balise(xml, 'Code')[0] || '?') + ')');
    },
    async annulerMultipart(cle, uploadId) { await appel('DELETE', cle, { query: { uploadId }, ok: [200, 204, 404] }); },
    /** Clés sous un préfixe (toutes les pages). */
    async lister(prefixe) {
      const cles = []; let suite = '';
      do {
        const q = { 'list-type': '2', prefix: prefixe, 'max-keys': '1000' };
        if (suite) q['continuation-token'] = suite;
        const xml = await (await appel('GET', '', { query: q })).text();
        cles.push(...balise(xml, 'Key').map(k => k.replace(/&amp;/g, '&')));
        suite = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? (balise(xml, 'NextContinuationToken')[0] || '') : '';
      } while (suite);
      return cles;
    },
    /** Sous-dossiers directs d'un préfixe (ex. « e/ » → [« e/<id>/ », …]). */
    async dossiers(prefixe) {
      const r = []; let suite = '';
      do {
        const q = { 'list-type': '2', prefix: prefixe, delimiter: '/', 'max-keys': '1000' };
        if (suite) q['continuation-token'] = suite;
        const xml = await (await appel('GET', '', { query: q })).text();
        r.push(...balise(xml, 'CommonPrefixes').map(c => balise(c, 'Prefix')[0].replace(/&amp;/g, '&')));
        suite = /<IsTruncated>true<\/IsTruncated>/.test(xml) ? (balise(xml, 'NextContinuationToken')[0] || '') : '';
      } while (suite);
      return r;
    },
    async supprimer(cles) {
      for (let i = 0; i < cles.length; i += 1000) {
        const lot = cles.slice(i, i + 1000);
        const corps = '<Delete><Quiet>true</Quiet>' + lot.map(k => `<Object><Key>${xmlEsc(k)}</Key></Object>`).join('') + '</Delete>';
        const md5 = crypto.createHash('md5').update(corps).digest('base64');
        await appel('POST', '', { query: { delete: '' }, corps, entetes: { 'Content-Type': 'application/xml', 'Content-MD5': md5 } });
      }
    }
  };
}

module.exports = { creer, enc };
