// Convertit les fichiers texte des questions (une par ligne : D|question|bonne|faux1|faux2|faux3|explication|année)
// en db/questions/NN-code.json, chargés au démarrage du serveur. La bonne réponse est placée à un rang tiré de façon stable (empreinte de la clé).
const fs = require('fs'), path = require('path'), crypto = require('crypto');
// Usage : npm run questions (ou node db/questions/sources/convertir.js [dossier-sources] [dossier-json])
const src = process.argv[2] || __dirname;
const dest = process.argv[3] || path.join(__dirname, "..");
const THEMES = [
  ['culture-generale', 'Culture générale', 'Culture G', 'etoile', 'Un peu de tout, pour toute la famille : sciences, nature, langue, inventions…', 17],
  ['cinema', 'Cinéma', 'Cinéma', 'cinema', 'Films cultes, acteurs, réalisateurs, répliques et coulisses du cinéma.', 17],
  ['musique', 'Musique', 'Musique', 'musique', 'Chanson française, tubes internationaux, artistes et instruments.', 16],
  ['series', 'Séries TV', 'Séries', 'serie', 'Des sitcoms aux séries cultes des plateformes.', 0],
  ['anime', 'Animé et manga', 'Animé', 'anime', 'Mangas, animés japonais et studios d’animation.', 0],
  ['sport', 'Sport', 'Sport', 'sport', 'Football, rugby, tennis, Jeux olympiques et grands champions.', 0],
  ['histoire-geo', 'Histoire et Géographie', 'Histoire-Géo', 'monde', 'Dates, personnages, pays, capitales et merveilles du monde.', 0],
  ['jeux-video', 'Jeux vidéo', 'Jeux vidéo', 'manette', 'Consoles, héros, licences cultes et histoire du jeu vidéo.', 0],
  ['people', 'People', 'People', 'people', 'Célébrités, stars et personnalités (faits datés, à partir de 2026).', 0],
  ['mode', 'Mode', 'Mode', 'mode', 'Créateurs, maisons de couture, vêtements et histoire de la mode.', 0]
];
const DIFF = { F: 'facile', M: 'moyen', D: 'difficile' };
let total = 0; const textes = new Set(); const pb = [];
THEMES.forEach(([code, titre, theme, icone, description, nbEch], i) => {
  const lignes = fs.readdirSync(src).filter(f => f.startsWith(code + '-') && f.endsWith('.txt')).sort()
    .flatMap(f => fs.readFileSync(path.join(src, f), 'utf8').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#')).map(l => [f, l]));
  const questions = [];
  lignes.forEach(([f, l], n) => {
    const c = l.split('|').map(x => x.trim());
    const [d, texte, bonne, f1, f2, f3, explication, annee] = c;
    const faux = [f1, f2, f3].filter(Boolean);
    if (!DIFF[d] || !texte || !bonne || faux.length < 1) { pb.push(`${f}: ${l}`); return; }
    if (texte.length < 5 || texte.length > 220 || [bonne, ...faux].some(x => x.length > 80)) { pb.push(`${f} (longueur): ${l}`); return; }
    if (new Set([bonne, ...faux].map(x => x.toLowerCase())).size !== faux.length + 1) { pb.push(`${f} (doublon de réponse): ${l}`); return; }
    const k = texte.toLowerCase().replace(/[^a-z0-9àâäéèêëîïôöùûüç]/g, '');
    if (textes.has(k)) { pb.push(`${f} (question en double): ${l}`); return; }
    textes.add(k);
    const cle = `${code}-${String(questions.length + 1).padStart(4, '0')}`;
    const h = crypto.createHash('sha1').update(cle + texte).digest()[0];
    const rang = h % (faux.length + 1);
    const choix = [...faux]; choix.splice(rang, 0, bonne);
    const q = { cle, texte, choix, bonne: rang, difficulte: DIFF[d] };
    if (explication) q.explication = explication;
    if (annee && /^\d{4}$/.test(annee) && Number(annee) >= 2000) q.annee = Number(annee); // fait daté, à rafraîchir
    questions.push(q);
  });
  // Échantillon gratuit : réparti régulièrement dans le thème (facile et moyen d'abord)
  if (nbEch) {
    const cands = questions.filter(q => q.difficulte !== 'difficile');
    const pas = cands.length / nbEch;
    for (let e = 0; e < nbEch && cands.length; e++) cands[Math.floor(e * pas)].echantillon = true;
  }
  const stats = ['facile', 'moyen', 'difficile'].map(x => questions.filter(q => q.difficulte === x).length);
  console.log(`${String(i + 1).padStart(2, '0')} ${code} : ${questions.length} (${stats.join('/')})${nbEch ? ' échantillon ' + questions.filter(q => q.echantillon).length : ''}`);
  total += questions.length;
  if (questions.length) fs.writeFileSync(path.join(dest, `${String(i + 1).padStart(2, '0')}-${code}.json`),
    JSON.stringify({ code, titre, theme, icone, ordre: i + 1, description, questions }, null, 1) + '\n');
});
console.log('total', total);
if (pb.length) { console.log('PROBLÈMES :\n' + pb.join('\n')); process.exitCode = 1; }
