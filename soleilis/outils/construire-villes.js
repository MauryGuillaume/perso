// Construit villes.js : toutes les communes actuelles de France (INSEE COG via @etalab/decoupage-administratif)
// avec le centre de la commune (IGN Admin Express 2018 via france-geojson, repli La Poste via Communes-France-JSON).
const fs = require('fs');
const [, , etalab, geojson, laposte, sortie] = process.argv;
const communes = JSON.parse(fs.readFileSync(etalab, 'utf8')).filter(c => c.type === 'commune-actuelle');
const g = JSON.parse(fs.readFileSync(geojson, 'utf8'));
const lp = JSON.parse(fs.readFileSync(laposte, 'utf8'));
function centre(geom) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  let best = null, bestA = -1;
  for (const p of polys) {
    const r = p[0]; let a = 0, cx = 0, cy = 0;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const f = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += f; cx += (r[j][0] + r[i][0]) * f; cy += (r[j][1] + r[i][1]) * f;
    }
    if (Math.abs(a) > bestA) { bestA = Math.abs(a); best = a ? [cy / (3 * a), cx / (3 * a)] : [r[0][1], r[0][0]]; }
  }
  return best;
}
const G = new Map(g.features.filter(f => f.geometry).map(f => [f.properties.code, centre(f.geometry)]));
const L = new Map();
lp.forEach(x => { const c = String(x.Code_commune_INSEE).padStart(5, '0'); if (x.coordonnees_gps && !L.has(c)) { const [a, b] = x.coordonnees_gps.split(',').map(Number); if (isFinite(a) && isFinite(b)) L.set(c, [a, b]); } });
const pos = code => G.get(code) || L.get(code);
const FUSEAUX = { '971': 'America/Guadeloupe', '972': 'America/Martinique', '973': 'America/Cayenne', '974': 'Indian/Reunion', '976': 'Indian/Mayotte',
  '975': 'America/Miquelon', '977': 'America/St_Barthelemy', '978': 'America/Marigot', '986': 'Pacific/Wallis', '987': 'Pacific/Tahiti', '988': 'Pacific/Noumea' };
// Collectivités d'outre-mer absentes des fichiers IGN : centres saisis à la main
const MAIN = { '97501': [47.05, -56.33], '97502': [46.78, -56.18], '97701': [17.90, -62.83], '97801': [18.07, -63.06],
  '85165': [46.800, -1.131], '85212': [46.797, -1.166], '98818': [-22.276, 166.458], '98805': [-22.150, 166.450], '98817': [-22.270, 166.580], '98821': [-22.130, 166.360],
  '98814': [-20.920, 167.240], '98735': [-17.535, -149.569], '98715': [-17.553, -149.600], '98738': [-17.630, -149.600], '98714': [-16.500, -151.740], '98729': [-17.530, -149.830], '98613': [-13.280, -176.170] };
const lignes = []; const manque = [];
for (const c of communes) {
  let p = pos(c.code) || MAIN[c.code];
  if (!p && c.anciensCodes) for (const a of c.anciensCodes) { p = pos(a); if (p) break; }
  if (!p) { manque.push(c.nom + ' ' + c.code); continue; }
  const dep = c.departement || c.collectiviteOutremer || c.code.slice(0, 3);
  const nom = c.nom.replace(/[|\n]/g, ' ');
  const cp = (c.codesPostaux || [])[0] || '';
  lignes.push([nom, dep, cp, p[0].toFixed(3), p[1].toFixed(3), c.population || 0]);
}
lignes.sort((a, b) => b[5] - a[5]);
const texte = lignes.map(l => l.slice(0, 5).join('|')).join('\n');
fs.writeFileSync(sortie, `/* villes.js — Soleilis : les ${lignes.length} communes de France (nom|département|code postal|latitude|longitude), de la plus peuplée à la moins peuplée.
   Sources : INSEE, Code officiel géographique (via @etalab/decoupage-administratif 6.1.0, MIT) ; centres calculés depuis IGN Admin Express 2018
   (france-geojson, Licence ouverte Etalab), à défaut La Poste (base officielle des codes postaux, Licence ouverte). Chargé seulement pour chercher un lieu. */
window.SOLEILIS_COMMUNES = { fuseaux: ${JSON.stringify(FUSEAUX)}, donnees: ${JSON.stringify(texte)} };
`);
console.log('communes', lignes.length, 'sans position', manque.length, manque.join(', '));
