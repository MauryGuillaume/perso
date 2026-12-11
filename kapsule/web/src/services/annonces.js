// Petites annonces éphémères (record battu, séance faite, éclair plein), avec son et vibration
// selon les réglages. Remplace l'ancienne surcouche de gamification.
import { reactive } from 'vue'
import { jouerSon, vibrer } from './retours.js'
import { readJson } from '@/mock/localStore.js'

export const annonces = reactive({ courante: null })
let minuterie = null

export function annoncer({ icone = '⚡', titre, texte = '', grand = false }) {
  annonces.courante = { icone, titre, texte, id: Date.now() }
  const reglages = readJson('reglages', { sons: true, vibrations: true })
  if (reglages.sons !== false) jouerSon(grand ? 'victoire' : 'petit')
  if (reglages.vibrations !== false) vibrer(grand ? [60, 40, 120] : [40])
  clearTimeout(minuterie)
  minuterie = setTimeout(() => { annonces.courante = null }, 3200)
}

export function fermerAnnonce() {
  annonces.courante = null
}
