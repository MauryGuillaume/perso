import { createRouter, createWebHashHistory, createMemoryHistory } from 'vue-router'
import { hasStartedProgram } from '@/mock/programState.js'

const routes = [
  { path: '/', redirect: '/aujourd-hui' },
  { path: '/onboarding', name: 'Onboarding', component: () => import('@/views/OnboardingView.vue') },
  { path: '/aujourd-hui', name: 'Today', component: () => import('@/views/TodayView.vue') },
  { path: '/agenda', name: 'Agenda', component: () => import('@/views/AgendaView.vue') },
  { path: '/sport', name: 'Sport', component: () => import('@/views/SportView.vue') },
  { path: '/sport/seance/:id', name: 'WorkoutDetail', component: () => import('@/views/WorkoutDetailView.vue'), props: true },
  { path: '/nutrition', name: 'Nutrition', component: () => import('@/views/NutritionView.vue') },
  { path: '/nutrition/repas/:id', name: 'MealDetail', component: () => import('@/views/MealDetailView.vue'), props: true },
  { path: '/courses', name: 'ShoppingList', component: () => import('@/views/ShoppingListView.vue') },
  { path: '/hydratation', name: 'Hydration', component: () => import('@/views/HydrationView.vue') },
  { path: '/sommeil', name: 'Sleep', component: () => import('@/views/SleepView.vue') },
  { path: '/habitudes', name: 'Habits', component: () => import('@/views/HabitsView.vue') },
  { path: '/progression', name: 'Progress', component: () => import('@/views/ProgressView.vue') },
  { path: '/profil', name: 'Profile', component: () => import('@/views/ProfileView.vue') },
  { path: '/reglages', name: 'Settings', component: () => import('@/views/ReglagesView.vue') },
  { path: '/a-propos', name: 'About', component: () => import('@/views/AProposView.vue') },

  { path: '/toi-contre-toi', name: 'Duel', component: () => import('@/views/ToiContreToiView.vue') },

  { path: '/:pathMatch(.*)*', redirect: '/aujourd-hui' },
]

const router = createRouter({
  // La démo publiée en page web (artefact) n'a pas le droit de toucher à l'adresse : historique en mémoire.
  history: import.meta.env.VITE_DEMO ? createMemoryHistory() : createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

// Premier lancement : tant qu'aucun programme n'est démarré (questionnaire ou profil démo), on
// accueille l'utilisateur sur l'onboarding plutôt que sur un programme qui n'est pas le sien.
const PAGES_LIBRES = new Set(['Onboarding', 'About'])
router.beforeEach((to) => {
  if (!hasStartedProgram() && !PAGES_LIBRES.has(to.name)) return { name: 'Onboarding' }
})

export default router
