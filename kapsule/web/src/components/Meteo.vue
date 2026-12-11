<template>
  <div v-if="ambiance.niveau >= 7 && !reduit" class="meteo" aria-hidden="true">
    <div v-if="flash" :key="orageId" class="flash-ciel"></div>
    <svg v-if="foudre" :key="'f' + orageId" class="foudre" :viewBox="`0 0 ${l} ${h}`" preserveAspectRatio="none">
      <polyline v-for="(trait, i) in foudre" :key="i" :points="trait.points" :class="['foudre-trait', { 'foudre-branche': i > 0, 'foudre-or': ambiance.niveau >= 10 }]" :style="{ '--longueur': trait.longueur }" />
    </svg>
  </div>
</template>

<script setup>
// Orages : seulement des éclairs, de plus en plus fréquents avec la série.
//   semaine 1 (7 j)  : un éclair toutes les 25 à 45 s (éclair qui zèbre l'écran, flash, tonnerre)
//   semaine 2 (14 j) : toutes les 12 à 22 s, parfois un double éclair
//   semaine 3 (21 j) : toutes les 6 à 12 s, éclairs en fourche
//   semaine 4 (28 j) : toutes les 3 à 7 s, éclairs dorés en fourche, souvent doubles
// Rien ne bloque l'écran (pointer-events: none) ; coupé si l'appareil demande moins d'animations.
import { ref, watch, onUnmounted } from 'vue'
import { ambiance } from '@/services/ambiance.js'
import { meteo } from '@/services/meteo.js'
import { jouerGrondement, vibrer } from '@/services/retours.js'
import { readJson } from '@/mock/localStore.js'

const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const flash = ref(false)
const foudre = ref(null)
const orageId = ref(0)
const l = ref(400), h = ref(800)
let minuterie = null

// Délai entre deux orages (ms), selon la semaine.
const ATTENTE = { 7: [25000, 45000], 8: [12000, 22000], 9: [6000, 12000], 10: [3000, 7000] }

function hasard(a, b) { return a + Math.random() * (b - a) }

// Trace un éclair en zigzag d'un point à un autre ; renvoie les points et la longueur.
function zigzag(x0, y0, x1, y1, pas) {
  const pts = [[x0, y0]]
  for (let i = 1; i < pas; i++) {
    const t = i / pas
    pts.push([x0 + (x1 - x0) * t + hasard(-28, 28), y0 + (y1 - y0) * t + hasard(-8, 8)])
  }
  pts.push([x1, y1])
  let longueur = 0
  for (let i = 1; i < pts.length; i++) longueur += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
  return { points: pts.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' '), longueur: Math.ceil(longueur), pts }
}

function eclater() {
  if (reduit || ambiance.niveau < 7) return
  l.value = window.innerWidth; h.value = window.innerHeight
  const x0 = hasard(0.15, 0.85) * l.value
  const x1 = x0 + hasard(-0.25, 0.25) * l.value
  const principal = zigzag(x0, -10, x1, hasard(0.45, 0.75) * h.value, 12)
  const traits = [principal]
  if (ambiance.niveau >= 9) {
    // Éclair en fourche : deux branches qui partent du tronc
    for (const k of [4, 7]) {
      const [bx, by] = principal.pts[k]
      traits.push(zigzag(bx, by, bx + hasard(-120, 120), by + hasard(80, 200), 5))
    }
  }
  orageId.value += 1
  foudre.value = traits
  flash.value = true
  setTimeout(() => { foudre.value = null; flash.value = false }, 900)
  const reglages = readJson('reglages', {})
  setTimeout(() => {
    if (reglages.sons !== false) jouerGrondement()
    if (reglages.vibrations !== false) vibrer([20, 40, 60])
  }, hasard(250, 700))
}

function programmer(premier = false) {
  clearTimeout(minuterie)
  const n = ambiance.niveau
  if (reduit || n < 7) return
  const [a, b] = ATTENTE[Math.min(10, n)]
  minuterie = setTimeout(() => {
    if (!document.hidden) {
      eclater()
      // Double éclair : 1 fois sur 3 en semaine 2, 1 fois sur 2 ensuite
      const double = n >= 9 ? 0.5 : n >= 8 ? 0.33 : 0
      if (Math.random() < double) setTimeout(eclater, hasard(250, 450))
    }
    programmer()
  }, premier ? 3500 : hasard(a, b))
}

watch(() => ambiance.niveau, (n, avant) => { if (n !== avant) programmer(true) }, { immediate: true })
watch(() => meteo.demande, () => { eclater(); programmer() })
onUnmounted(() => clearTimeout(minuterie))
</script>

<style scoped>
.meteo { position: fixed; inset: 0; z-index: 15; pointer-events: none; overflow: hidden; }

.flash-ciel { position: absolute; inset: 0; background: rgba(255, 250, 225, 0); animation: flash-ciel 850ms ease-out forwards; }
@keyframes flash-ciel {
  0% { background: rgba(255, 250, 225, 0); }
  6% { background: rgba(255, 250, 225, 0.35); }
  14% { background: rgba(255, 250, 225, 0.05); }
  22% { background: rgba(255, 250, 225, 0.28); }
  100% { background: rgba(255, 250, 225, 0); }
}

.foudre { position: absolute; inset: 0; width: 100%; height: 100%; }
.foudre-trait {
  fill: none; stroke: #FFFBEA; stroke-width: 3.2; stroke-linejoin: round; stroke-linecap: round;
  filter: drop-shadow(0 0 6px #FFD23F) drop-shadow(0 0 16px rgba(255, 210, 63, 0.8));
  stroke-dasharray: var(--longueur); stroke-dashoffset: var(--longueur);
  animation: foudre-trace 120ms ease-out forwards, foudre-vacille 850ms linear forwards;
}
.foudre-or { stroke: #FFF3C4; filter: drop-shadow(0 0 8px #FFD23F) drop-shadow(0 0 22px rgba(255, 200, 40, 0.95)); }
.foudre-branche { stroke-width: 1.8; animation-delay: 60ms, 60ms; }
@keyframes foudre-trace { to { stroke-dashoffset: 0; } }
@keyframes foudre-vacille { 0%, 20% { opacity: 1; } 28% { opacity: 0.2; } 36% { opacity: 1; } 60% { opacity: 0.8; } 100% { opacity: 0; } }
</style>
