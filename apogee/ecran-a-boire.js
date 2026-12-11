/* ecran-a-boire.js — Apogée : « À boire cette année » (12 prochains mois glissants, ou 3 ans).
   Groupes : Passées · À boire vite · À leur apogée · Fin de garde dans la période · Prêtes (peuvent attendre).
   Rappels dans l'agenda (.ics) avec, dans chaque événement, le lien « Me conseiller des plats ». */
(function () {
  'use strict';
  const A = window.appli, P = window.apogee, ui = window.ui;

  window.ECRANS_APP['a-boire'] = {
    titre: 'À boire', onglet: 'À boire', icone: 'agenda',
    rendre(racine) {
      ui.majPastilles();
      const periode = P.reglages().periode_a_boire || '12m';
      racine.innerHTML = `<h1>À boire cette année</h1>
        <p class="chiffre-cle" data-cle></p><p class="sous-titre" data-cle-texte></p>
        ${ui.segments('periode', [['12m', '12 mois'], ['3a', '3 ans']], periode, 'Période')}
        <div data-groupes></div>
        <section class="carte carte-teinte rappels">
          <h2>${A.icone('agenda')} Être prévenu à temps</h2>
          <p>Ajoutez les dates d’apogée et de fin de garde à l’agenda de votre téléphone : il vous préviendra, même sans ouvrir Apogée. Chaque rappel contient un lien « Me conseiller des plats ».</p>
          <button type="button" class="btn" data-ics>${A.icone('agenda')}Rappels dans mon agenda</button>
          <p class="doux">À refaire après avoir ajouté des bouteilles. Réglages des rappels : <a href="#/reglages">Réglages</a>.</p>
        </section>`;
      function afficher(p) {
        const mois = p === '3a' ? 36 : 12;
        const vins = P.vinsEnCave();
        const groupes = [
          ['passee', 'Passées', 'Leur fin de garde estimée est dépassée : à ouvrir sans tarder (certaines tiennent encore).'],
          ['vite', 'À boire vite', 'Dernière année de garde.'],
          ['apogee', 'À leur apogée', 'Au meilleur de leur forme.'],
          ['fin', p === '3a' ? 'Fin de garde dans les 3 ans' : 'Fin de garde dans l’année', ''],
          ['prete', 'Prêtes, peuvent attendre', 'Se boivent déjà et gagneront encore.']
        ].map(([code, titre, aide]) => {
          const l = vins.filter(v => {
            const e = P.garde.etat(v).code;
            if (code === 'fin') return (e === 'prete' || e === 'jeune') && P.garde.moisRestants(v) < mois;
            if (code === 'prete') return e === 'prete' && P.garde.moisRestants(v) >= mois;
            return e === code;
          }).sort(P.garde.parUrgence);
          return { code, titre, aide, l };
        });
        const n = groupes.filter(g => g.code !== 'prete').reduce((s, g) => s + g.l.reduce((t, v) => t + P.quantite(v.id), 0), 0);
        racine.querySelector('[data-cle]').textContent = ui.bouteilles(n);
        racine.querySelector('[data-cle-texte]').textContent = `à boire dans les ${p === '3a' ? '3 prochaines années' : '12 prochains mois'}`;
        const html = groupes.filter(g => g.l.length).map(g => `<section class="carte groupe-${g.code}">
            <div class="entete-liste"><h2>${A.esc(g.titre)}</h2><span class="montant">${ui.bouteilles(g.l.reduce((t, v) => t + P.quantite(v.id), 0))}</span></div>
            ${g.aide ? `<p class="doux">${A.esc(g.aide)}</p>` : ''}
            <ul class="liste">${g.l.map(v => {
              const empl = [...new Set(P.enCave(v.id).map(P.emplacement).filter(Boolean))];
              return ui.ligneVin(v, `fin ${v.fin_garde}`, `× ${P.quantite(v.id)}${empl.length ? ' · ' + (empl.length > 1 ? empl[0] + '…' : empl[0]) : ''}`);
            }).join('')}</ul>
            ${g.code === 'passee' || g.code === 'vite' ? `<a class="btn btn-secondaire btn-petit" href="#/vin/${encodeURIComponent(g.l[0].id)}/plats">${A.icone('plat')}Me conseiller des plats</a>` : ''}
          </section>`).join('');
        racine.querySelector('[data-groupes]').innerHTML = html || (vins.length
          ? `<p class="carte vide">Rien ne presse : aucune bouteille à boire dans cette période.</p>`
          : `<section class="carte vide-carte"><span class="illustration" aria-hidden="true"></span><h2>Aucune bouteille</h2><a class="btn" href="#/ajouter">${A.icone('photo')}Ajouter une bouteille</a></section>`);
      }
      ui.brancherSegments(racine, 'periode', p => { P.regler({ periode_a_boire: p }); afficher(p); });
      afficher(periode);
      racine.querySelector('[data-ics]').onclick = async e => {
        const b = e.currentTarget; b.disabled = true;
        try { const n = await P.sauvegarde.exporterIcs(); A.toast(`${n} rappel${n > 1 ? 's' : ''} prêt${n > 1 ? 's' : ''} : ouvrez le fichier pour l’ajouter à l’agenda.`); }
        catch (err) { A.toast(err.message); }
        b.disabled = false;
      };
    }
  };
})();
