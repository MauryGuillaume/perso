/* ecran-lieux.js — Soleilis : liste des lieux (#/lieux) et ajout / modification d'un lieu (#/lieu, #/lieu/<id>). */
(function () {
  'use strict';
  const S = window.soleilis, A = window.appli;

  window.ECRANS_APP = window.ECRANS_APP || {};

  window.ECRANS_APP.lieux = {
    titre: 'Lieux', onglet: 'Lieux', icone: 'carte',
    rendre(racine) {
      const rendre = () => {
        const actif = S.lieuActifId(), pos = S.position;
        const resume = l => {
          if (!l) return '';
          const j = S.journee(l, S.jourDe(Date.now(), l.fuseau));
          return `${A.icone('soleil')} ${S.heure(j.lever, l.fuseau)} – ${S.heure(j.coucher, l.fuseau)}`;
        };
        const etatPos = pos.etat === 'ok' && pos.lieu ? S.coord(pos.lieu.latitude, pos.lieu.longitude) + (pos.lieu.precision ? ` (± ${pos.lieu.precision < 1000 ? Math.round(pos.lieu.precision) + ' m' : Math.round(pos.lieu.precision / 1000) + ' km'})` : '')
          : pos.etat === 'recherche' ? 'Recherche en cours…' : pos.etat === 'refusee' ? 'Non autorisée' : pos.etat === 'indisponible' ? 'Indisponible pour le moment' : 'Position du téléphone, jamais enregistrée';
        const lieux = S.lieux();
        racine.innerHTML = `
          <h1>Lieux</h1>
          <p class="sous-titre">Les heures suivent le lieu actif, dans tous les écrans.</p>
          <ul class="liste carte liste-lieux">
            <li class="${actif === 'position' ? 'lieu-actif' : ''}">
              <button type="button" class="choix-lieu" data-id="position"${actif === 'position' ? ' aria-current="true"' : ''}>
                ${A.icone('viseur')}<span class="pousse"><b>Ma position</b><span class="doux">${A.esc(etatPos)}</span><span class="doux">${resume(pos.lieu)}</span></span>
                ${actif === 'position' ? '<span class="pastille">Actif</span>' : ''}</button>
            </li>
            ${lieux.map(l => `<li class="${actif === l.id ? 'lieu-actif' : ''}">
              <button type="button" class="choix-lieu" data-id="${A.esc(l.id)}"${actif === l.id ? ' aria-current="true"' : ''}>
                ${A.icone('lieu')}<span class="pousse"><b>${A.esc(l.nom)}</b><span class="doux">${A.esc(S.coord(l.latitude, l.longitude))}</span><span class="doux">${resume(l)}</span></span>
                ${actif === l.id ? '<span class="pastille">Actif</span>' : ''}</button>
              <div class="lieu-actions">
                <a class="btn-rond" href="#/lieu/${encodeURIComponent(l.id)}" aria-label="Modifier ${A.esc(l.nom)}">${A.icone('crayon')}</a>
                <button type="button" class="btn-rond" data-supprimer="${A.esc(l.id)}" aria-label="Supprimer ${A.esc(l.nom)}">${A.icone('corbeille')}</button>
              </div>
            </li>`).join('')}
          </ul>
          ${lieux.length ? '' : '<p class="vide">Aucun lieu favori pour l\'instant. Ajoutez le lac, le sommet ou le jardin d\'où vous aimez regarder le ciel.</p>'}
          <a class="btn btn-large" href="#/lieu">${A.icone('ajouter')}Ajouter un lieu</a>`;
        racine.querySelectorAll('.choix-lieu').forEach(b => {
          b.onclick = () => {
            S.choisirLieu(b.dataset.id);
            if (b.dataset.id === 'position') S.localiser(true);
            A.toast(b.dataset.id === 'position' ? 'Lieu actif : ma position' : 'Lieu actif : ' + S.lieu(b.dataset.id).nom);
          };
        });
        racine.querySelectorAll('[data-supprimer]').forEach(b => {
          b.onclick = () => {
            const l = S.lieu(b.dataset.supprimer);
            const annuler = S.supprimerLieu(l.id);
            A.toast(`« ${l.nom} » supprimé`, { libelle: 'Annuler', faire: annuler });
          };
        });
      };
      const stop = S.ui.suivre(rendre);
      rendre();
      return stop;
    }
  };

  window.ECRANS_APP.lieu = {
    titre: 'Lieu', parent: 'lieux',
    rendre(racine, params) {
      const existant = params[0] ? S.lieu(params[0]) : null;
      const l = existant || { nom: '', latitude: '', longitude: '', fuseau: S.fuseauAppareil() };
      const fuseaux = S.fuseaux();
      if (!fuseaux.includes(l.fuseau)) fuseaux.unshift(l.fuseau);
      racine.innerHTML = `
        <h1>${existant ? 'Modifier le lieu' : 'Ajouter un lieu'}</h1>
        ${existant ? '' : `<section class="carte">
          <h2>Chercher une commune</h2>
          <label class="champ"><span>Commune de France, code postal ou grande ville du monde</span>
            <input type="search" data-recherche autocomplete="off" placeholder="Ex. Annecy, 74400, Reykjavik" aria-describedby="recherche-etat"></label>
          <p class="doux" id="recherche-etat" aria-live="polite"></p>
          <ul class="liste resultats" data-resultats></ul>
          <button type="button" class="btn btn-secondaire" data-ici>${A.icone('viseur')}Utiliser ma position actuelle</button>
        </section>`}
        <form class="carte" data-form novalidate>
          <h2>${existant ? 'Le lieu' : 'Ou saisir le lieu'}</h2>
          <label class="champ"><span>Nom</span><input name="nom" maxlength="60" required value="${A.esc(l.nom)}" placeholder="Ex. Belvédère du lac"></label>
          <label class="champ"><span>Coller des coordonnées (facultatif)</span><input name="coller" inputmode="text" autocomplete="off" placeholder="45.832, 6.865 ou 45°49′55″N 6°51′54″E" aria-describedby="aide-coller"></label>
          <p class="doux aide" id="aide-coller">Depuis une appli de cartes : appui long sur le point, puis copier les coordonnées.</p>
          <div class="deux-champs">
            <label class="champ"><span>Latitude</span><input name="latitude" inputmode="decimal" required value="${A.esc(l.latitude)}" placeholder="45.832"></label>
            <label class="champ"><span>Longitude</span><input name="longitude" inputmode="decimal" required value="${A.esc(l.longitude)}" placeholder="6.865"></label>
          </div>
          <label class="champ"><span>Fuseau horaire</span><select name="fuseau">${fuseaux.map(f => `<option value="${A.esc(f)}"${f === l.fuseau ? ' selected' : ''}>${A.esc(f.replace(/_/g, ' '))}</option>`).join('')}</select></label>
          <p class="erreur" data-erreur role="alert"></p>
          <div class="actions"><button class="btn btn-large">Enregistrer</button><a class="btn btn-discret" href="#/lieux">Annuler</a></div>
        </form>`;

      const f = racine.querySelector('[data-form]'), err = racine.querySelector('[data-erreur]');
      const remplir = (c, avecNom) => {
        if (avecNom) f.nom.value = c.nom;
        f.latitude.value = String(Math.round(c.latitude * 1e5) / 1e5);
        f.longitude.value = String(Math.round(c.longitude * 1e5) / 1e5);
        if (c.fuseau) {
          if (![...f.fuseau.options].some(o => o.value === c.fuseau)) f.fuseau.insertAdjacentHTML('afterbegin', `<option value="${A.esc(c.fuseau)}">${A.esc(c.fuseau)}</option>`);
          f.fuseau.value = c.fuseau;
        }
        err.textContent = '';
      };
      f.coller.oninput = () => {
        const c = S.lireCoordonnees(f.coller.value);
        if (c) { remplir(c, false); f.coller.setAttribute('aria-invalid', 'false'); }
        else f.coller.setAttribute('aria-invalid', f.coller.value.trim() ? 'true' : 'false');
      };
      f.onsubmit = e => {
        e.preventDefault();
        const nom = f.nom.value.trim();
        const lat = parseFloat(f.latitude.value.replace(',', '.')), lon = parseFloat(f.longitude.value.replace(',', '.'));
        let msg = '';
        if (!nom) msg = 'Donnez un nom au lieu.';
        else if (!isFinite(lat) || Math.abs(lat) > 90) msg = 'La latitude va de −90 à 90 (ex. 45.832).';
        else if (!isFinite(lon) || Math.abs(lon) > 180) msg = 'La longitude va de −180 à 180 (ex. 6.865).';
        err.textContent = msg;
        f.nom.setAttribute('aria-invalid', String(!nom));
        if (msg) return;
        try {
          const enr = S.enregistrerLieu({ id: existant && existant.id, nom, latitude: lat, longitude: lon, fuseau: f.fuseau.value });
          if (!existant) S.choisirLieu(enr.id);
          A.toast(existant ? 'Lieu modifié' : `« ${enr.nom} » ajouté et choisi`);
          location.hash = '#/lieux';
        } catch (ex) { err.textContent = ex.message; }
      };

      if (existant) return null;
      const champ = racine.querySelector('[data-recherche]'), etat = racine.querySelector('#recherche-etat'), res = racine.querySelector('[data-resultats]');
      let trouves = [];
      const chercher = () => {
        trouves = S.chercherLieu(champ.value);
        res.innerHTML = trouves.map((c, i) => `<li><button type="button" class="resultat" data-i="${i}"><b>${A.esc(c.nom)}</b> <span class="doux">${A.esc(c.detail)}</span></button></li>`).join('');
        etat.textContent = champ.value.trim().length < 2 ? '' : trouves.length ? `${trouves.length === 20 ? '20 premiers résultats' : trouves.length + ' résultat' + (trouves.length > 1 ? 's' : '')}` : 'Aucune commune trouvée. Essayez sans article, ou avec le code postal.';
        res.querySelectorAll('[data-i]').forEach(b => {
          b.onclick = () => {
            const c = trouves[+b.dataset.i];
            remplir({ nom: c.nom, latitude: c.latitude, longitude: c.longitude, fuseau: c.fuseau }, true);
            res.innerHTML = ''; etat.textContent = `${c.nom} : coordonnées remplies. Vous pouvez renommer le lieu puis enregistrer.`;
            f.nom.focus();
          };
        });
      };
      let charge = false;
      const charger = () => {
        if (charge) return;
        etat.textContent = 'Chargement des communes…';
        S.chargerCommunes().then(() => { charge = true; etat.textContent = ''; chercher(); }).catch(e => { etat.textContent = e.message; });
      };
      champ.onfocus = charger;
      champ.oninput = () => { if (charge) chercher(); else charger(); };
      racine.querySelector('[data-ici]').onclick = async (ev) => {
        const b = ev.currentTarget;
        b.disabled = true; etat.textContent = 'Recherche de votre position…';
        const p = await S.localiser(true);
        b.disabled = false;
        if (p.etat === 'ok' && p.lieu) { remplir({ latitude: p.lieu.latitude, longitude: p.lieu.longitude, fuseau: p.lieu.fuseau }, false); etat.textContent = 'Position remplie. Donnez un nom au lieu puis enregistrez.'; f.nom.focus(); }
        else etat.textContent = p.message;
      };
      return null;
    }
  };
})();
