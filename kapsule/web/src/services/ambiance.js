// Applique l'ambiance du moment à toute l'app, selon la série de jours chargés.
// De 0 à 7 jours, l'app se transforme un peu plus chaque jour jusqu'au Mode Orage, puis semaine par semaine
// jusqu'à 4 semaines (niveau 10, le maximum) :
//   <html class="niv-1 … niv-N" data-niveau="N" style="--i-halo; --i-neon; --i-orage">
// Les éclairs réguliers sont gérés par components/Meteo.vue.
// Les styles sont dans styles/ambiances.css.
import { reactive } from 'vue'
import { fetchAmbiance } from './programService.js'
import { hasStartedProgram } from '@/mock/programState.js'
import { readJson } from '@/mock/localStore.js'

// Ce qui s'ajoute chaque jour de série (affiché dans l'app et en annonce).
export const ETAPES = [
  null,
  { icone: '🔋', titre: 'Jour 1 : ça s\'allume', texte: 'Ta série et le halo de l\'éclair s\'allument.' },
  { icone: '✨', titre: 'Jour 2 : ça crépite', texte: 'Ton éclair commence à crépiter.' },
  { icone: '✨', titre: 'Jour 3 : Étincelle', texte: 'Un halo chaud gagne toute l\'app.' },
  { icone: '⚡', titre: 'Jour 4 : courant', texte: 'Tes cartes prennent un contour électrique.' },
  { icone: '🌩️', titre: 'Jour 5 : le ciel s\'assombrit', texte: 'L\'app passe dans le noir orageux.' },
  { icone: '⚡', titre: 'Jour 6 : sous tension', texte: 'Titres électriques, le courant court sur la barre.' },
  { icone: '⛈️', titre: 'Semaine 1 : Mode Orage', texte: '7 jours d\'affilée : toute l\'app est en mode éclair, et des éclairs zèbrent l\'écran de temps en temps.' },
  { icone: '🌩️', titre: 'Semaine 2 : Tempête', texte: '14 jours d\'affilée : les éclairs sont deux fois plus fréquents, parfois doubles.' },
  { icone: '⚡', titre: 'Semaine 3 : Haute tension', texte: '21 jours d\'affilée : éclairs en fourche toutes les quelques secondes, particules, boutons qui crépitent.' },
  { icone: '🌟', titre: 'Semaine 4 : Survolté', texte: '28 jours d\'affilée, le maximum : tout passe en or blanc, éclairs dorés en continu.' },
]
export const NIVEAU_MAX = 10

export const ambiance = reactive({ niveau: 0, nom: null, decharge: false, serie: 0, suivant: null, apercu: false })

// Série → niveau : 1 à 7 jour par jour, puis +1 par semaine complète (14, 21, 28 j).
export function niveauPourSerie(serie) {
  if (serie <= 7) return Math.max(0, serie)
  return Math.min(NIVEAU_MAX, 7 + Math.floor((serie - 7) / 7))
}

const borne = (v) => Math.max(0, Math.min(1, v))

function lireApercu(valeur) {
  if (!valeur || valeur === 'auto') return null
  if (valeur === 'aucune') return 0
  const anciens = { etincelle: 3, orage: 7, 'haute-tension': 9, survolte: 10 }
  if (valeur in anciens) return anciens[valeur]
  const m = /^(jour|semaine)-(\d+)$/.exec(valeur)
  if (!m) return null
  const n = Number(m[2])
  return m[1] === 'jour' ? Math.min(7, n) : Math.min(NIVEAU_MAX, 6 + n)
}

export function rafraichirAmbiance() {
  const reglages = readJson('reglages', {})
  const etat = hasStartedProgram() ? fetchAmbiance() : { serie: 0, suivant: null, decharge: false }
  let niveau = etat.decharge
    ? Math.max(1, Math.round(niveauPourSerie(etat.serieAvant ?? 7) * etat.intensite))
    : niveauPourSerie(etat.serie)
  const apercu = lireApercu(reglages.apercuAmbiance)
  if (apercu != null) niveau = apercu
  else if (reglages.effetsAmbiance === false) niveau = 0

  Object.assign(ambiance, {
    serie: etat.serie, niveau, apercu: apercu != null,
    decharge: Boolean(etat.decharge && apercu == null),
    suivant: apercu != null ? null : etat.suivant,
    nom: niveau >= 7 ? ETAPES[niveau].titre.split(' : ')[1] : niveau >= 3 ? 'Étincelle' : null,
  })

  const html = document.documentElement
  for (let i = 1; i <= NIVEAU_MAX; i++) html.classList.toggle(`niv-${i}`, i <= niveau)
  html.dataset.niveau = String(niveau)
  html.style.setProperty('--i-halo', String(niveau / 7))
  html.style.setProperty('--i-neon', String(borne((niveau - 3) / 4)))
  html.style.setProperty('--i-orage', String(borne((niveau - 4) / 3)))
  html.style.setProperty('--intensite', String(borne((niveau - 4) / 3)))
  html.classList.toggle('ambiance-decharge', ambiance.decharge)
  let meta = document.querySelector('meta[name="theme-color"]:not([media])')
  if (niveau >= 1) {
    meta ??= Object.assign(document.head.appendChild(document.createElement('meta')), { name: 'theme-color' })
    meta.setAttribute('content', getComputedStyle(html).getPropertyValue('--color-bg').trim() || '#121110')
  } else meta?.remove()
  return ambiance
}
