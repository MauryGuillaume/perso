<template>
  <transition name="annonce">
    <div v-if="annonces.courante" :key="annonces.courante.id" class="annonce" role="status" @click="fermerAnnonce">
      <span class="annonce-icone" aria-hidden="true">{{ annonces.courante.icone }}</span>
      <div class="annonce-texte">
        <p class="annonce-titre">{{ annonces.courante.titre }}</p>
        <p v-if="annonces.courante.texte" class="annonce-detail">{{ annonces.courante.texte }}</p>
      </div>
    </div>
  </transition>
</template>

<script setup>
import { annonces, fermerAnnonce } from '@/services/annonces.js'
</script>

<style scoped>
.annonce {
  position: fixed; left: 50%; top: max(16px, env(safe-area-inset-top)); z-index: 60;
  transform: translateX(-50%);
  width: min(420px, calc(100vw - 32px));
  display: flex; align-items: center; gap: 12px;
  padding: 12px 16px;
  background: var(--gradient-night); color: #fff;
  border-radius: var(--radius-md); box-shadow: var(--shadow-lg);
  border: 1px solid rgba(245, 197, 24, 0.35);
  cursor: pointer;
}
.annonce-icone { font-size: 1.6rem; }
.annonce-titre { font-weight: 800; font-style: italic; text-transform: uppercase; letter-spacing: -0.01em; }
.annonce-detail { font-size: var(--text-sm); color: var(--color-on-night-soft); }
.annonce-enter-active, .annonce-leave-active { transition: opacity 220ms ease, transform 260ms var(--transition-bounce); }
.annonce-enter-from, .annonce-leave-to { opacity: 0; transform: translate(-50%, -12px); }
</style>
