<template>
  <div v-if="visible" class="orage-flash" aria-hidden="true" @animationend="visible = false">
    <svg class="orage-eclair" viewBox="0 0 100 160"><polygon points="64,4 12,92 46,92 30,156 90,60 55,60 76,4" /></svg>
  </div>
</template>

<script setup>
// Chaque nouveau jour (puis chaque nouvelle semaine) de série annonce ce qui vient de s'allumer ; dès le jour 7,
// chaque palier déclenche un flash d'éclair + grondement. Flash aussi à l'ouverture (1 fois par session) dès le jour 7.
import { ref, watch } from 'vue'
import { ambiance, ETAPES } from '@/services/ambiance.js'
import { annoncer } from '@/services/annonces.js'
import { jouerGrondement, vibrer } from '@/services/retours.js'
import { readJson, writeJson } from '@/mock/localStore.js'

const visible = ref(false)
function eclater() {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  visible.value = false
  requestAnimationFrame(() => { visible.value = true })
  const reglages = readJson('reglages', {})
  if (reglages.sons !== false) jouerGrondement()
  if (reglages.vibrations !== false) vibrer([30, 60, 90])
}

watch(() => ambiance.niveau, (niveau) => {
  if (ambiance.apercu) {
    if (niveau >= 7) eclater()
    return
  }
  if (ambiance.decharge) return
  const dernier = Number(String(readJson('dernierNiveau', 0)).split('-')[0]) || 0
  if (niveau > dernier && ETAPES[niveau]) {
    if (niveau >= 7) eclater()
    annoncer({ ...ETAPES[niveau], grand: niveau >= 7 })
  } else if (niveau >= 7 && !sessionStorage.getItem('kapsule.flash')) {
    eclater()
  }
  try { sessionStorage.setItem('kapsule.flash', '1') } catch { /* stockage indisponible */ }
  writeJson('dernierNiveau', niveau)
})
</script>

<style scoped>
.orage-flash {
  position: fixed; inset: 0; z-index: 100; pointer-events: none;
  display: flex; align-items: center; justify-content: center;
  background: rgba(255, 255, 255, 0);
  animation: eclair-ecran 900ms ease-out forwards;
}
@keyframes eclair-ecran {
  0% { background: rgba(255, 255, 255, 0); }
  8% { background: rgba(255, 250, 225, 0.85); }
  16% { background: rgba(255, 255, 255, 0.1); }
  24% { background: rgba(255, 250, 225, 0.6); }
  100% { background: rgba(255, 255, 255, 0); }
}
.orage-eclair { width: 38vmin; fill: #FFD23F; filter: drop-shadow(0 0 30px #fff); animation: eclair-forme 900ms ease-out forwards; }
@keyframes eclair-forme { 0% { opacity: 0; transform: scale(0.6); } 10% { opacity: 1; transform: scale(1.05); } 60% { opacity: 0.7; } 100% { opacity: 0; transform: scale(1.3); } }
</style>
