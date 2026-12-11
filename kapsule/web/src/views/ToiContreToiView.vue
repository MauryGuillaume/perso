<template>
  <div class="page" v-if="duel">
    <header class="page-header">
      <h1>Toi contre toi</h1>
      <p class="sous-titre">Ta semaine face à toi-même, il y a 4 semaines. Le seul adversaire qui compte.</p>
    </header>

    <template v-if="duel.disponible">
      <section class="tableau">
        <div class="camp camp--toi">
          <span class="camp-nom">Toi<br />cette semaine</span>
          <span class="camp-score tabular">{{ duel.gagnes }}</span>
        </div>
        <span class="vs" aria-hidden="true">VS</span>
        <div class="camp">
          <span class="camp-nom">{{ duel.reference.libelle.replace('Toi ', 'Toi\n') }}</span>
          <span class="camp-score camp-score--ancien tabular">{{ duel.perdus }}</span>
        </div>
        <p class="verdict">{{ verdict }}</p>
      </section>

      <button type="button" class="btn btn-primary partager" @click="partager">📤 Partager ma semaine</button>
      <p v-if="partageMsg" class="partage-msg" role="status">{{ partageMsg }}</p>

      <ul class="lignes">
        <li v-for="l in duel.lignes" :key="l.cle" class="ligne card" :class="`ligne--${l.resultat}`">
          <span class="ligne-icone" aria-hidden="true">{{ l.icone }}</span>
          <span class="ligne-libelle">{{ l.libelle }}</span>
          <span class="ligne-valeurs tabular">
            <strong>{{ l.texteA }}</strong>
            <span class="ligne-avant">{{ duel.reference.court }} : {{ l.texteB }}</span>
          </span>
          <span class="ligne-badge" :aria-label="BADGES[l.resultat].aria">{{ BADGES[l.resultat].texte }}</span>
        </li>
      </ul>
    </template>

    <section v-else class="attente card">
      <EclairCharge :pct="Math.round((14 - duel.joursRestants) / 14 * 100)" :size="70" />
      <div>
        <p class="attente-titre">Premier duel dans {{ duel.joursRestants }} jour{{ duel.joursRestants > 1 ? 's' : '' }}</p>
        <p class="attente-texte">Dès ta 3e semaine, Kapsule compare chaque semaine à ta 1re, puis à toi il y a 4 semaines. Pour l'instant : {{ duel.maintenant.chargeMoy }} % de charge moyenne et {{ duel.maintenant.seances }} séance{{ duel.maintenant.seances > 1 ? 's' : '' }} sur 7 jours.</p>
      </div>
    </section>

    <section class="block">
      <h3 class="block-title">Comment ça marche</h3>
      <div class="explication card">
        <p><strong>⚡ Chaque jour, ton éclair se charge</strong> en 4 parts : bouger, manger, boire, dormir. À 75 %, la journée compte comme chargée.</p>
        <p><strong>🆚 Chaque semaine, tu affrontes toi-même</strong> il y a 4 semaines, sur la charge, la régularité, l'eau, le sommeil, les records et le poids. Un point par ligne gagnée.</p>
        <p><strong>Pas de niveau à atteindre, pas de classement</strong> : juste toi, en mieux.</p>
      </div>
    </section>

    <!-- Victoire de la semaine : écran K.O. (une fois par semaine) -->
    <transition name="ko">
      <div v-if="ko" class="ko" role="dialog" aria-modal="true" aria-labelledby="ko-titre" @click.self="fermerKo">
        <div class="ko-contenu">
          <p id="ko-titre" class="ko-titre">K.O.</p>
          <div class="ko-scores">
            <span class="ko-toi tabular">{{ duel.gagnes }}</span>
            <span class="ko-ancien tabular" aria-hidden="true">
              <span class="ko-moitie ko-moitie--haut">{{ duel.perdus }}</span>
              <span class="ko-moitie ko-moitie--bas">{{ duel.perdus }}</span>
            </span>
          </div>
          <p class="ko-texte">Tu mets K.O. {{ duel.reference.court === '1re semaine' ? 'ton toi de la 1re semaine' : 'ton toi d\'il y a 4 semaines' }}, {{ duel.gagnes }} à {{ duel.perdus }}.</p>
          <div class="ko-actions">
            <button type="button" class="btn btn-primary" @click="partager">📤 Partager</button>
            <button type="button" class="btn btn-ghost" @click="fermerKo">Continuer</button>
          </div>
        </div>
      </div>
    </transition>

    <RouterLink to="/progression" class="lien card">
      <span aria-hidden="true">📈</span>
      <span class="lien-libelle">Poids, records et toute la progression</span>
      <span aria-hidden="true">→</span>
    </RouterLink>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import EclairCharge from '@/components/EclairCharge.vue'
import { fetchToiContreToi, fetchUser } from '@/services/programService.js'
import { partagerCarteSemaine } from '@/services/carteSemaine.js'
import { readJson, writeJson } from '@/mock/localStore.js'
import { jouerSon, jouerGrondement, vibrer } from '@/services/retours.js'

const duel = ref(null)
const prenom = ref('')
const ko = ref(false)
const partageMsg = ref('')

onMounted(async () => {
  duel.value = await fetchToiContreToi()
  prenom.value = (await fetchUser()).prenom ?? ''
  // Écran K.O. : une fois par semaine de programme, quand tu bats ton ancien toi.
  const d = duel.value
  if (d.disponible && d.gagnes > d.perdus && readJson('koVu', null) !== d.semaine) {
    ko.value = true
    writeJson('koVu', d.semaine)
    const reglages = readJson('reglages', {})
    if (reglages.sons !== false) { jouerGrondement(); setTimeout(() => jouerSon('victoire'), 350) }
    if (reglages.vibrations !== false) vibrer([80, 40, 160])
  }
})

function fermerKo() { ko.value = false }

async function partager() {
  const resultat = await partagerCarteSemaine(duel.value, prenom.value)
  partageMsg.value = resultat === 'telecharge' ? 'Image enregistrée dans tes téléchargements.' : ''
}

const BADGES = {
  gagne: { texte: '▲', aria: 'Gagné' },
  perdu: { texte: '▼', aria: 'Perdu' },
  egal: { texte: '=', aria: 'Égalité' },
}

const verdict = computed(() => {
  const d = duel.value
  if (!d?.disponible) return ''
  if (d.gagnes > d.perdus) return `Victoire ${d.gagnes} à ${d.perdus} : tu es plus fort qu'il y a un mois.`
  if (d.gagnes < d.perdus) return `${d.perdus} à ${d.gagnes} pour ton ancien toi. Il te reste la semaine pour le rattraper.`
  return `Égalité ${d.gagnes} partout. Un jour chargé de plus et c'est gagné.`
})
</script>

<style scoped>
.page { max-width: 560px; margin: 0 auto; padding: var(--space-lg) var(--space-md) var(--space-2xl); }
.page-header { margin-bottom: var(--space-lg); }
.page-header h1 { font-size: var(--text-2xl); }
.sous-titre { color: var(--color-ink-soft); font-size: var(--text-sm); margin-top: 4px; }

.tableau {
  position: relative; overflow: hidden;
  display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: var(--space-sm);
  padding: var(--space-lg) var(--space-md);
  background: var(--gradient-night); color: #fff;
  border-radius: var(--radius-lg); box-shadow: var(--shadow-lg);
  margin-bottom: var(--space-lg);
}
.tableau::before {
  content: ''; position: absolute; inset: 0; pointer-events: none;
  background: radial-gradient(60% 80% at 0% 50%, rgba(208, 37, 38, 0.35), transparent 70%);
}
.camp { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; text-align: center; }
.camp-nom { font-size: 0.72rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--color-on-night-soft); white-space: pre-line; }
.camp-score { font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: 3.2rem; line-height: 1; color: var(--color-on-night-soft); }
.camp--toi .camp-nom { color: #fff; }
.camp--toi .camp-score { background: linear-gradient(0deg, #D02526, #F5C518); -webkit-background-clip: text; background-clip: text; color: transparent; }
.vs { position: relative; font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: var(--text-lg); color: #F5C518; }
.verdict { position: relative; grid-column: 1 / -1; text-align: center; font-size: var(--text-sm); font-weight: 600; margin-top: var(--space-sm); }

.partager { width: 100%; margin-bottom: var(--space-sm); }
.partage-msg { text-align: center; font-size: var(--text-sm); color: var(--color-ink-soft); margin-bottom: var(--space-sm); }
.lignes { display: flex; flex-direction: column; gap: 8px; margin-bottom: var(--space-lg); }
.ligne { display: grid; grid-template-columns: auto 1fr auto auto; align-items: center; gap: var(--space-sm); padding: 12px var(--space-md); }
.ligne-icone { font-size: 1.2rem; }
.ligne-libelle { font-weight: 600; font-size: var(--text-sm); }
.ligne-valeurs { display: flex; flex-direction: column; align-items: flex-end; }
.ligne-valeurs strong { font-size: var(--text-base); }
.ligne-avant { font-size: var(--text-xs); color: var(--color-ink-faint); }
.ligne-badge { width: 28px; height: 28px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 0.8rem; font-weight: 800; background: var(--color-surface-sunken); color: var(--color-ink-faint); }
.ligne--gagne .ligne-badge { background: var(--color-ok-soft); color: var(--color-ok-ink); }
.ligne--perdu .ligne-badge { background: var(--color-accent-soft); color: var(--color-accent-ink); }

.attente { display: flex; align-items: center; gap: var(--space-md); padding: var(--space-lg); margin-bottom: var(--space-lg); background: var(--gradient-night); color: #fff; }
.attente-titre { font-family: var(--font-display); font-weight: 800; font-style: italic; text-transform: uppercase; font-size: var(--text-lg); }
.attente-texte { font-size: var(--text-sm); color: var(--color-on-night-soft); margin-top: 4px; }

.block { margin-bottom: var(--space-lg); }
.block-title { font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: var(--text-lg); margin-bottom: var(--space-sm); }
.explication { padding: var(--space-md); display: flex; flex-direction: column; gap: 10px; font-size: var(--text-sm); color: var(--color-ink-soft); }
.explication strong { color: var(--color-ink); }
.ko {
  position: fixed; inset: 0; z-index: 80;
  display: flex; align-items: center; justify-content: center; padding: var(--space-lg);
  background: radial-gradient(circle at 50% 40%, rgba(208, 37, 38, 0.55), rgba(10, 9, 8, 0.92) 70%);
  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px);
}
.ko-contenu { text-align: center; color: #fff; display: flex; flex-direction: column; align-items: center; gap: var(--space-md); }
.ko-titre {
  font-family: var(--font-display); font-weight: 900; font-style: italic; font-size: 6.5rem; line-height: 0.9; letter-spacing: -0.05em;
  background: linear-gradient(0deg, #D02526, #F08A1C 50%, #FFE27A); -webkit-background-clip: text; background-clip: text; color: transparent;
  filter: drop-shadow(0 0 24px rgba(245, 197, 24, 0.6));
  animation: ko-impact 700ms cubic-bezier(0.2, 1.6, 0.4, 1) both;
}
@keyframes ko-impact { 0% { transform: scale(3) rotate(-8deg); opacity: 0; } 60% { transform: scale(0.92) rotate(2deg); opacity: 1; } 100% { transform: scale(1) rotate(-3deg); } }
.ko-scores { display: flex; align-items: center; gap: var(--space-xl); font-family: var(--font-display); font-weight: 800; font-style: italic; font-size: 5rem; line-height: 1; }
.ko-toi { color: #FFD23F; animation: ko-impact 700ms 150ms cubic-bezier(0.2, 1.6, 0.4, 1) both; }
.ko-ancien { position: relative; display: inline-block; width: 0.7em; height: 1em; color: #8A8576; }
.ko-moitie { position: absolute; inset: 0; }
.ko-moitie--haut { clip-path: polygon(0 0, 100% 0, 100% 38%, 55% 52%, 30% 44%, 0 58%); animation: fissure-haut 900ms 600ms ease-in forwards; }
.ko-moitie--bas { clip-path: polygon(0 58%, 30% 44%, 55% 52%, 100% 38%, 100% 100%, 0 100%); animation: fissure-bas 900ms 600ms ease-in forwards; }
@keyframes fissure-haut { to { transform: translate(-10px, -14px) rotate(-14deg); opacity: 0.5; } }
@keyframes fissure-bas { to { transform: translate(8px, 22px) rotate(12deg); opacity: 0.35; } }
.ko-texte { font-size: var(--text-lg); font-weight: 700; max-width: 320px; }
.ko-actions { display: flex; gap: var(--space-sm); }
.ko-actions .btn-ghost { background: rgba(255, 255, 255, 0.12); color: #fff; }
.ko-enter-active, .ko-leave-active { transition: opacity 250ms ease; }
.ko-enter-from, .ko-leave-to { opacity: 0; }

.lien { display: flex; align-items: center; gap: var(--space-sm); padding: var(--space-md); color: var(--color-ink); font-weight: 600; }
.lien-libelle { flex: 1; }
</style>
