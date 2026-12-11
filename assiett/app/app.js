/* app/app.js — Assiett' : recettes, planning de la semaine, liste de courses partagée en direct, suggestions de l'IA.
   Kit « App complète » (KIT.md) : le noyau lit cette déclaration ; ne touche jamais aux fichiers de noyau/.

   nom, version      identité (le nom affiché peut être changé par APP_NOM ou le réglage partagé app_nom)
   variables         variables propres à l'app (clé de l'API Claude, modèle, délais)
   roles             aucun rôle métier : dans un foyer, propriétaire / membre est une colonne de « membres »
   offre             Gratuit (avec pub, tout débloqué, IA limitée) puis Premium (sans pub)
   tables, rgpd, reglages, routes(r, ctx), demarrage(ctx) */
'use strict';
const crypto = require('crypto');
const dns = require('dns');
const net = require('net');
const http = require('http');
const https = require('https');
const { Client } = require('pg');

/* ======================================================================== Référentiels */
const UNITES = ['g', 'kg', 'ml', 'cl', 'l', 'piece', 'cac', 'cas', 'pincee', 'botte', 'sachet', 'boite', 'tranche', 'gousse'];
const RAYONS = ['fruits-legumes', 'boucherie-poisson', 'cremerie', 'boulangerie', 'epicerie-salee', 'epicerie-sucree', 'surgeles', 'boissons', 'hygiene-maison', 'autre'];
const sansAccent = s => String(s || '').replace(/œ/g, 'oe').replace(/Œ/g, 'OE').replace(/æ/g, 'ae').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const DICO = [
  ['fruits-legumes', 'pomme,poire,banane,orange,citron,clementine,tomate,tomate cerise,carotte,courgette,aubergine,poivron,oignon,echalote,ail,salade,laitue,epinard,chou,chou-fleur,brocoli,haricot vert,poireau,pomme de terre,patate douce,courge,potiron,butternut,champignon,concombre,radis,navet,celeri,fenouil,avocat,fraise,framboise,myrtille,cerise,peche,abricot,raisin,kiwi,mangue,ananas,melon,pasteque,persil,coriandre,basilic,menthe,ciboulette,thym,romarin,laurier,gingembre,betterave,mache,endive,artichaut,asperge,petit pois,citron vert,legume,fruit,herbe fraiche,botte de radis'],
  ['boucherie-poisson', 'boeuf,veau,porc,agneau,poulet,dinde,canard,lapin,steak,steak hache,viande,escalope,cuisse de poulet,filet mignon,roti,saucisse,merguez,lardon,jambon,chorizo,poisson,saumon,cabillaud,thon frais,colin,crevette,moule,calamar,truite,dorade,bar,sardine,chair a saucisse,blanc de poulet,haut de cuisse'],
  ['cremerie', 'lait,beurre,creme,creme fraiche,fromage,yaourt,yogourt,oeuf,gruyere,emmental,comte,parmesan,mozzarella,feta,chevre,ricotta,mascarpone,fromage blanc,petit suisse,skyr,margarine,raclette,reblochon,camembert,fromage rape'],
  ['boulangerie', 'pain,baguette,brioche,pain de mie,croissant,tortilla,wrap,pita,pate brisee,pate feuilletee,pate a pizza,pate sablee'],
  ['surgeles', 'surgele,glace,sorbet,frites,congele,poelee surgelee'],
  ['boissons', 'eau,eau gazeuse,jus,jus de fruit,vin,vin blanc,vin rouge,biere,cidre,soda,sirop,cafe,the,tisane'],
  ['epicerie-sucree', 'sucre,sucre glace,sucre vanille,farine,chocolat,cacao,miel,confiture,levure,levure chimique,vanille,cannelle,biscuit,cereale,compote,maizena,fecule,poudre d amande,amande,noisette,noix,raisin sec,pepite de chocolat'],
  ['hygiene-maison', 'essuie-tout,papier toilette,papier aluminium,film alimentaire,sac poubelle,liquide vaisselle,eponge,lessive,savon,dentifrice'],
  ['epicerie-salee', 'riz,pate,pates,spaghetti,tagliatelle,penne,coquillette,lentille,pois chiche,haricot rouge,haricot blanc,semoule,boulgour,quinoa,huile,huile d olive,vinaigre,sel,poivre,moutarde,ketchup,mayonnaise,sauce soja,bouillon,cube de bouillon,conserve,thon en boite,tomate concassee,coulis de tomate,concentre de tomate,olive,cornichon,epice,curry,paprika,cumin,muscade,herbes de provence,chapelure,lait de coco,noix de coco,sauce tomate,mais en boite']
].map(([rayon, mots]) => [rayon, mots.split(',')]);
function devinerRayon(nom) {
  const n = ' ' + sansAccent(nom).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ') + ' ';
  let meilleur = null, long = 0;
  for (const [rayon, mots] of DICO) for (const m of mots) {
    const motif = ' ' + m.replace(/-/g, ' ').split(' ').map(x => x + '(s|x)?').join(' ') + ' ';
    if (m.length > long && new RegExp(motif).test(n)) { meilleur = rayon; long = m.length; }
  }
  return meilleur || 'autre';
}

/* Lecture d'une ligne d'ingrédient : « 200 g de farine », « 2 c. à soupe d'huile », « 1/2 citron », « 3 œufs ». */
const MOTS_UNITES = [
  [/^(kilogrammes?|kilos?|kg)/i, 'kg'], [/^(grammes?|gr|g)/i, 'g'], [/^(millilitres?|ml)/i, 'ml'], [/^(centilitres?|cl)/i, 'cl'],
  [/^(litres?|l)/i, 'l'], [/^((cuill[eè]res?|cuil\.?|c\.?) ?(à|a) ?(caf[ée]|c\.?)|cc|cac|càc|c\.c\.)/i, 'cac'],
  [/^((cuill[eè]res?|cuil\.?|c\.?) ?(à|a) ?(soupe|s\.?)|cs|cas|càs|c\.s\.)/i, 'cas'], [/^pinc[ée]es?/i, 'pincee'], [/^bottes?/i, 'botte'],
  [/^sachets?/i, 'sachet'], [/^(bo[iî]tes?|conserves?)/i, 'boite'], [/^tranches?/i, 'tranche'], [/^gousses?/i, 'gousse'],
  [/^(pi[eè]ces?|unit[ée]s?)/i, 'piece']
];
const FRACTIONS = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };
function lireIngredient(ligne) {
  let s = String(ligne || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const res = { nom: s, quantite: null, unite: null };
  const m = /^(\d+(?:[.,]\d+)?(?:\s*\/\s*\d+)?|[½¼¾⅓⅔]|\d+\s*[½¼¾⅓⅔])(?:\s*(?:à|-)\s*\d+(?:[.,]\d+)?)?\s*/.exec(s);
  if (m) {
    let q = m[1].replace(',', '.').replace(/\s+/g, '');
    let v;
    if (/\//.test(q)) { const [a, b] = q.split('/').map(Number); v = b ? a / b : null; }
    else if (/[½¼¾⅓⅔]/.test(q)) { const ent = parseFloat(q) || 0; v = ent + FRACTIONS[q.replace(/[\d.]/g, '')]; }
    else v = parseFloat(q);
    if (v > 0 && v < 1e7) res.quantite = Math.round(v * 100) / 100 || 0.01;
    s = s.slice(m[0].length);
    for (const [re, u] of MOTS_UNITES) { const mu = re.exec(s); if (mu && !/^[a-zà-ÿœ]/i.test(s.slice(mu[0].length))) { res.unite = u; s = s.slice(mu[0].length).trim(); break; } }
    if (!res.unite && res.quantite) res.unite = 'piece';
    s = s.replace(/^(de |d'|d’|des |du )/i, '').trim();
  }
  res.nom = (s || res.nom).replace(/^[-•*]\s*/, '').slice(0, 120) || 'ingrédient';
  return res;
}

/* Consolidation : même nom (sans accents, sans pluriel) et unités compatibles (g/kg, ml/cl/l) → quantités additionnées. */
const cleNom = n => sansAccent(n).replace(/\(.*?\)/g, '').replace(/[^a-z0-9 ]/g, ' ').trim().split(/\s+/).map(m => m.length > 3 ? m.replace(/[sx]$/, '') : m).join(' ');
const FAMILLE = { g: ['masse', 1], kg: ['masse', 1000], ml: ['volume', 1], cl: ['volume', 10], l: ['volume', 1000] };
function consolider(lignes) {
  const groupes = new Map();
  for (const l of lignes) {
    const f = FAMILLE[l.unite];
    const cle = cleNom(l.nom) + '|' + (f ? f[0] : (l.unite || '')) + '|' + (l.quantite == null ? 'sq' : 'q');
    const g = groupes.get(cle) || { nom: l.nom, rayon: l.rayon || 'autre', unite: l.unite, base: 0, sansQuantite: l.quantite == null };
    if (l.quantite != null) g.base += Number(l.quantite) * (f ? f[1] : 1);
    groupes.set(cle, g);
  }
  return [...groupes.values()].map(g => {
    let quantite = g.sansQuantite ? null : g.base, unite = g.unite;
    const f = FAMILLE[g.unite];
    if (f && quantite != null) {
      if (f[0] === 'masse') { unite = quantite >= 1000 ? 'kg' : 'g'; quantite = unite === 'kg' ? quantite / 1000 : quantite; }
      else { unite = quantite >= 1000 ? 'l' : quantite >= 100 && quantite % 10 === 0 ? 'cl' : 'ml'; quantite = unite === 'l' ? quantite / 1000 : unite === 'cl' ? quantite / 10 : quantite; }
    }
    if (quantite != null) quantite = ['piece', 'gousse', 'botte', 'sachet', 'boite', 'tranche'].includes(unite) ? Math.max(1, Math.ceil(quantite - 0.05)) : Math.max(0.01, Math.round(quantite * 100) / 100);
    return { nom: g.nom, quantite, unite, rayon: g.rayon };
  });
}

/* ======================================================================== Outils */
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const nouveauCode = () => Array.from(crypto.randomBytes(6), b => ALPHABET[b % ALPHABET.length]).join('');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const JOUR = /^\d{4}-\d{2}-\d{2}$/;
const versDate = s => { const d = new Date(s + 'T00:00:00Z'); return isNaN(d) ? null : d; };
const iso = d => d.toISOString().slice(0, 10);
const lundiDe = d => { const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7)); return x; };
const lundiParis = () => { const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date()); return lundiDe(versDate(p)); };

/* Lecture d'une page web à importer, sans jamais atteindre une adresse privée (SSRF). */
function ipPrivee(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  const x = ip.toLowerCase();
  if (x.startsWith('::ffff:')) return ipPrivee(x.slice(7));
  return x === '::1' || x === '::' || x.startsWith('fc') || x.startsWith('fd') || x.startsWith('fe80');
}
function rechercheSure(hote, options, rappel) {
  dns.lookup(hote, Object.assign({}, options, { all: true }), (err, adresses) => {
    if (err) return rappel(err);
    const liste = Array.isArray(adresses) ? adresses : [{ address: adresses, family: options.family || 4 }];
    if (!liste.length || liste.some(a => ipPrivee(a.address))) return rappel(Object.assign(new Error('adresse privée refusée'), { code: 'PRIVEE' }));
    if (options.all) return rappel(null, liste);
    rappel(null, liste[0].address, liste[0].family);
  });
}
function telecharger(adresse, { max, delai, accept }, sauts = 0) {
  return new Promise((resolve, reject) => {
    let u;
    try { u = new URL(adresse); } catch (e) { return reject(new Error('adresse invalide')); }
    if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) return reject(new Error('adresse non prise en charge'));
    if (net.isIP(u.hostname.replace(/^\[|\]$/g, '')) && ipPrivee(u.hostname.replace(/^\[|\]$/g, ''))) return reject(Object.assign(new Error('adresse privée refusée'), { code: 'PRIVEE' }));
    const mod = u.protocol === 'https:' ? https : http;
    const req = mod.get(u, { lookup: rechercheSure, timeout: delai, headers: { 'User-Agent': 'Mozilla/5.0 (compatible; Assiett/1.0; import de recette)', Accept: accept, 'Accept-Language': 'fr-FR,fr;q=0.9' } }, res => {
      if ([301, 302, 303, 307, 308].includes(res.statusCode) && res.headers.location) {
        res.resume();
        if (sauts >= 4) return reject(new Error('trop de redirections'));
        return telecharger(new URL(res.headers.location, u).toString(), { max, delai, accept }, sauts + 1).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return reject(Object.assign(new Error('statut ' + res.statusCode), { statut: res.statusCode })); }
      const morceaux = []; let taille = 0;
      res.on('data', c => { taille += c.length; if (taille > max) { req.destroy(); reject(Object.assign(new Error('trop gros'), { code: 'GROS' })); } else morceaux.push(c); });
      res.on('end', () => resolve({ corps: Buffer.concat(morceaux), type: String(res.headers['content-type'] || '').split(';')[0].trim().toLowerCase(), url: u.toString() }));
      res.on('error', reject);
    });
    req.on('timeout', () => req.destroy(Object.assign(new Error('délai dépassé'), { code: 'DELAI' })));
    req.on('error', reject);
  });
}

/* JSON-LD schema.org Recipe */
const ENTITES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', eacute: 'é', egrave: 'è', ecirc: 'ê', agrave: 'à', acirc: 'â', ccedil: 'ç', ocirc: 'ô', ucirc: 'û', icirc: 'î', euml: 'ë', iuml: 'ï', oelig: 'œ', rsquo: '’', lsquo: '‘', hellip: '…', deg: '°' };
const texteBrut = s => String(s == null ? '' : s).replace(/<[^>]*>/g, ' ')
  .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (t, e) => e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10)) : (ENTITES[e.toLowerCase()] || t))
  .replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
function trouverRecette(x, prof = 0) {
  if (!x || typeof x !== 'object' || prof > 6) return null;
  if (Array.isArray(x)) { for (const y of x) { const r = trouverRecette(y, prof + 1); if (r) return r; } return null; }
  const t = [].concat(x['@type'] || []).map(String);
  if (t.some(v => /recipe$/i.test(v))) return x;
  return trouverRecette(x['@graph'], prof + 1) || trouverRecette(x.mainEntity, prof + 1);
}
const dureeIso = s => { const m = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i.exec(String(s || '')); return m ? (+m[1] || 0) * 1440 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
function etapesDe(ins, out = []) {
  if (!ins) return out;
  if (typeof ins === 'string') { texteBrut(ins).split(/(?:\r?\n|(?<=\.)\s+(?=\d+[.)]\s))/).map(s => s.trim()).filter(Boolean).forEach(s => out.push(s)); return out; }
  if (Array.isArray(ins)) { ins.forEach(i => etapesDe(i, out)); return out; }
  if (typeof ins === 'object') {
    if (ins.itemListElement) return etapesDe(ins.itemListElement, out);
    const t = texteBrut(ins.text || ins.name || '');
    if (t) out.push(t);
  }
  return out;
}
function imageDe(img) {
  if (!img) return null;
  if (typeof img === 'string') return img;
  if (Array.isArray(img)) return imageDe(img[img.length > 1 ? 1 : 0]) || imageDe(img[0]);
  return img.url || img.contentUrl || null;
}
function lireRecettePage(html, url) {
  const blocs = [...html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  let r = null;
  for (const b of blocs) { try { r = trouverRecette(JSON.parse(b.trim())); } catch (e) { r = null; } if (r) break; }
  if (!r) return null;
  const portions = parseInt(String([].concat(r.recipeYield || [])[0] || '').match(/\d+/), 10);
  const temps = dureeIso(r.totalTime) || (dureeIso(r.prepTime) + dureeIso(r.cookTime));
  const image = imageDe(r.image);
  return {
    titre: texteBrut(r.name).slice(0, 120) || 'Recette importée',
    portions: portions >= 1 && portions <= 50 ? portions : 4,
    temps_min: temps > 0 && temps <= 1440 ? temps : null,
    etapes: etapesDe(r.recipeInstructions).map(s => s.slice(0, 2000)).slice(0, 60),
    ingredients: [].concat(r.recipeIngredient || r.ingredients || []).map(texteBrut).filter(Boolean).slice(0, 80).map(lireIngredient),
    image: image ? new URL(image, url).toString() : null
  };
}
function typeImage(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buf.length > 12 && buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'image/webp';
  return null;
}

/* ======================================================================== Déclaration */
module.exports = {
  nom: "Assiett'",
  version: '1.0.0',

  variables: [
    { cle: 'ANTHROPIC_API_KEY', type: 'texte', secret: true, role: 'Clé de l’API Claude pour les suggestions « avec ce qu’il reste dans le frigo » ; vide = suggestions désactivées' },
    { cle: 'IA_MODELE', type: 'texte', defaut: 'claude-opus-5-5', role: 'Modèle Claude des suggestions (claude-haiku-5-5 coûte environ 40 fois moins cher)' },
    { cle: 'IA_EFFORT', type: 'choix', choix: ['low', 'medium', 'high'], defaut: 'low', role: 'Effort de réflexion de l’IA : low suffit pour 3 idées de repas et coûte le moins' },
    { cle: 'IA_JETONS_MAX', type: 'entier', defaut: '4000', role: 'Plafond de jetons par réponse de l’IA (maîtrise du coût)' },
    { cle: 'IMPORT_DELAI_MS', type: 'entier', defaut: '8000', role: 'Temps maximum pour lire une page de recette à importer, en millisecondes' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { suggestions: 5 },
        avantages: ['Recettes et imports illimités', 'Planning de la semaine', 'Liste de courses partagée en direct', '5 suggestions de l’IA par mois'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 1.99, an: 14.99 }, essaiJours: 7, limites: { suggestions: 60 },
        avantages: ['Sans publicité', '60 suggestions de l’IA par mois', 'Tout le reste, comme en Gratuit'] }
    ]
  },

  tables: {
    foyers: { libelle: 'Foyers', affichage: 'nom' },
    membres: { libelle: 'Membres des foyers', affichage: 'role' },
    recettes: { libelle: 'Recettes', affichage: 'titre', colonnesMasquees: ['photo'] },
    ingredients: { libelle: 'Ingrédients', affichage: 'nom' },
    planning: { libelle: 'Planning', affichage: 'date_le' },
    courses: { libelle: 'Listes de courses', affichage: 'nom' },
    frigo: { libelle: 'Frigo', affichage: 'nom' },
    suggestions: { libelle: 'Suggestions de l’IA', affichage: 'cree_le', lectureSeule: true }
  },

  rgpd: [
    { table: 'membres', colonne: 'compte_id', action: 'supprimer', conservation: 'tant que le compte existe ; un foyer sans membre est supprimé avec ses recettes, son planning et ses listes' },
    { table: 'recettes', colonne: 'cree_par', action: 'anonymiser', colonnes: ['cree_par'], conservation: 'tant que le foyer existe' },
    { table: 'courses', colonne: 'ajoute_par', action: 'anonymiser', colonnes: ['ajoute_par'], conservation: 'jusqu’à ce que l’article soit retiré de la liste' },
    { table: 'courses', colonne: 'coche_par', action: 'anonymiser', colonnes: ['coche_par'], conservation: 'jusqu’à ce que l’article soit retiré de la liste' },
    { table: 'suggestions', colonne: 'compte_id', action: 'anonymiser', colonnes: ['compte_id'], conservation: '12 mois' }
  ],

  reglages: [
    { cle: 'rayons_ordre', libelle: 'Ordre des rayons en magasin (identifiants séparés par des virgules)', type: 'texte', defaut: RAYONS.join(',') }
  ],

  /* ---------------------------------------------------------------- démarrage : direct (LISTEN/NOTIFY) et purge */
  async demarrage({ base, env }) {
    const ecoute = etat.ecoute;
    const brancher = async () => {
      const c = new Client({ connectionString: env.get('DATABASE_URL'), ssl: env.get('DB_SSL') ? { rejectUnauthorized: env.get('DB_SSL_STRICT') } : undefined });
      c.on('notification', n => ecoute(n.payload));
      c.on('error', () => {});
      c.on('end', () => { etat.client = null; if (!etat.arret) setTimeout(() => brancher().catch(() => {}), 3000).unref(); });
      await c.connect();
      await c.query('listen assiett_courses');
      etat.client = c;
    };
    await brancher().catch(e => { console.error('[direct] écoute indisponible : ' + e.message); setTimeout(() => brancher().catch(() => {}), 5000).unref(); });
    const purge = () => base.requete("delete from suggestions where cree_le < now() - interval '12 months'").catch(() => {});
    purge(); setInterval(purge, 864e5).unref();
    setInterval(() => { for (const set of etat.flux.values()) for (const res of set) res.write(': ping\n\n'); }, 25000).unref();
    const arreter = () => { etat.arret = true; for (const set of etat.flux.values()) for (const res of set) res.end(); if (etat.client) etat.client.end().catch(() => {}); };
    process.once('SIGTERM', arreter); process.once('SIGINT', arreter);
  },

  routes(r, { base, journal, env, erreur, offre }) {
    const texte = (v, max, nom, facultatif) => {
      const s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
      if (!s) { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères maximum.`);
      return s;
    };
    const entier = (v, min, max, nom, defaut) => {
      if (v === '' || v == null) { if (defaut !== undefined) return defaut; throw erreur(400, `${nom} est obligatoire.`); }
      const n = Number(v);
      if (!Number.isInteger(n) || n < min || n > max) throw erreur(400, `${nom} : un nombre entier entre ${min} et ${max}.`);
      return n;
    };
    const montant = (v, nom) => {
      if (v === '' || v == null) return null;
      const n = Number(String(v).replace(',', '.'));
      if (!(n >= 0 && n < 1e6)) throw erreur(400, `${nom} invalide.`);
      return Math.round(n * 100) / 100;
    };
    const id = (v, nom) => { if (!UUID.test(String(v || ''))) throw erreur(404, `${nom} introuvable.`); return String(v); };
    const semaineDe = v => { const d = JOUR.test(String(v || '')) && versDate(v); if (!d) throw erreur(400, 'Semaine invalide (aaaa-mm-jj attendu).'); return lundiDe(d); };
    const prevenir = foyerId => base.requete('select pg_notify($1, $2)', ['assiett_courses', foyerId]).catch(() => {});

    /* Foyer du compte : créé à la première visite. */
    async function foyerDe(ctx) {
      const m = await base.une('select foyer_id, role from membres where compte_id = $1', [ctx.utilisateur.id]);
      if (m) return m;
      return base.transaction(async c => {
        const nom = ctx.utilisateur.nom ? `Foyer de ${String(ctx.utilisateur.nom).split(/\s+/)[0]}`.slice(0, 60) : 'Mon foyer';
        const f = (await c.query('insert into foyers (nom, code_invitation) values ($1, $2) returning id', [nom, nouveauCode()])).rows[0];
        const ins = await c.query(`insert into membres (foyer_id, compte_id, role) values ($1, $2, 'proprietaire')
          on conflict (compte_id) do nothing returning foyer_id, role`, [f.id, ctx.utilisateur.id]);
        if (!ins.rows[0]) { await c.query('delete from foyers where id = $1', [f.id]); return (await c.query('select foyer_id, role from membres where compte_id = $1', [ctx.utilisateur.id])).rows[0]; }
        return ins.rows[0];
      });
    }
    const proprietaire = m => { if (m.role !== 'proprietaire') throw erreur(403, 'Seul le propriétaire du foyer peut le faire.'); };
    async function recetteDuFoyer(rid, foyerId, c) {
      const q = 'select id, portions from recettes where id = $1 and foyer_id = $2';
      const x = c ? (await c.query(q, [id(rid, 'Recette'), foyerId])).rows[0] : await base.une(q, [id(rid, 'Recette'), foyerId]);
      if (!x) throw erreur(404, 'Recette introuvable.');
      return x;
    }

    /* ---------------------------------------------------------------- Foyer */
    async function foyerComplet(m) {
      const foyer = await base.une('select id, nom, code_invitation, budget_semaine from foyers where id = $1', [m.foyer_id]);
      const membres = await base.lignes(`select m.id, m.role, m.compte_id, u.nom, split_part(u.email, '@', 1) as pseudo
        from membres m join utilisateurs u on u.id = m.compte_id where m.foyer_id = $1 order by m.cree_le`, [m.foyer_id]);
      return { foyer, membres, role: m.role };
    }
    r.get('/api/foyer', async (req, ctx) => {
      const m = await foyerDe(ctx);
      return Object.assign(await foyerComplet(m), { moi: ctx.utilisateur.id });
    });
    r.patch('/api/foyer', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const champs = [], v = [];
      if (ctx.corps.nom !== undefined) { proprietaire(m); v.push(texte(ctx.corps.nom, 60, 'Le nom du foyer')); champs.push(`nom = $${v.length}`); }
      if (ctx.corps.budget_semaine !== undefined) { v.push(montant(ctx.corps.budget_semaine, 'Le budget')); champs.push(`budget_semaine = $${v.length}`); }
      if (champs.length) { v.push(m.foyer_id); await base.requete(`update foyers set ${champs.join(', ')} where id = $${v.length}`, v); }
      return foyerComplet(m);
    });
    r.post('/api/foyer/code', async (req, ctx) => {
      const m = await foyerDe(ctx); proprietaire(m);
      await base.requete('update foyers set code_invitation = $1 where id = $2', [nouveauCode(), m.foyer_id]);
      await journal(ctx, 'foyer_code_change', m.foyer_id);
      return foyerComplet(m);
    });
    r.post('/api/foyer/rejoindre', async (req, ctx) => {
      const code = String(ctx.corps.code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!/^[A-Z2-9]{6}$/.test(code)) throw erreur(400, 'Le code d’invitation a 6 caractères.');
      const f = await base.une('select id, nom from foyers where code_invitation = $1', [code]);
      if (!f) throw erreur(404, 'Aucun foyer avec ce code : vérifie-le auprès de la personne qui t’invite.');
      const m = await foyerDe(ctx);
      if (m.foyer_id === f.id) return { foyer: f, deja: true };
      const n = (await base.une('select count(*)::int as n from membres where foyer_id = $1', [f.id])).n;
      if (n >= 12) throw erreur(409, 'Ce foyer est complet (12 membres).');
      await base.transaction(async c => {
        await c.query('delete from membres where compte_id = $1', [ctx.utilisateur.id]);   // l'ancien foyer, s'il est vide, est supprimé (déclencheur)
        await c.query("insert into membres (foyer_id, compte_id, role) values ($1, $2, 'membre')", [f.id, ctx.utilisateur.id]);
      });
      await journal(ctx, 'foyer_rejoint', f.id);
      return { foyer: f };
    });
    r.post('/api/foyer/quitter', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const n = (await base.une('select count(*)::int as n from membres where foyer_id = $1', [m.foyer_id])).n;
      if (n <= 1) throw erreur(409, 'Tu es seul dans ce foyer : il n’y a rien à quitter.');
      await base.requete('delete from membres where compte_id = $1', [ctx.utilisateur.id]);
      await journal(ctx, 'foyer_quitte', m.foyer_id);
      return foyerComplet(await foyerDe(ctx));
    });
    r.delete('/api/foyer/membres/:id', async (req, ctx) => {
      const m = await foyerDe(ctx); proprietaire(m);
      const cible = await base.une('select id, compte_id from membres where id = $1 and foyer_id = $2', [id(ctx.params.id, 'Membre'), m.foyer_id]);
      if (!cible) throw erreur(404, 'Membre introuvable.');
      if (cible.compte_id === ctx.utilisateur.id) throw erreur(400, 'Pour partir, utilise « Quitter le foyer ».');
      await base.requete('delete from membres where id = $1', [cible.id]);
      await journal(ctx, 'foyer_membre_retire', cible.compte_id);
      return foyerComplet(m);
    });

    /* ---------------------------------------------------------------- Recettes */
    const COLONNES = `r.id, r.titre, r.portions, r.temps_min, r.cout_estime, r.favori, r.origine, r.source_url, r.photo is not null as a_photo,
      extract(epoch from r.modifie_le)::bigint as version`;
    r.get('/api/recettes', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const q = String(ctx.query.q || '').trim().slice(0, 80);
      return { recettes: await base.lignes(`select ${COLONNES}, (select count(*)::int from ingredients i where i.recette_id = r.id) as nb_ingredients
        from recettes r where r.foyer_id = $1 and r.archive_le is null and ($2 = '' or r.titre ilike '%' || $2 || '%'
          or exists (select 1 from ingredients i where i.recette_id = r.id and i.nom ilike '%' || $2 || '%'))
        and ($3 <> '1' or r.favori) order by r.favori desc, lower(r.titre) limit 500`, [m.foyer_id, q, String(ctx.query.favoris || '')]) };
    });
    r.get('/api/recettes/:id', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const recette = await base.une(`select ${COLONNES}, r.etapes, r.archive_le from recettes r where r.id = $1 and r.foyer_id = $2`, [id(ctx.params.id, 'Recette'), m.foyer_id]);
      if (!recette) throw erreur(404, 'Recette introuvable.');
      recette.ingredients = await base.lignes('select id, nom, quantite, unite, rayon from ingredients where recette_id = $1 order by position, cree_le', [recette.id]);
      return { recette };
    });
    function lireRecette(c) {
      const ingredients = Array.isArray(c.ingredients) ? c.ingredients.filter(i => i && (typeof i !== 'string' || i.trim())).slice(0, 80).map((i, n) => {
        if (typeof i === 'string') i = lireIngredient(i);
        const nom = texte(i.nom, 120, `L’ingrédient ${n + 1}`);
        const quantite = i.quantite === '' || i.quantite == null ? null : Number(String(i.quantite).replace(',', '.'));
        if (quantite !== null && !(quantite > 0 && quantite < 1e7)) throw erreur(400, `Quantité invalide pour « ${nom} ».`);
        const unite = i.unite ? String(i.unite) : null;
        if (unite && !UNITES.includes(unite)) throw erreur(400, `Unité inconnue pour « ${nom} ».`);
        const rayon = RAYONS.includes(i.rayon) ? i.rayon : devinerRayon(nom);
        return { nom, quantite: quantite === null ? null : Math.round(quantite * 100) / 100, unite: quantite === null ? null : (unite || 'piece'), rayon };
      }) : [];
      const etapes = (Array.isArray(c.etapes) ? c.etapes : String(c.etapes || '').split(/\r?\n/)).map(s => String(s).trim()).filter(Boolean).slice(0, 60).map(s => s.slice(0, 2000));
      let source = c.source_url ? String(c.source_url).trim().slice(0, 500) : null;
      if (source && !/^https?:\/\//i.test(source)) throw erreur(400, 'L’adresse de la source doit commencer par https://');
      return {
        titre: texte(c.titre, 120, 'Le titre'), portions: entier(c.portions, 1, 50, 'Les portions', 4), temps_min: entier(c.temps_min, 0, 1440, 'Le temps', null),
        cout_estime: montant(c.cout_estime, 'Le coût estimé'), favori: !!c.favori, etapes, source_url: source, ingredients
      };
    }
    async function ecrireIngredients(c, rid, ingredients) {
      await c.query('delete from ingredients where recette_id = $1', [rid]);
      for (const [n, i] of ingredients.entries())
        await c.query('insert into ingredients (recette_id, position, nom, quantite, unite, rayon) values ($1, $2, $3, $4, $5, $6)', [rid, n, i.nom, i.quantite, i.unite, i.rayon]);
    }
    async function creerRecette(ctx, m, d, origine) {
      return base.transaction(async c => {
        const x = (await c.query(`insert into recettes (foyer_id, titre, portions, temps_min, cout_estime, favori, etapes, source_url, origine, cree_par)
          values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) returning id`, [m.foyer_id, d.titre, d.portions, d.temps_min, d.cout_estime, d.favori, d.etapes, d.source_url, origine, ctx.utilisateur.id])).rows[0];
        await ecrireIngredients(c, x.id, d.ingredients);
        return x;
      });
    }
    const compterRecettes = async m => (await base.une('select count(*)::int as n from recettes where foyer_id = $1 and archive_le is null', [m.foyer_id])).n;
    r.post('/api/recettes', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const d = lireRecette(ctx.corps);
      await offre.limite(ctx, 'recettes', await compterRecettes(m));
      const x = await creerRecette(ctx, m, d, ctx.corps.origine === 'ia' ? 'ia' : 'saisie');
      return { recette: { id: x.id } };
    });
    r.put('/api/recettes/:id', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const x = await recetteDuFoyer(ctx.params.id, m.foyer_id);
      const d = lireRecette(ctx.corps);
      await base.transaction(async c => {
        await c.query('update recettes set titre = $1, portions = $2, temps_min = $3, cout_estime = $4, favori = $5, etapes = $6, source_url = $7, archive_le = null where id = $8',
          [d.titre, d.portions, d.temps_min, d.cout_estime, d.favori, d.etapes, d.source_url, x.id]);
        await ecrireIngredients(c, x.id, d.ingredients);
      });
      return { recette: { id: x.id } };
    });
    r.patch('/api/recettes/:id', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const x = await recetteDuFoyer(ctx.params.id, m.foyer_id);
      await base.requete('update recettes set favori = $1 where id = $2', [!!ctx.corps.favori, x.id]);
      return { recette: { id: x.id, favori: !!ctx.corps.favori } };
    });
    r.delete('/api/recettes/:id', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const x = await recetteDuFoyer(ctx.params.id, m.foyer_id);
      await base.requete('update recettes set archive_le = now() where id = $1', [x.id]);
      await base.requete('delete from planning where recette_id = $1 and date_le >= current_date', [x.id]);
      await journal(ctx, 'recette_retiree', x.id);
      return { ok: true };
    });
    r.put('/api/recettes/:id/photo', { limite: 3e6 }, async (req, ctx) => {
      const m = await foyerDe(ctx);
      const x = await recetteDuFoyer(ctx.params.id, m.foyer_id);
      if (ctx.corps.supprimer) { await base.requete('update recettes set photo = null, photo_type = null where id = $1', [x.id]); return { ok: true }; }
      const buf = Buffer.from(String(ctx.corps.donnees || '').replace(/^data:[^,]*,/, ''), 'base64');
      const type = typeImage(buf);
      if (!type) throw erreur(400, 'Photo illisible : JPEG, PNG ou WebP attendu.');
      if (buf.length > 2097152) throw erreur(413, 'Photo trop lourde (2 Mo maximum).');
      await base.requete('update recettes set photo = $1, photo_type = $2 where id = $3', [buf, type, x.id]);
      return { ok: true };
    });
    r.get('/api/recettes/:id/photo', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const p = await base.une('select photo, photo_type from recettes where id = $1 and foyer_id = $2', [id(ctx.params.id, 'Recette'), m.foyer_id]);
      if (!p || !p.photo) throw erreur(404, 'Pas de photo.');
      ctx.res.writeHead(200, { 'Content-Type': p.photo_type, 'Content-Length': p.photo.length, 'Cache-Control': 'private, max-age=86400' });
      ctx.res.end(p.photo);
    });

    /* Import depuis une adresse web (schema.org Recipe) : la recette est créée puis ouverte pour vérification. */
    r.post('/api/recettes/import', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const adresse = texte(ctx.corps.url, 500, 'L’adresse de la recette');
      if (!/^https?:\/\//i.test(adresse)) throw erreur(400, 'L’adresse doit commencer par https://');
      await offre.limite(ctx, 'recettes', await compterRecettes(m));
      const debutMois = "date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'";
      await offre.limite(ctx, 'imports', (await base.une(`select count(*)::int as n from recettes where foyer_id = $1 and origine = 'import' and cree_le >= ${debutMois}`, [m.foyer_id])).n);
      let page;
      try { page = await telecharger(adresse, { max: 3e6, delai: env.get('IMPORT_DELAI_MS'), accept: 'text/html,application/xhtml+xml' }); }
      catch (e) {
        if (e.code === 'PRIVEE') throw erreur(400, 'Cette adresse n’est pas accessible.');
        if (e.code === 'DELAI') throw erreur(504, 'Le site met trop de temps à répondre, réessaie plus tard.');
        if (e.code === 'GROS') throw erreur(413, 'Cette page est trop lourde pour être lue.');
        throw erreur(502, 'Impossible de lire cette page (' + (e.statut ? 'le site répond ' + e.statut : 'site injoignable') + ').');
      }
      const lu = lireRecettePage(page.corps.toString('utf8'), page.url);
      if (!lu) throw erreur(422, 'Aucune recette lisible sur cette page : le site ne publie pas ses recettes au format standard. Tu peux la saisir à la main.');
      const d = lireRecette(Object.assign({}, lu, { source_url: page.url.slice(0, 500), ingredients: lu.ingredients }));
      const x = await creerRecette(ctx, m, d, 'import');
      let photo = false;
      if (lu.image && /^https?:/i.test(lu.image)) {
        try {
          const img = await telecharger(lu.image, { max: 2097152, delai: env.get('IMPORT_DELAI_MS'), accept: 'image/jpeg,image/png,image/webp' });
          const type = typeImage(img.corps);
          if (type) { await base.requete('update recettes set photo = $1, photo_type = $2 where id = $3', [img.corps, type, x.id]); photo = true; }
        } catch (e) { /* photo facultative */ }
      }
      await journal(ctx, 'recette_importee', x.id, { source: new URL(page.url).hostname });
      return { recette: { id: x.id }, photo };
    });

    /* ---------------------------------------------------------------- Planning */
    r.get('/api/planning/:semaine', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const lundi = semaineDe(ctx.params.semaine);
      const dimanche = new Date(lundi); dimanche.setUTCDate(dimanche.getUTCDate() + 6);
      const repas = await base.lignes(`select p.id, to_char(p.date_le, 'YYYY-MM-DD') as date_le, p.moment, p.portions, p.position, p.recette_id, r.titre,
          r.photo is not null as a_photo, extract(epoch from r.modifie_le)::bigint as version, r.temps_min,
          case when r.cout_estime is null then null else round(r.cout_estime * p.portions / r.portions, 2) end as cout
        from planning p join recettes r on r.id = p.recette_id where p.foyer_id = $1 and p.date_le between $2 and $3
        order by p.date_le, p.moment desc, p.position`, [m.foyer_id, iso(lundi), iso(dimanche)]);
      const foyer = await base.une('select budget_semaine from foyers where id = $1', [m.foyer_id]);
      const avance = Math.round((lundi - lundiParis()) / 6048e5);
      return { semaine: iso(lundi), aujourdhui: new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris' }).format(new Date()), avance, repas, budget_semaine: foyer.budget_semaine };
    });
    r.put('/api/planning/:semaine', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const lundi = semaineDe(ctx.params.semaine);
      const avance = Math.round((lundi - lundiParis()) / 6048e5);
      if (avance > 52) throw erreur(400, 'Le planning va jusqu’à un an à l’avance.');
      if (avance > 0) await offre.limite(ctx, 'semaines', avance);
      const dates = Array.from({ length: 7 }, (_, i) => { const d = new Date(lundi); d.setUTCDate(d.getUTCDate() + i); return iso(d); });
      const liste = Array.isArray(ctx.corps.repas) ? ctx.corps.repas : null;
      if (!liste) throw erreur(400, 'Liste des repas attendue.');
      if (liste.length > 60) throw erreur(400, '60 plats au plus par semaine.');
      const repas = liste.map(x => {
        if (!dates.includes(String(x.date_le))) throw erreur(400, 'Un plat est en dehors de la semaine.');
        if (!['midi', 'soir'].includes(x.moment)) throw erreur(400, 'Moment : midi ou soir.');
        return { date_le: String(x.date_le), moment: x.moment, recette_id: id(x.recette_id, 'Recette'), portions: entier(x.portions, 1, 50, 'Les portions', null) };
      });
      await base.transaction(async c => {
        const portionsDe = {};
        for (const rid of new Set(repas.map(x => x.recette_id))) portionsDe[rid] = (await recetteDuFoyer(rid, m.foyer_id, c)).portions;
        await c.query('delete from planning where foyer_id = $1 and date_le between $2 and $3', [m.foyer_id, dates[0], dates[6]]);
        const rang = {};
        for (const x of repas) {
          const k = x.date_le + x.moment; rang[k] = (rang[k] || 0) + 1;
          await c.query('insert into planning (foyer_id, date_le, moment, recette_id, portions, position) values ($1, $2, $3, $4, $5, $6)',
            [m.foyer_id, x.date_le, x.moment, x.recette_id, x.portions || portionsDe[x.recette_id], rang[k]]);
        }
      });
      return { ok: true, semaine: dates[0] };
    });

    r.post('/api/planning', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const d = JOUR.test(String(ctx.corps.date_le || '')) && versDate(ctx.corps.date_le);
      if (!d) throw erreur(400, 'Jour invalide (aaaa-mm-jj attendu).');
      if (!['midi', 'soir'].includes(ctx.corps.moment)) throw erreur(400, 'Moment : midi ou soir.');
      const avance = Math.round((lundiDe(d) - lundiParis()) / 6048e5);
      if (avance > 52) throw erreur(400, 'Le planning va jusqu’à un an à l’avance.');
      if (avance > 0) await offre.limite(ctx, 'semaines', avance);
      const x = await recetteDuFoyer(ctx.corps.recette_id, m.foyer_id);
      const repas = await base.une(`insert into planning (foyer_id, date_le, moment, recette_id, portions, position)
        values ($1, $2, $3, $4, $5, (select coalesce(max(position), 0) + 1 from planning where foyer_id = $1 and date_le = $2 and moment = $3)) returning id`,
        [m.foyer_id, iso(d), ctx.corps.moment, x.id, entier(ctx.corps.portions, 1, 50, 'Les portions', x.portions)]);
      return { repas };
    });

    /* ---------------------------------------------------------------- Courses */
    async function listeCourses(foyerId) {
      const ordre = await base.une("select valeur from reglages where cle = 'rayons_ordre'");
      return {
        courses: await base.lignes(`select c.id, c.nom, c.quantite, c.unite, c.rayon, c.coche, to_char(c.semaine, 'YYYY-MM-DD') as semaine,
            coalesce(nullif(u.nom, ''), split_part(u.email, '@', 1)) as coche_par_nom
          from courses c left join utilisateurs u on u.id = c.coche_par where c.foyer_id = $1 order by c.coche, lower(c.nom)`, [foyerId]),
        rayons: String((ordre && ordre.valeur) || RAYONS.join(',')).split(',').map(s => s.trim()).filter(x => RAYONS.includes(x))
          .concat(RAYONS).filter((x, i, a) => a.indexOf(x) === i)
      };
    }
    r.get('/api/courses', async (req, ctx) => listeCourses((await foyerDe(ctx)).foyer_id));
    r.post('/api/courses', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const n = (await base.une('select count(*)::int as n from courses where foyer_id = $1', [m.foyer_id])).n;
      if (n >= 500) throw erreur(409, 'La liste est pleine (500 articles) : enlève les articles cochés.');
      const brut = lireIngredient(texte(ctx.corps.nom, 120, 'L’article'));
      const rayon = RAYONS.includes(ctx.corps.rayon) ? ctx.corps.rayon : devinerRayon(brut.nom);
      const article = await base.une('insert into courses (foyer_id, nom, quantite, unite, rayon, ajoute_par) values ($1, $2, $3, $4, $5, $6) returning id',
        [m.foyer_id, brut.nom, brut.quantite, brut.quantite ? brut.unite : null, rayon, ctx.utilisateur.id]);
      prevenir(m.foyer_id);
      return { article };
    });
    r.patch('/api/courses/:id', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const champs = [], v = [];
      if (ctx.corps.coche !== undefined) { v.push(!!ctx.corps.coche); champs.push(`coche = $${v.length}`); v.push(ctx.corps.coche ? ctx.utilisateur.id : null); champs.push(`coche_par = $${v.length}`); }
      if (ctx.corps.rayon !== undefined) { if (!RAYONS.includes(ctx.corps.rayon)) throw erreur(400, 'Rayon inconnu.'); v.push(ctx.corps.rayon); champs.push(`rayon = $${v.length}`); }
      if (!champs.length) throw erreur(400, 'Rien à modifier.');
      v.push(id(ctx.params.id, 'Article'), m.foyer_id);
      const a = await base.une(`update courses set ${champs.join(', ')} where id = $${v.length - 1} and foyer_id = $${v.length} returning id, coche`, v);
      if (!a) throw erreur(404, 'Article introuvable (peut-être déjà retiré).');
      prevenir(m.foyer_id);
      return { article: a };
    });
    r.delete('/api/courses/:id', async (req, ctx) => {
      const m = await foyerDe(ctx);
      await base.requete('delete from courses where id = $1 and foyer_id = $2', [id(ctx.params.id, 'Article'), m.foyer_id]);
      prevenir(m.foyer_id);
      return { ok: true };
    });
    r.post('/api/courses/vider', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const tout = !!ctx.corps.tout;
      const x = await base.requete(`delete from courses where foyer_id = $1 and ($2 or coche)`, [m.foyer_id, tout]);
      prevenir(m.foyer_id);
      return { retires: x.rowCount };
    });
    r.post('/api/courses/generer', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const lundi = semaineDe(ctx.query.semaine || ctx.corps.semaine);
      const dimanche = new Date(lundi); dimanche.setUTCDate(dimanche.getUTCDate() + 6);
      const depuis = JOUR.test(String(ctx.corps.depuis || '')) ? String(ctx.corps.depuis) : iso(lundi);
      const lignes = await base.lignes(`select i.nom, i.rayon, i.unite, case when i.quantite is null then null else i.quantite * p.portions::numeric / r.portions end as quantite
        from planning p join recettes r on r.id = p.recette_id join ingredients i on i.recette_id = r.id
        where p.foyer_id = $1 and p.date_le between greatest($2::date, $4::date) and $3`, [m.foyer_id, iso(lundi), iso(dimanche), depuis]);
      const articles = consolider(lignes);
      await base.transaction(async c => {
        await c.query('delete from courses where foyer_id = $1 and semaine = $2 and not coche', [m.foyer_id, iso(lundi)]);
        for (const a of articles)
          await c.query('insert into courses (foyer_id, nom, quantite, unite, rayon, semaine) values ($1, $2, $3, $4, $5, $6)', [m.foyer_id, a.nom.slice(0, 120), a.quantite, a.unite, a.rayon, iso(lundi)]);
      });
      prevenir(m.foyer_id);
      return { articles: articles.length };
    });
    /* Direct : flux SSE des changements de la liste du foyer (LISTEN/NOTIFY, plusieurs instances possibles). */
    r.get('/api/courses/flux', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const res = ctx.res;
      res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
      res.write('retry: 4000\n\nevent: pret\ndata: {}\n\n');
      if (!etat.flux.has(m.foyer_id)) etat.flux.set(m.foyer_id, new Set());
      etat.flux.get(m.foyer_id).add(res);
      const fin = () => { const s = etat.flux.get(m.foyer_id); if (s) { s.delete(res); if (!s.size) etat.flux.delete(m.foyer_id); } };
      req.on('close', fin); res.on('close', fin);
      if (ctx.req.socket) ctx.req.socket.setTimeout(0);
    });

    /* ---------------------------------------------------------------- Frigo */
    const frigoDe = foyerId => base.lignes('select id, nom from frigo where foyer_id = $1 order by cree_le', [foyerId]);
    r.get('/api/frigo', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const debutMois = "date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'";
      const n = (await base.une(`select count(*)::int as n from suggestions where compte_id = $1 and cree_le >= ${debutMois}`, [ctx.utilisateur.id])).n;
      const limiteIa = await offre.limiteDe(ctx, 'suggestions');
      const f = await base.une('select budget_semaine from foyers where id = $1', [m.foyer_id]);
      return { frigo: await frigoDe(m.foyer_id), ia: !!env.get('ANTHROPIC_API_KEY'), suggestions: { utilisees: n, limite: Number.isFinite(limiteIa) ? limiteIa : null },
        budget_semaine: f.budget_semaine };
    });
    r.post('/api/frigo', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const noms = String(ctx.corps.nom || '').split(/[,;\n]/).map(s => s.trim()).filter(Boolean).slice(0, 30);
      if (!noms.length) throw erreur(400, 'Écris ce qu’il reste (séparé par des virgules).');
      const n = (await base.une('select count(*)::int as n from frigo where foyer_id = $1', [m.foyer_id])).n;
      if (n + noms.length > 100) throw erreur(409, 'Le frigo est plein (100 éléments) : retire ce qui a été mangé.');
      for (const nom of noms) await base.requete('insert into frigo (foyer_id, nom) values ($1, $2)', [m.foyer_id, texte(nom, 120, 'L’élément')]);
      return { frigo: await frigoDe(m.foyer_id) };
    });
    r.delete('/api/frigo/:id', async (req, ctx) => {
      const m = await foyerDe(ctx);
      if (ctx.params.id === 'tout') await base.requete('delete from frigo where foyer_id = $1', [m.foyer_id]);
      else await base.requete('delete from frigo where id = $1 and foyer_id = $2', [id(ctx.params.id, 'Élément'), m.foyer_id]);
      return { frigo: await frigoDe(m.foyer_id) };
    });

    /* ---------------------------------------------------------------- Suggestions de l'IA */
    const SCHEMA = {
      type: 'object', additionalProperties: false, required: ['idees'],
      properties: { idees: { type: 'array', items: {
        type: 'object', additionalProperties: false, required: ['titre', 'pourquoi', 'portions', 'temps_min', 'cout_estime', 'ingredients', 'etapes'],
        properties: {
          titre: { type: 'string' }, pourquoi: { type: 'string' }, portions: { type: 'integer' }, temps_min: { type: 'integer' }, cout_estime: { type: 'number' },
          ingredients: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['nom', 'quantite', 'unite', 'rayon', 'dans_le_frigo'],
            properties: { nom: { type: 'string' }, quantite: { type: 'number' }, unite: { type: 'string', enum: UNITES }, rayon: { type: 'string', enum: RAYONS }, dans_le_frigo: { type: 'boolean' } } } },
          etapes: { type: 'array', items: { type: 'string' } }
        } } } }
    };
    const CONSIGNE = `Tu es le cuisinier de l'app Assiett', qui aide des familles, des couples et des étudiants à manger maison sans se ruiner.
On te donne ce qu'il reste dans le frigo et les placards, un budget et un nombre de portions. Propose exactement 3 idées de repas
simples, faisables en semaine (45 minutes au plus sauf indication), qui utilisent d'abord ce qui reste, pour éviter le gaspillage.
Pour chaque idée : un titre court et appétissant, une phrase « pourquoi » (ce qu'elle utilise du frigo, en tutoyant), les portions,
le temps total en minutes, le coût estimé en euros TTC des ingrédients à acheter en plus (prix moyens d'un supermarché en France ;
0 si tout est déjà là), les ingrédients avec quantités pour ces portions (unité parmi la liste ; « piece » pour les œufs, fruits,
légumes entiers ; dans_le_frigo vrai si l'ingrédient vient du frigo), et 3 à 8 étapes claires. Le coût doit respecter le budget.
Le sel, le poivre et l'huile sont supposés disponibles. Pas de marque. Réponds en français.`;
    r.post('/api/suggestions', async (req, ctx) => {
      const m = await foyerDe(ctx);
      const cle = env.get('ANTHROPIC_API_KEY');
      if (!cle) throw erreur(503, 'Les suggestions ne sont pas encore activées sur cette app.');
      const debutMois = "date_trunc('month', now() at time zone 'Europe/Paris') at time zone 'Europe/Paris'";
      await offre.limite(ctx, 'suggestions', (await base.une(`select count(*)::int as n from suggestions where compte_id = $1 and cree_le >= ${debutMois}`, [ctx.utilisateur.id])).n);
      const frigo = Array.isArray(ctx.corps.frigo) ? ctx.corps.frigo.map(s => String(s).trim().slice(0, 120)).filter(Boolean).slice(0, 50)
        : (await frigoDe(m.foyer_id)).map(x => x.nom);
      if (!frigo.length) throw erreur(400, 'Ajoute d’abord ce qu’il reste dans le frigo.');
      const budget = montant(ctx.corps.budget, 'Le budget');
      const portions = entier(ctx.corps.portions, 1, 12, 'Les portions', 4);
      const demande = `Il reste : ${frigo.join(' ; ')}.\nBudget pour ce repas : ${budget == null ? 'serré, le moins cher possible' : budget.toFixed(2).replace('.', ',') + ' €'}.\nPortions : ${portions}.`;
      let rep, j;
      try {
        rep = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST', signal: AbortSignal.timeout(90000),
          headers: { 'x-api-key': cle, 'anthropic-version': '2026-10-21', 'anthropic-beta': 'server-side-fallback-2026-07-01', 'content-type': 'application/json' },
          body: JSON.stringify({ model: env.get('IA_MODELE'), max_tokens: env.get('IA_JETONS_MAX'), system: CONSIGNE,
            fallbacks: 'default',
            output_config: { effort: env.get('IA_EFFORT'), format: { type: 'json_schema', schema: SCHEMA } },
            messages: [{ role: 'user', content: demande }] })
        });
        j = await rep.json().catch(() => ({}));
      } catch (e) { throw erreur(504, 'L’IA ne répond pas, réessaie dans un instant.'); }
      if (!rep.ok) {
        console.error(`[ia] ${rep.status} ${(j.error && j.error.type) || ''}`);
        throw erreur(rep.status === 429 || rep.status === 529 ? 503 : 502, 'L’IA est indisponible pour le moment, réessaie plus tard.');
      }
      if (j.stop_reason === 'refusal') throw erreur(422, 'L’IA n’a pas pu proposer de recette avec ces éléments.');
      const bloc = (j.content || []).find(b => b.type === 'text');
      let idees;
      try { idees = JSON.parse(bloc.text).idees; } catch (e) { throw erreur(502, 'Réponse de l’IA incomplète, réessaie.'); }
      idees = (Array.isArray(idees) ? idees : []).slice(0, 3).map(i => ({
        titre: String(i.titre || 'Idée').slice(0, 120), pourquoi: String(i.pourquoi || '').slice(0, 300),
        portions: Math.min(50, Math.max(1, parseInt(i.portions, 10) || portions)), temps_min: Math.min(1440, Math.max(0, parseInt(i.temps_min, 10) || 0)) || null,
        cout_estime: Number(i.cout_estime) >= 0 ? Math.round(Number(i.cout_estime) * 100) / 100 : null,
        ingredients: (i.ingredients || []).slice(0, 40).map(x => ({ nom: String(x.nom || '').slice(0, 120) || 'ingrédient', quantite: Number(x.quantite) > 0 ? Math.round(Number(x.quantite) * 100) / 100 : null,
          unite: UNITES.includes(x.unite) ? x.unite : 'piece', rayon: RAYONS.includes(x.rayon) ? x.rayon : devinerRayon(x.nom), dans_le_frigo: !!x.dans_le_frigo })),
        etapes: (i.etapes || []).slice(0, 20).map(s => String(s).slice(0, 1000))
      }));
      const u = j.usage || {};
      await base.requete('insert into suggestions (foyer_id, compte_id, budget, reponse, consommation) values ($1, $2, $3, $4, $5)',
        [m.foyer_id, ctx.utilisateur.id, budget, JSON.stringify(idees), (u.input_tokens || 0) + (u.output_tokens || 0)]);
      return { idees };
    });
  },

  /* Exposés pour les tests (outils) : lecture des ingrédients, consolidation, rayons. */
  _outils: { lireIngredient, consolider, devinerRayon, lireRecettePage }
};

/* État partagé du direct : réponses SSE ouvertes par foyer. */
const etat = {
  flux: new Map(), client: null, arret: false,
  ecoute(foyerId) {
    const set = etat.flux.get(foyerId);
    if (set) for (const res of set) res.write('event: courses\ndata: {}\n\n');
  }
};
