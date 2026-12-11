/* ecran-accueil.js — Cairn : Accueil « Sport » (Salut Prénom, série de semaines, semaine, prochaine rando, Démarrer). */
(function () {
  'use strict';
  const C = window.cairn, A = window.appli;
  const g = () => C.geo;
  const E = window.ECRANS_APP = window.ECRANS_APP || {};

  const lundi = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const cleJour = d => { const x = new Date(d); return `${x.getFullYear()}-${x.getMonth()}-${x.getDate()}`; };

  /** Semaines d'affilée avec au moins une sortie (la semaine en cours compte si elle en a déjà une, sinon on part de la précédente). */
  function serie(sorties) {
    const semaines = new Set(sorties.map(s => lundi(s.debut).getTime()));
    let l = lundi(new Date());
    if (!semaines.has(l.getTime())) l.setDate(l.getDate() - 7);
    let n = 0;
    while (semaines.has(l.getTime())) { n++; l.setDate(l.getDate() - 7); }
    return n;
  }

  E.accueil = {
    titre: 'Accueil', onglet: 'Accueil', icone: 'accueil',
    async rendre(racine) {
      const tour = A.tour();
      const [sortiesTout, prochaine, zones, itineraires] = await Promise.all([C.sorties(), C.prochaine(), C.zones(), C.itineraires()]);
      if (A.tour() !== tour) return;
      const enCours = sortiesTout.find(s => s.en_cours);
      const sorties = sortiesTout.filter(s => !s.en_cours);
      const r = C.reglages();
      const debutSemaine = lundi(new Date());
      const faits = new Set(sorties.filter(s => new Date(s.debut) >= debutSemaine).map(s => cleJour(s.debut)));
      const kmSemaine = sorties.filter(s => new Date(s.debut) >= debutSemaine).reduce((t, s) => t + (s.distance || 0), 0) / 1000;
      const objectif = Math.max(1, r.objectif_km || 10);
      const n = serie(sorties);
      const jours = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((l, i) => {
        const d = new Date(debutSemaine); d.setDate(d.getDate() + i);
        const auj = cleJour(d) === cleJour(new Date());
        const fait = faits.has(cleJour(d));
        return `<span class="${[fait ? 'fait' : '', auj ? 'auj' : ''].join(' ').trim()}"><span class="sr">${d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric' })}${fait ? ', sortie faite' : ''}${auj ? ", aujourd'hui" : ''}</span><span aria-hidden="true">${l}</span><b aria-hidden="true">${d.getDate()}</b></span>`;
      }).join('');
      const pct = Math.min(100, Math.round(kmSemaine / objectif * 100));
      const horsLigne = prochaine && C.ign.zonePour(zones, prochaine);

      racine.innerHTML = `<h1>Salut${r.prenom ? ' ' + A.esc(r.prenom) : ''} !</h1>
        <p class="sous-titre">Suis la trace, garde le cap.</p>
        ${enCours ? `<a class="carte carte-relief reprendre" href="#/rando/${encodeURIComponent(enCours.itineraire_id || 'libre')}">${A.icone('jouer')}<span class="pousse"><b>Sortie en cours</b><span class="doux">${A.esc(enCours.nom)} · ${g().km(enCours.distance)}</span></span><span class="pastille">Reprendre</span></a>` : ''}
        <span class="serie">${A.icone('feu')}${n ? `${n} semaine${n > 1 ? 's' : ''} d’affilée` : 'Lance ta série cette semaine'}</span>
        <div class="semaine">${jours}</div>
        ${prochaine ? `<section class="carte carte-teinte prochaine">
            <p class="doux">${r.prochaine === prochaine.id ? 'Prochaine rando' : 'Dernier itinéraire'}</p>
            <h2><a href="#/itineraire/${encodeURIComponent(prochaine.id)}">${A.esc(prochaine.nom)}</a></h2>
            <div class="chiffres chiffres-3">
              <div class="carte"><span class="doux">Distance</span><span class="chiffre">${g().km(prochaine.distance)}</span></div>
              <div class="carte"><span class="doux">D+</span><span class="chiffre">${prochaine.denivele.plus} m</span></div>
              <div class="carte"><span class="doux">Durée</span><span class="chiffre">${g().duree(prochaine.duree_estimee)}</span></div>
            </div>
            <p class="progres-legende"><span>Cette semaine</span><b>${kmSemaine.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} / ${objectif} km</b></p>
            <div class="progres" role="progressbar" aria-label="Kilomètres de la semaine" aria-valuemin="0" aria-valuemax="${objectif}" aria-valuenow="${Math.round(kmSemaine * 10) / 10}"><i data-progres></i></div>
            ${horsLigne ? '<p class="doux">Carte disponible hors ligne.</p>' : ''}
            <a class="btn btn-large" href="#/rando/${encodeURIComponent(prochaine.id)}">${A.icone('jouer')}Démarrer</a>
          </section>`
        : `<section class="carte vide-carte">
            <span class="illustration" aria-hidden="true"></span>
            <h2>Ta première rando t'attend</h2>
            <p class="doux">Importe un fichier GPX ou trace ton itinéraire sur la carte IGN.</p>
            <div class="actions actions-centre"><button type="button" class="btn" data-importer>${A.icone('importer')}Importer un GPX</button><a class="btn btn-secondaire" href="#/carte/trace">${A.icone('crayon')}Tracer</a></div>
            <p class="progres-legende"><span>Cette semaine</span><b>${kmSemaine.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} / ${objectif} km</b></p>
            <div class="progres" role="progressbar" aria-label="Kilomètres de la semaine" aria-valuemin="0" aria-valuemax="${objectif}" aria-valuenow="${Math.round(kmSemaine * 10) / 10}"><i data-progres></i></div>
          </section>`}
        <div class="actions">
          ${prochaine && itineraires.length > 1 ? '<button type="button" class="btn btn-secondaire" data-choisir>' + A.icone('epingle') + 'Changer de rando</button>' : ''}
          <a class="btn btn-discret" href="#/rando/libre">${A.icone('sport')}Sortie libre</a>
        </div>
        ${!r.prenom ? `<form class="carte prenom-form" data-prenom novalidate><label class="champ"><span>Ton prénom, pour te saluer (facultatif)</span><input name="prenom" maxlength="30" autocomplete="given-name"></label><button class="btn btn-secondaire">Enregistrer</button></form>` : ''}
        ${sorties.length ? `<h2>Dernières sorties</h2>${sorties.slice(0, 3).map(C.ui.carteSortie).join('')}` : ''}
        <p class="actions"><a class="btn btn-discret" href="#/reglages">${A.icone('reglages')}Réglages</a></p>
        ${C.ui.pub()}`;
      racine.querySelectorAll('[data-progres]').forEach(i => { i.style.width = pct + '%'; });
      C.ui.brancherAjout(racine);
      const fp = racine.querySelector('[data-prenom]');
      if (fp) fp.onsubmit = async e => { e.preventDefault(); const v = fp.prenom.value.trim(); if (!v) return; await C.regler({ prenom: v.slice(0, 30) }); A.toast(`Enchanté, ${v} !`); A.router(); };
      const ch = racine.querySelector('[data-choisir]');
      if (ch) ch.onclick = () => {
        A.feuille('Prochaine rando', `<ul class="liste">${itineraires.map(it => `<li><button type="button" class="choix" data-id="${A.esc(it.id)}"${it.id === prochaine.id ? ' aria-current="true"' : ''}><span class="pousse"><b>${A.esc(it.nom)}</b><span class="doux">${g().km(it.distance)} · ${it.denivele.plus} m D+ · ${g().duree(it.duree_estimee)}</span></span></button></li>`).join('')}</ul>`,
          f => f.querySelectorAll('[data-id]').forEach(b => { b.onclick = async () => { await C.regler({ prochaine: b.dataset.id }); A.fermerFeuille(); A.router(); }; }));
      };
    }
  };
})();
