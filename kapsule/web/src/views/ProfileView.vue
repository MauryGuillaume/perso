<template>
  <div class="page">
    <header class="page-header">
      <span class="initiale" aria-hidden="true">{{ (user?.prenom || '?').charAt(0) }}</span>
      <h1>{{ user?.prenom }}</h1>
      <p class="objective">{{ objectiveLabel }}</p>
      <span v-if="ambiance.niveau >= 3 && !ambiance.decharge" class="badge-ambiance">{{ ETAPES[Math.max(ambiance.niveau, 7)] && ambiance.niveau >= 7 ? ETAPES[ambiance.niveau].icone + ' ' + ambiance.nom : '✨ Étincelle' }} · {{ ambiance.apercu ? 'aperçu' : ambiance.serie + ' j d\'affilée' }}</span>
    </header>

    <h3 class="menu-title">Mes progrès</h3>
    <nav class="menu">
      <RouterLink to="/toi-contre-toi" class="menu-row card">
        <span class="menu-icon" aria-hidden="true">⚡</span>
        <span class="menu-label">Toi contre toi</span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </RouterLink>
      <RouterLink to="/agenda" class="menu-row card">
        <span class="menu-icon" aria-hidden="true">📅</span>
        <span class="menu-label">Agenda de la semaine</span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </RouterLink>
    </nav>

    <h3 class="menu-title">Mon programme</h3>
    <nav class="menu">
      <RouterLink to="/progression" class="menu-row card">
        <span class="menu-icon" aria-hidden="true">📈</span>
        <span class="menu-label">Poids et records</span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </RouterLink>
      <RouterLink to="/habitudes" class="menu-row card">
        <span class="menu-icon" aria-hidden="true">✅</span>
        <span class="menu-label">Habitudes</span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </RouterLink>
      <RouterLink to="/courses" class="menu-row card">
        <span class="menu-icon" aria-hidden="true">🛒</span>
        <span class="menu-label">Liste de courses</span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </RouterLink>
      <RouterLink to="/onboarding" class="menu-row card">
        <span class="menu-icon" aria-hidden="true">📝</span>
        <span class="menu-label">Questionnaire de personnalisation</span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </RouterLink>
      <RouterLink to="/reglages" class="menu-row card">
        <span class="menu-icon" aria-hidden="true">⚙️</span>
        <span class="menu-label">Réglages (rappels, sons, date)</span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </RouterLink>
      <RouterLink to="/a-propos" class="menu-row card">
        <span class="menu-icon" aria-hidden="true">ℹ️</span>
        <span class="menu-label">À propos, santé et confidentialité</span>
        <span class="menu-arrow" aria-hidden="true">→</span>
      </RouterLink>
    </nav>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { fetchUser } from '@/services/programService.js'
import { ambiance, ETAPES } from '@/services/ambiance.js'

const BADGES = { etincelle: '✨ Étincelle', orage: '⛈️ Mode Orage', 'haute-tension': '⚡ Haute tension', survolte: '🌟 Survolté' }

const user = ref(null)
onMounted(async () => { user.value = await fetchUser() })


const OBJECTIVE_LABELS = {
  perdre_poids: 'Objectif : perdre du poids',
  prendre_muscle: 'Objectif : prendre du muscle',
  condition_physique: 'Objectif : améliorer ma condition physique',
  energie: 'Objectif : améliorer mon énergie',
  sommeil: 'Objectif : améliorer mon sommeil',
  alimentation: 'Objectif : améliorer mon alimentation',
  autre: 'Objectif personnalisé',
}
const objectiveLabel = computed(() => OBJECTIVE_LABELS[user.value?.objectifPrincipal] ?? '')
</script>

<style scoped>
.page { max-width: 480px; margin: 0 auto; padding: var(--space-lg) var(--space-md) var(--space-2xl); }
.page-header { display: flex; flex-direction: column; align-items: center; gap: 6px; margin-bottom: var(--space-xl); }
.page-header h1 { font-size: var(--text-xl); margin-top: 4px; }
.objective { color: var(--color-ink-soft); font-size: var(--text-sm); margin-bottom: var(--space-sm); }
.badge-ambiance { padding: 5px 14px; border-radius: var(--radius-pill); background: var(--gradient-night); color: #FFE27A; font-size: var(--text-xs); font-weight: 800; letter-spacing: 0.02em; box-shadow: var(--shadow-game); }
.initiale {
  width: 84px; height: 84px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  background: var(--gradient-night); color: #F5C518;
  font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: 2.4rem; text-transform: uppercase;
  box-shadow: var(--shadow-game);
}

.menu-title {
  font-size: var(--text-xs); text-transform: uppercase; letter-spacing: 0.04em;
  color: var(--color-ink-faint); margin: var(--space-lg) 0 var(--space-sm);
}
.menu-title:first-of-type { margin-top: 0; }

.menu { display: flex; flex-direction: column; gap: 8px; }
.menu-row {
  display: flex; align-items: center; gap: var(--space-sm);
  padding: var(--space-md);
  width: 100%;
  border: none;
  cursor: pointer;
  text-align: left;
  font-size: var(--text-base);
  color: var(--color-ink);
  background: var(--color-surface);
}
.menu-row--btn:disabled { opacity: 0.5; cursor: not-allowed; }
.menu-icon { font-size: 1.15rem; }
.menu-label { flex: 1; font-weight: 500; }
.menu-arrow { color: var(--color-ink-faint); }
</style>
