<template>
  <div class="test" role="toolbar" aria-label="Tester l'évolution">
    <div class="test-ligne">
      <span class="test-libelle">Test</span>
      <button v-for="o in OPTIONS" :key="o.valeur" type="button" class="test-bouton" :class="{ 'test-bouton--actif': choix === o.valeur, 'test-bouton--semaine': o.semaine }" @click="choisir(o.valeur)">{{ o.libelle }}</button>
      <button type="button" class="test-bouton test-bouton--orage" title="Déclencher un éclair" @click="declencherOrage">⚡</button>
      <button type="button" class="test-bouton" title="Recommencer la démo" @click="recommencer">↺</button>
    </div>
  </div>
</template>

<script setup>
// Barre de test de la démo en page web (VITE_DEMO) : chaque jour de série (1 à 7), puis chaque semaine (2 à 4).
// « Réel » suit la vraie série du profil d'exemple (jour 6 : charger l'éclair à 75 % déclenche le Mode Orage).
import { ref } from 'vue'
import { useReglagesStore } from '@/stores/useReglagesStore.js'
import { rafraichirAmbiance } from '@/services/ambiance.js'
import { clearAll } from '@/mock/localStore.js'
import { declencherOrage } from '@/services/meteo.js'

const store = useReglagesStore()
const choix = ref(store.reglages.apercuAmbiance || 'auto')
const OPTIONS = [
  { valeur: 'auto', libelle: 'Réel' }, { valeur: 'aucune', libelle: '0' },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ valeur: `jour-${n}`, libelle: `${n}j` })),
  { valeur: 'jour-7', libelle: '7j · 1 sem', semaine: true },
  { valeur: 'semaine-2', libelle: '2 sem', semaine: true },
  { valeur: 'semaine-3', libelle: '3 sem', semaine: true },
  { valeur: 'semaine-4', libelle: '4 sem', semaine: true },
]

function choisir(valeur) {
  choix.value = valeur
  store.updateReglages({ apercuAmbiance: valeur })
  rafraichirAmbiance()
}

function recommencer() {
  clearAll()
  location.reload()
}
</script>

<style scoped>
.test {
  position: fixed; left: 0; right: 0; bottom: calc(66px + env(safe-area-inset-bottom)); z-index: 70;
  padding: 6px 8px;
  background: rgba(18, 17, 16, 0.92);
  -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px);
  border-top: 1px solid rgba(245, 197, 24, 0.35);
}
@media (min-width: 900px) { .test { bottom: 0; left: 240px; } }
.test-ligne { display: flex; flex-wrap: wrap; justify-content: center; align-items: center; gap: 5px; max-width: 640px; margin: 0 auto; }
.test-libelle { font-size: 0.65rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; color: #FFD23F; margin-right: 2px; }
.test-bouton {
  flex-shrink: 0; min-width: 34px; padding: 5px 8px; border-radius: 999px;
  border: 1px solid #3A372F; background: #262420; color: #F4F1E8;
  font-size: 0.74rem; font-weight: 700; cursor: pointer; white-space: nowrap;
}
.test-bouton--semaine { border-color: rgba(245, 197, 24, 0.4); }
.test-bouton--actif { background: linear-gradient(135deg, #FF5A4A, #FFD23F); color: #121110; border-color: transparent; }
.test-bouton--orage { background: #FFD23F; color: #121110; border-color: transparent; }
</style>
