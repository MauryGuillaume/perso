// Réglages de l'app (sons, vibrations, rappels), persistés dans le navigateur.
// Reprend au premier lancement les réglages enregistrés par l'ancienne version (gamification).
import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { readJson, writeJson } from '@/mock/localStore.js'

export const REGLAGES_DEFAUT = {
  sons: true,
  vibrations: true,
  effetsAmbiance: true, // ambiances de série (Étincelle, Orage…)
  apercuAmbiance: 'auto', // 'auto' | 'aucune' | 'etincelle' | 'orage' | 'haute-tension' | 'survolte'
  rappels: { actifs: false, seance: true, hydratation: true, coucher: true },
}

function lire() {
  const saved = readJson('reglages', null) ?? readJson('gamificationState', null)?.reglages ?? {}
  return { ...REGLAGES_DEFAUT, ...saved, rappels: { ...REGLAGES_DEFAUT.rappels, ...(saved.rappels ?? {}) } }
}

export const useReglagesStore = defineStore('reglages', () => {
  const reglages = ref(lire())
  watch(reglages, (v) => writeJson('reglages', v), { deep: true, flush: 'sync' })

  function updateReglages(patch) {
    reglages.value = { ...reglages.value, ...patch, rappels: { ...reglages.value.rappels, ...(patch.rappels ?? {}) } }
  }
  return { reglages, updateReglages }
})
