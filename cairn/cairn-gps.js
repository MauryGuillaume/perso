/* cairn-gps.js — Cairn : position en continu, écran gardé allumé, sons et vibrations d'alerte.
   Tout passe par C.gps.suivre() : la version app (Capacitor, écran éteint) branchera ici son plugin sans toucher aux écrans. */
(function () {
  'use strict';
  const C = window.cairn = window.cairn || {};
  const gps = C.gps = {};

  /** Plugin d'arrière-plan (app mobile) : @capacitor-community/background-geolocation s'il est présent. */
  const plugin = () => window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.BackgroundGeolocation;
  gps.arrierePlan = () => !!plugin();

  /** Suit la position. surPosition({lat, lon, ele, precision, t, vitesse}), surErreur(message, refus). Renvoie stop().
      Les pertes de signal passagères (tunnel, forêt) ne coupent pas le suivi : le navigateur continue de chercher. */
  gps.suivre = function (options, surPosition, surErreur) {
    const eco = !!options.economie;
    const transmettre = (lat, lon, alt, prec, t, v) => surPosition({ lat, lon, ele: alt == null || !isFinite(alt) ? null : alt, precision: prec, t: new Date(t || Date.now()).toISOString(), vitesse: v });
    if (plugin()) {
      let id = null;
      plugin().addWatcher({ backgroundTitle: 'Cairn suit ta trace', backgroundMessage: 'Touche pour revenir à la randonnée.', requestPermissions: true, stale: false, distanceFilter: eco ? 20 : 5 },
        (p, err) => { if (err) return surErreur(message(err), err.code === 'NOT_AUTHORIZED'); transmettre(p.latitude, p.longitude, p.altitude, p.accuracy, p.time, p.speed); }).then(x => { id = x; });
      return () => { if (id) plugin().removeWatcher({ id }); };
    }
    if (!('geolocation' in navigator)) { surErreur("Ce téléphone ne donne pas sa position.", true); return () => {}; }
    let dernier = 0;
    const id = navigator.geolocation.watchPosition(p => {
      // Mode économie : une position toutes les 10 s au plus (moins de calculs et d'écran à redessiner)
      if (eco && Date.now() - dernier < 10000) return;
      dernier = Date.now();
      const c = p.coords;
      transmettre(c.latitude, c.longitude, c.altitude, c.accuracy, p.timestamp, c.speed);
    }, e => surErreur(message(e), e && e.code === 1), { enableHighAccuracy: true, maximumAge: eco ? 10000 : 2000, timeout: 30000 });
    return () => navigator.geolocation.clearWatch(id);
  };
  function message(e) {
    if (e && e.code === 1) return "Position refusée : autorise-la dans les réglages du navigateur pour suivre ta trace.";
    if (e && e.code === 3) return 'Signal GPS faible : reste à découvert un instant.';
    return 'Position introuvable pour le moment.';
  }

  /** Position unique (centrer la carte). */
  gps.une = () => new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) return reject(new Error("Ce téléphone ne donne pas sa position."));
    navigator.geolocation.getCurrentPosition(p => resolve({ lat: p.coords.latitude, lon: p.coords.longitude, precision: p.coords.accuracy }),
      e => reject(new Error(message(e))), { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
  });

  /* ---------- Écran gardé allumé (sinon le navigateur coupe le GPS) ---------- */
  let verrou = null, voulu = false;
  async function prendre() {
    if (!voulu || !('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    try { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => { verrou = null; }); } catch (e) { verrou = null; }
  }
  document.addEventListener('visibilitychange', () => { if (voulu && !verrou) prendre(); });
  gps.garderAllume = async on => { voulu = on; if (on) await prendre(); else if (verrou) { try { await verrou.release(); } catch (e) { /* rien */ } verrou = null; } };
  gps.ecranGarde = () => !!verrou;
  gps.verrouPossible = () => 'wakeLock' in navigator;

  /* ---------- Alertes : son (Web Audio, sans fichier) et vibration ---------- */
  let audio = null;
  gps.preparerSon = () => { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === 'suspended') audio.resume(); } catch (e) { audio = null; } };
  gps.bip = function (fois = 3) {
    const r = C.reglages();
    if (r.vibration && navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 300].slice(0, fois * 2 - 1));
    if (!r.sons || !audio) return;
    const t0 = audio.currentTime;
    for (let i = 0; i < fois; i++) {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = 'square'; o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, t0 + i * 0.45); g.gain.exponentialRampToValueAtTime(0.25, t0 + i * 0.45 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.45 + 0.3);
      o.connect(g).connect(audio.destination); o.start(t0 + i * 0.45); o.stop(t0 + i * 0.45 + 0.32);
    }
  };
})();
