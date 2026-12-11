<template>
  <div class="page">
    <RouterLink to="/profil" class="back-link">← Profil</RouterLink>
    <header class="page-header"><h1>Réglages</h1></header>

    <section class="bloc card">
      <h2 class="bloc-titre">Rappels</h2>
      <p v-if="permission === 'unsupported'" class="aide">Ton navigateur ne gère pas les notifications.</p>
      <template v-else>
        <label class="ligne">
          <span>Activer les rappels</span>
          <input type="checkbox" class="interrupteur" :checked="rappels.actifs" @change="basculerRappels($event.target.checked)" />
        </label>
        <p v-if="permission === 'denied'" class="aide aide--alerte">Les notifications sont bloquées : autorise-les dans les réglages du navigateur pour Kapsule.</p>
        <fieldset class="sous-choix" :disabled="!rappels.actifs">
          <legend class="sr-only">Types de rappels</legend>
          <label class="ligne"><span>15 min avant la séance</span><input type="checkbox" class="interrupteur" :checked="rappels.seance" @change="maj({ rappels: { seance: $event.target.checked } })" /></label>
          <label class="ligne"><span>Pauses eau</span><input type="checkbox" class="interrupteur" :checked="rappels.hydratation" @change="maj({ rappels: { hydratation: $event.target.checked } })" /></label>
          <label class="ligne"><span>Routine du soir</span><input type="checkbox" class="interrupteur" :checked="rappels.coucher" @change="maj({ rappels: { coucher: $event.target.checked } })" /></label>
        </fieldset>
        <p class="aide">Les rappels arrivent tant que Kapsule est ouverte ou en arrière-plan. Installe l'app sur ton écran d'accueil pour qu'ils soient plus fiables.</p>
      </template>
    </section>

    <section class="bloc card">
      <h2 class="bloc-titre">Sons et vibrations</h2>
      <label class="ligne"><span>Son aux victoires</span><input type="checkbox" class="interrupteur" :checked="reglages.sons" @change="maj({ sons: $event.target.checked })" /></label>
      <label class="ligne"><span>Vibrations</span><input type="checkbox" class="interrupteur" :checked="reglages.vibrations" @change="maj({ vibrations: $event.target.checked })" /></label>
    </section>

    <section class="bloc card">
      <h2 class="bloc-titre">Ambiances de série</h2>
      <p class="aide">Chaque jour chargé d'affilée, l'app s'électrise un peu plus jusqu'au ⛈️ Mode Orage (7 jours), puis chaque semaine : 🌧️ Tempête (2 sem.), ⚡ Haute tension (3 sem.), 🌟 Survolté (4 sem., le maximum). Des éclairs zèbrent l'écran de temps en temps, de plus en plus souvent.</p>
      <label class="ligne"><span>Effets d'ambiance</span><input type="checkbox" class="interrupteur" :checked="reglages.effetsAmbiance" @change="maj({ effetsAmbiance: $event.target.checked })" /></label>
      <label class="ligne" for="apercu-ambiance"><span>Aperçu</span>
        <select id="apercu-ambiance" class="select" :value="reglages.apercuAmbiance" @change="maj({ apercuAmbiance: $event.target.value })">
          <option value="auto">Selon ma série</option>
          <option value="aucune">Aucune</option>
          <option value="jour-1">Jour 1 : ça s'allume</option>
          <option value="jour-2">Jour 2 : ça crépite</option>
          <option value="jour-3">Jour 3 : ✨ Étincelle</option>
          <option value="jour-4">Jour 4 : courant</option>
          <option value="jour-5">Jour 5 : le ciel s'assombrit</option>
          <option value="jour-6">Jour 6 : sous tension</option>
          <option value="jour-7">Semaine 1 : ⛈️ Mode Orage</option>
          <option value="semaine-2">Semaine 2 : 🌩️ Tempête</option>
          <option value="semaine-3">Semaine 3 : ⚡ Haute tension</option>
          <option value="semaine-4">Semaine 4 : 🌟 Survolté (max)</option>
        </select>
      </label>
    </section>

    <section class="bloc card">
      <h2 class="bloc-titre">Avancée du programme</h2>
      <div class="choix" role="radiogroup" aria-label="Avancée du programme">
        <label class="choix-ligne"><input type="radio" name="mode" value="reel" :checked="dateMode === 'reel'" @change="changerMode('reel')" /> Suivre la vraie date</label>
        <label class="choix-ligne"><input type="radio" name="mode" value="demo" :checked="dateMode === 'demo'" @change="changerMode('demo')" /> Mode démo (boutons Jour précédent / suivant)</label>
      </div>
      <p class="aide">Le mode démo sert à tester l'app en avançant les jours à la main.</p>
    </section>

    <section class="bloc card">
      <h2 class="bloc-titre">Mon programme</h2>
      <RouterLink to="/onboarding" class="btn btn-ghost">Refaire le questionnaire</RouterLink>
      <button type="button" class="btn-text danger" @click="toutEffacer">Effacer toutes mes données</button>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useReglagesStore } from '@/stores/useReglagesStore.js'
import { fetchProgramProgress, changeDateMode } from '@/services/programService.js'
import { permissionRappels, demanderPermissionRappels } from '@/services/rappels.js'
import { clearAll } from '@/mock/localStore.js'
import { rafraichirAmbiance } from '@/services/ambiance.js'

const store = useReglagesStore()
const reglages = computed(() => store.reglages)
const rappels = computed(() => store.reglages.rappels)
const permission = ref(permissionRappels())
const dateMode = ref('reel')

onMounted(async () => { dateMode.value = (await fetchProgramProgress()).dateMode })

function maj(patch) {
  store.updateReglages(patch)
  rafraichirAmbiance()
}

async function basculerRappels(actifs) {
  if (actifs) permission.value = await demanderPermissionRappels()
  maj({ rappels: { actifs: actifs && permission.value === 'granted' } })
}

async function changerMode(mode) {
  dateMode.value = (await changeDateMode(mode)).dateMode
}

function toutEffacer() {
  if (!confirm('Effacer ton programme, tes pesées et tes records ? Cette action est définitive.')) return
  clearAll()
  location.reload()
}
</script>

<style scoped>
.page { max-width: 480px; margin: 0 auto; padding: var(--space-lg) var(--space-md) var(--space-2xl); }
.back-link { display: inline-block; margin-bottom: var(--space-md); color: var(--color-ink-faint); font-size: var(--text-sm); font-weight: 600; }
.page-header { margin-bottom: var(--space-lg); }
.page-header h1 { font-size: var(--text-2xl); }
.bloc { padding: var(--space-md); margin-bottom: var(--space-md); display: flex; flex-direction: column; gap: var(--space-sm); }
.bloc-titre { font-size: var(--text-lg); }
.ligne { display: flex; align-items: center; justify-content: space-between; gap: var(--space-sm); min-height: 44px; font-size: var(--text-base); font-weight: 500; cursor: pointer; }
.select { min-height: 40px; padding: 6px 10px; border-radius: var(--radius-sm); border: 1.5px solid var(--color-border); background: var(--color-surface); color: var(--color-ink); }
.interrupteur { width: 22px; height: 22px; accent-color: var(--color-accent); cursor: pointer; }
.sous-choix { border: none; margin: 0; padding: 0 0 0 var(--space-sm); display: flex; flex-direction: column; }
.sous-choix:disabled { opacity: 0.5; }
.aide { font-size: var(--text-sm); color: var(--color-ink-soft); }
.aide--alerte { color: var(--color-danger-ink); font-weight: 600; }
.choix { display: flex; flex-direction: column; gap: 6px; }
.choix-ligne { display: flex; align-items: center; gap: 10px; min-height: 40px; font-size: var(--text-sm); cursor: pointer; }
.choix-ligne input { accent-color: var(--color-accent); width: 18px; height: 18px; }
.btn { align-self: flex-start; }
.danger { color: var(--color-danger-ink); align-self: flex-start; }
.sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
