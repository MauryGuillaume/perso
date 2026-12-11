<template>
  <svg class="eclair" :class="{ 'eclair--plein': pct >= 100, 'eclair--flash': flash }" :width="size" :height="size * 1.6" viewBox="0 0 100 160" role="img" :aria-label="`Éclair chargé à ${pct} %`">
    <defs>
      <linearGradient :id="`grad-${uid}`" x1="0" y1="1" x2="0" y2="0">
        <stop offset="0%" style="stop-color: var(--eclair-bas)" />
        <stop offset="55%" style="stop-color: var(--eclair-milieu)" />
        <stop offset="100%" style="stop-color: var(--eclair-haut)" />
      </linearGradient>
      <clipPath :id="`clip-${uid}`"><polygon :points="POINTS" /></clipPath>
    </defs>
    <!-- Éclair vide -->
    <polygon :points="POINTS" class="eclair-vide" />
    <!-- Remplissage qui monte du bas -->
    <g :clip-path="`url(#clip-${uid})`">
      <rect x="0" y="0" width="100" height="160" :fill="`url(#grad-${uid})`" class="eclair-niveau" :style="{ transform: `translateY(${160 * (1 - Math.min(100, pct) / 100)}px)` }" />
    </g>
    <polygon :points="POINTS" class="eclair-contour" />

    <!-- Dès le 2e jour de série : l'éclair crépite à ses pointes -->
    <g v-if="ambiance.niveau >= 2" class="etincelles" aria-hidden="true">
      <path v-for="(e, i) in ETINCELLES" :key="i" :d="e.d" :style="{ animationDelay: e.delai }" />
    </g>
    <!-- Semaine 3 et plus : particules qui montent -->
    <g v-if="ambiance.niveau >= 9" class="particules" aria-hidden="true">
      <circle v-for="(p, i) in PARTICULES" :key="i" :cx="p.x" cy="150" :r="p.r" :style="{ animationDelay: p.delai, animationDuration: p.duree }" />
    </g>
  </svg>
</template>

<script setup>
// L'éclair du logo, qui se remplit du bas vers le haut avec la charge du jour (0 à 100 %).
// Ses effets suivent l'ambiance de série (cf services/ambiance.js).
import { ambiance } from '@/services/ambiance.js'

defineProps({
  pct: { type: Number, default: 0 },
  size: { type: Number, default: 110 },
  flash: { type: Boolean, default: false },
})
const POINTS = '64,4 12,92 46,92 30,156 90,60 55,60 76,4'
const ETINCELLES = [
  { d: 'M70 2 l6 -8 M74 4 l9 -3', delai: '0s' },
  { d: 'M10 92 l-9 2 M12 96 l-6 7', delai: '0.5s' },
  { d: 'M92 60 l8 -4 M91 64 l7 5', delai: '0.9s' },
  { d: 'M30 158 l-4 8 M33 157 l5 7', delai: '1.3s' },
]
const PARTICULES = [
  { x: 22, r: 1.6, delai: '0s', duree: '2.6s' }, { x: 40, r: 1.2, delai: '0.7s', duree: '3.1s' },
  { x: 58, r: 2, delai: '1.2s', duree: '2.4s' }, { x: 74, r: 1.3, delai: '0.3s', duree: '2.9s' },
  { x: 86, r: 1.7, delai: '1.8s', duree: '3.3s' }, { x: 30, r: 1.1, delai: '2.2s', duree: '2.7s' },
]
const uid = Math.random().toString(36).slice(2, 8)
</script>

<style scoped>
.eclair { display: block; overflow: visible; }
.eclair-vide { fill: rgba(255, 255, 255, 0.08); }
.eclair-contour { fill: none; stroke: var(--eclair-haut); stroke-width: 2.5; stroke-linejoin: round; opacity: 0.85; }
.eclair-niveau { transition: transform 900ms cubic-bezier(0.34, 1.56, 0.64, 1); }
.eclair--plein { filter: drop-shadow(0 0 14px rgba(245, 197, 24, 0.65)); animation: pulse 2.4s ease-in-out infinite; }
@keyframes pulse { 50% { filter: drop-shadow(0 0 24px rgba(245, 197, 24, 0.9)); } }
.eclair--flash { animation: flash 700ms ease-out; }
@keyframes flash {
  0% { filter: brightness(1); transform: translateX(0); }
  15% { filter: brightness(2.4) drop-shadow(0 0 30px #fff); transform: translateX(-3px) rotate(-2deg); }
  30% { transform: translateX(3px) rotate(2deg); }
  45% { transform: translateX(-2px); }
  100% { filter: brightness(1); transform: none; }
}

.etincelles path { fill: none; stroke: var(--eclair-haut); stroke-width: 2; stroke-linecap: round; opacity: 0; animation: crepite 1.8s steps(1) infinite; filter: drop-shadow(0 0 3px rgba(255, 230, 120, 0.9)); }
@keyframes crepite { 0% { opacity: 1; } 12% { opacity: 0; } 18% { opacity: 0.8; } 26%, 100% { opacity: 0; } }

.particules circle { fill: var(--eclair-haut); opacity: 0; animation: monte 2.8s ease-in infinite; }
@keyframes monte { 0% { opacity: 0; transform: translateY(0); } 15% { opacity: 0.9; } 100% { opacity: 0; transform: translateY(-170px); } }

@media (prefers-reduced-motion: reduce) {
  .eclair-niveau { transition: none; }
  .eclair--plein, .eclair--flash, .etincelles path, .particules circle { animation: none; }
  .etincelles path { opacity: 0.8; }
}
</style>
