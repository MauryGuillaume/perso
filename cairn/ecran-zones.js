/* ecran-zones.js — Cairn : Zones téléchargées (cartes IGN hors ligne), téléchargement en cours, espace utilisé. */
(function () {
  'use strict';
  const C = window.cairn, A = window.appli;
  const g = () => C.geo;
  const K = window.CAIRN_CONFIG;
  const E = window.ECRANS_APP = window.ECRANS_APP || {};

  E.zones = {
    titre: 'Zones téléchargées', onglet: 'Hors ligne', icone: 'zone',
    async rendre(racine) {
      const tour = A.tour();
      const [zones, its] = await Promise.all([C.zones(), C.itineraires()]);
      let espace = null;
      try { if (navigator.storage && navigator.storage.estimate) espace = await navigator.storage.estimate(); } catch (e) { espace = null; }
      if (A.tour() !== tour) return;
      const total = zones.reduce((t, z) => t + (z.octets || 0), 0);
      racine.innerHTML = `<h1>Zones hors ligne</h1>
        <p class="sous-titre">Ta carte IGN, même sans réseau en montagne.</p>
        <section class="carte telechargement" data-dl aria-live="polite" hidden></section>
        <div class="chiffres">
          <div class="carte"><span class="doux">Zones</span><span class="chiffre">${zones.length}</span></div>
          <div class="carte"><span class="doux">Cartes gardées</span><span class="chiffre">${g().octets(total)}</span>${espace && espace.quota ? `<span class="doux">${g().octets(Math.max(0, espace.quota - espace.usage))} libres pour Cairn</span>` : ''}</div>
        </div>
        <button type="button" class="btn" data-ajouter>${A.icone('zone')}Télécharger une zone</button>
        <h2 class="titre-liste">Mes zones</h2>
        ${zones.length ? `<ul class="liste carte">${zones.map(z => `<li class="zone">
            <span class="pousse"><b>${A.esc(z.nom)}</b>
              <span class="doux">${z.fonds.map(f => A.esc(K.FONDS[f].nom)).join(' + ')} · ${z.nb_tuiles.toLocaleString('fr-FR')} tuiles · ${g().octets(z.octets || 0)}</span>
              <span class="doux">${z.telecharge_le ? 'le ' + A.esc(g().date(z.telecharge_le)) : 'en cours'}${z.complete ? '' : (z.telecharge_le ? ' · <span class="pastille pastille-alerte">incomplète</span>' : '')}</span></span>
            <span class="zone-actions">
              <button type="button" class="btn-rond" data-maj="${A.esc(z.id)}" aria-label="Mettre à jour ${A.esc(z.nom)}" title="Mettre à jour">${A.icone('boucle')}</button>
              <button type="button" class="btn-rond" data-suppr="${A.esc(z.id)}" aria-label="Supprimer ${A.esc(z.nom)}" title="Supprimer">${A.icone('corbeille')}</button>
            </span></li>`).join('')}</ul>`
        : `<div class="carte vide"><p>Aucune zone pour l'instant. Télécharge la carte de ta rando avant de partir : en montagne, le réseau lâche souvent.</p></div>`}
        <p class="doux">Fonds IGN gratuits (Licence Ouverte, © IGN). Zooms ${K.ZONE_ZOOM_MIN} à ${K.ZONE_ZOOM_MAX}, ${K.ZONE_TUILES_MAX.toLocaleString('fr-FR')} tuiles au plus par zone. Le téléphone peut effacer ces cartes s'il manque de place : vérifie avant de partir.</p>`;

      const dl = racine.querySelector('[data-dl]');
      const majDl = etat => {
        if (!etat) { dl.hidden = true; return; }
        dl.hidden = false;
        const pct = Math.round(etat.fait / Math.max(1, etat.total) * 100);
        dl.innerHTML = `<p><b>Téléchargement : ${A.esc(etat.zone.nom)}</b></p>
          <div class="progres" role="progressbar" aria-label="Téléchargement de la zone" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i data-barre></i></div>
          <p class="doux">${etat.fait.toLocaleString('fr-FR')} / ${etat.total.toLocaleString('fr-FR')} tuiles · ${g().octets(etat.octets)}${etat.erreurs ? ` · ${etat.erreurs} en échec` : ''}</p>
          <button type="button" class="btn btn-discret" data-stop>${A.icone('arret')}Arrêter</button>`;
        dl.querySelector('[data-barre]').style.width = pct + '%';
        dl.querySelector('[data-stop]').onclick = () => C.ign.annulerTelechargement();
      };
      majDl(C.telechargement);
      let finPrecedente = !!C.telechargement;
      const stop1 = C.ecouter('telechargement', e => { majDl(e); if (!e && finPrecedente) { finPrecedente = false; A.router(); } else if (e) finPrecedente = true; });

      racine.querySelector('[data-ajouter]').onclick = () => {
        const html = `<p class="doux">Choisis un itinéraire : la zone suit sa trace, avec ${K.ZONE_MARGE_M} m de marge.</p>
          ${its.length ? `<ul class="liste">${its.map(it => `<li><button type="button" class="choix" data-id="${A.esc(it.id)}"><span class="pousse"><b>${A.esc(it.nom)}</b><span class="doux">${g().km(it.distance)}</span></span></button></li>`).join('')}</ul>` : '<p>Aucun itinéraire pour l’instant.</p>'}
          <div class="actions"><a class="btn btn-secondaire" href="#/carte" data-fermer>${A.icone('carte')}Choisir sur la carte</a></div>`;
        A.feuille('Télécharger une zone', html, f => f.querySelectorAll('[data-id]').forEach(b => {
          b.onclick = () => { const it = its.find(x => x.id === b.dataset.id); A.fermerFeuille(); C.ui.proposerZone({ nom: it.nom, itineraire_id: it.id, bbox: g().cadre(it.points, K.ZONE_MARGE_M) }); };
        }));
      };
      racine.querySelectorAll('[data-maj]').forEach(b => {
        b.onclick = async () => {
          const z = zones.find(x => x.id === b.dataset.maj);
          if (C.telechargement) { A.toast('Un téléchargement est déjà en cours.'); return; }
          if (!navigator.onLine) { A.toast('Pas de connexion : connecte-toi pour mettre la zone à jour.'); return; }
          // Les tuiles restent en place pendant la mise à jour (remplacées une à une) : seule l'ancienne fiche est retirée
          await C.retirerZone(z.id);
          C.ui.lancerTelechargement({ nom: z.nom, itineraire_id: z.itineraire_id, bbox: z.bbox, fonds: z.fonds }, true);
          A.router();
        };
      });
      racine.querySelectorAll('[data-suppr]').forEach(b => {
        b.onclick = async () => {
          const z = zones.find(x => x.id === b.dataset.suppr);
          if (!await A.confirmer('Supprimer cette zone ?', `La carte hors ligne « ${z.nom} » sera effacée (${g().octets(z.octets || 0)}).`, 'Supprimer', true)) return;
          if (C.telechargement && C.telechargement.zone.id === z.id) C.ign.annulerTelechargement();
          await C.ign.supprimerZone(z.id);
          A.toast('Zone supprimée.');
          A.router();
        };
      });
      return () => stop1();
    }
  };
})();
