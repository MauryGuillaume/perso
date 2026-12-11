/* jeu.js — affichage commun d'une partie Buzzup, pour l'écran de l'hôte (app-ecrans.js) et la page des joueurs (jouer.js).
   Question, chrono, réponses, classement animé, équipes, podium, image de partage. Aucune donnée affichée sans esc().
   Couleurs : uniquement les jetons d'univers.css (classes de app.css ; l'image de partage lit les jetons calculés). */
'use strict';
(function () {
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const AVATARS = { chat: '🐱', chien: '🐶', lapin: '🐰', renard: '🦊', ours: '🐻', panda: '🐼', koala: '🐨', tigre: '🐯', lion: '🦁', grenouille: '🐸', singe: '🐵', chouette: '🦉' };
  const ICONES = { etoile: '⭐', coeur: '❤️', cinema: '🎬', musique: '🎵', anime: '🎌', mode: '👗', people: '🌟', serie: '📺', sport: '⚽', monde: '🌍', manette: '🎮', maison: '🏠' };
  const NOMS_ICONES = { etoile: 'Étoile', coeur: 'Cœur', cinema: 'Cinéma', musique: 'Musique', anime: 'Animé', mode: 'Mode', people: 'People', serie: 'Série', sport: 'Sport', monde: 'Monde', manette: 'Manette', maison: 'Maison' };
  const LETTRES = ['A', 'B', 'C', 'D'];
  const moinsDeMouvement = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const avatar = a => AVATARS[a] || '🙂';
  const points = n => `${n > 0 ? '+' : ''}${Number(n).toLocaleString('fr-FR')}`;
  const nombre = n => Number(n || 0).toLocaleString('fr-FR');
  const rangTexte = r => r === 1 ? '1er' : r + 'e';

  /* Horloge : décalage entre le serveur et l'appareil, recalé à chaque état reçu */
  let decalage = 0;
  const recaler = etat => { if (etat && etat.partie && etat.partie.maintenant) decalage = new Date(etat.partie.maintenant).getTime() - Date.now(); };
  const maintenant = () => Date.now() + decalage;

  /** Chrono : barre de progression et secondes restantes, mises à jour jusqu'à la fin. */
  let minuterie = null;
  function chrono(conteneur, fin, duree) {
    clearInterval(minuterie);
    const barre = conteneur.querySelector('.progres > i'), sec = conteneur.querySelector('.chrono-sec');
    const tic = () => {
      const reste = Math.max(0, new Date(fin).getTime() - maintenant());
      if (barre) barre.style.width = Math.min(100, (reste / (duree * 1000)) * 100) + '%';
      if (sec) sec.textContent = Math.ceil(reste / 1000);
      if (reste <= 0) clearInterval(minuterie);
    };
    tic();
    minuterie = setInterval(tic, 200);
  }
  const arreterChrono = () => clearInterval(minuterie);

  /** Les réponses A B C D. mode : 'jouer' (boutons), 'voir' (lecture), 'correction' (bonne réponse en avant). */
  function reponses(etat, { mode, moi }) {
    const q = etat.question;
    const mienne = moi && etat.resultats && etat.resultats[moi] ? etat.resultats[moi].choix : null;
    const bonne = etat.correction ? etat.correction.bonne : null;
    return `<div class="reponses${q.choix.length > 2 ? '' : ' reponses-2'}">${q.choix.map((c, i) => {
      const classes = ['reponse', 'rep-' + i];
      if (bonne !== null) classes.push(i === bonne ? 'rep-bonne' : 'rep-fausse');
      if (mienne === i) classes.push('rep-mienne');
      const contenu = `<span class="rep-lettre" aria-hidden="true">${LETTRES[i]}</span><span class="rep-texte">${esc(c)}</span>${mienne === i ? '<span class="rep-moi">Ton choix</span>' : ''}`;
      return mode === 'jouer' && mienne === null
        ? `<button type="button" class="${classes.join(' ')}" data-choix="${i}">${contenu}</button>`
        : `<div class="${classes.join(' ')}">${contenu}</div>`;
    }).join('')}</div>`;
  }

  /** Bloc question : numéro, chrono, texte. */
  function entete(etat) {
    const p = etat.partie, q = etat.question;
    return `<div class="question-haut"><span class="pastille">Question ${esc(q.num)} / ${esc(p.nb_questions)}</span>${q.theme ? ` <span class="pastille pastille-theme">${esc(q.theme)}</span>` : ''}
        ${etat.partie.etat === 'question' ? `<span class="chrono" aria-label="Secondes restantes"><span class="chrono-sec">${esc(p.duree_s)}</span> s</span>` : ''}</div>
      ${etat.partie.etat === 'question' ? '<div class="progres chrono-barre"><i></i></div>' : ''}
      <h2 class="question-texte">${esc(q.texte)}</h2>`;
  }

  /** Classement animé : chaque ligne part de son rang d'avant et glisse jusqu'au nouveau. */
  function classement(etat, { max = 10, moi } = {}) {
    const l = (etat.classement || []).slice(0, max);
    if (!l.length) return '<p class="vide sans-image">Personne au classement.</p>';
    return `<ol class="classement">${l.map(j => `<li class="ligne classe-ligne${j.id === moi ? ' classe-moi' : ''}" data-avant="${esc(j.rang_avant)}" data-rang="${esc(j.rang)}">
        <span class="classe-rang">${esc(j.rang)}</span><span class="classe-avatar" aria-hidden="true">${avatar(j.avatar)}</span>
        <span class="pousse"><strong>${esc(j.pseudo)}</strong>${j.equipe && etat.partie.nb_equipes ? ` <span class="pastille equipe-${esc(j.equipe)}">${esc(nomEquipe(etat, j.equipe))}</span>` : ''}</span>
        ${j.gain ? `<span class="classe-gain${j.gain < 0 ? ' classe-perte' : ''}">${esc(points(j.gain))}</span>` : ''}
        <span class="classe-score">${esc(nombre(j.score))}</span></li>`).join('')}</ol>`;
  }
  function animerClassement(racine) {
    if (moinsDeMouvement()) return;
    const lignes = [...racine.querySelectorAll('.classe-ligne')];
    if (!lignes.length) return;
    const h = lignes[0].getBoundingClientRect().height + 6;
    lignes.forEach(li => {
      const ecart = (Number(li.dataset.avant) - Number(li.dataset.rang)) * h;
      if (!ecart) return;
      li.style.transform = `translateY(${ecart}px)`;
      li.getBoundingClientRect();
      requestAnimationFrame(() => { li.classList.add('classe-glisse'); li.style.transform = ''; });
    });
  }
  const nomEquipe = (etat, n) => { const e = (etat.equipes || []).find(x => x.num === n); return e ? e.nom : 'Équipe ' + n; };

  function equipes(etat) {
    if (!etat.partie.nb_equipes || !etat.equipes || !etat.equipes.length || etat.equipes[0].score === undefined) return '';
    return `<div class="equipes">${etat.equipes.map((e, i) => `<div class="carte equipe equipe-fond-${esc(e.num)}"><span class="equipe-rang">${esc(rangTexte(i + 1))}</span>
      <strong>${esc(e.nom)}</strong><span class="chiffre">${esc(nombre(e.score))}</span><span class="doux">${esc(e.joueurs)} joueur${e.joueurs > 1 ? 's' : ''} · moyenne</span></div>`).join('')}</div>`;
  }

  /** Podium final : les 3 premiers sur des marches, puis la suite. */
  function podium(etat, { moi } = {}) {
    const l = etat.classement || [];
    const marches = [l[1], l[0], l[2]].map((j, i) => j ? `<div class="marche marche-${[2, 1, 3][i]}${j.id === moi ? ' classe-moi' : ''}">
        <span class="marche-avatar" aria-hidden="true">${avatar(j.avatar)}</span><strong>${esc(j.pseudo)}</strong><span class="doux">${esc(nombre(j.score))} pts</span>
        <span class="marche-socle">${[2, 1, 3][i]}</span></div>` : '<div class="marche marche-vide"></div>').join('');
    const eq = etat.partie.nb_equipes && etat.equipes && etat.equipes[0] && etat.equipes[0].score !== undefined ? etat.equipes : null;
    const gagnante = !eq ? '' : eq[1] && eq[1].score === eq[0].score ? '<p class="centre gagnante">🤝 Égalité entre les équipes !</p>'
      : `<p class="centre gagnante">🏆 <strong>${esc(eq[0].nom)}</strong> gagnent !</p>`;
    return `${gagnante}<div class="podium">${marches}</div>${equipes(etat)}
      ${l.length > 3 ? `<ol class="classement" start="4">${l.slice(3).map(j => `<li class="ligne${j.id === moi ? ' classe-moi' : ''}"><span class="classe-rang">${esc(j.rang)}</span>
        <span class="classe-avatar" aria-hidden="true">${avatar(j.avatar)}</span><span class="pousse">${esc(j.pseudo)}</span><span class="classe-score">${esc(nombre(j.score))}</span></li>`).join('')}</ol>` : ''}`;
  }

  /* ---------- Image de partage (podium), dessinée dans le téléphone aux couleurs de l'app ---------- */
  function jetons() {
    const s = getComputedStyle(document.documentElement);
    const v = n => s.getPropertyValue('--' + n).trim();
    return { primaire: v('primaire'), accent: v('accent'), surPrimaire: v('sur-primaire'), carte: v('carte'), texte: v('texte'), doux: v('doux'),
      teinte: v('teinte'), c2: v('couleur-2'), c3: v('couleur-3'), police: getComputedStyle(document.body).fontFamily };
  }
  function arrondi(c, x, y, l, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + l, y, x + l, y + h, r); c.arcTo(x + l, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + l, y, r); c.closePath(); }
  async function image(etat, { moi } = {}) {
    const t = jetons();
    const L = 1080, H = 1350;
    const cv = document.createElement('canvas'); cv.width = L; cv.height = H;
    const c = cv.getContext('2d');
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
    const g = c.createLinearGradient(0, 0, L, H); g.addColorStop(0, t.primaire); g.addColorStop(1, t.accent);
    c.fillStyle = g; c.fillRect(0, 0, L, H);
    c.fillStyle = t.surPrimaire; c.textAlign = 'center';
    c.font = `800 92px ${t.police}`; c.fillText('Buzzup', L / 2, 150);
    c.font = `600 40px ${t.police}`; c.fillText(String(etat.partie.titre).slice(0, 40), L / 2, 215);
    const l = etat.classement || [];
    const moiJ = l.find(j => j.id === moi);
    c.font = `700 46px ${t.police}`;
    c.fillText(moiJ ? `J’ai fini ${rangTexte(moiJ.rang)} sur ${l.length} !` : `${l.length} joueurs, un seul vainqueur !`, L / 2, 300);
    // Marches : 2e à gauche, 1er au centre, 3e à droite
    [{ rang: 2, x: L / 2 - 320, h: 420 }, { rang: 1, x: L / 2, h: 520 }, { rang: 3, x: L / 2 + 320, h: 340 }].forEach(({ rang, x, h }) => {
      const j = l[rang - 1];
      if (!j) return;
      const haut = H - 120 - h;
      c.fillStyle = t.carte; arrondi(c, x - 140, haut, 280, h, 32); c.fill();
      c.fillStyle = rang === 1 ? t.c3 : t.teinte; arrondi(c, x - 140, haut, 280, 90, 32); c.fill();
      c.fillStyle = t.texte; c.font = `800 64px ${t.police}`; c.fillText(String(rang), x, haut + 68);
      c.font = `110px ${t.police}`; c.fillText(avatar(j.avatar), x, haut - 30);
      c.font = `700 40px ${t.police}`; c.fillText(String(j.pseudo).slice(0, 12), x, haut + 160);
      c.fillStyle = t.doux; c.font = `600 34px ${t.police}`; c.fillText(`${nombre(j.score)} pts`, x, haut + 210);
    });
    c.fillStyle = t.surPrimaire; c.font = `600 34px ${t.police}`; c.fillText('Quiz : on s’en occupe', L / 2, H - 50);
    return new Promise(ok => cv.toBlob(ok, 'image/png'));
  }
  /** Partage l'image (WhatsApp, Messages…) par le partage du téléphone, sinon la télécharge. */
  async function partager(etat, { moi, toast } = {}) {
    const blob = await image(etat, { moi });
    const l = etat.classement || [];
    const moiJ = l.find(j => j.id === moi);
    const texte = moiJ ? `J’ai fini ${rangTexte(moiJ.rang)} sur ${l.length} au quiz « ${etat.partie.titre} » sur Buzzup !` : `Résultats du quiz « ${etat.partie.titre} » sur Buzzup : bravo ${l[0] ? l[0].pseudo : ''} !`;
    const fichier = new File([blob], 'buzzup-resultats.png', { type: 'image/png' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [fichier] })) { await navigator.share({ files: [fichier], text: texte, title: 'Buzzup' }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'buzzup-resultats.png';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    if (toast) toast('Image enregistrée : envoie-la à tes proches !');
  }

  window.buzzupJeu = { esc, avatar, AVATARS, ICONES, NOMS_ICONES, LETTRES, recaler, maintenant, chrono, arreterChrono, reponses, entete, classement, animerClassement,
    equipes, podium, partager, nomEquipe, nombre, points, rangTexte };
})();
