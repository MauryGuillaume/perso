import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import { fileURLToPath, URL } from 'node:url'

// Démo en page web (artefact) : `npm run build:demo` → chemins relatifs, pas de PWA, panneau de démo.
const DEMO = Boolean(process.env.VITE_DEMO)

export default defineConfig({
  base: DEMO ? './' : '/',
  plugins: [
    vue(),
    VitePWA({
      disable: DEMO,
      registerType: 'autoUpdate',
      manifest: {
        name: 'Kapsule',
        short_name: 'Kapsule',
        description: 'Ton rituel quotidien en une capsule par jour',
        theme_color: '#33312D',
        background_color: '#403E39',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'fr',
        start_url: './',
        icons: [
          { src: 'favicon.png', sizes: '32x32', type: 'image/png' },
          { src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icone-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icone-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // webp inclus : les illustrations du personnage et des compagnons marchent hors ligne.
        globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff2}'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
