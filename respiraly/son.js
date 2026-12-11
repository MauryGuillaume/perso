/* son.js — Respiraly : sons doux et ambiances générés (Web Audio, aucun fichier audio), voix (synthèse du téléphone)
   et vibration. Inspiration : note qui monte ; expiration : note qui descend ; rétention et pause : petite clochette. */
(function () {
  'use strict';
  const R = window.respi = window.respi || {};
  let ctx = null, sortie = null, guide = null, fond = null;
  const actifs = new Set();
  let ambiance = null; // { noeuds: [], minuteurs: [], gain }

  function note(frequences, duree) {
    const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(frequences[0], t);
    if (frequences[1]) o.frequency.linearRampToValueAtTime(frequences[1], t + duree);
    return { o, g, t };
  }
  function lancer({ o, g, t }, fin, vers) {
    o.connect(g).connect(vers || guide);
    o.start(t); o.stop(t + fin + 0.05);
    actifs.add(o);
    o.onended = () => { actifs.delete(o); try { g.disconnect(); } catch (e) { /* déjà déconnecté */ } };
  }

  /** Tampon de bruit (blanc ou brun) de quelques secondes, joué en boucle. */
  function tamponBruit(brun) {
    const n = ctx.sampleRate * 4, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let dernier = 0;
    for (let i = 0; i < n; i++) {
      const blanc = Math.random() * 2 - 1;
      if (brun) { dernier = (dernier + 0.02 * blanc) / 1.02; d[i] = dernier * 3.5; } else d[i] = blanc;
    }
    return b;
  }
  function sourceBruit(brun) { const s = ctx.createBufferSource(); s.buffer = tamponBruit(brun); s.loop = true; return s; }
  function filtre(type, f, q) { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q) x.Q.value = q; return x; }

  const AMBIANCES = {
    bruit(a) { // bruit brun doux
      const s = sourceBruit(true), f = filtre('lowpass', 900);
      s.connect(f).connect(a.gain); s.start(); a.noeuds.push(s, f);
    },
    pluie(a) { // souffle filtré + gouttes au hasard
      const s = sourceBruit(false), f = filtre('bandpass', 2500, 0.6), g = ctx.createGain(); g.gain.value = 0.25;
      s.connect(f).connect(g).connect(a.gain); s.start(); a.noeuds.push(s, f, g);
      const goutte = () => {
        if (!ambiance || ambiance !== a) return;
        const o = ctx.createOscillator(), gg = ctx.createGain(), t = ctx.currentTime;
        o.frequency.setValueAtTime(1800 + Math.random() * 2400, t); o.frequency.exponentialRampToValueAtTime(600, t + 0.05);
        gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.05 + Math.random() * 0.05, t + 0.005); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        o.connect(gg).connect(a.gain); o.start(t); o.stop(t + 0.08);
        a.minuteurs.push(setTimeout(goutte, 40 + Math.random() * 220));
      };
      goutte();
    },
    ocean(a) { // bruit brun dont le volume et le filtre suivent la houle (vague de 9 s)
      const s = sourceBruit(true), f = filtre('lowpass', 500), g = ctx.createGain(); g.gain.value = 0.5;
      const lfo = ctx.createOscillator(), prof = ctx.createGain(), lfoF = ctx.createGain();
      lfo.frequency.value = 1 / 9; prof.gain.value = 0.45; lfoF.gain.value = 350;
      lfo.connect(prof).connect(g.gain); lfo.connect(lfoF).connect(f.frequency);
      s.connect(f).connect(g).connect(a.gain); s.start(); lfo.start(); a.noeuds.push(s, f, g, lfo, prof, lfoF);
    },
    bol(a) { // bol chantant toutes les 12 s
      const frappe = () => {
        if (!ambiance || ambiance !== a) return;
        const t = ctx.currentTime;
        [[220, 0.12], [220 * 2.76, 0.05], [220 * 5.4, 0.02]].forEach(([f, v]) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + 9);
          o.connect(g).connect(a.gain); o.start(t); o.stop(t + 9.1);
        });
        a.minuteurs.push(setTimeout(frappe, 12000));
      };
      frappe();
    }
  };
  R.AMBIANCES = { aucune: 'Aucune', pluie: 'Pluie', ocean: 'Océan', bol: 'Bol chantant', bruit: 'Bruit doux' };

  /* ---------- Voix ---------- */
  let voixFr = null;
  function choisirVoix() {
    if (!('speechSynthesis' in window)) return;
    const v = speechSynthesis.getVoices().filter(x => /^fr/i.test(x.lang));
    voixFr = v.find(x => /fr-FR/i.test(x.lang) && x.localService) || v.find(x => /fr-FR/i.test(x.lang)) || v[0] || null;
  }
  if ('speechSynthesis' in window) { choisirVoix(); speechSynthesis.addEventListener('voiceschanged', choisirVoix); }

  R.voix = {
    disponible: () => 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function',
    dire(texte, volume, lent) {
      if (!R.voix.disponible()) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(texte);
        u.lang = 'fr-FR'; if (voixFr) u.voice = voixFr;
        u.rate = lent ? 0.75 : 0.9; u.pitch = 0.95; u.volume = Math.max(0.1, Math.min(1, (volume == null ? 70 : volume) / 100));
        speechSynthesis.speak(u);
      } catch (e) { /* voix indisponible */ }
    },
    /** Dans un geste : iOS n'autorise la voix qu'après une action de l'utilisateur. */
    deverrouiller() { if (R.voix.disponible()) try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { /* rien */ } },
    arreter() { if (R.voix.disponible()) try { speechSynthesis.cancel(); } catch (e) { /* rien */ } }
  };

  R.son = {
    disponible: () => !!(window.AudioContext || window.webkitAudioContext),
    /** À appeler dans un geste de l'utilisateur (toucher « Commencer ») : iOS n'autorise le son qu'après un geste. */
    deverrouiller() {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC && !ctx) {
          ctx = new AC(); sortie = ctx.createGain(); sortie.connect(ctx.destination);
          guide = ctx.createGain(); guide.connect(sortie); fond = ctx.createGain(); fond.connect(sortie);
        }
        if (ctx && ctx.state === 'suspended') ctx.resume();
      } catch (e) { ctx = null; }
      R.voix.deverrouiller();
    },
    /** Son d'une phase. type : 0 inspiration, 1 rétention, 2 expiration, 3 pause, 4 seconde inspiration ; duree en s ; volume de 0 à 100. */
    phase(type, duree, volume) {
      if (!ctx || !volume || duree <= 0) return;
      const v = Math.min(1, volume / 100);
      if (type === 0 || type === 2 || type === 4) {
        const [f1, f2] = type === 0 ? [196, 293.66] : type === 4 ? [293.66, 329.63] : [293.66, 196]; // sol → ré, ré → mi, ré → sol
        [1, 2].forEach((mult, i) => {
          const n = note([f1 * mult, f2 * mult], duree);
          const pic = (i ? 0.035 : 0.16) * v, montee = Math.min(0.9, duree / 3), descente = Math.min(1.2, duree / 3);
          n.g.gain.setValueAtTime(0.0001, n.t);
          n.g.gain.linearRampToValueAtTime(pic, n.t + montee);
          n.g.gain.setValueAtTime(pic, n.t + duree - descente);
          n.g.gain.linearRampToValueAtTime(0.0001, n.t + duree);
          lancer(n, duree);
        });
      } else {
        const n = note([type === 1 ? 587.33 : 392], 1.6); // ré aigu (poumons pleins) ou sol (poumons vides)
        n.g.gain.setValueAtTime(0.0001, n.t);
        n.g.gain.exponentialRampToValueAtTime(0.09 * v, n.t + 0.02);
        n.g.gain.exponentialRampToValueAtTime(0.0001, n.t + 1.5);
        lancer(n, 1.6);
      }
    },
    /** Deux notes douces pour la fin de la séance. */
    fin(volume) {
      if (!ctx || !volume) return;
      const v = Math.min(1, volume / 100);
      [[523.25, 0], [659.25, 0.35]].forEach(([f, decalage]) => {
        const n = note([f], 2.2);
        n.t += decalage;
        n.g.gain.setValueAtTime(0.0001, ctx.currentTime);
        n.g.gain.setValueAtTime(0.0001, n.t);
        n.g.gain.exponentialRampToValueAtTime(0.1 * v, n.t + 0.03);
        n.g.gain.exponentialRampToValueAtTime(0.0001, n.t + 2);
        lancer(n, 2.2);
      });
    },
    /** Lance une ambiance (pluie, ocean, bol, bruit) en fondu ; « aucune » l'arrête. */
    ambiance(nom, volume) {
      R.son.arreterAmbiance(0.6);
      if (!ctx || !AMBIANCES[nom] || !volume) return;
      const a = { noeuds: [], minuteurs: [], gain: ctx.createGain() };
      a.gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      a.gain.gain.linearRampToValueAtTime(0.6 * Math.min(1, volume / 100), ctx.currentTime + 2);
      a.gain.connect(fond);
      ambiance = a;
      AMBIANCES[nom](a);
    },
    volumeAmbiance(volume) { if (ambiance && ctx) ambiance.gain.gain.setTargetAtTime(0.6 * Math.min(1, volume / 100), ctx.currentTime, 0.3); },
    arreterAmbiance(fondu) {
      const a = ambiance; ambiance = null;
      if (!a || !ctx) return;
      a.minuteurs.forEach(clearTimeout);
      const t = ctx.currentTime, d = fondu == null ? 1.5 : fondu;
      a.gain.gain.cancelScheduledValues(t); a.gain.gain.setValueAtTime(a.gain.gain.value, t); a.gain.gain.linearRampToValueAtTime(0.0001, t + d);
      setTimeout(() => { a.noeuds.forEach(n => { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) { /* déjà arrêté */ } }); try { a.gain.disconnect(); } catch (e) { /* rien */ } }, d * 1000 + 100);
    },
    /** Volume général (mode sommeil : baisse progressive). niveau de 0 à 1, sur « secondes ». */
    fondu(niveau, secondes) {
      if (!ctx) return;
      const t = ctx.currentTime;
      sortie.gain.cancelScheduledValues(t); sortie.gain.setValueAtTime(sortie.gain.value, t);
      sortie.gain.linearRampToValueAtTime(Math.max(0.0001, niveau), t + Math.max(0.05, secondes || 0));
    },
    /** Coupe les sons de guidage en cours (pause, arrêt, son désactivé). */
    arreter() {
      actifs.forEach(o => { try { o.stop(); } catch (e) { /* déjà arrêté */ } });
      actifs.clear();
    },
    /** Tout arrêter : guidage, ambiance, voix ; volume général remis à 1. */
    toutArreter() { R.son.arreter(); R.son.arreterAmbiance(0.8); R.voix.arreter(); if (ctx) setTimeout(() => R.son.fondu(1, 0.05), 900); }
  };

  /* ---------- Vibration (Android ; l'iPhone ne la propose pas aux sites web) ---------- */
  const MOTIFS = [[80], [30, 90, 30], [220], [30, 90, 30], [40]];
  R.vibration = {
    disponible: () => typeof navigator.vibrate === 'function',
    phase(type) { if (R.vibration.disponible()) try { navigator.vibrate(MOTIFS[type] || [50]); } catch (e) { /* refusée */ } },
    fin() { if (R.vibration.disponible()) try { navigator.vibrate([120, 120, 120, 120, 300]); } catch (e) { /* refusée */ } },
    arreter() { if (R.vibration.disponible()) try { navigator.vibrate(0); } catch (e) { /* refusée */ } }
  };
})();
