import { LOGO } from '@/chemins.js'

// Carte image « Toi contre toi » de la semaine (1080 × 1350), à partager ou télécharger.
// Dessinée en canvas : aucune illustration à produire.
function chargerImage(src) {
  return new Promise((ok) => { const img = new Image(); img.onload = () => ok(img); img.onerror = () => ok(null); img.src = src })
}

export async function creerCarteSemaine(duel, prenom = '') {
  const W = 1080, H = 1350
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const g = c.getContext('2d')
  const police = (taille, poids = 800, italique = true) => `${italique ? 'italic ' : ''}${poids} ${taille}px Inter, system-ui, sans-serif`
  const degrade = (x0, y0, x1, y1) => { const d = g.createLinearGradient(x0, y0, x1, y1); d.addColorStop(0, '#D02526'); d.addColorStop(0.55, '#F08A1C'); d.addColorStop(1, '#F5C518'); return d }

  // Fond graphite + halos
  g.fillStyle = '#1A1916'; g.fillRect(0, 0, W, H)
  const halo = g.createRadialGradient(W, 0, 0, W, 0, 900); halo.addColorStop(0, 'rgba(208,37,38,0.45)'); halo.addColorStop(1, 'rgba(208,37,38,0)')
  g.fillStyle = halo; g.fillRect(0, 0, W, H)
  const halo2 = g.createRadialGradient(0, H, 0, 0, H, 800); halo2.addColorStop(0, 'rgba(245,197,24,0.22)'); halo2.addColorStop(1, 'rgba(245,197,24,0)')
  g.fillStyle = halo2; g.fillRect(0, 0, W, H)

  const logo = await chargerImage(LOGO)
  if (logo) { g.save(); g.beginPath(); g.roundRect(80, 80, 110, 110, 26); g.clip(); g.drawImage(logo, 80, 80, 110, 110); g.restore() }
  g.fillStyle = '#fff'; g.font = police(52); g.fillText('KAPSULE', 215, 140)
  g.fillStyle = '#C9C3B3'; g.font = police(28, 600, false); g.fillText('Ton rituel quotidien en une capsule par jour', 215, 182)

  g.fillStyle = degrade(80, 0, 1000, 0); g.font = police(96); g.fillText('TOI CONTRE TOI', 80, 330)
  g.fillStyle = '#C9C3B3'; g.font = police(32, 600, false)
  g.fillText(`${prenom || 'Moi'} cette semaine  vs  ${duel.reference.court === '1re semaine' ? 'ma 1re semaine' : 'moi il y a 4 semaines'}`, 80, 385)

  // Score
  g.textAlign = 'center'
  g.fillStyle = degrade(0, 600, 0, 440); g.font = police(200); g.fillText(String(duel.gagnes), 300, 600)
  g.fillStyle = '#F5C518'; g.font = police(64); g.fillText('VS', 540, 560)
  g.fillStyle = '#6E6A5F'; g.font = police(200); g.fillText(String(duel.perdus), 780, 600)
  g.textAlign = 'left'

  // Lignes
  let y = 720
  for (const l of duel.lignes) {
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.roundRect(80, y - 50, 920, 70, 20); g.fill()
    g.fillStyle = '#F4F1E8'; g.font = police(32, 600, false); g.fillText(`${l.icone}  ${l.libelle}`, 110, y - 2)
    g.textAlign = 'right'
    g.font = police(30, 800, false); g.fillText(l.texteA, 850, y - 16)
    g.fillStyle = '#ABA596'; g.font = police(20, 600, false); g.fillText(`avant : ${l.texteB}`, 850, y + 10)
    g.textAlign = 'center'
    g.fillStyle = l.resultat === 'gagne' ? '#6CC581' : l.resultat === 'perdu' ? '#FF6B5B' : '#ABA596'
    g.font = police(34, 800, false); g.fillText(l.resultat === 'gagne' ? '▲' : l.resultat === 'perdu' ? '▼' : '=', 940, y - 2)
    g.textAlign = 'left'
    y += 80
  }
  g.fillStyle = '#ABA596'; g.font = police(26, 600, false); g.fillText('Mon seul adversaire, c\'est moi d\'avant. ⚡', 80, H - 70)

  return new Promise((ok) => c.toBlob(ok, 'image/png'))
}

export async function partagerCarteSemaine(duel, prenom) {
  const blob = await creerCarteSemaine(duel, prenom)
  const fichier = new File([blob], 'kapsule-toi-contre-toi.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [fichier] })) {
    try { await navigator.share({ files: [fichier], title: 'Toi contre toi', text: `${duel.gagnes} à ${duel.perdus} contre moi d'il y a 4 semaines ⚡ #Kapsule` }); return 'partage' } catch { return 'annule' }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = fichier.name; a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  return 'telecharge'
}
