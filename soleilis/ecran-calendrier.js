/* ecran-calendrier.js — Soleilis : calendrier du mois (lever, coucher, phase de lune). Adresse #/calendrier ou #/calendrier/AAAA-MM. */
(function () {
  'use strict';
  const S = window.soleilis, A = window.appli;
  const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  const JOURS_LONGS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

  window.ECRANS_APP = window.ECRANS_APP || {};
  window.ECRANS_APP.calendrier = {
    titre: 'Calendrier', onglet: 'Calendrier', icone: 'agenda',
    rendre(racine, params) {
      const rendre = () => {
        if (S.ui.sansLieu(racine, 'Calendrier')) return;
        const lieu = S.lieuActif(), tz = lieu.fuseau, h = t => S.heure(t, tz);
        const aujourdhui = S.jourDe(Date.now(), tz);
        let [a, m] = (/^\d{4}-\d{2}$/.test(params[0] || '') ? params[0] : aujourdhui.slice(0, 7)).split('-').map(Number);
        if (m < 1 || m > 12) [a, m] = aujourdhui.slice(0, 7).split('-').map(Number);
        const nbJours = new Date(Date.UTC(a, m, 0)).getUTCDate();
        const premier = (new Date(Date.UTC(a, m - 1, 1)).getUTCDay() + 6) % 7; // 0 = lundi
        const cle = j => `${a}-${String(m).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
        const jours = [];
        for (let j = 1; j <= nbJours; j++) jours.push(S.journee(lieu, cle(j)));
        const debutMois = jours[0].t0, finMois = jours[nbJours - 1].t1;
        const phases = S.phasesEntre(debutMois, finMois);
        const phaseDuJour = new Map(phases.map(p => [S.jourDe(p.t, tz), p]));
        const moisPrec = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
        const moisSuiv = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
        const sud = lieu.latitude < 0;

        let cases = '';
        for (let i = 0; i < premier; i++) cases += '<span class="cal-vide" aria-hidden="true"></span>';
        jours.forEach((j, i) => {
          const n = i + 1, ph = phaseDuJour.get(j.cle);
          const etiquette = `${JOURS_LONGS[(premier + i) % 7]} ${n} : lever ${h(j.lever)}, coucher ${h(j.coucher)}, ${ph ? ph.nom + ' à ' + h(ph.t) : j.lune.nom}`;
          cases += `<a class="cal-jour${j.cle === aujourdhui ? ' cal-auj' : ''}${ph ? ' cal-phase' : ''}" href="#/aujourdhui/${j.cle}" aria-label="${A.esc(etiquette)}"${j.cle === aujourdhui ? ' aria-current="date"' : ''}>
            <span class="cal-num">${n}</span>${S.svgLune(j.lune.phase, 18, sud)}
            <span class="cal-heure">${j.lever ? h(j.lever) : '—'}</span><span class="cal-heure">${j.coucher ? h(j.coucher) : '—'}</span></a>`;
        });

        // Résumé du mois : jours le plus long et le plus court, phases
        const normaux = jours.filter(j => j.etat === 'normal');
        const plusLong = normaux.reduce((x, y) => (!x || y.dureeJour > x.dureeJour ? y : x), null);
        const plusCourt = normaux.reduce((x, y) => (!x || y.dureeJour < x.dureeJour ? y : x), null);
        const premierJ = jours[0], dernierJ = jours[nbJours - 1];
        const gain = dernierJ.dureeJour - premierJ.dureeJour;

        racine.innerHTML = `
          <h1>Calendrier</h1>
          ${S.ui.pastilleLieu()}
          <div class="mois-nav">
            <a class="btn-rond" href="#/calendrier/${moisPrec}" aria-label="Mois précédent">${A.icone('gauche')}</a>
            <h2 class="mois-titre" aria-live="polite">${A.esc(S.moisLong(a, m))}</h2>
            <a class="btn-rond" href="#/calendrier/${moisSuiv}" aria-label="Mois suivant">${A.icone('droite')}</a>
          </div>
          <div class="carte cal-carte">
            <div class="cal-grille cal-entete" aria-hidden="true">${JOURS.map(j => `<span>${j}</span>`).join('')}</div>
            <div class="cal-grille">${cases}</div>
            <p class="doux cal-aide">Chaque jour : phase de la lune, lever puis coucher du soleil. Touchez un jour pour le détail.</p>
          </div>
          <section class="carte">
            <h2>Les phases du mois</h2>
            <ul class="liste liste-heures">${phases.length ? phases.map(p => `<li>${S.svgLune(p.phase, 28, sud)}<span class="pousse">${A.esc(p.nom)}</span><b>${A.esc(S.dateCourte(p.t, tz))} à ${h(p.t)}</b></li>`).join('') : '<li class="doux">Aucune phase principale ce mois-ci.</li>'}</ul>
          </section>
          <section class="carte">
            <h2>Le mois en bref</h2>
            <ul class="liste liste-heures">
              ${plusLong ? `<li><span class="pousse">Jour le plus long</span><b>${A.esc(S.dateCourte(plusLong.midi, tz))} · ${S.duree(plusLong.dureeJour)}</b></li>` : ''}
              ${plusCourt ? `<li><span class="pousse">Jour le plus court</span><b>${A.esc(S.dateCourte(plusCourt.midi, tz))} · ${S.duree(plusCourt.dureeJour)}</b></li>` : ''}
              <li><span class="pousse">Du 1er au ${nbJours}</span><b>${Math.abs(gain) < 60000 ? 'durée du jour stable' : (gain > 0 ? '+ ' : '− ') + S.duree(gain) + ' de jour'}</b></li>
            </ul>
          </section>`;
        S.ui.brancher(racine);
      };
      const stop = S.ui.suivre(rendre);
      rendre();
      return stop;
    }
  };
})();
