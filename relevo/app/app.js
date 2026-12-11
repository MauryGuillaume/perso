/* app/app.js — Relevo : relevés de compteurs, graphiques, comparaison avec l'an dernier corrigée de la météo,
   simulateur de tarifs et alertes. Kit « App complète » (KIT.md) : le noyau lit cette déclaration ; ne touche
   jamais aux fichiers de noyau/.

   Chaque foyer ne voit que ses propres données : toutes les requêtes filtrent sur utilisateur_id du compte. */
'use strict';

const FUSEAU = 'Europe/Paris';
const JOUR_MS = 86400e3;
const CHAUFFAGES = ['electrique', 'pac', 'gaz', 'fioul', 'bois', 'reseau', 'autre'];
const TYPES = ['electricite', 'gaz', 'eau', 'solaire'];
const OPTIONS = ['base', 'hc', 'tempo'];
const KVA = [3, 6, 9, 12, 15, 18, 24, 30, 36];
const PLAGES_RE = /^([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9](,([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9])*$/;
const LIBELLES_OPTION = { base: 'Base', hc: 'Heures creuses', tempo: 'Tempo' };

/* ---------- Dates à l'heure de Paris ---------- */
const fmtParis = new Intl.DateTimeFormat('en-CA', { timeZone: FUSEAU, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
function partiesParis(ms) {
  const p = Object.fromEntries(fmtParis.formatToParts(new Date(ms)).filter(x => x.type !== 'literal').map(x => [x.type, Number(x.value)]));
  return { a: p.year, m: p.month, j: p.day, h: p.hour, mi: p.minute };
}
const deux = n => String(n).padStart(2, '0');
const jourParis = ms => { const p = partiesParis(ms); return `${p.a}-${deux(p.m)}-${deux(p.j)}`; };
const heureParis = ms => { const p = partiesParis(ms); return p.h + p.mi / 60; };
/** Heure locale de Paris → instant (ms). */
function parisVersMs(a, m, j, h, mi, s) {
  const naif = Date.UTC(a, m - 1, j, h || 0, mi || 0, s || 0);
  let ms = naif;
  for (let i = 0; i < 2; i++) { const p = partiesParis(ms); ms = naif - (Date.UTC(p.a, p.m - 1, p.j, p.h, p.mi) - Math.floor(ms / 60e3) * 60e3); }
  return ms;
}
const debutJourParis = jour => { const [a, m, j] = jour.split('-').map(Number); return parisVersMs(a, m, j, 0, 0); };
const ajouterJours = (jour, n) => { const d = new Date(Date.UTC(...jour.split('-').map((x, i) => Number(x) - (i === 1 ? 1 : 0))) + n * JOUR_MS); return d.toISOString().slice(0, 10); };
const moisDe = jour => jour.slice(0, 7);
const ajouterMois = (mois, n) => { const [a, m] = mois.split('-').map(Number); const t = a * 12 + (m - 1) + n; return `${Math.floor(t / 12)}-${deux(t % 12 + 1)}`; };
const joursDansMois = mois => { const [a, m] = mois.split('-').map(Number); return new Date(Date.UTC(a, m, 0)).getUTCDate(); };

/* ---------- Plages horaires ---------- */
const lirePlages = txt => String(txt || '').split(',').filter(Boolean).map(p => p.split('-').map(h => { const [x, y] = h.split(':').map(Number); return x + y / 60; }));
const dansPlages = (heure, plages) => plages.some(([d, f]) => d <= f ? heure >= d && heure < f : heure >= d || heure < f);

/** Nombre saisi en français (« 12 345,6 ») → nombre, ou null. */
function nombre(v) {
  if (v === '' || v == null) return null;
  const n = Number(String(v).replace(/[\s  ]/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
}
const arrondi = (n, d) => { const f = Math.pow(10, d === undefined ? 2 : d); return Math.round((n + Number.EPSILON) * f) / f; };

let OFFRE = null;   // outils d'offre du socle, gardés pour la tâche quotidienne

module.exports = {
  nom: 'Relevo',
  version: '1.1.0',

  variables: [
    { cle: 'METEO_ACTIVE', type: 'booleen', defaut: '1', role: '1 : tâche quotidienne qui récupère les températures (Open-Meteo) pour corriger les comparaisons ; 0 : comparaison sans correction météo' },
    { cle: 'METEO_URL', type: 'url', defaut: 'https://archive-api.open-meteo.com/v1/archive', role: 'Adresse de l’historique des températures Open-Meteo (gratuit, sans clé)' },
    { cle: 'METEO_PREVISION_URL', type: 'url', defaut: 'https://api.open-meteo.com/v1/forecast', role: 'Adresse Open-Meteo pour les températures des derniers jours' },
    { cle: 'GEOCODAGE_URL', type: 'url', defaut: 'https://geo.api.gouv.fr/communes', role: 'Adresse de l’API Géo de l’État qui donne les coordonnées d’un code postal (gratuit, sans clé)' },
    { cle: 'TACHE_HEURE', type: 'entier', defaut: '5', role: 'Heure (Europe/Paris, 0 à 23) de la tâche quotidienne : météo puis alertes' },
    { cle: 'IMPORT_MAX_MO', type: 'entier', defaut: '5', role: 'Taille maximale d’un fichier de consommation importé, en Mo' }
  ],

  roles: [],

  offre: {
    paliers: [
      { id: 'gratuit', libelle: 'Gratuit', pub: true, limites: { logements: 1, compteurs: 3, historique_mois: 12 },
        avantages: ['Relevés manuels', 'Graphiques par jour et par mois', 'Simulateur Base / Heures creuses', 'Rappel de relevé'] },
      { id: 'premium', libelle: 'Premium', pub: false, prix: { mois: 2.49, an: 17.99 }, essaiJours: 14, limites: {},
        avantages: ['Logements et compteurs illimités', 'Import du fichier de consommation (CSV)', 'Comparaison avec l’an dernier corrigée de la météo',
          'Simulateur Tempo', 'Alertes de surconsommation et de fuite d’eau', 'Historique complet', 'Sans publicité'] }
    ]
  },

  tables: {
    logements: { libelle: 'Logements', affichage: 'nom', colonnesLectureSeule: ['latitude', 'longitude'] },
    compteurs: { libelle: 'Compteurs', affichage: 'nom' },
    releves: { libelle: 'Relevés', affichage: 'horodatage' },
    imports: { libelle: 'Imports de fichiers', affichage: 'nom_fichier', lectureSeule: true },
    tarifs: { libelle: 'Tarifs du simulateur', affichage: 'fournisseur' },
    meteo: { libelle: 'Météo (températures)', affichage: 'jour', colonnesLectureSeule: ['dju'] },
    alertes: { libelle: 'Alertes', affichage: 'message' }
  },

  rgpd: [
    { table: 'logements', colonne: 'utilisateur_id', action: 'supprimer', conservation: 'tant que le compte existe ; effacés avec le compte' },
    { table: 'compteurs', colonne: 'utilisateur_id', action: 'supprimer', conservation: 'tant que le compte existe ; effacés avec le compte' },
    { table: 'imports', colonne: 'utilisateur_id', action: 'supprimer', conservation: 'tant que le compte existe ; effacés avec le compte' },
    { table: 'releves', colonne: 'utilisateur_id', action: 'supprimer', conservation: 'tant que le compte existe ; effacés avec le compte' },
    { table: 'alertes', colonne: 'utilisateur_id', action: 'supprimer', conservation: 'tant que le compte existe ; effacées avec le compte' }
  ],

  reglages: [
    { cle: 'seuil_surconso_pct', libelle: 'Alerte de surconsommation : écart en % par rapport aux 4 semaines précédentes', type: 'entier', defaut: 30 },
    { cle: 'seuil_fuite_litres', libelle: 'Alerte de fuite : litres d’eau consommés entre 1 h et 5 h', type: 'entier', defaut: 20 },
    { cle: 'rappel_releve_jours', libelle: 'Rappel de relevé : jours sans relevé', type: 'entier', defaut: 30 },
    { cle: 'message_tarifs', libelle: 'Mention sous le simulateur de tarifs', type: 'texte', defaut: 'Prix indicatifs TTC, à vérifier auprès de votre fournisseur.' }
  ],

  routes(r, { base, journal, env, erreur, offre }) {
    OFFRE = offre;
    const uid = ctx => ctx.utilisateur.id;
    const texte = (v, max, nom, facultatif) => {
      const s = String(v == null ? '' : v).trim();
      if (!s) { if (facultatif) return null; throw erreur(400, `${nom} est obligatoire.`); }
      if (s.length > max) throw erreur(400, `${nom} : ${max} caractères maximum.`);
      return s;
    };
    const uuid = (v, nom) => { const s = String(v || ''); if (!/^[0-9a-f-]{36}$/i.test(s)) throw erreur(400, `${nom} invalide.`); return s; };
    const instant = (v, nom) => {
      if (v === '' || v == null) return new Date();
      const d = new Date(v);
      if (isNaN(d)) throw erreur(400, `${nom} invalide.`);
      if (d.getTime() > Date.now() + 3600e3) throw erreur(400, `${nom} : pas de date dans le futur.`);
      return d;
    };
    const reglage = async (cle, defaut) => {
      const x = await base.une('select valeur from reglages where cle = $1', [cle]);
      const v = x && x.valeur != null ? x.valeur : defaut;
      return typeof defaut === 'number' ? (Number(v) || defaut) : v;
    };

    async function monLogement(ctx, id) {
      const l = await base.une('select * from logements where id = $1 and utilisateur_id = $2 and archive_le is null', [uuid(id, 'Logement'), uid(ctx)]);
      if (!l) throw erreur(404, 'Logement introuvable.');
      return l;
    }
    async function monCompteur(ctx, id) {
      const c = await base.une(`select c.*, l.nom as logement_nom, l.chauffage, l.code_postal, l.vehicule_electrique, l.surface
        from compteurs c join logements l on l.id = c.logement_id where c.id = $1 and c.utilisateur_id = $2 and c.archive_le is null`, [uuid(id, 'Compteur'), uid(ctx)]);
      if (!c) throw erreur(404, 'Compteur introuvable.');
      return c;
    }

    /* ---------- Géocodage du code postal (API Géo de l'État) ---------- */
    async function geocoder(cp) {
      if (!cp) return null;
      try {
        const u = new URL(env.get('GEOCODAGE_URL'));
        u.searchParams.set('codePostal', cp); u.searchParams.set('fields', 'centre'); u.searchParams.set('format', 'json');
        const res = await fetch(u, { signal: AbortSignal.timeout(5000) });
        if (!res.ok) return null;
        const liste = await res.json();
        const c = Array.isArray(liste) && liste.find(x => x.centre && Array.isArray(x.centre.coordinates));
        return c ? { longitude: arrondi(c.centre.coordinates[0], 5), latitude: arrondi(c.centre.coordinates[1], 5) } : null;
      } catch (e) { return null; }
    }

    function lireLogement(corps, ancien) {
      const c = corps || {};
      const l = Object.assign({}, ancien || {});
      if (c.nom !== undefined || !ancien) l.nom = texte(c.nom || 'Mon logement', 60, 'Le nom');
      if (c.surface !== undefined) {
        const s = nombre(c.surface);
        if (s !== null && !(Number.isInteger(s) && s >= 5 && s <= 2000)) throw erreur(400, 'Surface : un nombre entier de m² entre 5 et 2000.');
        l.surface = s;
      }
      if (c.chauffage !== undefined) { if (!CHAUFFAGES.includes(c.chauffage)) throw erreur(400, 'Chauffage inconnu.'); l.chauffage = c.chauffage; }
      if (!l.chauffage) l.chauffage = 'electrique';
      for (const k of ['vehicule_electrique', 'panneaux_solaires']) if (c[k] !== undefined) l[k] = c[k] === true || c[k] === 'on' || c[k] === '1' || c[k] === 'true';
      if (c.code_postal !== undefined) {
        const cp = String(c.code_postal || '').trim();
        if (cp && !/^[0-9]{5}$/.test(cp)) throw erreur(400, 'Code postal : 5 chiffres.');
        l.code_postal = cp || null;
      }
      return l;
    }

    /* ---------- Logements ---------- */
    r.get('/api/logements', async (req, ctx) => ({
      logements: await base.lignes(`select l.id, l.nom, l.surface, l.chauffage, l.vehicule_electrique, l.panneaux_solaires, l.code_postal,
          (l.latitude is not null) as localise, (select count(*)::int from compteurs c where c.logement_id = l.id and c.archive_le is null) as compteurs
        from logements l where l.utilisateur_id = $1 and l.archive_le is null order by l.cree_le`, [uid(ctx)])
    }));

    r.post('/api/logements', async (req, ctx) => {
      await offre.limite(ctx, 'logements', (await base.une('select count(*)::int as n from logements where utilisateur_id = $1 and archive_le is null', [uid(ctx)])).n);
      const l = lireLogement(ctx.corps);
      const geo = await geocoder(l.code_postal);
      const logement = await base.une(`insert into logements (utilisateur_id, nom, surface, chauffage, vehicule_electrique, panneaux_solaires, code_postal, latitude, longitude)
        values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning *`,
        [uid(ctx), l.nom, l.surface == null ? null : l.surface, l.chauffage, !!l.vehicule_electrique, !!l.panneaux_solaires, l.code_postal || null, geo && geo.latitude, geo && geo.longitude]);
      return { logement };
    });

    r.put('/api/logements/:id', async (req, ctx) => {
      const ancien = await monLogement(ctx, ctx.params.id);
      const l = lireLogement(ctx.corps, ancien);
      let geo = { latitude: ancien.latitude, longitude: ancien.longitude };
      if (l.code_postal !== ancien.code_postal) geo = (await geocoder(l.code_postal)) || { latitude: null, longitude: null };
      const logement = await base.une(`update logements set nom = $3, surface = $4, chauffage = $5, vehicule_electrique = $6, panneaux_solaires = $7,
          code_postal = $8, latitude = $9, longitude = $10 where id = $1 and utilisateur_id = $2 returning *`,
        [ancien.id, uid(ctx), l.nom, l.surface == null ? null : l.surface, l.chauffage, !!l.vehicule_electrique, !!l.panneaux_solaires, l.code_postal || null, geo.latitude, geo.longitude]);
      return { logement };
    });

    r.delete('/api/logements/:id', async (req, ctx) => {
      const l = await monLogement(ctx, ctx.params.id);
      await base.transaction(async c => {
        await c.query('update compteurs set archive_le = now() where logement_id = $1 and utilisateur_id = $2 and archive_le is null', [l.id, uid(ctx)]);
        await c.query('update logements set archive_le = now() where id = $1 and utilisateur_id = $2', [l.id, uid(ctx)]);
      });
      await journal(ctx, 'logement_archive', l.id);
      return { ok: true };
    });

    /* ---------- Compteurs ---------- */
    function lireCompteur(corps, ancien) {
      const c = corps || {};
      const x = Object.assign({}, ancien || {});
      if (c.type !== undefined || !ancien) { if (!TYPES.includes(c.type || 'electricite')) throw erreur(400, 'Type de compteur inconnu.'); x.type = c.type || 'electricite'; }
      const nomsParDefaut = { electricite: 'Électricité', gaz: 'Gaz', eau: 'Eau', solaire: 'Production solaire' };
      if (c.nom !== undefined || !ancien) x.nom = texte(c.nom || nomsParDefaut[x.type], 60, 'Le nom');
      if (c.unite !== undefined && c.unite !== '') { if (!['kWh', 'm3'].includes(c.unite)) throw erreur(400, 'Unité : kWh ou m3.'); x.unite = c.unite; }
      if (!x.unite || (!ancien && !c.unite)) x.unite = x.type === 'eau' || x.type === 'gaz' ? 'm3' : 'kWh';
      if (x.type === 'eau' && x.unite !== 'm3') throw erreur(400, 'Un compteur d’eau se relève en m3.');
      if ((x.type === 'electricite' || x.type === 'solaire') && x.unite !== 'kWh') throw erreur(400, 'Un compteur électrique se relève en kWh.');
      if (x.type === 'electricite') {
        if (c.option_tarifaire !== undefined) { if (!OPTIONS.includes(c.option_tarifaire)) throw erreur(400, 'Option tarifaire : base, heures creuses ou Tempo.'); x.option_tarifaire = c.option_tarifaire; }
        if (!x.option_tarifaire) x.option_tarifaire = 'base';
        if (c.puissance_kva !== undefined) { const k = nombre(c.puissance_kva); if (!KVA.includes(k)) throw erreur(400, 'Puissance souscrite : 3, 6, 9, 12, 15, 18, 24, 30 ou 36 kVA.'); x.puissance_kva = k; }
        if (!x.puissance_kva) x.puissance_kva = 6;
        if (c.plages_hc !== undefined) { const p = String(c.plages_hc || '').replace(/\s/g, '').replace(/h/gi, ':') || '22:00-06:00'; if (!PLAGES_RE.test(p)) throw erreur(400, 'Heures creuses : au format 22:00-06:00 (plusieurs plages séparées par une virgule).'); x.plages_hc = p; }
        if (!x.plages_hc) x.plages_hc = '22:00-06:00';
      } else { x.option_tarifaire = null; x.puissance_kva = null; x.plages_hc = null; }
      return x;
    }

    r.get('/api/compteurs', async (req, ctx) => ({
      compteurs: await base.lignes(`select c.id, c.nom, c.type, c.unite, c.option_tarifaire, c.puissance_kva, c.plages_hc, c.logement_id, l.nom as logement_nom,
          d.horodatage as dernier_le, d.valeur as dernier_index, d.registre as dernier_registre
        from compteurs c join logements l on l.id = c.logement_id
        left join lateral (select horodatage, valeur, registre from releves r where r.compteur_id = c.id and r.nature = 'index' order by horodatage desc limit 1) d on true
        where c.utilisateur_id = $1 and c.archive_le is null order by l.cree_le, c.cree_le`, [uid(ctx)])
    }));

    r.get('/api/compteurs/:id', async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.params.id);
      const derniers = await base.lignes(`select distinct on (registre) registre, horodatage, valeur from releves
        where compteur_id = $1 and nature = 'index' order by registre, horodatage desc`, [c.id]);
      return { compteur: c, derniers };
    });

    r.post('/api/compteurs', async (req, ctx) => {
      const l = await monLogement(ctx, ctx.corps.logement_id);
      await offre.limite(ctx, 'compteurs', (await base.une('select count(*)::int as n from compteurs where utilisateur_id = $1 and archive_le is null', [uid(ctx)])).n);
      const x = lireCompteur(ctx.corps);
      const compteur = await base.une(`insert into compteurs (utilisateur_id, logement_id, nom, type, unite, option_tarifaire, puissance_kva, plages_hc)
        values ($1, $2, $3, $4, $5, $6, $7, $8) returning *`, [uid(ctx), l.id, x.nom, x.type, x.unite, x.option_tarifaire, x.puissance_kva, x.plages_hc]);
      return { compteur };
    });

    r.put('/api/compteurs/:id', async (req, ctx) => {
      const ancien = await monCompteur(ctx, ctx.params.id);
      const corps = Object.assign({}, ctx.corps);
      if (corps.type !== undefined && corps.type !== ancien.type) throw erreur(400, 'Le type d’un compteur ne se change pas : crée un autre compteur.');
      delete corps.type;
      const x = lireCompteur(corps, ancien);
      let logementId = ancien.logement_id;
      if (ctx.corps.logement_id && ctx.corps.logement_id !== ancien.logement_id) logementId = (await monLogement(ctx, ctx.corps.logement_id)).id;
      const compteur = await base.une(`update compteurs set nom = $3, unite = $4, option_tarifaire = $5, puissance_kva = $6, plages_hc = $7, logement_id = $8
        where id = $1 and utilisateur_id = $2 returning *`, [ancien.id, uid(ctx), x.nom, x.unite, x.option_tarifaire, x.puissance_kva, x.plages_hc, logementId]);
      return { compteur };
    });

    r.delete('/api/compteurs/:id', async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.params.id);
      await base.requete('update compteurs set archive_le = now() where id = $1 and utilisateur_id = $2', [c.id, uid(ctx)]);
      await journal(ctx, 'compteur_archive', c.id);
      return { ok: true };
    });

    /* ---------- Relevés ---------- */
    /** Refuse un index plus bas que le précédent ou plus haut que le suivant (même cadran). */
    async function controlerIndex(compteurId, registre, horodatage, valeur, saufId) {
      const avant = await base.une(`select valeur, horodatage from releves where compteur_id = $1 and nature = 'index' and registre = $2 and horodatage < $3
        and ($4::uuid is null or id <> $4) order by horodatage desc limit 1`, [compteurId, registre, horodatage, saufId || null]);
      if (avant && Number(avant.valeur) > valeur) throw erreur(400, `L’index ne peut pas baisser : le relevé précédent indiquait ${Number(avant.valeur).toLocaleString('fr-FR')}.`);
      const apres = await base.une(`select valeur from releves where compteur_id = $1 and nature = 'index' and registre = $2 and horodatage > $3
        and ($4::uuid is null or id <> $4) order by horodatage limit 1`, [compteurId, registre, horodatage, saufId || null]);
      if (apres && Number(apres.valeur) < valeur) throw erreur(400, `Index trop élevé : un relevé plus récent indique ${Number(apres.valeur).toLocaleString('fr-FR')}.`);
    }
    const lireValeur = (v, nom) => {
      const n = nombre(v);
      if (n === null) throw erreur(400, `${nom} est obligatoire.`);
      if (!(n >= 0 && n < 1e11)) throw erreur(400, `${nom} : un nombre positif.`);
      return arrondi(n, 3);
    };

    r.get('/api/releves', async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.query.compteur);
      const limite = Math.min(500, Math.max(1, parseInt(ctx.query.limite, 10) || 100));
      return { releves: await base.lignes(`select id, horodatage, valeur, nature, registre, duree_min, source from releves
        where compteur_id = $1 and utilisateur_id = $2 and (nature = 'index' or duree_min >= 1440) order by horodatage desc limit $3`, [c.id, uid(ctx), limite]) };
    });

    r.post('/api/releves', async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.corps.compteur_id);
      const horodatage = instant(ctx.corps.horodatage, 'La date du relevé');
      const valeurs = [];
      if (ctx.corps.valeur_hp !== undefined || ctx.corps.valeur_hc !== undefined) {
        valeurs.push(['hp', lireValeur(ctx.corps.valeur_hp, 'L’index heures pleines')], ['hc', lireValeur(ctx.corps.valeur_hc, 'L’index heures creuses')]);
      } else valeurs.push(['total', lireValeur(ctx.corps.valeur, 'L’index')]);
      for (const [reg, v] of valeurs) await controlerIndex(c.id, reg, horodatage, v);
      const releves = [];
      await base.transaction(async cx => {
        for (const [reg, v] of valeurs) {
          const res = await cx.query(`insert into releves (utilisateur_id, compteur_id, horodatage, valeur, nature, registre, source)
            values ($1, $2, $3, $4, 'index', $5, 'saisie') returning *`, [uid(ctx), c.id, horodatage, v, reg]);
          releves.push(res.rows[0]);
        }
      });
      return { releves };
    });

    r.put('/api/releves/:id', async (req, ctx) => {
      const x = await base.une('select * from releves where id = $1 and utilisateur_id = $2', [uuid(ctx.params.id, 'Relevé'), uid(ctx)]);
      if (!x) throw erreur(404, 'Relevé introuvable.');
      const horodatage = ctx.corps.horodatage !== undefined ? instant(ctx.corps.horodatage, 'La date du relevé') : x.horodatage;
      const valeur = ctx.corps.valeur !== undefined ? lireValeur(ctx.corps.valeur, 'La valeur') : Number(x.valeur);
      if (x.nature === 'index') await controlerIndex(x.compteur_id, x.registre, horodatage, valeur, x.id);
      const releve = await base.une('update releves set horodatage = $3, valeur = $4 where id = $1 and utilisateur_id = $2 returning *', [x.id, uid(ctx), horodatage, valeur]);
      return { releve };
    });

    r.delete('/api/releves/:id', async (req, ctx) => {
      const x = await base.une('delete from releves where id = $1 and utilisateur_id = $2 returning id', [uuid(ctx.params.id, 'Relevé'), uid(ctx)]);
      if (!x) throw erreur(404, 'Relevé introuvable.');
      return { ok: true };
    });

    /* ---------- Import CSV ---------- */
    r.post('/api/compteurs/:id/import', { palier: 'premium', limite: Math.ceil(env.get('IMPORT_MAX_MO') * 1.1e6) + 1e4 }, async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.params.id);
      const nomFichier = texte(ctx.corps.nom_fichier || 'fichier.csv', 200, 'Le nom du fichier');
      const contenu = String(ctx.corps.contenu || '');
      if (!contenu.trim()) throw erreur(400, 'Le fichier est vide.');
      if (Buffer.byteLength(contenu) > env.get('IMPORT_MAX_MO') * 1e6) throw erreur(400, `Fichier trop gros : ${env.get('IMPORT_MAX_MO')} Mo maximum.`);
      const lu = analyserCsv(contenu, { format: ctx.corps.format, unite: c.unite, erreur });
      if (ctx.corps.apercu) return { apercu: { format: lu.format, unite_fichier: lu.uniteFichier, lignes: lu.lignes.length, ignorees: lu.ignorees, du: lu.du, au: lu.au, exemples: lu.lignes.slice(0, 5) } };
      let resultat;
      await base.transaction(async cx => {
        const imp = (await cx.query(`insert into imports (utilisateur_id, compteur_id, nom_fichier, format, du, au) values ($1, $2, $3, $4, $5, $6) returning *`,
          [uid(ctx), c.id, nomFichier, lu.format, lu.du, lu.au])).rows[0];
        let ajoutees = 0;
        for (let i = 0; i < lu.lignes.length; i += 5000) {
          const lot = lu.lignes.slice(i, i + 5000);
          const res = await cx.query(`insert into releves (utilisateur_id, compteur_id, horodatage, valeur, nature, registre, duree_min, source, import_id)
            select $1, $2, t.h, t.v, $3, 'total', $4, 'import', $5 from unnest($6::timestamptz[], $7::numeric[]) as t(h, v)
            on conflict do nothing`, [uid(ctx), c.id, lu.format === 'index' ? 'index' : 'conso', lu.format === 'index' ? null : lu.dureeMin, imp.id,
            lot.map(l => l.horodatage), lot.map(l => l.valeur)]);
          ajoutees += res.rowCount;
        }
        const ignorees = lu.ignorees + (lu.lignes.length - ajoutees);
        resultat = (await cx.query('update imports set lignes_ajoutees = $2, lignes_ignorees = $3 where id = $1 returning *', [imp.id, ajoutees, ignorees])).rows[0];
      });
      await journal(ctx, 'import_csv', c.id, { fichier: nomFichier, ajoutees: resultat.lignes_ajoutees, ignorees: resultat.lignes_ignorees });
      return { import: resultat };
    });

    r.get('/api/imports', { palier: 'premium' }, async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.query.compteur);
      return { imports: await base.lignes('select id, nom_fichier, format, lignes_ajoutees, lignes_ignorees, du, au, cree_le from imports where compteur_id = $1 and utilisateur_id = $2 order by cree_le desc limit 50', [c.id, uid(ctx)]) };
    });

    r.delete('/api/imports/:id', { palier: 'premium' }, async (req, ctx) => {
      const x = await base.une('delete from imports where id = $1 and utilisateur_id = $2 returning id, compteur_id, nom_fichier', [uuid(ctx.params.id, 'Import'), uid(ctx)]);
      if (!x) throw erreur(404, 'Import introuvable.');
      await journal(ctx, 'import_annule', x.compteur_id, { fichier: x.nom_fichier });
      return { ok: true };
    });

    /* ---------- Consommation ---------- */
    async function bornesHistorique(ctx) {
      const mois = await offre.limiteDe(ctx, 'historique_mois');
      return Number.isFinite(mois) ? ajouterMois(moisDe(jourParis(Date.now())), -(mois - 1)) + '-01' : null;
    }

    r.get('/api/conso', async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.query.compteur);
      const pas = ctx.query.pas === 'mois' ? 'mois' : 'jour';
      const aujourdhui = jourParis(Date.now());
      let au = /^\d{4}-\d{2}-\d{2}$/.test(ctx.query.au || '') ? ctx.query.au : aujourdhui;
      if (au > aujourdhui) au = aujourdhui;
      let du = /^\d{4}-\d{2}-\d{2}$/.test(ctx.query.du || '') ? ctx.query.du : (pas === 'jour' ? ajouterJours(au, -30) : ajouterMois(moisDe(au), -11) + '-01');
      const plancher = await bornesHistorique(ctx);
      const limite = !!(plancher && du < plancher);
      if (limite) du = plancher;
      if (du > au) throw erreur(400, 'Période invalide.');
      const jours = await consoJours(base, c.id, du, au);
      const points = pas === 'jour' ? remplirJours(jours, du, au) : parMois(jours, du, au);
      const total = points.reduce((s, p) => s + (p.valeur || 0), 0);
      return { compteur: { id: c.id, nom: c.nom, type: c.type, unite: c.unite }, pas, du, au, points, total: arrondi(total, 3), historique_limite: limite };
    });

    r.get('/api/tableau-de-bord', async (req, ctx) => {
      const compteurs = await base.lignes(`select c.id, c.nom, c.type, c.unite, l.nom as logement_nom,
          (select max(horodatage) from releves r where r.compteur_id = c.id) as dernier_le
        from compteurs c join logements l on l.id = c.logement_id where c.utilisateur_id = $1 and c.archive_le is null order by l.cree_le, c.cree_le`, [uid(ctx)]);
      const aujourdhui = jourParis(Date.now());
      const mois = moisDe(aujourdhui), precedent = ajouterMois(mois, -1);
      for (const c of compteurs) {
        const jours = await consoJours(base, c.id, precedent + '-01', aujourdhui);
        let ceMois = 0, moisPrec = 0, joursCeMois = 0, joursPrec = 0, auMemeJour = 0;
        const jourDuMois = Number(aujourdhui.slice(8, 10));
        for (const [j, v] of jours) {
          if (moisDe(j) === mois) { ceMois += v.total; joursCeMois++; } else { moisPrec += v.total; joursPrec++; if (Number(j.slice(8, 10)) <= jourDuMois) auMemeJour += v.total; }
        }
        c.mois = arrondi(ceMois, 3); c.mois_precedent = arrondi(moisPrec, 3);
        c.tendance = joursCeMois >= 3 && auMemeJour > 0 ? arrondi((ceMois - auMemeJour) / auMemeJour, 3) : null;
        c.jours_mesures = joursCeMois;
      }
      const logements = (await base.une('select count(*)::int as n from logements where utilisateur_id = $1 and archive_le is null', [uid(ctx)])).n;
      const alertes = await base.lignes(`select a.id, a.type, a.message, a.jour, c.nom as compteur_nom from alertes a join compteurs c on c.id = a.compteur_id
        where a.utilisateur_id = $1 and a.lue_le is null order by a.cree_le desc limit 5`, [uid(ctx)]);
      return { logements, compteurs, alertes, mois };
    });

    /* ---------- Comparaison avec l'an dernier, corrigée de la météo ---------- */
    r.get('/api/comparaison', { palier: 'premium' }, async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.query.compteur);
      const aujourdhui = jourParis(Date.now());
      const dernierMois = moisDe(aujourdhui);
      const premierMois = ajouterMois(dernierMois, -11);
      const jours = await consoJours(base, c.id, ajouterMois(premierMois, -12) + '-01', aujourdhui);
      const meteo = c.code_postal ? await base.lignes(`select to_char(jour, 'YYYY-MM') as mois, sum(dju)::float as dju, count(*)::int as jours from meteo
        where code_postal = $1 and jour >= $2::date group by 1`, [c.code_postal, ajouterMois(premierMois, -12) + '-01']) : [];
      const dju = Object.fromEntries(meteo.map(m => [m.mois, m]));
      const parM = {};
      for (const [j, v] of jours) { const m = moisDe(j); (parM[m] = parM[m] || { total: 0, jours: 0 }); parM[m].total += v.total; parM[m].jours++; }
      const chauffe = (c.type === 'electricite' && ['electrique', 'pac'].includes(c.chauffage)) || (c.type === 'gaz' && c.chauffage === 'gaz');
      // conso de base par jour (hors chauffage) : le plus bas des mois d'été de l'an dernier, sinon le plus bas mois connu
      const ete = [], tous = [];
      for (let i = 0; i < 12; i++) {
        const m = ajouterMois(premierMois, i - 12), x = parM[m];
        if (x && x.jours >= 20) { const parJour = x.total / x.jours; tous.push(parJour); if (['06', '07', '08'].includes(m.slice(5))) ete.push(parJour); }
      }
      const baseJour = ete.length ? Math.min(...ete) : tous.length ? Math.min(...tous) : 0;
      const lignes = [];
      let totalN = 0, totalN1 = 0, totalCorrige = 0, comparables = 0;
      for (let i = 0; i < 12; i++) {
        const m = ajouterMois(premierMois, i), m1 = ajouterMois(m, -12);
        const n = parM[m] || null, n1 = parM[m1] || null;
        const dN = dju[m] && dju[m].jours >= Math.min(25, joursDansMois(m) - 1) ? dju[m].dju : null;
        const dN1 = dju[m1] && dju[m1].jours >= 25 ? dju[m1].dju : null;
        let corrige = null;
        if (n1 && n1.jours >= 20) {
          const nb = joursDansMois(m1);
          const n1Mois = n1.total * nb / n1.jours;
          const partBase = Math.min(n1Mois, baseJour * nb);
          corrige = chauffe && dN !== null && dN1 !== null && dN1 > 5 ? partBase + (n1Mois - partBase) * (dN / dN1) : n1Mois;
          if (m === dernierMois && n) corrige = corrige * n.jours / nb;   // mois en cours : même nombre de jours
        }
        const ligne = { mois: m, n: n ? arrondi(n.total, 3) : null, n1: n1 ? arrondi(n1.total, 3) : null, n1_corrige: corrige === null ? null : arrondi(corrige, 3),
          dju_n: dN === null ? null : arrondi(dN, 1), dju_n1: dN1 === null ? null : arrondi(dN1, 1) };
        if (ligne.n !== null && ligne.n1_corrige !== null) { totalN += ligne.n; totalN1 += ligne.n1 || 0; totalCorrige += ligne.n1_corrige; comparables++; }
        lignes.push(ligne);
      }
      return { compteur: { id: c.id, nom: c.nom, type: c.type, unite: c.unite }, correction: chauffe, meteo: !!(c.code_postal && meteo.length), code_postal: c.code_postal,
        lignes, total: { n: arrondi(totalN, 3), n1: arrondi(totalN1, 3), n1_corrige: arrondi(totalCorrige, 3), mois: comparables,
          ecart: comparables && totalCorrige > 0 ? arrondi((totalN - totalCorrige) / totalCorrige, 3) : null } };
    });

    /* ---------- Simulateur de tarifs ---------- */
    async function tarifsActifs() {
      return base.lignes(`select distinct on (option) id, fournisseur, option, plages, prix, valide_du from tarifs
        where actif and valide_du <= current_date order by option, valide_du desc`);
    }
    async function profil(c) {
      if (c.type !== 'electricite') throw erreur(400, 'Le simulateur concerne les compteurs d’électricité.');
      const aujourdhui = jourParis(Date.now());
      const du = ajouterJours(aujourdhui, -365);
      const jours = await consoJours(base, c.id, du, ajouterJours(aujourdhui, -1));
      const n = jours.size;
      if (n < 14) throw erreur(400, 'Il faut au moins 14 jours de consommation (deux relevés espacés de 2 semaines, ou un fichier importé) pour simuler.');
      let total = 0, hp = 0, hc = 0, hiver = 0, joursHiver = 0;
      for (const [j, v] of jours) {
        total += v.total; hp += v.hp; hc += v.hc;
        if (['11', '12', '01', '02', '03'].includes(j.slice(5, 7))) { hiver += v.total; joursHiver++; }
      }
      const annuel = total * 365 / n;
      const plages = lirePlages(c.plages_hc || '22:00-06:00');
      let part = null, methode;
      // 1. courbe de charge importée : la vraie répartition heure par heure
      const courbe = await base.lignes(`select horodatage, valeur::float as v, duree_min from releves where compteur_id = $1 and nature = 'conso' and duree_min <= 60
        and horodatage > now() - interval '365 days'`, [c.id]);
      if (courbe.length >= 7 * 24) {
        let dansHc = 0, tout = 0;
        for (const x of courbe) { const milieu = new Date(x.horodatage).getTime() - x.duree_min * 30e3; tout += x.v; if (dansPlages(heureParis(milieu), plages)) dansHc += x.v; }
        if (tout > 0) { part = dansHc / tout; methode = 'courbe'; }
      }
      // 2. index heures pleines / heures creuses
      if (part === null && hp + hc > 0 && (hp + hc) >= total * 0.5) { part = hc / (hp + hc); methode = 'cadrans'; }
      // 3. estimation : part habituelle des heures creuses, plus avec une voiture électrique
      if (part === null) { part = Math.min(0.6, 0.32 + (c.vehicule_electrique ? 0.12 : 0)); methode = 'estimation'; }
      const chauffe = ['electrique', 'pac'].includes(c.chauffage);
      const moyJour = total / n;
      const hiverJour = joursHiver >= 14 ? hiver / joursHiver : moyJour * (chauffe ? 1.5 : 1.1);
      return { annuel, part, methode, jours: n, hiverJour, hiverEstime: joursHiver < 14 };
    }
    const abonnementAn = (t, kva) => { const a = t.prix && t.prix.abonnement_mois && t.prix.abonnement_mois[String(kva)]; return a == null ? null : Number(a) * 12; };
    const kwh = (t, cle) => Number(((t.prix || {}).kwh || {})[cle]);

    r.get('/api/simulation', async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.query.compteur);
      const p = await profil(c);
      const tarifs = await tarifsActifs();
      const options = [];
      for (const t of tarifs.filter(x => x.option !== 'tempo')) {
        const abo = abonnementAn(t, c.puissance_kva);
        let energie;
        if (t.option === 'base') energie = p.annuel * kwh(t, 'base');
        else energie = p.annuel * (p.part * kwh(t, 'hc') + (1 - p.part) * kwh(t, 'hp'));
        if (abo === null || !Number.isFinite(energie)) { options.push({ option: t.option, libelle: LIBELLES_OPTION[t.option], disponible: false }); continue; }
        options.push({ option: t.option, libelle: LIBELLES_OPTION[t.option], fournisseur: t.fournisseur, valide_du: t.valide_du, disponible: true,
          abonnement: arrondi(abo), energie: arrondi(energie), cout: arrondi(abo + energie) });
      }
      const dispo = options.filter(o => o.disponible).sort((a, b) => a.cout - b.cout);
      const actuelle = options.find(o => o.option === c.option_tarifaire && o.disponible) || null;
      const meilleure = dispo[0] || null;
      return { compteur: { id: c.id, nom: c.nom, option_tarifaire: c.option_tarifaire, puissance_kva: c.puissance_kva, plages_hc: c.plages_hc },
        annuel_kwh: arrondi(p.annuel, 0), part_hc: arrondi(p.part, 3), methode: p.methode, jours_mesures: p.jours, options,
        meilleure: meilleure && meilleure.option, economie: actuelle && meilleure ? arrondi(actuelle.cout - meilleure.cout) : null,
        mention: await reglage('message_tarifs', 'Prix indicatifs TTC, à vérifier auprès de votre fournisseur.') };
    });

    r.get('/api/simulation/tempo', { palier: 'premium' }, async (req, ctx) => {
      const c = await monCompteur(ctx, ctx.query.compteur);
      const p = await profil(c);
      const t = (await tarifsActifs()).find(x => x.option === 'tempo');
      if (!t) throw erreur(404, 'Aucun tarif Tempo n’est renseigné.');
      const abo = abonnementAn(t, c.puissance_kva);
      if (abo === null) return { disponible: false, message: `Tempo n’est pas proposé en ${c.puissance_kva} kVA.` };
      const jours = Object.assign({ bleu: 300, blanc: 43, rouge: 22 }, (t.prix || {}).jours || {});
      // jours rouges et blancs : en hiver (novembre à mars), à la consommation d'un jour d'hiver moyen
      const rouge = Math.min(p.annuel, jours.rouge * p.hiverJour), blanc = Math.min(p.annuel - rouge, jours.blanc * p.hiverJour), bleu = Math.max(0, p.annuel - rouge - blanc);
      const cout = (q, couleur) => q * (p.part * kwh(t, couleur + '_hc') + (1 - p.part) * kwh(t, couleur + '_hp'));
      const energie = cout(bleu, 'bleu') + cout(blanc, 'blanc') + cout(rouge, 'rouge');
      if (!Number.isFinite(energie)) throw erreur(500, 'Tarif Tempo incomplet : vérifie les prix dans l’Atelier.');
      return { disponible: true, option: 'tempo', libelle: 'Tempo', fournisseur: t.fournisseur, valide_du: t.valide_du, abonnement: arrondi(abo), energie: arrondi(energie),
        cout: arrondi(abo + energie), repartition: { bleu: arrondi(bleu, 0), blanc: arrondi(blanc, 0), rouge: arrondi(rouge, 0) }, jours, hiver_estime: p.hiverEstime };
    });

    r.get('/api/tarifs', async () => ({ tarifs: (await tarifsActifs()).map(t => ({ option: t.option, libelle: LIBELLES_OPTION[t.option], fournisseur: t.fournisseur, valide_du: t.valide_du, plages: t.plages, prix: t.prix })) }));

    /* ---------- Alertes ---------- */
    r.get('/api/alertes', async (req, ctx) => ({
      alertes: await base.lignes(`select a.id, a.type, a.jour, a.message, a.valeur, a.seuil, a.lue_le, a.cree_le, c.nom as compteur_nom, c.unite, a.compteur_id
        from alertes a join compteurs c on c.id = a.compteur_id where a.utilisateur_id = $1 order by a.lue_le is not null, a.cree_le desc limit 100`, [uid(ctx)])
    }));
    r.patch('/api/alertes/:id', async (req, ctx) => {
      const lue = ctx.corps.lue !== false;
      const alerte = await base.une(`update alertes set lue_le = ${lue ? 'coalesce(lue_le, now())' : 'null'} where id = $1 and utilisateur_id = $2 returning id, lue_le`, [uuid(ctx.params.id, 'Alerte'), uid(ctx)]);
      if (!alerte) throw erreur(404, 'Alerte introuvable.');
      return { alerte };
    });
    r.post('/api/alertes/lues', async (req, ctx) => {
      const res = await base.requete('update alertes set lue_le = now() where utilisateur_id = $1 and lue_le is null', [uid(ctx)]);
      return { lues: res.rowCount };
    });
  },

  /** Tâche quotidienne (météo puis alertes) : à TACHE_HEURE, heure de Paris, et une fois peu après le démarrage. */
  async demarrage({ base, env }) {
    const lancer = async () => {
      try { if (env.get('METEO_ACTIVE')) await tacheMeteo(base, env); } catch (e) { console.error('[relevo] météo : ' + e.message); }
      try { await tacheAlertes(base); } catch (e) { console.error('[relevo] alertes : ' + e.message); }
    };
    const prochaine = () => {
      const h = Math.min(23, Math.max(0, env.get('TACHE_HEURE')));
      const auj = jourParis(Date.now());
      let t = debutJourParis(auj) + h * 3600e3;
      if (t <= Date.now()) t = debutJourParis(ajouterJours(auj, 1)) + h * 3600e3;
      setTimeout(() => { lancer().finally(prochaine); }, t - Date.now()).unref();
    };
    setTimeout(lancer, 60e3).unref();
    prochaine();
  }
};

/* ====================================================================================================== */
/* Calculs (hors routes)                                                                                    */

/** Consommation par jour (Paris) entre du et au inclus : Map jour → { total, hp, hc }.
    Les consommations importées priment ; sinon l'écart entre deux index est réparti au prorata du temps. */
async function consoJours(base, compteurId, du, au) {
  const debut = debutJourParis(du), fin = debutJourParis(ajouterJours(au, 1));
  const jours = new Map();
  const ajouter = (j, reg, v) => {
    const x = jours.get(j) || { total: 0, hp: 0, hc: 0 };
    x.total += v; if (reg === 'hp') x.hp += v; if (reg === 'hc') x.hc += v;
    jours.set(j, x);
  };
  // 1. index : écarts répartis heure par heure (les fuseaux de Paris tombent sur des heures pleines)
  const index = await base.lignes(`(select horodatage, valeur::float as v, registre from releves where compteur_id = $1 and nature = 'index' and horodatage >= $2 and horodatage <= $3)
    union all (select distinct on (registre) horodatage, valeur::float, registre from releves where compteur_id = $1 and nature = 'index' and horodatage < $2 order by registre, horodatage desc)
    union all (select distinct on (registre) horodatage, valeur::float, registre from releves where compteur_id = $1 and nature = 'index' and horodatage > $3 order by registre, horodatage)
    order by 3, 1`, [compteurId, new Date(debut), new Date(fin)]);
  for (let i = 1; i < index.length; i++) {
    const a = index[i - 1], b = index[i];
    if (a.registre !== b.registre) continue;
    const t0 = new Date(a.horodatage).getTime(), t1 = new Date(b.horodatage).getTime(), delta = b.v - a.v;
    if (!(t1 > t0) || delta < 0) continue;
    const debutI = Math.max(t0, debut), finI = Math.min(t1, fin);
    if (finI <= debutI) continue;
    const parMs = delta / (t1 - t0);
    for (let t = debutI; t < finI;) {
      const suivant = Math.min(finI, (Math.floor(t / 3600e3) + 1) * 3600e3);
      ajouter(jourParis(t), a.registre, parMs * (suivant - t));
      t = suivant;
    }
  }
  // 2. consommations importées : elles remplacent les jours calculés depuis les index
  const consos = await base.lignes(`select to_char((horodatage - make_interval(mins => duree_min) / 2) at time zone 'Europe/Paris', 'YYYY-MM-DD') as jour,
      registre, sum(valeur)::float as v from releves where compteur_id = $1 and nature = 'conso' and horodatage > $2 and horodatage - make_interval(mins => duree_min) < $3
      group by 1, 2`, [compteurId, new Date(debut), new Date(fin)]);
  const remplaces = new Set();
  for (const x of consos) {
    if (x.jour < du || x.jour > au) continue;
    if (!remplaces.has(x.jour)) { jours.delete(x.jour); remplaces.add(x.jour); }
    ajouter(x.jour, x.registre, x.v);
  }
  return new Map([...jours.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1));
}

function remplirJours(jours, du, au) {
  const points = [];
  for (let j = du; j <= au; j = ajouterJours(j, 1)) {
    const v = jours.get(j);
    points.push({ periode: j, valeur: v ? arrondi(v.total, 3) : null });
  }
  return points;
}
function parMois(jours, du, au) {
  const m = {};
  for (const [j, v] of jours) { const k = moisDe(j); (m[k] = m[k] || { v: 0, n: 0 }); m[k].v += v.total; m[k].n++; }
  const points = [];
  for (let k = moisDe(du); k <= moisDe(au); k = ajouterMois(k, 1)) points.push({ periode: k, valeur: m[k] ? arrondi(m[k].v, 3) : null, jours_mesures: m[k] ? m[k].n : 0 });
  return points;
}

/* ---------- Lecture d'un fichier CSV de consommation ---------- */
const DATE_RES = [
  [/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/, m => m[7] ? Date.parse(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6] || '00'}${m[7].length === 5 ? m[7].slice(0, 3) + ':' + m[7].slice(3) : m[7]}`) : parisVersMs(+m[1], +m[2], +m[3], +m[4], +m[5], +(m[6] || 0)), true],
  [/^(\d{4})-(\d{2})-(\d{2})$/, m => parisVersMs(+m[1], +m[2], +m[3], 0, 0), false],
  [/^(\d{2})\/(\d{2})\/(\d{4})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/, m => parisVersMs(+m[3], +m[2], +m[1], +m[4], +m[5], +(m[6] || 0)), true],
  [/^(\d{2})\/(\d{2})\/(\d{4})$/, m => parisVersMs(+m[3], +m[2], +m[1], 0, 0), false]
];
function lireDate(txt) {
  const s = String(txt || '').trim().replace(/^"|"$/g, '');
  for (const [re, f, heure] of DATE_RES) { const m = s.match(re); if (m) { const ms = f(m); return Number.isFinite(ms) ? { ms, heure } : null; } }
  return null;
}

/** Reconnaît : consommation journalière, courbe de charge (puissance en W ou énergie par pas), liste d'index.
    Colonnes : la première qui contient une date, puis la première colonne numérique. Unité lue dans l'en-tête. */
function analyserCsv(contenu, { format, unite, erreur }) {
  const lignes = contenu.replace(/^﻿/, '').split(/\r?\n/).filter(l => l.trim());
  if (lignes.length > 200000) throw erreur(400, 'Fichier trop long : 200 000 lignes maximum.');
  const sep = [';', '\t', ','].map(s => [s, lignes.slice(0, 50).filter(l => l.includes(s)).length]).sort((a, b) => b[1] - a[1])[0][0];
  const cellules = lignes.map(l => l.split(sep).map(x => x.trim().replace(/^"|"$/g, '')));
  // disposition (colonne date, colonne valeur) la plus fréquente sur les 300 premières lignes : écarte les lignes d'en-tête
  const motifDe = c => {
    const d = c.findIndex(x => lireDate(x));
    if (d < 0) return null;
    const v = c.findIndex((x, k) => k !== d && x !== '' && !lireDate(x) && Number.isFinite(nombre(x)));
    return v < 0 ? null : d + ':' + v;
  };
  const freq = {};
  cellules.slice(0, 300).forEach(c => { const m = motifDe(c); if (m) freq[m] = (freq[m] || 0) + 1; });
  const motif = Object.entries(freq).sort((a, b) => b[1] - a[1])[0];
  if (!motif) throw erreur(400, 'Fichier non reconnu : il faut une colonne de dates et une colonne de valeurs (séparées par ; ou ,).');
  const [colDate, colVal] = motif[0].split(':').map(Number);
  const debut = cellules.findIndex(c => motifDe(c) === motif[0]);
  const entete = cellules.slice(0, debut).map(c => c.join(' ')).join(' ').toLowerCase();
  const enteteVal = (cellules[debut - 1] || [])[colVal] ? String(cellules[debut - 1][colVal]).toLowerCase() : '';
  const zone = enteteVal + ' ' + entete;
  let uniteFichier = /\bkwh\b/.test(zone) ? 'kWh' : /\bwh\b/.test(zone) ? 'Wh' : /\bkw\b/.test(zone) ? 'kW' : /\bw\b|watt|puissance/.test(zone) ? 'W'
    : /\bm3\b|m³/.test(zone) ? 'm3' : /\blitres?\b|\(l\)|\bl\b/.test(zone) ? 'L' : unite;
  const brut = [];
  let ignorees = debut;
  for (let i = debut; i < cellules.length; i++) {
    const d = lireDate(cellules[i][colDate]), v = nombre(cellules[i][colVal]);
    if (!d || !Number.isFinite(v) || v === null || v < 0) { ignorees++; continue; }
    brut.push({ ms: d.ms, heure: d.heure, v });
  }
  if (!brut.length) throw erreur(400, 'Aucune ligne lisible dans le fichier.');
  brut.sort((a, b) => a.ms - b.ms);
  // pas de temps le plus fréquent
  const ecarts = {};
  for (let i = 1; i < Math.min(brut.length, 500); i++) { const e = Math.round((brut[i].ms - brut[i - 1].ms) / 60e3); if (e > 0) ecarts[e] = (ecarts[e] || 0) + 1; }
  const pas = Number(Object.entries(ecarts).sort((a, b) => b[1] - a[1])[0] ? Object.entries(ecarts).sort((a, b) => b[1] - a[1])[0][0] : 1440);
  let fmt = format === 'index' || /\bindex\b/.test(enteteVal) ? 'index' : (pas <= 60 && brut[0].heure ? 'courbe' : 'journalier');
  if (fmt !== 'index' && pas > 60 && pas < 1380) fmt = 'courbe';
  const dureeMin = fmt === 'journalier' ? 1440 : fmt === 'courbe' ? Math.min(pas, 1440) : null;
  const vers = v => {
    if (unite === 'kWh') {
      if (uniteFichier === 'Wh') return v / 1000;
      if (uniteFichier === 'W') return fmt === 'courbe' ? v * dureeMin / 60 / 1000 : v / 1000;
      if (uniteFichier === 'kW') return fmt === 'courbe' ? v * dureeMin / 60 : v;
      return v;
    }
    if (uniteFichier === 'L') return v / 1000;
    if (['Wh', 'W', 'kW', 'kWh'].includes(uniteFichier)) throw erreur(400, 'Ce fichier est en énergie (Wh ou kWh) alors que le compteur se relève en m3.');
    return v;
  };
  const sortie = [];
  const vus = new Set();
  for (const x of brut) {
    // journalier : la date est le jour consommé → fin de période = minuit suivant ; courbe : l'horodatage est la fin du pas
    let ms = x.ms;
    if (fmt === 'journalier') { ms = debutJourParis(ajouterJours(jourParis(x.ms), 1)); }
    if (vus.has(ms)) { ignorees++; continue; }
    vus.add(ms);
    sortie.push({ horodatage: new Date(ms).toISOString(), valeur: arrondi(vers(x.v), 3) });
  }
  return { format: fmt, uniteFichier, dureeMin, lignes: sortie, ignorees, du: sortie[0].horodatage, au: sortie[sortie.length - 1].horodatage };
}

/* ---------- Tâche : températures du jour (Open-Meteo) ---------- */
async function tacheMeteo(base, env) {
  // coordonnées manquantes (code postal saisi pendant une panne du service)
  const sansGeo = await base.lignes('select id, code_postal from logements where code_postal is not null and latitude is null and archive_le is null limit 50');
  for (const l of sansGeo) {
    try {
      const u = new URL(env.get('GEOCODAGE_URL'));
      u.searchParams.set('codePostal', l.code_postal); u.searchParams.set('fields', 'centre'); u.searchParams.set('format', 'json');
      const res = await fetch(u, { signal: AbortSignal.timeout(5000) });
      const liste = res.ok ? await res.json() : [];
      const c = Array.isArray(liste) && liste.find(x => x.centre && Array.isArray(x.centre.coordinates));
      if (c) await base.requete('update logements set latitude = $2, longitude = $3 where id = $1', [l.id, arrondi(c.centre.coordinates[1], 5), arrondi(c.centre.coordinates[0], 5)]);
    } catch (e) { /* nouvel essai demain */ }
  }
  const zones = await base.lignes(`select distinct on (l.code_postal) l.code_postal, l.latitude::float as lat, l.longitude::float as lon,
      (select to_char(max(jour), 'YYYY-MM-DD') from meteo m where m.code_postal = l.code_postal) as dernier
    from logements l where l.code_postal is not null and l.latitude is not null and l.archive_le is null order by l.code_postal`);
  const hier = ajouterJours(jourParis(Date.now()), -1);
  for (const z of zones) {
    const du = z.dernier ? ajouterJours(z.dernier, 1) : ajouterJours(hier, -760);
    if (du > hier) continue;
    const bascule = ajouterJours(hier, -7);   // l'historique a quelques jours de retard : la fin vient des prévisions
    const morceaux = [];
    if (du <= bascule) morceaux.push([env.get('METEO_URL'), du, bascule]);
    morceaux.push([env.get('METEO_PREVISION_URL'), du > bascule ? du : ajouterJours(bascule, 1), hier]);
    for (const [adresse, debut, fin] of morceaux) {
      const u = new URL(adresse);
      Object.entries({ latitude: z.lat, longitude: z.lon, daily: 'temperature_2m_mean', timezone: FUSEAU, start_date: debut, end_date: fin }).forEach(([k, v]) => u.searchParams.set(k, v));
      const res = await fetch(u, { signal: AbortSignal.timeout(15000) });
      if (!res.ok) throw new Error(`Open-Meteo a répondu ${res.status} pour ${z.code_postal}`);
      const d = (await res.json()).daily || {};
      const jours = [], temp = [];
      (d.time || []).forEach((j, i) => { const t = d.temperature_2m_mean[i]; if (t !== null && t !== undefined && Number.isFinite(Number(t))) { jours.push(j); temp.push(arrondi(Number(t), 1)); } });
      if (jours.length) await base.requete(`insert into meteo (code_postal, jour, temperature_moy) select $1, j, t from unnest($2::date[], $3::numeric[]) as x(j, t)
        on conflict (code_postal, jour) do update set temperature_moy = excluded.temperature_moy`, [z.code_postal, jours, temp]);
    }
  }
}

/* ---------- Tâche : alertes ---------- */
async function tacheAlertes(base) {
  const lire = async (cle, defaut) => { const x = await base.une('select valeur from reglages where cle = $1', [cle]); return Number(x && x.valeur) || defaut; };
  const seuilPct = await lire('seuil_surconso_pct', 30), seuilFuite = await lire('seuil_fuite_litres', 20), rappel = await lire('rappel_releve_jours', 30);
  const aujourdhui = jourParis(Date.now()), hier = ajouterJours(aujourdhui, -1);
  const compteurs = await base.lignes(`select c.id, c.nom, c.type, c.unite, c.utilisateur_id, u.role,
      (select max(horodatage) from releves r where r.compteur_id = c.id) as dernier_le
    from compteurs c join utilisateurs u on u.id = c.utilisateur_id where c.archive_le is null and u.actif`);
  const premium = new Map();
  const estPremium = async c => {
    if (!premium.has(c.utilisateur_id)) {
      let ok = false;
      try { ok = !!OFFRE && await OFFRE.exiger({ utilisateur: { id: c.utilisateur_id, role: c.role } }, 'premium'); } catch (e) { ok = false; }
      premium.set(c.utilisateur_id, ok);
    }
    return premium.get(c.utilisateur_id);
  };
  const creer = (c, type, message, valeur, seuil, delaiJours) => base.requete(`insert into alertes (utilisateur_id, compteur_id, type, jour, message, valeur, seuil)
    select $1, $2, $3, $4::date, $5, $6, $7 where not exists (select 1 from alertes where compteur_id = $2 and type = $3 and jour > $4::date - $8::int)
    on conflict do nothing`, [c.utilisateur_id, c.id, type, aujourdhui, message.slice(0, 300), valeur, seuil, delaiJours]);
  for (const c of compteurs) {
    // relevé oublié (toutes les offres)
    const ref = c.dernier_le ? new Date(c.dernier_le).getTime() : null;
    if (ref && Date.now() - ref > rappel * JOUR_MS) {
      const n = Math.floor((Date.now() - ref) / JOUR_MS);
      await creer(c, 'releve_oublie', `${c.nom} : pas de relevé depuis ${n} jours. Pensez à noter l’index du compteur.`, n, rappel, rappel);
    }
    if (!(await estPremium(c))) continue;
    // surconsommation : 7 derniers jours comparés aux 4 semaines d'avant
    const jours = await consoJours(base, c.id, ajouterJours(hier, -34), hier);
    let sem = 0, nSem = 0, avant = 0, nAvant = 0;
    for (const [j, v] of jours) { if (j > ajouterJours(hier, -7)) { sem += v.total; nSem++; } else { avant += v.total; nAvant++; } }
    if (nSem >= 6 && nAvant >= 21 && c.type !== 'solaire') {
      const attendu = avant / nAvant * 7, mesure = sem / nSem * 7;
      if (attendu > 0 && mesure > attendu * (1 + seuilPct / 100)) {
        const pct = Math.round((mesure / attendu - 1) * 100);
        await creer(c, 'surconsommation', `${c.nom} : +${pct} % cette semaine par rapport aux 4 semaines précédentes (${arrondi(mesure, 1).toLocaleString('fr-FR')} ${c.unite === 'm3' ? 'm³' : c.unite} au lieu de ${arrondi(attendu, 1).toLocaleString('fr-FR')}).`, arrondi(mesure, 3), arrondi(attendu * (1 + seuilPct / 100), 3), 7);
      }
    }
    // fuite d'eau suspectée : consommation entre 1 h et 5 h la nuit dernière
    if (c.type === 'eau') {
      const debutNuit = debutJourParis(aujourdhui) + 1 * 3600e3, finNuit = debutJourParis(aujourdhui) + 5 * 3600e3;
      let litres = null;
      const pasFin = await base.une(`select sum(valeur)::float as v, sum(duree_min)::int as m from releves where compteur_id = $1 and nature = 'conso' and duree_min <= 60
        and horodatage > $2 and horodatage <= $3`, [c.id, new Date(debutNuit), new Date(finNuit)]);
      if (pasFin && pasFin.m >= 180) litres = pasFin.v * 1000;
      else {
        // deux index saisis la même nuit (par exemple au coucher et au lever), espacés d'au moins 3 heures
        const idx = await base.lignes(`select horodatage, valeur::float as v from releves where compteur_id = $1 and nature = 'index' and registre = 'total'
          and horodatage between $2 and $3 order by horodatage`, [c.id, new Date(debutJourParis(aujourdhui) - 2 * 3600e3), new Date(debutJourParis(aujourdhui) + 7 * 3600e3)]);
        if (idx.length >= 2) {
          const a = idx[0], b = idx[idx.length - 1], h = (new Date(b.horodatage) - new Date(a.horodatage)) / 3600e3;
          if (h >= 3) litres = (b.v - a.v) * 1000 * 4 / h;
        }
      }
      if (litres !== null && litres > seuilFuite) {
        await creer(c, 'fuite_nuit', `${c.nom} : environ ${Math.round(litres)} litres consommés entre 1 h et 5 h cette nuit. Vérifiez qu’aucun robinet ni chasse d’eau ne fuit.`, arrondi(litres / 1000, 3), arrondi(seuilFuite / 1000, 3), 1);
      }
    }
  }
}

// pour les tests
module.exports._interne = { analyserCsv, consoJours, tacheAlertes, tacheMeteo, jourParis, parisVersMs, lirePlages, dansPlages };
