<template>
  <div class="page">
    <!-- ── Héros : l'éclair du jour qui se remplit, détail des 4 parts, semaine, série ── -->
    <section class="hero">
      <div class="hero-topbar" :class="{ 'hero-topbar--reel': dateMode === 'reel' }">
        <template v-if="dateMode === 'demo'">
          <button class="day-nav-btn" type="button" :disabled="!canGoBack" @click="onPreviousDay" aria-label="Jour précédent">‹</button>
          <span class="day-label tabular">Jour {{ dayNumber }} / {{ totalDays }}</span>
          <button class="day-nav-btn day-nav-btn--primary" type="button" :disabled="!canGoForward" @click="onNextDay">Jour suivant ›</button>
        </template>
        <template v-else>
          <span class="day-date">{{ dateLongue }}</span>
          <span class="day-label tabular">Jour {{ dayNumber }} / {{ totalDays }}</span>
        </template>
      </div>

      <p class="greeting">Salut {{ user?.prenom || '' }} 👋</p>

      <div class="hero-stage">
        <div class="hero-orb" aria-hidden="true" :style="{ opacity: 0.35 + charge.pct / 160 }"></div>
        <div ref="eclairRef" class="eclair-cible" :class="{ 'eclair-cible--impact': impactEclair }"><EclairCharge :pct="charge.pct" :size="104" :flash="eclairFlash" /></div>
        <div class="hero-pct">
          <span class="hero-pct-valeur tabular">{{ charge.pct }}<small>%</small></span>
          <span class="hero-pct-libelle">{{ charge.pct >= 100 ? 'Capsule pleine !' : 'de charge aujourd\'hui' }}</span>
        </div>
      </div>

      <ul class="segments" aria-label="Détail de la charge">
        <li v-for="seg in charge.segments" :key="seg.cle" class="segment" :class="{ 'segment--plein': seg.valeur >= 1 }">
          <span class="segment-icone" aria-hidden="true">{{ seg.icone }}</span>
          <span class="segment-libelle">{{ seg.repos ? 'Repos' : seg.libelle }}</span>
          <span class="segment-barre"><span class="segment-remplissage" :style="{ width: Math.round(seg.valeur * 100) + '%' }"></span></span>
        </li>
      </ul>

      <div class="semaine" aria-label="Charge des 7 derniers jours">
        <div v-for="(j, i) in semaine.jours" :key="i" class="semaine-jour" :class="{ 'semaine-jour--auj': j?.aujourdHui, 'semaine-jour--charge': (j?.pct ?? 0) >= 75 }">
          <span class="semaine-barre"><span class="semaine-remplissage" :style="{ height: (j?.pct ?? 0) + '%' }"></span></span>
          <span class="semaine-lettre">{{ j ? LETTRES[j.weekday] : '·' }}</span>
        </div>
      </div>

      <div class="hero-stats-row">
        <div class="hero-chip serie-chip">
          <span class="hero-chip-icon">🔋</span>
          <span class="tabular">{{ serieAffichee }} j chargé{{ serieAffichee > 1 ? 's' : '' }} d'affilée</span>
        </div>
      </div>

      <div v-if="!ambiance.decharge && ambiance.niveau < 7" class="montee" aria-hidden="true">
        <span v-for="n in 7" :key="n" class="montee-pas" :class="{ 'montee-pas--on': n <= ambiance.niveau }">{{ n === 7 ? '⛈️' : '' }}</span>
      </div>
      <div v-else-if="!ambiance.decharge" class="montee montee--semaines" aria-hidden="true">
        <span v-for="n in 4" :key="n" class="montee-semaine" :class="{ 'montee-semaine--on': n <= ambiance.niveau - 6 }">S{{ n }}</span>
      </div>
      <p v-if="ambianceTexte" class="ambiance-ligne" :class="{ 'ambiance-ligne--decharge': ambiance.decharge }">{{ ambianceTexte }}</p>
    </section>

    <section v-if="finished" class="banner card">
      <p><strong>Programme terminé, bravo !</strong> Refais le questionnaire pour un nouveau cycle adapté à tes progrès.</p>
      <RouterLink to="/onboarding" class="btn btn-primary btn-sm">Nouveau programme</RouterLink>
    </section>

    <RouterLink to="/toi-contre-toi" class="duel-teaser card">
      <template v-if="duel?.disponible">
        <span class="duel-teaser-titre">Toi contre toi</span>
        <span class="duel-teaser-score tabular">
          <span class="duel-teaser-toi">{{ duel.gagnes }}</span>
          <span class="duel-teaser-sep">–</span>
          <span>{{ duel.perdus }}</span>
        </span>
        <span class="duel-teaser-texte">{{ duelPhrase }}</span>
      </template>
      <template v-else-if="duel">
        <span class="duel-teaser-titre">Toi contre toi</span>
        <span class="duel-teaser-texte">Ton premier duel contre toi-même arrive dans {{ duel.joursRestants }} jour{{ duel.joursRestants > 1 ? 's' : '' }}. Chaque jour chargé compte.</span>
      </template>
      <span class="duel-teaser-fleche" aria-hidden="true">→</span>
    </RouterLink>

    <RessentiDuJour :model-value="today?.feeling ?? null" @update:model-value="onFeeling" />

    <div v-if="gm.message" class="gm-message" role="status">
      <p>{{ gm.message }}</p>
      <RouterLink v-if="gm.suggestExpress && workoutItem && workoutItem.status !== 'termine'" :to="`/sport/seance/${workoutItem.refId}?express=1`" class="btn btn-game btn-sm gm-cta">
        ⚡ Séance express 10 min
      </RouterLink>
    </div>

    <!-- ── Objectifs du jour ── -->
    <section class="block">
      <div class="block-header">
        <h3 class="block-title">Tes objectifs aujourd'hui</h3>
        <span class="objectives-count tabular">{{ doneCount }}/{{ today?.items.length ?? 0 }}</span>
      </div>
      <div class="objectives-track"><div class="objectives-fill" :style="{ width: progressPct + '%' }"></div></div>
    </section>

    <section v-if="nowItem" class="now-card">
      <span class="label-eyebrow now-eyebrow">Maintenant</span>
      <div class="now-content">
        <span class="now-icon">{{ nowItem.icon }}</span>
        <div class="now-text">
          <h2 class="now-title">{{ nowItem.title }}</h2>
          <p v-if="nowItem.subtitle" class="now-subtitle">{{ nowItem.subtitle }}</p>
        </div>
      </div>
      <button class="btn btn-game now-cta" @click="openItem(nowItem)">
        {{ nowItem.type === 'workout' ? '⚡ Commencer' : 'Voir le détail' }}
      </button>
    </section>

    <section v-if="nextItems.length" class="block">
      <h3 class="block-title">Ensuite</h3>
      <ul class="next-list">
        <li v-for="item in nextItems" :key="item.id" class="next-row">
          <span class="next-icon">{{ item.icon }}</span>
          <span class="next-title">{{ item.title }}</span>
          <span class="next-time tabular">{{ item.time }}</span>
        </li>
      </ul>
    </section>

    <section class="block">
      <div class="block-header">
        <h3 class="block-title">Ta journée</h3>
        <RouterLink to="/agenda" class="btn-text">Voir l'agenda →</RouterLink>
      </div>
      <div class="card timeline-card">
        <TimelineItem
          v-for="item in today?.items ?? []"
          :key="item.id"
          :item="item"
          @open="openItem"
          @status="onStatus"
        />
      </div>
    </section>

    <ActiviteLibre :activities="today?.activities ?? []" @add="onAddActivity" @remove="onRemoveActivity" />

    <section class="block widgets-grid">
      <RouterLink to="/hydratation" class="widget card">
        <span class="widget-icon">💧</span>
        <span class="widget-value tabular">{{ (hydration.currentMl / 1000).toFixed(1) }} L</span>
        <span class="widget-label">/ {{ (hydration.goalMl / 1000).toFixed(1) }} L aujourd'hui</span>
      </RouterLink>
      <RouterLink to="/sommeil" class="widget card">
        <span class="widget-icon">🌙</span>
        <span class="widget-value tabular">{{ sleep.dureeReelleH }} h</span>
        <span class="widget-label">de sommeil cette nuit</span>
      </RouterLink>
      <RouterLink to="/habitudes" class="widget card">
        <span class="widget-icon">✅</span>
        <span class="widget-value tabular">{{ habitsDone }}/{{ habits.length }}</span>
        <span class="widget-label">habitudes aujourd'hui</span>
      </RouterLink>
    </section>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import TimelineItem from '@/components/TimelineItem.vue'
import EclairCharge from '@/components/EclairCharge.vue'
import RessentiDuJour from '@/components/RessentiDuJour.vue'
import ActiviteLibre from '@/components/ActiviteLibre.vue'
import {
  fetchUser, fetchToday, fetchHydration, fetchSleep, fetchHabits, markItemStatus,
  fetchProgramProgress, goToNextDay, goToPreviousProgramDay, saveFeeling, logActivity, deleteActivity,
  fetchCharge, fetchSemaineCharges, fetchToiContreToi,
} from '@/services/programService.js'
import { gameMasterMessage } from '@/services/coach.js'
import { planifierRappels } from '@/services/rappels.js'
import { annoncer } from '@/services/annonces.js'
import { ambiance, rafraichirAmbiance, ETAPES } from '@/services/ambiance.js'
import { useReglagesStore } from '@/stores/useReglagesStore.js'

const router = useRouter()
const reglagesStore = useReglagesStore()
const charge = ref({ pct: 0, segments: [] })
const semaine = ref({ jours: [], serie: 0 })
const duel = ref(null)
const LETTRES = ['D', 'L', 'M', 'M', 'J', 'V', 'S']
const eclairRef = ref(null)
// En aperçu (Réglages ou panneau de démo), la série affichée suit le jour choisi.
const serieAffichee = computed(() => (ambiance.apercu ? (ambiance.niveau <= 7 ? ambiance.niveau : 7 * (ambiance.niveau - 6)) : semaine.value.serie))
const eclairFlash = ref(false)

const ambianceTexte = computed(() => {
  const a = ambiance
  if (a.decharge) return `🌩️ L'orage se dissipe… Recharge ton éclair, il revient vite.`
  const suite = a.suivant ? ` · ${a.suivant.nom} dans ${a.suivant.dans} j` : ''
  if (a.niveau >= 10) return `${ETAPES[10].icone} ${ETAPES[10].titre} · niveau maximum`
  if (a.niveau >= 1) return `${ETAPES[a.niveau].icone} ${ETAPES[a.niveau].titre}${a.niveau < 7 ? ' · Mode Orage dans ' + (7 - a.niveau) + ' j' : suite}`
  return '🔋 Charge ton éclair à 75 % : chaque jour d\'affilée, l\'app s\'électrise un peu plus'
})

// Une étincelle part de la case cochée et file jusqu'à l'éclair, avec une traînée, puis un impact.
const BOLT_SVG = '<svg viewBox="0 0 100 160" width="100%" height="100%"><polygon points="64,4 12,92 46,92 30,156 90,60 55,60 76,4" fill="#FFD23F" stroke="#fff" stroke-width="6" stroke-linejoin="round"/></svg>'
// Si l'éclair du héros n'est pas à l'écran (on a défilé jusqu'à la journée), un mini-éclair
// apparaît en haut de l'écran pour recevoir l'étincelle et afficher la nouvelle charge.
function miniEclair() {
  const hud = document.createElement('div')
  hud.className = 'hud-eclair'
  hud.innerHTML = `<span class="hud-eclair-icone">${BOLT_SVG}</span><span class="hud-eclair-pct">${charge.value.pct} %</span>`
  document.body.appendChild(hud)
  setTimeout(() => { hud.querySelector('.hud-eclair-pct').textContent = `${charge.value.pct} %`; hud.classList.add('hud-eclair--maj') }, 1150)
  setTimeout(() => hud.classList.add('hud-eclair--sortie'), 2300)
  setTimeout(() => hud.remove(), 2700)
  return hud
}

function envoyerEtincelle(depuis) {
  if (!depuis || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  let cibleEl = eclairRef.value
  let rect = cibleEl?.getBoundingClientRect()
  let hud = null
  if (!rect || rect.bottom < 40 || rect.top > window.innerHeight - 40) {
    hud = miniEclair()
    cibleEl = hud.querySelector('.hud-eclair-icone')
  }
  const cible = cibleEl.getBoundingClientRect()
  const x0 = depuis.left + depuis.width / 2, y0 = depuis.top + depuis.height / 2
  const x1 = cible.left + cible.width / 2, y1 = cible.top + cible.height * 0.55
  const xm = (x0 + x1) / 2 + 70, ym = Math.min(y0, y1) - 90
  const trajet = (taille) => [
    { transform: `translate(${x0}px, ${y0}px) scale(${0.5 * taille}) rotate(0deg)`, opacity: 1 },
    { transform: `translate(${xm}px, ${ym}px) scale(${1.6 * taille}) rotate(-25deg)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${x1}px, ${y1}px) scale(${0.7 * taille}) rotate(10deg)`, opacity: 0.9 },
  ]
  const duree = 820
  // La tête : un éclair lumineux
  const tete = document.createElement('span')
  tete.className = 'etincelle-vol'
  tete.innerHTML = BOLT_SVG
  document.body.appendChild(tete)
  tete.animate(trajet(1), { duration: duree, easing: 'cubic-bezier(0.45, 0, 0.25, 1)' }).onfinish = () => {
    tete.remove()
    if (hud) hud.classList.add('hud-eclair--impact')
    impact()
  }
  // La traînée : des points qui suivent avec un léger retard
  for (let i = 1; i <= 7; i++) {
    const point = document.createElement('span')
    point.className = 'etincelle-trainee'
    document.body.appendChild(point)
    point.animate(trajet(1 - i * 0.1), { duration: duree, delay: i * 35, easing: 'cubic-bezier(0.45, 0, 0.25, 1)', fill: 'backwards' }).onfinish = () => point.remove()
  }
  // Un petit flash là où on a coché
  const depart = document.createElement('span')
  depart.className = 'etincelle-depart'
  depart.style.transform = `translate(${x0}px, ${y0}px)`
  document.body.appendChild(depart)
  setTimeout(() => depart.remove(), 500)
}

const impactEclair = ref(false)
function impact() {
  impactEclair.value = false
  requestAnimationFrame(() => { impactEclair.value = true; setTimeout(() => { impactEclair.value = false }, 650) })
  const reglages = reglagesStore.reglages
  if (reglages.vibrations) navigator.vibrate?.(25)
}
const user = ref(null)
const today = ref(null)
const hydration = ref({ currentMl: 0, goalMl: 1 })
const sleep = ref({ dureeReelleH: 0 })
const habits = ref([])
const dayNumber = ref(1)
const totalDays = ref(84)
const dateMode = ref('reel')
const finished = ref(false)
const dateLongue = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })

const canGoBack = computed(() => dayNumber.value > 1)
const canGoForward = computed(() => dayNumber.value < totalDays.value)

async function reloadAll() {
  ;[user.value, today.value, hydration.value, sleep.value, habits.value] = await Promise.all([
    fetchUser(), fetchToday(), fetchHydration(), fetchSleep(), fetchHabits(),
  ])
  planifierRappels(today.value, hydration.value, reglagesStore.reglages.rappels)
  await rechargerCharge()
}

// Recalcule l'éclair ; fête le moment où il passe à 100 %.
async function rechargerCharge() {
  const avant = charge.value.pct
  ;[charge.value, semaine.value, duel.value] = await Promise.all([fetchCharge(), fetchSemaineCharges(), fetchToiContreToi()])
  rafraichirAmbiance()
  if (charge.value.pct > avant && avant > 0) {
    eclairFlash.value = false
    requestAnimationFrame(() => { eclairFlash.value = charge.value.pct >= 100 })
  }
  if (avant > 0 && avant < 100 && charge.value.pct >= 100) {
    annoncer({ icone: '⚡', titre: 'Capsule pleine !', texte: 'Ta journée est chargée à 100 %.', grand: true })
  }
}

const duelPhrase = computed(() => {
  const d = duel.value
  if (!d?.disponible) return ''
  const contre = d.reference.court === '1re semaine' ? 'ton toi de la 1re semaine' : 'ton toi d\'il y a 4 semaines'
  if (d.gagnes > d.perdus) return `Tu bats ${contre} sur ${d.gagnes} point${d.gagnes > 1 ? 's' : ''}.`
  if (d.gagnes < d.perdus) return `${d.reference.libelle} mène encore. À toi de jouer cette semaine.`
  return `Égalité avec ${contre}. Un jour chargé de plus fera la différence.`
})

async function onNextDay() {
  const { currentDayIndex } = await goToNextDay()
  dayNumber.value = currentDayIndex + 1
  await reloadAll()
}
async function onPreviousDay() {
  const { currentDayIndex } = await goToPreviousProgramDay()
  dayNumber.value = currentDayIndex + 1
  await reloadAll()
}

onMounted(async () => {
  const [, progress] = await Promise.all([reloadAll(), fetchProgramProgress()])
  dayNumber.value = progress.currentDayIndex + 1
  totalDays.value = progress.totalDays
  dateMode.value = progress.dateMode
  finished.value = progress.finished
})

async function onFeeling(feeling) {
  today.value.feeling = await saveFeeling(feeling)
}

async function onAddActivity(activity) {
  const entry = await logActivity(activity)
  today.value.activities = [...(today.value.activities ?? []), entry]
  habits.value = await fetchHabits()
  await rechargerCharge()
}

async function onRemoveActivity(activityId) {
  await deleteActivity(activityId)
  today.value.activities = today.value.activities.filter((a) => a.id !== activityId)
  habits.value = await fetchHabits()
  await rechargerCharge()
}

const habitsDone = computed(() => habits.value.filter((h) => h.status === 'termine').length)

const workoutItem = computed(() => today.value?.items.find((i) => i.type === 'workout') ?? null)

const gm = computed(() => {
  if (!today.value) return { message: '' }
  const result = gameMasterMessage({
    currentStreak: semaine.value.serie,
    workoutDureeMin: today.value.workout?.dureeMin ?? 0,
    availableMinutesToday: null,
    feeling: today.value.feeling,
  })
  // Sans séance prévue, seul un message lié au ressenti a du sens.
  return workoutItem.value || today.value.feeling ? result : { message: '' }
})

const doneCount = computed(() => (today.value?.items ?? []).filter((i) => i.status === 'termine').length)
const progressPct = computed(() => {
  const items = today.value?.items ?? []
  if (!items.length) return 0
  return Math.round((doneCount.value / items.length) * 100)
})

const nowItem = computed(() => {
  const items = today.value?.items ?? []
  return items.find((i) => i.status === 'a_faire') ?? null
})

const nextItems = computed(() => {
  const items = today.value?.items ?? []
  const nowId = nowItem.value?.id
  const startAfter = nowId ? items.findIndex((i) => i.id === nowId) + 1 : 0
  return items.slice(startAfter).filter((i) => i.status !== 'termine').slice(0, 3)
})

function openItem(item) {
  if (item.type === 'workout' && item.refId) router.push(`/sport/seance/${item.refId}`)
  else if (item.type === 'meal' && item.refId) router.push(`/nutrition/repas/${item.refId}`)
  else if (item.type === 'hydration') router.push('/hydratation')
  else if (item.type === 'sleep') router.push('/sommeil')
}

async function onStatus(itemId, status) {
  const item = today.value.items.find((i) => i.id === itemId)
  if (item) item.status = status
  if (status === 'termine') envoyerEtincelle(document.activeElement?.getBoundingClientRect())
  await markItemStatus(itemId, status)
  setTimeout(rechargerCharge, status === 'termine' ? 600 : 0)
}
</script>

<style scoped>
.page { max-width: 640px; margin: 0 auto; padding: 0 var(--space-md) var(--space-2xl); }

/* ── Héros : carte sombre en fondu, halo rouge-jaune derrière l'éclair ── */
.hero {
  position: relative;
  margin: var(--space-sm) 0 var(--space-lg);
  padding: var(--space-md) var(--space-md) var(--space-lg);
  display: flex; flex-direction: column; align-items: center;
  background: var(--gradient-night);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-lg);
  overflow: hidden;
}
.hero::before {
  content: '';
  position: absolute; inset: 0;
  background:
    radial-gradient(90% 60% at 100% 0%, rgba(208, 37, 38, 0.30) 0%, transparent 60%),
    radial-gradient(70% 50% at 0% 100%, rgba(245, 197, 24, 0.14) 0%, transparent 65%);
  pointer-events: none;
}

.hero-topbar {
  position: relative; z-index: 2;
  width: 100%;
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  margin-bottom: var(--space-md);
}
.day-label {
  font-family: var(--font-display); font-weight: 800; font-style: italic; letter-spacing: 0.03em;
  font-size: 0.72rem; color: #fff;
  background: var(--gradient-accent);
  padding: 5px 14px;
  border-radius: var(--radius-pill);
  box-shadow: var(--shadow-game);
}
.day-nav-btn {
  width: 30px; height: 30px;
  display: flex; align-items: center; justify-content: center;
  border: 1.5px solid rgba(255,255,255,0.3); border-radius: 50%;
  background: transparent;
  color: #fff;
  font-size: var(--text-sm); font-weight: 700;
  cursor: pointer;
  transition: transform var(--transition-fast);
}
.day-nav-btn:active:not(:disabled) { transform: scale(0.9); }
.day-nav-btn:disabled { opacity: 0.3; cursor: not-allowed; }
.day-nav-btn--primary { width: auto; padding: 0 12px; border-radius: var(--radius-pill); white-space: nowrap; font-size: var(--text-xs); background: var(--color-accent); border-color: var(--color-accent); }

.hero-stage { position: relative; z-index: 2; display: flex; align-items: center; gap: var(--space-lg); margin: 4px 0 var(--space-md); }
.hero-orb {
  position: absolute; left: 52px; top: 50%;
  width: 190px; height: 190px;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(208, 37, 38, 0.7) 0%, rgba(240, 138, 28, 0.35) 45%, transparent 70%);
  border-radius: 50%;
  animation: spin-orb 3.2s ease-in-out infinite;
  pointer-events: none;
  transition: opacity 600ms ease;
}
@keyframes spin-orb { 50% { transform: translate(-50%, -50%) scale(1.1); } }
.hero-stage :deep(.eclair) { position: relative; }
.hero-pct { display: flex; flex-direction: column; }
.hero-pct-valeur { font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: 3.4rem; line-height: 1; color: #fff; letter-spacing: -0.04em; }
.hero-pct-valeur small { font-size: 1.4rem; margin-left: 2px; color: #F5C518; }
.hero-pct-libelle { font-size: var(--text-sm); color: var(--color-on-night-soft); font-weight: 600; margin-top: 4px; }

.day-date { font-size: var(--text-sm); font-weight: 700; color: #fff; text-transform: capitalize; }
.greeting { position: relative; z-index: 2; align-self: flex-start; color: #fff; font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: var(--text-lg); }

.segments { position: relative; z-index: 2; width: 100%; display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.segment { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 4px; border-radius: var(--radius-sm); background: rgba(255, 255, 255, 0.06); }
.segment--plein { background: rgba(245, 197, 24, 0.14); }
.segment-icone { font-size: 1.1rem; }
.segment-libelle { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.03em; color: #fff; }
.segment-barre { width: 100%; height: 5px; border-radius: var(--radius-pill); background: rgba(255, 255, 255, 0.14); overflow: hidden; }
.segment-remplissage { display: block; height: 100%; background: var(--gradient-brand); border-radius: inherit; transition: width 600ms var(--transition-bounce); }

.semaine { position: relative; z-index: 2; width: 100%; display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-top: var(--space-md); }
.semaine-jour { display: flex; flex-direction: column; align-items: center; gap: 4px; }
.semaine-barre { width: 14px; height: 36px; border-radius: var(--radius-pill); background: rgba(255, 255, 255, 0.1); display: flex; align-items: flex-end; overflow: hidden; }
.semaine-remplissage { display: block; width: 100%; background: linear-gradient(0deg, #D02526, #F5C518); border-radius: inherit; transition: height 600ms ease; }
.semaine-lettre { font-size: 0.66rem; font-weight: 700; color: var(--color-on-night-soft); }
.semaine-jour--auj .semaine-lettre { color: #F5C518; }
.semaine-jour--charge .semaine-barre { box-shadow: 0 0 10px rgba(245, 197, 24, 0.55); }
.eclair-cible { position: relative; }
.eclair-cible--impact { animation: impact 600ms cubic-bezier(0.3, 1.8, 0.5, 1); }
.eclair-cible--impact::after {
  content: ''; position: absolute; left: 50%; top: 55%; width: 40px; height: 40px; margin: -20px 0 0 -20px;
  border-radius: 50%; border: 3px solid #FFD23F; box-shadow: 0 0 20px #FFD23F, inset 0 0 12px #FFD23F;
  animation: onde 600ms ease-out forwards; pointer-events: none;
}
@keyframes impact { 30% { transform: scale(1.18); filter: brightness(1.8) drop-shadow(0 0 18px #FFD23F); } 100% { transform: scale(1); } }
@keyframes onde { from { transform: scale(0.4); opacity: 1; } to { transform: scale(4); opacity: 0; } }
.montee { position: relative; z-index: 2; display: flex; gap: 5px; margin-top: var(--space-md); }
.montee-pas { width: 26px; height: 6px; border-radius: var(--radius-pill); background: rgba(255, 255, 255, 0.14); font-size: 0.7rem; line-height: 6px; display: flex; justify-content: center; }
.montee-pas:last-child { width: 34px; }
.montee-semaine { padding: 2px 10px; border-radius: var(--radius-pill); font-size: 0.66rem; font-weight: 800; color: var(--color-on-night-soft); background: rgba(255, 255, 255, 0.1); }
.montee-semaine--on { color: #121110; background: linear-gradient(90deg, #FF5A4A, #FFD23F); box-shadow: 0 0 10px rgba(245, 197, 24, 0.7); }
.montee-pas--on { background: linear-gradient(90deg, #D02526, #F5C518); box-shadow: 0 0 8px rgba(245, 197, 24, 0.7); }
.ambiance-ligne { position: relative; z-index: 2; margin-top: var(--space-sm); font-size: var(--text-xs); font-weight: 700; color: #FFE27A; letter-spacing: 0.02em; text-align: center; }
.ambiance-ligne--decharge { color: var(--color-on-night-soft); font-style: italic; }

.hero-stats-row { position: relative; z-index: 2; display: flex; gap: 8px; margin-top: var(--space-md); }
.hero-chip {
  display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 13px;
  border-radius: var(--radius-pill);
  background: rgba(255, 255, 255, 0.1);
  font-size: var(--text-sm); font-weight: 700; color: #fff;
}
.hero-chip-icon { font-size: 1rem; }

/* ── Duel « Toi contre toi » ── */
.duel-teaser {
  display: grid; grid-template-columns: 1fr auto; align-items: center; gap: 4px var(--space-sm);
  padding: var(--space-md); margin-bottom: var(--space-md);
  color: var(--color-ink);
}
.duel-teaser-titre { font-family: var(--font-display); font-weight: 800; font-style: italic; text-transform: uppercase; font-size: var(--text-sm); color: var(--color-accent-ink); }
.duel-teaser-titre, .duel-teaser-texte { grid-column: 1; }
.duel-teaser-score { grid-column: 2; grid-row: 1 / 3; display: flex; align-items: baseline; gap: 6px; font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: var(--text-2xl); color: var(--color-ink-faint); }
.duel-teaser-toi { color: var(--color-accent); }
.duel-teaser-sep { font-size: var(--text-lg); }
.duel-teaser-texte { font-size: var(--text-sm); color: var(--color-ink-soft); font-weight: 500; }
.duel-teaser-fleche { display: none; }

/* ── Contenu sous le héros ────────────────────────────────────────────── */
.gm-message {
  font-size: var(--text-sm); color: var(--color-ink); font-weight: 500;
  padding: 12px var(--space-md);
  background: var(--color-surface);
  border: 1.5px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-sm);
  margin-bottom: var(--space-md);
  position: relative;
}
.gm-cta { margin-top: var(--space-sm); }
.btn-sm { padding: 8px 14px; font-size: var(--text-xs); }
.banner { padding: var(--space-md); margin-bottom: var(--space-md); display: flex; flex-direction: column; gap: var(--space-sm); align-items: flex-start; font-size: var(--text-sm); }
.challenge-block { margin-bottom: var(--space-lg); }

.block { margin-bottom: var(--space-lg); }
.block-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: var(--space-sm); }
.block-title {
  font-family: var(--font-display); font-weight: 800; font-style: italic; letter-spacing: 0.01em;
  font-size: var(--text-lg); margin-bottom: var(--space-sm);
  display: flex; align-items: center; gap: 8px;
}
.block-title::before { content: ''; width: 5px; height: 16px; background: var(--color-accent); display: inline-block; }
.block-header .block-title { margin-bottom: 0; }
.objectives-count { font-size: var(--text-sm); font-weight: 800; color: var(--color-accent-ink); }
.objectives-track { height: 12px; border-radius: var(--radius-pill); background: var(--color-surface-sunken); border: 1.5px solid var(--color-border); overflow: hidden; }
.objectives-fill {
  height: 100%;
  background: var(--gradient-accent);
  transition: width 600ms var(--transition-bounce);
}

.now-card { padding: var(--space-lg); margin-bottom: var(--space-lg); display: flex; flex-direction: column; gap: var(--space-sm); }
.now-eyebrow { color: var(--color-accent-ink); }
.now-content { display: flex; align-items: center; gap: var(--space-sm); margin-top: 4px; }
.now-icon { font-size: 2.2rem; line-height: 1; }
.now-title { font-size: var(--text-xl); }
.now-subtitle { color: var(--color-ink-soft); margin-top: 2px; font-size: var(--text-sm); font-weight: 500; }
.now-cta { align-self: flex-start; margin-top: 6px; }

.next-list { display: flex; flex-direction: column; gap: 6px; }
.next-row {
  display: flex; align-items: center; gap: 10px;
  padding: 10px var(--space-sm);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  border: 1.5px dashed var(--color-border);
}
.next-icon { font-size: 1rem; }
.next-title { flex: 1; font-size: var(--text-sm); color: var(--color-ink); font-weight: 600; }
.next-time { font-size: var(--text-xs); color: var(--color-ink-faint); font-weight: 700; }

.timeline-card { padding: var(--space-sm); }

.widgets-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--space-sm); }
.widget {
  display: flex; flex-direction: column; align-items: center; text-align: center;
  gap: 3px;
  padding: var(--space-md) var(--space-xs);
}
.widget:active { transform: translate(2px, 2px); box-shadow: none; }
.widget-icon { font-size: 1.3rem; }
.widget-value { font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: var(--text-lg); color: var(--color-ink); }
.widget-label { font-size: 0.64rem; color: var(--color-ink-faint); line-height: 1.3; font-weight: 700; text-transform: uppercase; letter-spacing: 0.02em; }

@media (prefers-reduced-motion: reduce) {
  .hero-orb { animation: none; }
}
</style>
