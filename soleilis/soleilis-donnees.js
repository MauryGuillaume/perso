/* soleilis-donnees.js — Soleilis : lieux et réglages (localStorage, clé « soleilis »), position du téléphone (jamais enregistrée),
   recherche de communes (villes.js, chargé à la demande) et lecture de coordonnées saisies ou collées. */
(function () {
  'use strict';
  const S = window.soleilis = window.soleilis || {};
  const CLE = 'soleilis';
  const DEFAUT = () => ({ version: 1, lieux: [], lieuActif: 'position', reglages: { prenom: '', activite: 'photo', rappel: 'aucun' } });

  /* ---------- Stockage ---------- */
  let etat = null;
  function lire() {
    if (etat) return etat;
    try { etat = Object.assign(DEFAUT(), JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) { etat = DEFAUT(); }
    etat.reglages = Object.assign(DEFAUT().reglages, etat.reglages || {});
    etat.lieux = (Array.isArray(etat.lieux) ? etat.lieux : []).filter(l => l && S.lieuValide(l));
    return etat;
  }
  function ecrire() {
    try { localStorage.setItem(CLE, JSON.stringify(etat)); return true; } catch (e) { return false; }
  }
  S.lieuValide = l => typeof l.nom === 'string' && l.nom.trim().length >= 1 && l.nom.length <= 60 &&
    isFinite(l.latitude) && Math.abs(l.latitude) <= 90 && isFinite(l.longitude) && Math.abs(l.longitude) <= 180;

  S.reglages = () => lire().reglages;
  S.regler = (champ, valeur) => { lire().reglages[champ] = valeur; ecrire(); S.signaler('reglages'); };
  S.lieux = () => lire().lieux;
  S.lieu = id => lire().lieux.find(l => l.id === id) || null;
  S.enregistrerLieu = function (l) {
    const e = lire();
    const propre = { id: l.id || 'l-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), nom: String(l.nom).trim().slice(0, 60),
      latitude: Math.round(Number(l.latitude) * 1e5) / 1e5, longitude: Math.round(Number(l.longitude) * 1e5) / 1e5,
      fuseau: S.fuseauValide(l.fuseau) ? l.fuseau : S.fuseauAppareil() };
    if (!S.lieuValide(propre)) throw new Error('Lieu incomplet.');
    const i = e.lieux.findIndex(x => x.id === propre.id);
    if (i >= 0) e.lieux[i] = propre; else e.lieux.push(propre);
    if (!ecrire()) throw new Error("Impossible d'enregistrer sur ce téléphone (stockage plein ou désactivé).");
    S.signaler('lieux');
    return propre;
  };
  S.supprimerLieu = function (id) {
    const e = lire(), i = e.lieux.findIndex(l => l.id === id);
    if (i < 0) return null;
    const [retire] = e.lieux.splice(i, 1);
    const etaitActif = e.lieuActif === id;
    if (etaitActif) e.lieuActif = 'position';
    ecrire(); S.signaler('lieux');
    return () => { e.lieux.splice(i, 0, retire); if (etaitActif) e.lieuActif = id; ecrire(); S.signaler('lieux'); };
  };
  S.choisirLieu = id => { lire().lieuActif = (id === 'position' || S.lieu(id)) ? id : 'position'; ecrire(); S.signaler('lieux'); };
  S.toutEffacer = () => { try { localStorage.removeItem(CLE); } catch (e) { /* rien */ } etat = null; S.signaler('lieux'); S.signaler('reglages'); };

  /* ---------- Petits évènements internes (rappels, écrans) ---------- */
  const abonnes = {};
  S.ecouter = (quoi, fn) => { (abonnes[quoi] = abonnes[quoi] || []).push(fn); return () => { abonnes[quoi] = abonnes[quoi].filter(f => f !== fn); }; };
  S.signaler = quoi => (abonnes[quoi] || []).slice().forEach(fn => { try { fn(); } catch (e) { console.error(e); } });

  /* ---------- Position du téléphone (en mémoire seulement) ---------- */
  S.position = { etat: 'inconnue', lieu: null, message: '' }; // inconnue | recherche | ok | refusee | indisponible
  let demande = null;
  S.localiser = function (forcer) {
    if (demande && !forcer) return demande;
    if (!('geolocation' in navigator)) { S.position = { etat: 'indisponible', lieu: null, message: "Ce téléphone ne donne pas sa position." }; S.signaler('position'); return Promise.resolve(S.position); }
    S.position = Object.assign({}, S.position, { etat: S.position.lieu ? 'ok' : 'recherche' });
    S.signaler('position');
    demande = new Promise(resolve => {
      navigator.geolocation.getCurrentPosition(p => {
        S.position = { etat: 'ok', message: '', lieu: { id: 'position', nom: 'Ma position', latitude: p.coords.latitude, longitude: p.coords.longitude, fuseau: S.fuseauAppareil(), precision: p.coords.accuracy } };
        S.signaler('position'); resolve(S.position);
      }, err => {
        const refus = err && err.code === 1;
        S.position = { etat: refus ? 'refusee' : 'indisponible', lieu: S.position.lieu, message: refus
          ? "Vous n'avez pas autorisé la position. Vous pouvez choisir un lieu à la place, ou l'autoriser dans les réglages du navigateur."
          : "Position introuvable pour le moment. Réessayez dehors, ou choisissez un lieu." };
        if (S.position.lieu) S.position.etat = 'ok';
        demande = null; S.signaler('position'); resolve(S.position);
      }, { enableHighAccuracy: false, timeout: 15000, maximumAge: 10 * 60000 });
    });
    return demande;
  };
  /** Lieu actif : un favori, ou la position du téléphone (null si pas encore connue). */
  S.lieuActif = function () {
    const e = lire();
    if (e.lieuActif !== 'position') { const l = S.lieu(e.lieuActif); if (l) return l; }
    return S.position.lieu;
  };
  S.lieuActifId = () => lire().lieuActif;

  /* ---------- Grandes villes du monde (avec fuseau) ---------- */
  const MONDE = `Londres|Royaume-Uni|51.507|-0.128|Europe/London
Bruxelles|Belgique|50.847|4.357|Europe/Brussels
Genève|Suisse|46.204|6.143|Europe/Zurich
Lausanne|Suisse|46.520|6.633|Europe/Zurich
Zurich|Suisse|47.377|8.541|Europe/Zurich
Luxembourg|Luxembourg|49.612|6.130|Europe/Luxembourg
Monaco|Monaco|43.738|7.425|Europe/Monaco
Andorre-la-Vieille|Andorre|42.507|1.522|Europe/Andorra
Amsterdam|Pays-Bas|52.370|4.895|Europe/Amsterdam
Berlin|Allemagne|52.520|13.405|Europe/Berlin
Munich|Allemagne|48.137|11.575|Europe/Berlin
Vienne|Autriche|48.208|16.373|Europe/Vienna
Prague|Tchéquie|50.075|14.438|Europe/Prague
Varsovie|Pologne|52.230|21.012|Europe/Warsaw
Budapest|Hongrie|47.498|19.040|Europe/Budapest
Copenhague|Danemark|55.676|12.568|Europe/Copenhagen
Stockholm|Suède|59.329|18.069|Europe/Stockholm
Oslo|Norvège|59.914|10.752|Europe/Oslo
Tromsø|Norvège|69.649|18.956|Europe/Oslo
Helsinki|Finlande|60.170|24.938|Europe/Helsinki
Reykjavik|Islande|64.147|-21.942|Atlantic/Reykjavik
Dublin|Irlande|53.350|-6.260|Europe/Dublin
Édimbourg|Royaume-Uni|55.953|-3.188|Europe/London
Madrid|Espagne|40.417|-3.704|Europe/Madrid
Barcelone|Espagne|41.385|2.173|Europe/Madrid
Séville|Espagne|37.389|-5.984|Europe/Madrid
Lisbonne|Portugal|38.722|-9.139|Europe/Lisbon
Porto|Portugal|41.150|-8.611|Europe/Lisbon
Rome|Italie|41.903|12.496|Europe/Rome
Milan|Italie|45.464|9.190|Europe/Rome
Venise|Italie|45.441|12.316|Europe/Rome
Florence|Italie|43.770|11.256|Europe/Rome
Naples|Italie|40.852|14.268|Europe/Rome
Athènes|Grèce|37.984|23.728|Europe/Athens
Santorin|Grèce|36.393|25.461|Europe/Athens
Istanbul|Turquie|41.008|28.978|Europe/Istanbul
Moscou|Russie|55.756|37.617|Europe/Moscow
Kyiv|Ukraine|50.450|30.523|Europe/Kyiv
Bucarest|Roumanie|44.427|26.103|Europe/Bucharest
Zagreb|Croatie|45.815|15.982|Europe/Zagreb
Dubrovnik|Croatie|42.650|18.094|Europe/Zagreb
La Valette|Malte|35.899|14.514|Europe/Malta
Marrakech|Maroc|31.629|-7.981|Africa/Casablanca
Casablanca|Maroc|33.573|-7.590|Africa/Casablanca
Alger|Algérie|36.754|3.059|Africa/Algiers
Tunis|Tunisie|36.806|10.181|Africa/Tunis
Le Caire|Égypte|30.044|31.236|Africa/Cairo
Dakar|Sénégal|14.716|-17.467|Africa/Dakar
Abidjan|Côte d'Ivoire|5.360|-4.008|Africa/Abidjan
Nairobi|Kenya|-1.292|36.822|Africa/Nairobi
Le Cap|Afrique du Sud|-33.925|18.424|Africa/Johannesburg
Johannesburg|Afrique du Sud|-26.204|28.047|Africa/Johannesburg
Antananarivo|Madagascar|-18.879|47.508|Indian/Antananarivo
Port-Louis|Maurice|-20.161|57.501|Indian/Mauritius
Dubaï|Émirats arabes unis|25.205|55.271|Asia/Dubai
Jérusalem|Israël|31.769|35.216|Asia/Jerusalem
Beyrouth|Liban|33.894|35.502|Asia/Beirut
Bombay|Inde|19.076|72.878|Asia/Kolkata
New Delhi|Inde|28.614|77.209|Asia/Kolkata
Katmandou|Népal|27.717|85.324|Asia/Kathmandu
Bangkok|Thaïlande|13.756|100.502|Asia/Bangkok
Hanoï|Viêt Nam|21.028|105.854|Asia/Ho_Chi_Minh
Hô-Chi-Minh-Ville|Viêt Nam|10.823|106.630|Asia/Ho_Chi_Minh
Singapour|Singapour|1.352|103.820|Asia/Singapore
Bali (Denpasar)|Indonésie|-8.670|115.212|Asia/Makassar
Hong Kong|Chine|22.320|114.169|Asia/Hong_Kong
Pékin|Chine|39.904|116.407|Asia/Shanghai
Shanghai|Chine|31.230|121.474|Asia/Shanghai
Séoul|Corée du Sud|37.567|126.978|Asia/Seoul
Tokyo|Japon|35.676|139.650|Asia/Tokyo
Kyoto|Japon|35.012|135.768|Asia/Tokyo
Sydney|Australie|-33.869|151.209|Australia/Sydney
Melbourne|Australie|-37.814|144.963|Australia/Melbourne
Perth|Australie|-31.951|115.861|Australia/Perth
Auckland|Nouvelle-Zélande|-36.848|174.763|Pacific/Auckland
Queenstown|Nouvelle-Zélande|-45.031|168.663|Pacific/Auckland
Nouméa|Nouvelle-Calédonie|-22.276|166.458|Pacific/Noumea
Papeete|Polynésie française|-17.535|-149.569|Pacific/Tahiti
Bora-Bora|Polynésie française|-16.500|-151.741|Pacific/Tahiti
Honolulu|États-Unis|21.307|-157.858|Pacific/Honolulu
Anchorage|États-Unis|61.218|-149.900|America/Anchorage
Vancouver|Canada|49.283|-123.121|America/Vancouver
San Francisco|États-Unis|37.775|-122.419|America/Los_Angeles
Los Angeles|États-Unis|34.052|-118.244|America/Los_Angeles
Las Vegas|États-Unis|36.170|-115.140|America/Los_Angeles
Denver|États-Unis|39.739|-104.990|America/Denver
Chicago|États-Unis|41.878|-87.630|America/Chicago
La Nouvelle-Orléans|États-Unis|29.951|-90.072|America/Chicago
Miami|États-Unis|25.762|-80.192|America/New_York
New York|États-Unis|40.713|-74.006|America/New_York
Washington|États-Unis|38.907|-77.037|America/New_York
Boston|États-Unis|42.360|-71.059|America/New_York
Toronto|Canada|43.653|-79.383|America/Toronto
Montréal|Canada|45.502|-73.567|America/Toronto
Québec|Canada|46.813|-71.208|America/Toronto
Mexico|Mexique|19.433|-99.133|America/Mexico_City
Cancún|Mexique|21.161|-86.851|America/Cancun
La Havane|Cuba|23.113|-82.366|America/Havana
Bogota|Colombie|4.711|-74.072|America/Bogota
Lima|Pérou|-12.046|-77.043|America/Lima
Cuzco|Pérou|-13.532|-71.967|America/Lima
Santiago|Chili|-33.449|-70.669|America/Santiago
Buenos Aires|Argentine|-34.604|-58.382|America/Argentina/Buenos_Aires
Ushuaïa|Argentine|-54.801|-68.303|America/Argentina/Ushuaia
Rio de Janeiro|Brésil|-22.907|-43.173|America/Sao_Paulo
São Paulo|Brésil|-23.551|-46.633|America/Sao_Paulo`.split('\n').map(l => { const [nom, pays, lat, lon, fuseau] = l.split('|'); return { nom, detail: pays, latitude: +lat, longitude: +lon, fuseau }; });

  /* ---------- Recherche de communes ---------- */
  const normaliser = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/[-'’]/g, ' ').replace(/\bst\b/g, 'saint').replace(/\bste\b/g, 'sainte').replace(/\s+/g, ' ').trim();
  let communes = null, chargement = null;
  /** Charge villes.js (≈ 35 000 communes) une seule fois ; ensuite disponible hors ligne (service worker). */
  S.chargerCommunes = function () {
    if (communes) return Promise.resolve(communes);
    if (chargement) return chargement;
    chargement = new Promise((resolve, reject) => {
      const fin = () => {
        const d = window.SOLEILIS_COMMUNES;
        if (!d) { chargement = null; reject(new Error('Liste des communes indisponible. Vérifiez la connexion puis réessayez.')); return; }
        const fz = d.fuseaux;
        communes = d.donnees.split('\n').map(l => {
          const [nom, dep, cp, lat, lon] = l.split('|');
          return { nom, detail: cp || dep, latitude: +lat, longitude: +lon,
            fuseau: fz[dep] || 'Europe/Paris', cle: normaliser(nom), cp };
        });
        MONDE.forEach(v => { v.cle = normaliser(v.nom); v.monde = true; });
        resolve(communes);
      };
      if (window.SOLEILIS_COMMUNES) { fin(); return; }
      const s = document.createElement('script');
      s.src = 'villes.js';
      s.onload = fin;
      s.onerror = () => { chargement = null; s.remove(); reject(new Error('Liste des communes indisponible. Vérifiez la connexion puis réessayez.')); };
      document.head.appendChild(s);
    });
    return chargement;
  };
  /** Cherche une commune (ou un code postal) puis une grande ville du monde ; 20 résultats au plus, les plus peuplées d'abord. */
  S.chercherLieu = function (texte) {
    const q = normaliser(texte);
    if (q.length < 2 || !communes) return [];
    const res = [];
    if (/^\d{2,5}$/.test(q)) {
      for (const c of communes) { if (c.cp.startsWith(q)) { res.push(c); if (res.length >= 20) break; } }
      return res;
    }
    const debut = [], mot = [], dedans = [];
    const tous = MONDE.concat(communes);
    for (const c of tous) {
      if (c.cle.startsWith(q)) debut.push(c);
      else if (c.cle.includes(' ' + q)) mot.push(c);
      else if (q.length >= 4 && c.cle.includes(q)) dedans.push(c);
      if (debut.length >= 20) break;
    }
    const exact = debut.filter(c => c.cle === q);
    return [...new Set([...exact, ...debut, ...mot, ...dedans])].slice(0, 20);
  };

  /* ---------- Coordonnées saisies ou collées ---------- */
  /** Lit « 45.832, 6.865 », « 45,832 6,865 », « 45°49'55"N 6°51'54"E » ou un lien de carte contenant @lat,lon. */
  S.lireCoordonnees = function (texte) {
    let t = String(texte || '').trim();
    const lien = t.match(/[@=](-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    if (lien) return verifier(+lien[1], +lien[2]);
    if (/[°'′"″]/.test(t) || /\d\s*[NSEOW]\b/i.test(t)) {
      const parts = [...t.matchAll(/(-?\d+(?:[.,]\d+)?)\s*°\s*(?:(\d+(?:[.,]\d+)?)\s*['′’]\s*)?(?:(\d+(?:[.,]\d+)?)\s*(?:["″]|'')\s*)?([NSEOW])?/gi)];
      if (parts.length === 2) {
        const val = p => { const n = s => s ? parseFloat(s.replace(',', '.')) : 0; let v = Math.abs(n(p[1])) + n(p[2]) / 60 + n(p[3]) / 3600; if (/^-/.test(p[1]) || /[SOW]/i.test(p[4] || '')) v = -v; return { v, l: (p[4] || '').toUpperCase() }; };
        let a = val(parts[0]), b = val(parts[1]);
        if (/[EOW]/.test(a.l) && /[NS]/.test(b.l)) [a, b] = [b, a];
        return verifier(a.v, b.v);
      }
      return null;
    }
    // Deux nombres décimaux : séparés par une virgule suivie d'un espace, un point-virgule ou des espaces
    t = t.replace(/;/g, ' ');
    let m = t.match(/^(-?\d+(?:[.,]\d+)?)\s*[, ]\s*(-?\d+(?:[.,]\d+)?)$/);
    if (!m) m = t.match(/^(-?\d+\.\d+),(-?\d+\.\d+)$/);
    if (m) return verifier(parseFloat(m[1].replace(',', '.')), parseFloat(m[2].replace(',', '.')));
    return null;
  };
  function verifier(lat, lon) { return isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { latitude: lat, longitude: lon } : null; }

  /** Liste des fuseaux proposés dans le formulaire. */
  S.fuseaux = function () {
    let l = [];
    try { l = Intl.supportedValuesOf('timeZone'); } catch (e) { l = []; }
    const base = ['Europe/Paris', 'America/Guadeloupe', 'America/Martinique', 'America/Cayenne', 'Indian/Reunion', 'Indian/Mayotte', 'America/Miquelon', 'Pacific/Noumea', 'Pacific/Tahiti', 'Pacific/Wallis', S.fuseauAppareil()];
    MONDE.forEach(v => base.push(v.fuseau));
    return [...new Set(l.concat(base))].filter(S.fuseauValide).sort();
  };
})();
