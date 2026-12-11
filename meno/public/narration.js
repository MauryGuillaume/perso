/* narration.js — voix du narrateur et ambiances sonores de Meno, fabriquées dans le téléphone :
   synthèse vocale du système (français, sans réseau ni service externe) et sons générés par Web Audio (aucun fichier
   sous licence d'un tiers). Réglages gardés sur l'appareil (localStorage « meno_reglages »).
   window.menoSon : dire(texte), taire(), ambiance('foret' | 'orage' | 'village' | null), reglages(), enregistrer(r), voix() */
'use strict';
(function () {
  const CLE = 'meno_reglages';
  const DEFAUT = { voix: '', vitesse: 0.95, narration: true, ambiance: 'foret', volume: 0.5, vibration: true, durees: {} };
  const reglages = () => { try { return Object.assign({}, DEFAUT, JSON.parse(localStorage.getItem(CLE) || '{}')); } catch (e) { return Object.assign({}, DEFAUT); } };
  const enregistrer = r => localStorage.setItem(CLE, JSON.stringify(Object.assign(reglages(), r)));

  /* ---------- Voix ---------- */
  const synth = window.speechSynthesis;
  const voix = () => (synth ? synth.getVoices().filter(v => /^fr(-|_|$)/i.test(v.lang)) : []);
  function dire(texte, force) {
    const r = reglages();
    if (!synth || !texte || (!r.narration && !force)) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(String(texte));
    u.lang = 'fr-FR';
    u.rate = Math.min(1.4, Math.max(0.6, Number(r.vitesse) || 0.95));
    u.pitch = 0.9;
    const v = voix().find(x => x.name === r.voix) || voix().find(x => /fr-FR/i.test(x.lang));
    if (v) u.voice = v;
    synth.speak(u);
  }
  const taire = () => { if (synth) synth.cancel(); };

  /* ---------- Ambiances (Web Audio) ---------- */
  let ctx = null, sortie = null, en = null, minuteries = [];
  function contexte() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      sortie = ctx.createGain();
      sortie.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    sortie.gain.value = Math.min(1, Math.max(0, reglages().volume)) * 0.6;
    return ctx;
  }
  function bruit(sec) {
    const b = ctx.createBuffer(1, ctx.sampleRate * sec, ctx.sampleRate), d = b.getChannelData(0);
    let dernier = 0;
    for (let i = 0; i < d.length; i++) { const blanc = Math.random() * 2 - 1; dernier = (dernier + 0.02 * blanc) / 1.02; d[i] = dernier * 3.5; }
    return b;
  }
  function vent(gain, freq) {
    const s = ctx.createBufferSource(); s.buffer = bruit(4); s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = gain;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = gain * 0.6;
    lfo.connect(lg); lg.connect(g.gain); lfo.start();
    s.connect(f); f.connect(g); g.connect(sortie); s.start();
    return [s, lfo];
  }
  function bip(freq, fin, duree, gain, type) {
    const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(fin, t + duree);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
    o.connect(g); g.connect(sortie); o.start(t); o.stop(t + duree + 0.05);
  }
  const repeter = (fn, min, max) => { const go = () => { fn(); minuteries.push(setTimeout(go, min + Math.random() * (max - min))); }; minuteries.push(setTimeout(go, min)); };
  const AMBIANCES = {
    foret() {   // vent dans les arbres, hibou, grillons lointains
      const n = vent(0.35, 500);
      repeter(() => { bip(420, 380, 0.35, 0.18); setTimeout(() => bip(400, 360, 0.6, 0.15), 450); }, 7000, 16000);
      repeter(() => { for (let i = 0; i < 3; i++) setTimeout(() => bip(4300, 4200, 0.05, 0.02), i * 90); }, 900, 2200);
      return n;
    },
    orage() {   // pluie, grondements
      const pluie = ctx.createBufferSource(); pluie.buffer = bruit(4); pluie.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 900;
      const g = ctx.createGain(); g.gain.value = 0.25;
      pluie.connect(f); f.connect(g); g.connect(sortie); pluie.start();
      const n = vent(0.3, 300);
      repeter(() => {
        const s = ctx.createBufferSource(); s.buffer = bruit(3);
        const lf = ctx.createBiquadFilter(); lf.type = 'lowpass'; lf.frequency.value = 120;
        const gg = ctx.createGain(), t = ctx.currentTime;
        gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(1.2, t + 0.3); gg.gain.exponentialRampToValueAtTime(0.0001, t + 2.8);
        s.connect(lf); lf.connect(gg); gg.connect(sortie); s.start(); s.stop(t + 3);
      }, 9000, 20000);
      return [pluie, ...n];
    },
    village() {   // nuit calme : grillons, chien au loin, cloche
      const n = vent(0.18, 350);
      repeter(() => { for (let i = 0; i < 4; i++) setTimeout(() => bip(4600, 4500, 0.04, 0.03), i * 70); }, 500, 1200);
      repeter(() => { bip(520, 300, 0.18, 0.08, 'triangle'); setTimeout(() => bip(500, 300, 0.18, 0.07, 'triangle'), 260); }, 14000, 30000);
      repeter(() => bip(660, 655, 2.5, 0.05), 25000, 45000);
      return n;
    }
  };
  function ambiance(nom) {
    if (en && en.nom === nom) return;
    for (const m of minuteries) clearTimeout(m);
    minuteries = [];
    if (en) { for (const s of en.sources) { try { s.stop(); } catch (e) { /* déjà arrêté */ } } en = null; }
    if (!nom || !AMBIANCES[nom] || !contexte()) return;
    en = { nom, sources: AMBIANCES[nom]() };
  }
  /** Son court (début de nuit, vote) */
  function signal(sorte) {
    if (!contexte()) return;
    if (sorte === 'nuit') { bip(330, 220, 1.2, 0.2, 'triangle'); }
    else if (sorte === 'jour') { bip(523, 784, 0.5, 0.15); setTimeout(() => bip(784, 1046, 0.6, 0.12), 300); }
    else if (sorte === 'vote') { bip(880, 880, 0.15, 0.12); setTimeout(() => bip(880, 880, 0.15, 0.12), 220); }
  }
  /** Les navigateurs exigent un geste de l'utilisateur avant le son : à appeler sur un toucher. */
  const debloquer = () => { contexte(); if (synth) { const u = new SpeechSynthesisUtterance(''); synth.speak(u); } };

  window.menoSon = { dire, taire, ambiance, signal, debloquer, voix, reglages, enregistrer, DEFAUT };
})();
