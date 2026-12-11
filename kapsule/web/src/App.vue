<template>
  <div class="shell" :class="{ 'shell--demo': DEMO }">
    <!-- Nav desktop (sidebar) -->
    <a href="#contenu" class="skip-link">Aller au contenu</a>
    <aside v-if="showNav" class="side-nav">
      <div class="brand">
        <img class="brand-mark" :src="LOGO" alt="" width="38" height="38" />
        <span class="brand-text">
          <span class="brand-name">KAPSULE</span>
          <span class="brand-tagline">Ton rituel quotidien en une capsule par jour</span>
        </span>
      </div>
      <nav class="nav-list" aria-label="Navigation principale">
        <RouterLink v-for="item in navItems" :key="item.name" :to="item.to" class="nav-link" active-class="nav-link--active">
          <span class="nav-icon" aria-hidden="true" v-html="item.icon"></span>
          {{ item.label }}
        </RouterLink>
      </nav>
    </aside>

    <main id="contenu" class="content" :class="{ 'content--sans-nav': !showNav }" tabindex="-1">
      <RouterView v-slot="{ Component, route }">
        <transition name="page" mode="out-in">
          <component :is="Component" :key="route.path" />
        </transition>
      </RouterView>
    </main>

    <!-- Nav mobile (bottom bar) -->
    <nav v-if="showNav" class="bottom-nav" aria-label="Navigation principale">
      <RouterLink v-for="item in navItems" :key="item.name" :to="item.to" class="bottom-link" active-class="bottom-link--active">
        <span class="bottom-icon-wrap" aria-hidden="true">
          <span class="nav-icon" v-html="item.icon"></span>
        </span>
        <span class="bottom-label">{{ item.label }}</span>
      </RouterLink>
    </nav>

    <Annonce />
    <Meteo />
    <OrageFlash />
    <DemoPanneau v-if="DEMO" />
  </div>
</template>

<script setup>
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { LOGO } from '@/chemins.js'
import Annonce from '@/components/Annonce.vue'
import OrageFlash from '@/components/OrageFlash.vue'
import Meteo from '@/components/Meteo.vue'
import DemoPanneau from '@/components/DemoPanneau.vue'
const DEMO = Boolean(import.meta.env.VITE_DEMO)
import { rafraichirAmbiance } from '@/services/ambiance.js'
import { hasStartedProgram } from '@/mock/programState.js'

const route = useRoute()
const router = useRouter()
// L'ambiance (Étincelle, Orage…) suit la série : recalculée au lancement et à chaque page.
onMounted(rafraichirAmbiance)
router.afterEach(() => rafraichirAmbiance())
// Pas de barre de navigation pendant le tout premier questionnaire : elle mènerait nulle part.
const showNav = computed(() => route.name !== 'Onboarding' || hasStartedProgram())

const navItems = [
  { name: 'Today', to: '/aujourd-hui', label: 'Jour', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke-linecap="round"/></svg>' },
  { name: 'Sport', to: '/sport', label: 'Sport', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M6.5 6.5l11 11M4 9l3-3M17 20l3-3M2.5 10.5l3-3 3 3-3 3-3-3zM15.5 13.5l3-3 3 3-3 3-3-3z" stroke-linecap="round" stroke-linejoin="round"/></svg>' },
  { name: 'Nutrition', to: '/nutrition', label: 'Nutrition', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3c-1 3-4 4-4 8a4 4 0 008 0c0-4-3-5-4-8z"/><path d="M12 15v6M9 21h6" stroke-linecap="round"/></svg>' },
  { name: 'Duel', to: '/toi-contre-toi', label: 'Duel', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M13 2.5L5 13.5h6l-1 8 8-11h-6l1-8z" stroke-linejoin="round"/></svg>' },
  { name: 'Profile', to: '/profil', label: 'Profil', icon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.6-3.6 4.6-5.5 7.5-5.5s5.9 1.9 7.5 5.5" stroke-linecap="round"/></svg>' },
]
</script>

<style scoped>
.shell {
  display: flex;
  min-height: 100dvh;
}

/* ── Sidebar (desktop) ─────────────────────────────────────────────── */
.side-nav {
  display: none;
  width: 240px;
  flex-shrink: 0;
  flex-direction: column;
  gap: var(--space-xl);
  padding: var(--space-lg) var(--space-md);
  background: transparent;
  border-right: none;
  position: sticky; top: 0; height: 100dvh;
}
.brand { display: flex; align-items: center; gap: 11px; padding: 0 var(--space-sm); }
.brand-mark {
  width: 38px; height: 38px; flex-shrink: 0;
  display: block; object-fit: cover;
  border-radius: 12px;
  box-shadow: var(--shadow-game);
}
.brand-text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.brand-tagline { font-size: 0.6875rem; line-height: 1.25; color: var(--color-ink-faint); font-weight: 600; }
.brand-name { font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: 1.25rem; letter-spacing: -0.02em; text-transform: uppercase; color: var(--color-ink); }

.nav-list { display: flex; flex-direction: column; gap: 4px; }
.nav-link {
  position: relative;
  display: flex; align-items: center; gap: 13px;
  padding: 12px var(--space-md);
  border-radius: var(--radius-pill);
  color: var(--color-ink-faint);
  font-weight: 600;
  font-size: var(--text-sm);
  transition: background var(--transition-base), color var(--transition-fast);
}
.nav-link:hover { background: var(--color-surface); color: var(--color-ink); }
.nav-link:active { transform: scale(0.98); }
.nav-link--active {
  background: var(--gradient-accent);
  color: var(--color-on-accent);
  font-weight: 700;
  box-shadow: var(--shadow-game);
}
.nav-icon { width: 20px; height: 20px; flex-shrink: 0; display: inline-flex; }
.nav-icon :deep(svg) { width: 100%; height: 100%; transition: transform var(--transition-bounce); }
.nav-link--active .nav-icon :deep(svg) { transform: scale(1.08); }

.content { flex: 1; min-width: 0; padding-bottom: 96px; background: transparent; outline: none; }
.content--sans-nav { padding-bottom: 0; }
.shell--demo .content { padding-bottom: 170px; }
@media (min-width: 900px) { .shell--demo .content { padding-bottom: 60px; } }
.skip-link {
  position: absolute; left: 8px; top: -60px; z-index: 50;
  padding: 10px 14px; background: var(--color-accent); color: #fff; font-weight: 700; border-radius: var(--radius-sm);
}
.skip-link:focus { top: 8px; }

/* ── Bottom nav (mobile) ───────────────────────────────────────────── */
.bottom-nav {
  position: fixed;
  bottom: 0; left: 0; right: 0;
  display: flex;
  justify-content: space-around;
  align-items: flex-end;
  padding: 8px 6px calc(8px + env(safe-area-inset-bottom));
  background: color-mix(in srgb, var(--color-surface) 86%, transparent);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  backdrop-filter: blur(16px) saturate(1.4);
  border-top: none;
  box-shadow: 0 -10px 28px -14px rgba(26, 26, 33, 0.22);
  z-index: 20;
}
.bottom-link {
  position: relative;
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: 2px 10px;
  color: var(--color-ink-faint);
  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  border-radius: var(--radius-sm);
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
  transition: color var(--transition-fast);
}
.bottom-link:active { transform: scale(0.92); }
.bottom-icon-wrap {
  position: relative;
  width: 54px; height: 30px;
  display: flex; align-items: center; justify-content: center;
  border-radius: var(--radius-pill);
  transition: background var(--transition-bounce), transform var(--transition-bounce);
}
.nav-icon :deep(svg) { transition: transform var(--transition-bounce), stroke var(--transition-fast); }
.bottom-link--active { color: var(--color-accent-ink); }
.bottom-link--active .bottom-icon-wrap {
  background: var(--gradient-accent);
  color: var(--color-on-accent);
  box-shadow: var(--shadow-game);
  transform: translateY(-2px);
}
.bottom-link--active .nav-icon :deep(svg) { transform: scale(1.05); }

@media (prefers-reduced-motion: reduce) {
  .bottom-link:active { transform: none; }
  .bottom-link--active .bottom-icon-wrap,
  .bottom-link--active .nav-icon :deep(svg) { transform: none; }
}

@media (min-width: 900px) {
  .side-nav { display: flex; }
  .bottom-nav { display: none; }
  .content { padding-bottom: 0; }
}

/* ── Transition entre pages ────────────────────────────────────────── */
.page-enter-active,
.page-leave-active {
  transition: opacity 200ms cubic-bezier(0.34, 1, 0.64, 1), transform 200ms cubic-bezier(0.34, 1, 0.64, 1);
}
.page-enter-from { opacity: 0; transform: translateY(10px); }
.page-leave-to { opacity: 0; transform: translateY(-6px); }

@media (prefers-reduced-motion: reduce) {
  .page-enter-active, .page-leave-active { transition: opacity 90ms linear; }
  .page-enter-from, .page-leave-to { transform: none; }
}
</style>
