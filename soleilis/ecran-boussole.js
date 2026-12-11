/* ecran-boussole.js — Soleilis : boussole du soleil et de la lune. Adresse #/boussole.
   Capteur : deviceorientationabsolute (Android) ou deviceorientation + webkitCompassHeading (iPhone, après accord).
   Sans capteur (ordinateur), le cadran reste fixe, nord en haut. Le nord affiché est le nord magnétique. */
(function () {
  'use strict';
  const S = window.soleilis, A = window.appli;
  const { MIN } = S.CONSTANTES;
  const R = 120, C = 150; // rayon du cadran et centre (viewBox 300 × 300)

  const pt = (az, r) => { const a = (az - 90) * Math.PI / 180; return [C + r * Math.cos(a), C + r * Math.sin(a)]; };
  const rayonHauteur = h => R * (1 - Math.max(0, Math.min(90, h)) / 90) * 0.9 + 6; // au zénith : près du centre

  function cadran() {
    let traits = '';
    for (let d = 0; d < 360; d += 10) {
      const [x1, y1] = pt(d, R), [x2, y2] = pt(d, R - (d % 30 ? 6 : 12));
      traits += `<line class="${d % 90 ? 'trait-fin' : 'trait-fort'}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
    }
    const lettres = [['N', 0], ['E', 90], ['S', 180], ['O', 270]].map(([l, d]) => { const [x, y] = pt(d, R - 26); return `<text class="cardinal${l === 'N' ? ' cardinal-nord' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${l}</text>`; }).join('');
    return `<circle class="cadran-fond" cx="${C}" cy="${C}" r="${R + 14}"/><circle class="cadran-horizon" cx="${C}" cy="${C}" r="${R}"/>
      <circle class="cadran-cercle" cx="${C}" cy="${C}" r="${(R * 0.6).toFixed(1)}"/><circle class="cadran-cercle" cx="${C}" cy="${C}" r="${(R * 0.3).toFixed(1)}"/>${traits}${lettres}`;
  }
  function repere(az, classe, texte) {
    if (az == null) return '';
    const [x1, y1] = pt(az, R + 2), [x2, y2] = pt(az, R - 16), [tx, ty] = pt(az, R + 26);
    return `<g class="${classe}"><line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/><text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}">${texte}</text></g>`;
  }
  function astre(pos, classe) {
    const [x, y] = pt(pos.azimut, pos.hauteur >= 0 ? rayonHauteur(pos.hauteur) : R);
    const [lx, ly] = pt(pos.azimut, R * 0.12);
    return `<line class="${classe}-rayon" x1="${lx.toFixed(1)}" y1="${ly.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>
      <circle class="${classe}${pos.hauteur < 0 ? ' sous-horizon' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${classe === 'astre-soleil' ? 11 : 9}"/>`;
  }

  window.ECRANS_APP = window.ECRANS_APP || {};
  window.ECRANS_APP.boussole = {
    titre: 'Boussole', onglet: 'Boussole', icone: 'boussole',
    rendre(racine) {
      let cap = null, capLisse = null, precision = null, capteur = 'inconnu'; // inconnu | actif | absent | refuse
      let decalageMin = null; // minutes depuis minuit choisies au curseur (null = maintenant)
      let etalonnageVu = false, ecouteur = null, nomEvt = null, dernierRendu = 0, minuteur = null;
      const historique = [];

      const lirePosition = () => {
        const lieu = S.lieuActif();
        const tz = lieu.fuseau, cle = S.jourDe(Date.now(), tz), j = S.journee(lieu, cle);
        const t = decalageMin == null ? Date.now() : j.t0 + decalageMin * MIN;
        const jl = j.lune;
        const azL = tt => tt ? S.lune(tt, lieu.latitude, lieu.longitude).azimut : null;
        return { lieu, tz, j, t, soleil: S.soleil(t, lieu.latitude, lieu.longitude), lune: S.lune(t, lieu.latitude, lieu.longitude), azLeverLune: azL(jl.lever), azCoucherLune: azL(jl.coucher) };
      };

      const dessinerAstres = () => {
        const g = racine.querySelector('#astres');
        if (!g || !S.lieuActif()) return;
        const p = lirePosition();
        g.innerHTML = repere(p.j.azLever, 'repere-lever', 'Lever') + repere(p.j.azCoucher, 'repere-coucher', 'Coucher') +
          repere(p.azLeverLune, 'repere-lune', '☾ lever') + repere(p.azCoucherLune, 'repere-lune', '☾ coucher') +
          astre(p.lune, 'astre-lune') + astre(p.soleil, 'astre-soleil');
        const h = t => S.heure(t, p.tz);
        const txt = (pos) => `${S.degres(pos.azimut)} ${S.cardinal(pos.azimut)} · ${pos.hauteur >= 0 ? Math.round(pos.hauteur) + '° de hauteur' : 'sous l\'horizon'}`;
        racine.querySelector('[data-soleil]').textContent = txt(p.soleil);
        racine.querySelector('[data-lune]').textContent = txt(p.lune);
        racine.querySelector('[data-heure-choisie]').textContent = decalageMin == null ? `Maintenant, ${h(p.t)}` : `À ${h(p.t)}`;
        racine.querySelector('[data-lever]').textContent = p.j.azLever != null ? `${h(p.j.lever)} · ${S.degres(p.j.azLever)} ${S.cardinal(p.j.azLever)}` : '—';
        racine.querySelector('[data-coucher]').textContent = p.j.azCoucher != null ? `${h(p.j.coucher)} · ${S.degres(p.j.azCoucher)} ${S.cardinal(p.j.azCoucher)}` : '—';
        racine.querySelector('[data-desc]').textContent = `Soleil vers ${S.cardinal(p.soleil.azimut)}, lune vers ${S.cardinal(p.lune.azimut)}.`;
      };

      const tourner = () => {
        const rose = racine.querySelector('#rose');
        if (!rose) return;
        const c = capLisse == null ? 0 : capLisse;
        rose.setAttribute('transform', `rotate(${(-c).toFixed(1)} ${C} ${C})`);
        const lecture = racine.querySelector('[data-cap]');
        if (lecture) lecture.textContent = capLisse == null ? (capteur === 'actif' ? 'Lecture du capteur…' : 'Nord en haut') : `Vous visez ${S.degres(capLisse)} ${S.cardinal(capLisse)}`;
      };

      const montrerEtalonnage = (force) => {
        const el = racine.querySelector('[data-etalonnage]');
        if (el && (force || !etalonnageVu)) el.hidden = false;
      };

      function surOrientation(e) {
        let c = null;
        if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
          c = e.webkitCompassHeading;
          precision = typeof e.webkitCompassAccuracy === 'number' ? e.webkitCompassAccuracy : null;
        } else if (e.absolute !== false && typeof e.alpha === 'number') {
          const angle = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (window.orientation || 0);
          c = (360 - e.alpha + angle) % 360;
        }
        if (c == null) return;
        capteur = 'actif';
        cap = (c + 360) % 360;
        // Lissage circulaire
        if (capLisse == null) capLisse = cap;
        else { let d = cap - capLisse; d -= 360 * Math.round(d / 360); capLisse = (capLisse + d * 0.25 + 360) % 360; }
        const maint = Date.now();
        historique.push([maint, cap]);
        while (historique.length && maint - historique[0][0] > 2000) historique.shift();
        // Aiguille qui s'agite (métal proche) ou précision annoncée médiocre : message d'étalonnage
        if (historique.length > 10) {
          const m = historique.reduce((a, [, v]) => { const r = v * Math.PI / 180; return [a[0] + Math.cos(r), a[1] + Math.sin(r)]; }, [0, 0]);
          const R1 = Math.hypot(m[0], m[1]) / historique.length;
          if (R1 < 0.93) montrerEtalonnage(true);
        }
        if (precision != null && (precision < 0 || precision > 15)) montrerEtalonnage(true);
        if (maint - dernierRendu > 50) { dernierRendu = maint; requestAnimationFrame(tourner); }
      }

      function brancherCapteur() {
        const absolu = 'ondeviceorientationabsolute' in window;
        nomEvt = absolu ? 'deviceorientationabsolute' : 'deviceorientation';
        ecouteur = surOrientation;
        window.addEventListener(nomEvt, ecouteur);
        capteur = 'actif';
        // Rien reçu après 2,5 s : pas de capteur utilisable
        setTimeout(() => { if (cap == null && capteur === 'actif') { capteur = 'absent'; majEtat(); } }, 2500);
        montrerEtalonnage(false);
        majEtat();
      }

      async function activer() {
        const DOE = window.DeviceOrientationEvent;
        if (!DOE) { capteur = 'absent'; majEtat(); return; }
        if (typeof DOE.requestPermission === 'function') {
          try { const r = await DOE.requestPermission(); if (r !== 'granted') { capteur = 'refuse'; majEtat(); return; } } catch (e) { capteur = 'refuse'; majEtat(); return; }
        }
        brancherCapteur();
      }

      function majEtat() {
        const el = racine.querySelector('[data-etat]'), btn = racine.querySelector('[data-activer]');
        if (!el) return;
        const msg = { inconnu: '', actif: '', absent: "Pas de boussole sur cet appareil : le cadran reste fixe, nord en haut.", refuse: "La boussole n'a pas été autorisée. Le cadran reste fixe, nord en haut." }[capteur];
        el.textContent = msg; el.hidden = !msg;
        if (btn) btn.hidden = capteur === 'actif' || capteur === 'absent';
        tourner();
      }

      const rendre = () => {
        if (S.ui.sansLieu(racine, 'Boussole')) return;
        const lieu = S.lieuActif();
        const j = S.journee(lieu, S.jourDe(Date.now(), lieu.fuseau));
        const maintMin = Math.round((Date.now() - j.t0) / MIN);
        racine.innerHTML = `
          <h1>Boussole</h1>
          ${S.ui.pastilleLieu()}
          <div class="carte carte-teinte etalonnage" data-etalonnage role="status" hidden>
            <p><b>Pour une boussole juste</b></p>
            <p>Éloignez-vous des objets métalliques (voiture, rambarde, coque aimantée), puis dessinez lentement un 8 dans l'air avec le téléphone.</p>
            <button type="button" class="btn btn-secondaire btn-petit" data-compris>Compris</button>
          </div>
          <div class="carte boussole-carte">
            <p class="cap-lecture" data-cap aria-live="polite">Nord en haut</p>
            <svg class="boussole" viewBox="-20 -20 340 340" role="img" aria-labelledby="desc-boussole">
              <desc id="desc-boussole" data-desc></desc>
              <g id="rose">${cadran()}<g id="astres"></g></g>
              <path class="viseur" d="M150 2 L141 20 L159 20 Z"/>
            </svg>
            <p class="doux centre-texte">Le centre est le zénith, le cercle extérieur l'horizon. Le nord indiqué est le nord magnétique (1 à 2° d'écart en France).</p>
            <p class="doux centre-texte" data-etat hidden></p>
            <div class="actions actions-centre"><button type="button" class="btn" data-activer>${A.icone('boussole')}Activer la boussole</button></div>
          </div>
          <div class="chiffres">
            <div class="carte"><span class="doux">${A.icone('soleil')} Soleil</span><span class="valeur" data-soleil></span></div>
            <div class="carte"><span class="doux">${A.icone('lune')} Lune</span><span class="valeur" data-lune></span></div>
            <div class="carte"><span class="doux">Lever du soleil</span><span class="valeur" data-lever></span></div>
            <div class="carte"><span class="doux">Coucher du soleil</span><span class="valeur" data-coucher></span></div>
          </div>
          <section class="carte">
            <h2>Où sera le soleil ?</h2>
            <label class="champ curseur-heure"><span data-heure-choisie>Maintenant</span>
              <input type="range" min="0" max="1439" step="5" value="${Math.max(0, Math.min(1439, maintMin))}" data-curseur aria-label="Heure de la journée">
            </label>
            <button type="button" class="btn btn-discret btn-petit" data-maintenant>Revenir à maintenant</button>
          </section>`;
        S.ui.brancher(racine);
        racine.querySelector('[data-compris]').onclick = () => { etalonnageVu = true; racine.querySelector('[data-etalonnage]').hidden = true; };
        racine.querySelector('[data-activer]').onclick = activer;
        const curseur = racine.querySelector('[data-curseur]');
        curseur.oninput = () => { decalageMin = +curseur.value; dessinerAstres(); };
        racine.querySelector('[data-maintenant]').onclick = () => {
          decalageMin = null;
          curseur.value = Math.max(0, Math.min(1439, Math.round((Date.now() - j.t0) / MIN)));
          dessinerAstres();
        };
        dessinerAstres();
        majEtat();
      };

      const stop = S.ui.suivre(rendre);
      rendre();
      // Android et navigateurs sans demande d'accord : on branche tout de suite
      if (window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission !== 'function' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)) brancherCapteur();
      else if (!window.DeviceOrientationEvent) { capteur = 'absent'; majEtat(); }
      minuteur = setInterval(() => { if (decalageMin == null) dessinerAstres(); }, 60000);
      return () => { stop(); clearInterval(minuteur); if (ecouteur) window.removeEventListener(nomEvt, ecouteur); };
    }
  };
})();
