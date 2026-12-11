/* ecran-historique.js — Historique (onglet) : chiffres, ressenti, calendrier du mois, 7 derniers jours,
   répartition par technique, jalons, liste des séances. */
(function () {
  'use strict';
  const R = window.respi;
  const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M5 20V12M12 20V5M19 20v-9"/></svg>';
  const POUBELLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>';
  const MEDAILLE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="6"/><path d="m8.5 14-1.5 7 5-3 5 3-1.5-7"/></svg>';
  const PAR_PAGE = 30;
  const JOURS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

  (window.ECRANS_APP = window.ECRANS_APP || {}).historique = {
    titre: 'Historique', onglet: 'Historique', icone: ICONE,
    async rendre(racine) {
      const A = window.appli, jeton = A.jeton;
      let [seances, reglages] = await Promise.all([R.seances.toutes(), R.reglages.lire()]);
      if (!A.actif(jeton)) return;
      let affichees = PAR_PAGE;
      const mois = new Date(); mois.setDate(1); mois.setHours(12, 0, 0, 0);

      function calendrier() {
        const parJour = {};
        seances.forEach(s => { const j = R.jour(s.date); parJour[j] = (parJour[j] || 0) + s.duree; });
        const premier = new Date(mois), decalage = (premier.getDay() + 6) % 7;
        const nbJours = new Date(mois.getFullYear(), mois.getMonth() + 1, 0).getDate();
        const auj = R.jour(new Date());
        let cases = '';
        for (let i = 0; i < decalage; i++) cases += '<span class="cal-case vide-case" aria-hidden="true"></span>';
        for (let d = 1; d <= nbJours; d++) {
          const x = new Date(mois.getFullYear(), mois.getMonth(), d, 12);
          const j = R.jour(x), sec = parJour[j] || 0, min = Math.round(sec / 60);
          const niveau = !sec ? 0 : min < 5 ? 1 : min < 15 ? 2 : 3;
          cases += `<span class="cal-case n${niveau}${j === auj ? ' cal-auj' : ''}" title="${A.esc(R.dateLongue(x))} : ${A.esc(min)} min">${d}</span>`;
        }
        const nom = mois.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
        const actifs = Object.keys(parJour).filter(j => j.startsWith(`${mois.getFullYear()}-${String(mois.getMonth() + 1).padStart(2, '0')}`)).length;
        const futur = mois.getFullYear() * 12 + mois.getMonth() >= new Date().getFullYear() * 12 + new Date().getMonth();
        return `<div class="cal-tete"><button class="btn-icone" type="button" id="mois-prec" aria-label="Mois précédent">‹</button>
            <h2 class="sous-titre" id="t-cal">${A.esc(nom.charAt(0).toUpperCase() + nom.slice(1))}</h2>
            <button class="btn-icone" type="button" id="mois-suiv" aria-label="Mois suivant"${futur ? ' disabled' : ''}>›</button></div>
          <div class="cal" role="img" aria-labelledby="t-cal" aria-describedby="d-cal">${JOURS.map(j => `<span class="cal-jour" aria-hidden="true">${j}</span>`).join('')}${cases}</div>
          <p class="doux" id="d-cal">${A.esc(R.pluriel(actifs, 'jour'))} de pratique ce mois-ci.
            <span class="cal-legende" aria-hidden="true"><span class="cal-case n1"></span> moins de 5 min <span class="cal-case n2"></span> 5 à 15 <span class="cal-case n3"></span> 15 et plus</span></p>`;
      }

      function dessiner() {
        if (!seances.length) {
          racine.innerHTML = `<h1 class="titre">Historique</h1>
            <div class="carte vide"><p>Aucune séance pour l’instant.</p><p class="doux">Vos séances s’enregistrent ici, sur ce téléphone uniquement.</p>
            <a class="btn" href="#/accueil">Commencer une séance</a></div>`;
          return;
        }
        const stats = R.stats(seances);
        const max = Math.max(60, ...stats.semaine.map(j => j.secondes));
        const auj = R.jour(new Date());
        const atteints = new Set(R.jalonsAtteints(seances, reglages));
        const parEx = R.ORDRE_EXERCICES.filter(k => stats.parExercice[k]).sort((a, b) => stats.parExercice[b].secondes - stats.parExercice[a].secondes);
        const maxEx = Math.max(...parEx.map(k => stats.parExercice[k].secondes), 1);
        let jourPrecedent = null;
        const lignes = seances.slice(0, affichees).map(s => {
          const j = R.jour(s.date);
          const tete = j !== jourPrecedent ? `<li><h3 class="sous-titre">${A.esc(j === auj ? 'Aujourd’hui' : R.dateLongue(s.date))}</h3></li>` : '';
          jourPrecedent = j;
          const contexte = s.moment && R.moment(s.moment) ? R.moment(s.moment).nom : s.programme && R.programme(s.programme) ? `${R.programme(s.programme).nom}, jour ${s.jour}` : '';
          const ressenti = Number.isInteger(s.ressentiAvant) && Number.isInteger(s.ressentiApres) ? ` · ressenti ${s.ressentiAvant} → ${s.ressentiApres}`
            : Number.isInteger(s.ressentiApres) ? ` · ressenti ${s.ressentiApres}` : '';
          return tete + `<li class="ligne-seance">
            <div><b>${A.esc(R.nomExercice(s))} <span class="exercice-rythme">${A.esc(R.rythmeTexte(s.rythme))}</span></b>
            <span class="doux">${A.esc(R.heure(s.date))} · ${A.esc(R.duree(s.duree))}${s.terminee ? '' : ' · arrêtée'}${A.esc(ressenti)}${contexte ? ' · ' + A.esc(contexte) : ''}</span></div>
            <button class="btn-icone" type="button" data-id="${A.esc(s.id)}" aria-label="Supprimer la séance de ${A.esc(R.heure(s.date))}, ${A.esc(R.dateLongue(s.date))}">${POUBELLE}</button></li>`;
        }).join('');

        racine.innerHTML = `<h1 class="titre">Historique</h1>
          <div class="chiffres">
            <div class="chiffre"><b>${A.esc(stats.serie)}</b><span>série (jours)</span></div>
            <div class="chiffre"><b>${A.esc(stats.record)}</b><span>record (jours)</span></div>
            <div class="chiffre"><b>${A.esc(stats.minutesTotal)}</b><span>min au total</span></div>
          </div>
          ${stats.ressenti ? `<div class="carte ressenti-bilan"><b>${stats.ressenti.ecart > 0 ? '+' : ''}${A.esc(R.decimal(stats.ressenti.ecart))}</b>
            <span>point${Math.abs(stats.ressenti.ecart) >= 2 ? 's' : ''} de détente ressentie en moyenne après une séance <span class="doux">(sur ${A.esc(R.pluriel(stats.ressenti.nb, 'séance'))} notée${stats.ressenti.nb > 1 ? 's' : ''} avant et après)</span></span></div>` : ''}
          <div class="carte">${calendrier()}</div>
          <div class="carte">
            <h2 class="sous-titre" id="t-semaine">7 derniers jours · ${A.esc(stats.minutesSemaine)} min</h2>
            <div class="semaine" role="img" aria-labelledby="t-semaine" aria-describedby="d-semaine">
              ${stats.semaine.map(j => `<div class="jour${j.jour === auj ? ' aujourdhui' : ''}">
                <span class="jour-min">${j.secondes ? A.esc(Math.max(1, Math.round(j.secondes / 60))) : ''}</span>
                <span class="jour-barre${j.secondes ? ' plein' : ''}" data-h="${A.esc(Math.round(j.secondes / max * 100))}"></span>
                <span>${A.esc(j.date.toLocaleDateString('fr-FR', { weekday: 'narrow' }))}</span></div>`).join('')}
            </div>
            <p class="lecteur" id="d-semaine">${A.esc(stats.semaine.map(j => `${j.date.toLocaleDateString('fr-FR', { weekday: 'long' })} : ${Math.round(j.secondes / 60)} min`).join(', '))}</p>
          </div>
          <div class="carte">
            <h2 class="sous-titre">Par technique</h2>
            <ul class="liste par-technique">${parEx.map(k => `<li><div class="pt-tete"><b>${A.esc(R.EXERCICES[k].nom)}</b><span class="doux">${A.esc(R.pluriel(stats.parExercice[k].nb, 'séance'))} · ${A.esc(Math.round(stats.parExercice[k].secondes / 60))} min</span></div>
              <div class="progres progres-clair" data-pct="${Math.round(stats.parExercice[k].secondes / maxEx * 100)}"><div></div></div></li>`).join('')}</ul>
          </div>
          <div class="carte">
            <h2 class="sous-titre">Jalons · ${A.esc(atteints.size)} sur ${A.esc(R.JALONS.length)}</h2>
            <ul class="jalons">${R.JALONS.map(j => `<li class="jalon${atteints.has(j.id) ? ' atteint' : ''}"><span class="jalon-icone">${MEDAILLE}</span><b>${A.esc(j.nom)}</b><span class="doux">${atteints.has(j.id) ? A.esc(j.texte) : 'À venir'}</span></li>`).join('')}</ul>
          </div>
          <div class="carte"><h2 class="sous-titre">Séances</h2><ul class="liste">${lignes}</ul>
          ${seances.length > affichees ? '<button class="btn btn-secondaire btn-large" id="plus" type="button">Voir plus</button>' : ''}</div>`;

        // Hauteurs et largeurs (CSSOM : compatible avec la CSP, pas d'attribut style)
        racine.querySelectorAll('.jour-barre').forEach(b => { b.style.height = Math.max(4, Number(b.dataset.h) * 0.7) + '%'; });
        racine.querySelectorAll('[data-pct]').forEach(b => { b.firstElementChild.style.width = Math.max(2, Number(b.dataset.pct)) + '%'; });
        const $ = s => racine.querySelector(s);
        $('#mois-prec').onclick = () => { mois.setMonth(mois.getMonth() - 1); dessiner(); $('#mois-prec').focus(); };
        $('#mois-suiv').onclick = () => { mois.setMonth(mois.getMonth() + 1); dessiner(); ($('#mois-suiv').disabled ? $('#mois-prec') : $('#mois-suiv')).focus(); };
        if ($('#plus')) $('#plus').onclick = () => { affichees += PAR_PAGE; dessiner(); };
        racine.querySelectorAll('[data-id]').forEach(b => {
          b.onclick = async () => {
            if (!confirm('Supprimer cette séance de l’historique ?')) return;
            b.disabled = true;
            try {
              await R.seances.supprimer(b.dataset.id);
              seances = seances.filter(s => String(s.id) !== b.dataset.id);
              A.toast('Séance supprimée');
              dessiner();
            } catch (e) { b.disabled = false; A.toast('Suppression impossible. Réessayez.'); }
          };
        });
      }
      dessiner();
    }
  };
})();
