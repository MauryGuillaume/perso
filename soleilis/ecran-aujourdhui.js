/* ecran-aujourdhui.js — Soleilis : écran Aujourd'hui (onglet par défaut). Adresse #/aujourdhui ou #/aujourdhui/AAAA-MM-JJ. */
(function () {
  'use strict';
  const S = window.soleilis, A = window.appli;
  const { MIN, JOUR } = S.CONSTANTES;
  const ACTIVITES = [['photo', 'Photo', 'photo'], ['rando', 'Randonnée', 'rando'], ['ciel', 'Ciel de nuit', 'etoile']];
  const NOMS = { bleue: 'Heure bleue', doree: 'Heure dorée', jour: 'Jour', nuit: 'Nuit noire', crepuscule: 'Crépuscule' };

  /** Contenu de la bulle selon l'activité : { titre, heure, ligne, icone }. */
  function bulle(activite, lieu, cle, estAujourdhui) {
    const tz = lieu.fuseau, h = t => S.heure(t, tz), maint = Date.now();
    const j = S.journee(lieu, cle), demain = S.journee(lieu, S.decalerJour(cle, 1));
    const quand = (debut, fin) => {
      if (!estAujourdhui) return fin ? `jusqu'à ${h(fin)}` : '';
      if (debut <= maint && fin && maint < fin) return `En ce moment, encore ${S.duree(fin - maint)}`;
      return (fin ? `jusqu'à ${h(fin)} · ` : '') + S.dans(debut - maint);
    };
    if (activite === 'photo') {
      const tous = j.moments.concat(estAujourdhui ? demain.moments : []);
      const m = estAujourdhui ? tous.find(x => x.fin > maint) : tous.find(x => !x.matin) || tous[0];
      if (!m) return { titre: 'Heure dorée', heure: '—', ligne: "Pas d'heure dorée ni bleue ce jour-là ici.", icone: 'photo' };
      const jourM = m.debut >= demain.t0 ? ' demain' : '';
      return { titre: `${NOMS[m.type]} du ${m.matin ? 'matin' : 'soir'}${jourM}`, heure: h(m.debut), ligne: quand(m.debut, m.fin), icone: 'photo' };
    }
    if (activite === 'rando') {
      if (j.etat === 'jour-polaire') return { titre: 'Soleil de minuit', heure: '24 h', ligne: 'Le soleil ne se couche pas aujourd\'hui.', icone: 'rando' };
      if (j.etat === 'nuit-polaire') return { titre: 'Nuit polaire', heure: '—', ligne: 'Le soleil ne se lève pas aujourd\'hui.', icone: 'rando' };
      if (estAujourdhui && j.lever && maint < j.lever) return { titre: 'Lever du soleil', heure: h(j.lever), ligne: S.dans(j.lever - maint), icone: 'rando' };
      if (estAujourdhui && j.coucher && maint >= j.coucher) return { titre: 'Lever du soleil demain', heure: h(demain.lever), ligne: demain.lever ? S.dans(demain.lever - maint) : '', icone: 'rando' };
      const reste = estAujourdhui && j.coucher ? `Encore ${S.duree(j.coucher - maint)} de jour` : `${S.duree(j.dureeJour)} de jour`;
      return { titre: 'Coucher du soleil', heure: h(j.coucher), ligne: reste, icone: 'rando' };
    }
    // Ciel de nuit : début de la nuit noire, et la lune
    const lune = `Lune ${Math.round(j.lune.fraction * 100)} %` + (j.lune.lever ? `, levée à ${h(j.lune.lever)}` : '') + (j.lune.coucher ? `, couchée à ${h(j.lune.coucher)}` : '');
    if (!j.nuitNoire) return { titre: 'Nuit noire', heure: '—', ligne: 'Pas de nuit noire ce jour-là : le soleil reste au-dessus de −18°. ' + lune, icone: 'etoile' };
    const fin = demain.finNuitNoire;
    return { titre: 'Début de la nuit noire', heure: h(j.nuitNoire), ligne: (fin ? `jusqu'à ${h(fin)} · ` : '') + lune, icone: 'etoile' };
  }

  function frise(j, estAujourdhui) {
    const L = 240, duree = j.t1 - j.t0, x = t => ((t - j.t0) / duree * L).toFixed(2);
    const rects = j.bandes.map(b => `<rect class="bande-${b.type}" x="${x(b.debut)}" y="0" width="${(Math.max(0, b.fin - b.debut) / duree * L).toFixed(2)}" height="24"/>`).join('');
    const reperes = [6, 12, 18].map(hh => `<line class="frise-repere" x1="${hh * 10}" y1="0" x2="${hh * 10}" y2="24"/>`).join('');
    const maint = Date.now();
    const curseur = estAujourdhui && maint >= j.t0 && maint < j.t1 ? `<line class="frise-maintenant" x1="${x(maint)}" y1="-3" x2="${x(maint)}" y2="27"/>` : '';
    return `<svg class="frise" viewBox="0 -3 240 30" preserveAspectRatio="none" role="img" aria-label="Frise de la lumière sur 24 heures">${rects}${reperes}${curseur}</svg>
      <div class="frise-heures" aria-hidden="true"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span></div>`;
  }

  window.ECRANS_APP = window.ECRANS_APP || {};
  window.ECRANS_APP.aujourdhui = {
    titre: "Aujourd'hui", onglet: "Aujourd'hui", icone: 'soleil',
    rendre(racine, params) {
      let minuteur = null;
      const rendre = () => {
        const reg = S.reglages();
        const salut = `Bonjour${reg.prenom ? ' ' + reg.prenom : ''}`;
        if (S.ui.sansLieu(racine, salut)) return;
        const lieu = S.lieuActif(), tz = lieu.fuseau, h = t => S.heure(t, tz);
        const aujourdhui = S.jourDe(Date.now(), tz);
        const cle = S.cleValide(params[0]) ? params[0] : aujourdhui;
        const estAujourdhui = cle === aujourdhui;
        const j = S.journee(lieu, cle), veille = S.journee(lieu, S.decalerJour(cle, -1));
        const b = bulle(reg.activite, lieu, cle, estAujourdhui);
        const ecart = j.dureeJour - veille.dureeJour;
        const ecartTxt = j.etat !== 'normal' ? '' : Math.abs(ecart) < MIN ? 'comme la veille' : `${ecart > 0 ? '+' : '−'} ${S.duree(ecart)} par rapport à la veille`;
        const autreFuseau = tz !== S.fuseauAppareil() ? `<p class="doux note-fuseau">Heures locales de ce lieu (${A.esc(tz.replace(/_/g, ' '))}).</p>` : '';
        const polaire = j.etat === 'jour-polaire' ? 'Le soleil ne se couche pas' : j.etat === 'nuit-polaire' ? 'Le soleil ne se lève pas' : '';
        const momentsMatin = j.moments.filter(m => m.matin), momentsSoir = j.moments.filter(m => !m.matin);
        const listeMoments = l => l.length ? l.map(m => `<li><span class="puce puce-${m.type}" aria-hidden="true"></span><span class="pousse">${NOMS[m.type]}</span><b>${h(m.debut)} – ${h(m.fin)}</b></li>`).join('') : '<li class="doux">Rien ce jour-là</li>';
        const maint = Date.now();
        const pleine = S.prochainePhase(0.5, estAujourdhui ? maint : j.t0), nouvelle = S.prochainePhase(0, estAujourdhui ? maint : j.t0);
        const phaseLigne = (nom, t) => t ? `<li><span class="pousse">${nom}</span><b>${A.esc(S.dateCourte(t, tz))} à ${h(t)}</b><span class="doux">${t - (estAujourdhui ? maint : j.t0) < JOUR ? 'aujourd\'hui' : 'dans ' + Math.round((t - (estAujourdhui ? maint : j.t0)) / JOUR) + ' j'}</span></li>` : '';

        racine.innerHTML = `
          <h1>${A.esc(salut)}</h1>
          <div class="jour-nav">
            <button type="button" class="btn-rond" data-jour="-1" aria-label="Jour précédent">${A.icone('gauche')}</button>
            <p class="jour-date"><span>${A.esc(S.dateLongue(cle))}</span>${estAujourdhui ? '' : '<button type="button" class="btn btn-discret btn-petit" data-jour="0">Revenir à aujourd\'hui</button>'}</p>
            <button type="button" class="btn-rond" data-jour="1" aria-label="Jour suivant">${A.icone('droite')}</button>
          </div>
          ${S.ui.pastilleLieu()}
          <h2 class="question" id="q-activite">Qu'avez-vous prévu ?</h2>
          <div class="humeurs" role="group" aria-labelledby="q-activite">
            ${ACTIVITES.map(([id, lib, ic]) => `<button type="button" data-activite="${id}" aria-pressed="${reg.activite === id}">${A.icone(ic)}${lib}</button>`).join('')}
          </div>
          <section class="carte carte-teinte carte-bulle" aria-live="polite">
            <div class="bulle"><button type="button" data-boussole aria-label="Voir la direction sur la boussole">${A.icone(b.icone)}</button></div>
            <p class="bulle-titre">${A.esc(b.titre)}</p>
            <p class="chiffre-cle bulle-heure">${A.esc(b.heure)}</p>
            <p class="doux bulle-ligne" data-bulle-ligne>${A.esc(b.ligne)}</p>
          </section>
          ${autreFuseau}
          <div class="chiffres">
            <div class="carte"><span class="doux">Lever</span><span class="chiffre">${h(j.lever)}</span><span class="doux">${j.azLever != null ? `vers ${S.degres(j.azLever)} ${S.cardinal(j.azLever)}` : A.esc(polaire)}</span></div>
            <div class="carte"><span class="doux">Coucher</span><span class="chiffre">${h(j.coucher)}</span><span class="doux">${j.azCoucher != null ? `vers ${S.degres(j.azCoucher)} ${S.cardinal(j.azCoucher)}` : A.esc(polaire)}</span></div>
            <div class="carte"><span class="doux">Durée du jour</span><span class="chiffre">${S.duree(j.dureeJour)}</span><span class="doux">${ecartTxt}</span></div>
            <div class="carte"><span class="doux">Midi solaire</span><span class="chiffre">${h(j.midi)}</span><span class="doux">soleil à ${Math.round(j.hauteurMidi)}° de hauteur</span></div>
          </div>
          <section class="carte">
            <h2>La lumière du jour</h2>
            ${frise(j, estAujourdhui)}
            <div class="legende" aria-hidden="true">${['nuit', 'crepuscule', 'bleue', 'doree', 'jour'].map(t => `<span><i class="puce puce-${t}"></i>${NOMS[t]}</span>`).join('')}</div>
            <div class="moments">
              <div><h3>Matin</h3><ul class="liste liste-heures">${listeMoments(momentsMatin)}</ul></div>
              <div><h3>Soir</h3><ul class="liste liste-heures">${listeMoments(momentsSoir)}</ul></div>
            </div>
          </section>
          <section class="carte">
            <h2>La lune</h2>
            <div class="lune-entete">
              ${S.svgLune(j.lune.phase, 72, lieu.latitude < 0, A.esc(j.lune.nom))}
              <div><p class="lune-nom">${A.esc(j.lune.nom)}</p><p class="doux">Éclairée à ${Math.round(j.lune.fraction * 100)} %</p></div>
            </div>
            <ul class="liste liste-heures">
              <li><span class="pousse">Lever de la lune</span><b>${j.lune.lever ? h(j.lune.lever) : 'pas ce jour-là'}</b></li>
              <li><span class="pousse">Coucher de la lune</span><b>${j.lune.coucher ? h(j.lune.coucher) : 'pas ce jour-là'}</b></li>
              ${phaseLigne('Pleine lune', pleine)}${phaseLigne('Nouvelle lune', nouvelle)}
            </ul>
          </section>`;

        S.ui.brancher(racine);
        racine.querySelectorAll('[data-activite]').forEach(btn => { btn.onclick = () => { S.regler('activite', btn.dataset.activite); }; });
        racine.querySelectorAll('[data-jour]').forEach(btn => {
          btn.onclick = () => { const n = +btn.dataset.jour; location.hash = n === 0 ? '#/aujourdhui' : '#/aujourdhui/' + S.decalerJour(cle, n); };
        });
        racine.querySelector('[data-boussole]').onclick = () => { location.hash = '#/boussole'; };
        clearInterval(minuteur);
        if (estAujourdhui) minuteur = setInterval(() => {
          if (S.jourDe(Date.now(), tz) !== cle) { rendre(); return; }
          const el = racine.querySelector('[data-bulle-ligne]');
          if (el) el.textContent = bulle(S.reglages().activite, lieu, cle, true).ligne;
        }, 30000);
      };
      const stop = S.ui.suivre(rendre);
      const stopReg = S.ecouter('reglages', () => {
        const actif = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.activite : null;
        rendre();
        if (actif) { const b = racine.querySelector(`[data-activite="${actif}"]`); if (b) b.focus(); }
      });
      rendre();
      return () => { stop(); stopReg(); clearInterval(minuteur); };
    }
  };
})();
