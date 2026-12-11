/* tournette-effets.js — Tournette : sons (Web Audio, générés, sans fichier), vibration, secousse du téléphone (DeviceMotion),
   mouvement réduit. Tout se coupe dans Réglages. */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const E = T.effets = {};
  const R = () => T.donnees.reglages();

  /** L'appareil demande moins d'animations. */
  E.reduit = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Sons ---------- */
  let ctx = null;
  /** À appeler dans un geste (toucher, clic) : les navigateurs n'autorisent le son qu'après un geste. */
  E.debloquer = function () {
    if (!R().sons) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!ctx) { try { ctx = new AC(); } catch (e) { ctx = null; return; } }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  };
  function bip(freq, duree, type, volume, debut) {
    const t0 = ctx.currentTime + (debut || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(volume || 0.1, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duree);
    o.connect(g).connect(ctx.destination);
    o.start(t0); o.stop(t0 + duree + 0.02);
  }
  function bruit(duree, volume, debut) {
    const t0 = ctx.currentTime + (debut || 0), n = Math.floor(ctx.sampleRate * duree);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n); // bruit d'ambiance du son : Math.random suffit (aucun tirage ici)
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1800; g.gain.value = volume || 0.25;
    s.connect(f).connect(g).connect(ctx.destination); s.start(t0);
  }
  /** type : tic (roue), piece, des, nom, gagne. */
  E.son = function (type) {
    if (!R().sons || !ctx || ctx.state !== 'running') return;
    try {
      if (type === 'tic') bip(1400, 0.03, 'square', 0.035);
      else if (type === 'nom') bip(900, 0.04, 'triangle', 0.06);
      else if (type === 'piece') { bip(2100, 0.5, 'sine', 0.08); bip(3150, 0.35, 'sine', 0.04, 0.01); }
      else if (type === 'des') { [0, 0.09, 0.2, 0.33].forEach((t, i) => bruit(0.05, 0.3 - i * 0.05, t)); }
      else if (type === 'gagne') { bip(660, 0.14, 'triangle', 0.09); bip(880, 0.14, 'triangle', 0.09, 0.11); bip(1320, 0.3, 'triangle', 0.09, 0.22); }
    } catch (e) { /* son indisponible : rien */ }
  };

  /* ---------- Vibration (Android ; sans effet sur iPhone) ---------- */
  E.vibrer = function (motif) {
    if (!R().vibration || !navigator.vibrate) return;
    try { navigator.vibrate(motif); } catch (e) { /* rien */ }
  };

  /* ---------- Secousse ---------- */
  E.capteurDispo = 'DeviceMotionEvent' in window;
  E.permissionRequise = E.capteurDispo && typeof DeviceMotionEvent.requestPermission === 'function'; // iPhone, iPad
  let autorise = !E.permissionRequise;
  E.secousseAutorisee = () => autorise;
  /** Demande l'accord (iPhone) ; à appeler dans un geste. Renvoie true si la secousse peut marcher. */
  E.autoriserSecousse = function () {
    if (!E.capteurDispo) return Promise.resolve(false);
    if (!E.permissionRequise) { autorise = true; return Promise.resolve(true); }
    return DeviceMotionEvent.requestPermission().then(r => { autorise = r === 'granted'; return autorise; }).catch(() => false);
  };
  const SEUILS = { faible: 24, moyenne: 17, forte: 12 }; // variation d'accélération (m/s²) entre deux mesures
  /** Appelle lancer() à chaque secousse (une par seconde au plus). Renvoie la fonction qui arrête l'écoute. */
  E.surSecousse = function (lancer) {
    if (!E.capteurDispo || !R().secousse) return () => {};
    let precedent = null, dernier = 0;
    const ecoute = ev => {
      const a = ev.accelerationIncludingGravity || ev.acceleration;
      if (!a || a.x == null) return;
      if (precedent) {
        const delta = Math.abs(a.x - precedent.x) + Math.abs(a.y - precedent.y) + Math.abs(a.z - precedent.z);
        const t = Date.now();
        if (delta > (SEUILS[R().sensibilite] || SEUILS.moyenne) && t - dernier > 1000 && !document.hidden) {
          dernier = t;
          if (!document.querySelector('.feuille-fond')) lancer();
        }
      }
      precedent = { x: a.x, y: a.y, z: a.z };
    };
    window.addEventListener('devicemotion', ecoute);
    return () => window.removeEventListener('devicemotion', ecoute);
  };

  /** Bandeau à placer dans un écran de tirage : propose d'autoriser la secousse sur iPhone. */
  E.bandeauSecousse = function () {
    if (!E.capteurDispo || !R().secousse || autorise || !(window.matchMedia && matchMedia('(pointer: coarse)').matches)) return ''; // ordinateur : rien à secouer
    return `<button type="button" class="btn btn-discret btn-petit secousse-activer" data-secousse>${window.appli.icone('secousse')}Activer « secouer pour lancer »</button>`;
  };
  E.brancherBandeau = function (racine) {
    const b = racine.querySelector('[data-secousse]');
    if (!b) return;
    b.onclick = () => E.autoriserSecousse().then(ok => {
      window.appli.toast(ok ? 'Secouez le téléphone pour lancer.' : "Le capteur de mouvement n'est pas autorisé.");
      if (ok) b.remove();
    });
  };
})();
