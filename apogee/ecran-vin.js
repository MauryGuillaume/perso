/* ecran-vin.js — Apogée : ajouter ou modifier un vin (#/ajouter · #/vin/<id>/modifier), fiche du vin (#/vin/<id>),
   noter une dégustation (#/vin/<id>/deguster[/<bouteille>]) et « Me conseiller des plats » (#/vin/<id>/plats). */
(function () {
  'use strict';
  const A = window.appli, P = window.apogee, G = window.APOGEE_GARDE, AC = window.APOGEE_ACCORDS, ui = window.ui;
  const ORDRE_COULEURS = ['r', 'b', 'o', 'e', 'l', 'm'];
  const parNom = new Map(G.APPELLATIONS.map(a => [ui.normaliser(a.nom), a]));

  /* =================== Ajouter / modifier =================== */
  function formulaire(racine, vin) {
    const nouveau = !vin;
    const v = vin || { couleur: 'r', garde_reglage: 'normal', provenance: 'achat', entree_le: P.aujourdhui() };
    const annee = new Date().getFullYear();
    const rangements = P.rangements();
    let photo = null; // { blob, vignette } choisie pendant ce formulaire
    racine.innerHTML = `${ui.retour(nouveau ? '#/cave' : '#/vin/' + encodeURIComponent(v.id), nouveau ? 'Cave' : 'Fiche du vin')}
      <h1>${nouveau ? 'Ajouter un vin' : 'Modifier le vin'}</h1>
      <form class="form-vin" data-form novalidate>
        <section class="carte photo-bloc">
          <div class="photo-apercu" data-apercu-photo>${ui.vignette(v, 'vignette-grande')}</div>
          <div class="pousse">
            <p class="doux">${nouveau ? 'Commencez par l’étiquette : la photo vous aidera à reconnaître la bouteille dans la cave.' : 'Photo de l’étiquette'}</p>
            <div class="actions">
              <label class="btn btn-petit">${A.icone('photo')}Prendre en photo<input class="sr" type="file" accept="image/*" capture="environment" data-photo></label>
              <label class="btn btn-secondaire btn-petit">Choisir une image<input class="sr" type="file" accept="image/*" data-photo></label>
            </div>
          </div>
        </section>
        <section class="carte">
          <label class="champ"><span>Appellation</span><input name="appellation" list="liste-appellations" maxlength="120" autocomplete="off" required
            placeholder="Tapez 2 ou 3 lettres : Pauillac, Chablis…" value="${A.esc(v.appellation || '')}" aria-describedby="aide-appellation"></label>
          <datalist id="liste-appellations">${G.APPELLATIONS.map(a => `<option value="${A.esc(a.nom)}">${A.esc(a.region)}</option>`).join('')}</datalist>
          <p class="doux aide" id="aide-appellation" data-aide-appellation></p>
          <fieldset class="champ"><legend>Couleur</legend><div class="choix-couleurs" data-couleurs></div></fieldset>
          <div class="deux">
            <label class="champ"><span>Millésime</span><input name="millesime" type="number" inputmode="numeric" min="1900" max="${annee}" placeholder="${annee - 3}" value="${A.esc(v.millesime || '')}"></label>
            <label class="case case-bas"><input type="checkbox" name="sans_annee"${vin && !vin.millesime ? ' checked' : ''}><span>Sans année</span></label>
          </div>
          <label class="champ"><span>Domaine ou château</span><input name="domaine" maxlength="80" autocomplete="off" value="${A.esc(v.domaine || '')}" placeholder="Château…, Domaine…"></label>
          <label class="champ"><span>Cuvée (facultatif)</span><input name="cuvee" maxlength="80" autocomplete="off" value="${A.esc(v.cuvee || '')}"></label>
          <p class="erreur" role="alert" data-err></p>
        </section>
        <section class="carte apercu-garde" aria-live="polite" data-apercu></section>
        <section class="carte">
          <h2>Garde</h2>
          ${ui.segments('reglage', [['moins', 'Moins longtemps'], ['normal', 'Normale'], ['plus', 'Plus longtemps']], v.garde_reglage || 'normal', 'Durée de garde')}
          <label class="case"><input type="checkbox" name="libre"${v.garde_libre ? ' checked' : ''}><span>Je connais la fenêtre (conseil du caviste, du domaine…)</span></label>
          <div class="trois" data-libre${v.garde_libre ? '' : ' hidden'}>
            <label class="champ"><span>À partir de</span><input name="libre_debut" type="number" inputmode="numeric" min="1900" max="2200" value="${A.esc(v.garde_libre ? v.garde_libre.debut : '')}"></label>
            <label class="champ"><span>Apogée</span><input name="libre_apogee" type="number" inputmode="numeric" min="1900" max="2200" value="${A.esc(v.garde_libre ? v.garde_libre.apogee : '')}"></label>
            <label class="champ"><span>Jusqu’à</span><input name="libre_fin" type="number" inputmode="numeric" min="1900" max="2200" value="${A.esc(v.garde_libre ? v.garde_libre.fin : '')}"></label>
          </div>
        </section>
        <section class="carte">
          <h2>Bouteilles</h2>
          <div class="quantite"><span class="champ-titre" id="lib-quantite">Quantité en cave</span>
            <div class="compteur"><button type="button" class="btn-rond" data-moins aria-label="Une de moins">−</button>
            <input name="quantite" type="number" inputmode="numeric" min="0" max="500" value="${nouveau ? 1 : P.quantite(v.id)}" aria-labelledby="lib-quantite">
            <button type="button" class="btn-rond" data-plus aria-label="Une de plus">+</button></div></div>
          ${rangements.length ? `<label class="champ"><span>${nouveau ? 'Ranger dans' : 'Ranger les bouteilles ajoutées dans'}</span><select name="rangement"><option value="">Pas encore rangées</option>
            ${rangements.map(r => `<option value="${A.esc(r.id)}">${A.esc(r.nom)}${r.type === 'grille' ? ` (${P.casesLibres(r.id).length} cases libres)` : ''}</option>`).join('')}</select></label>`
            : `<p class="doux">Vous pourrez les placer sur le <a href="#/rangement/nouveau">plan de la cave</a>.</p>`}
          <label class="champ"><span>Prix par bouteille (facultatif)</span><input name="prix" type="number" inputmode="decimal" min="0" step="0.01" value="${A.esc(v.prix == null ? '' : v.prix)}" placeholder="€"></label>
          <fieldset class="champ"><legend>Provenance</legend>
            <label class="case"><input type="radio" name="provenance" value="achat"${v.provenance !== 'cadeau' ? ' checked' : ''}><span>Achat</span></label>
            <label class="case"><input type="radio" name="provenance" value="cadeau"${v.provenance === 'cadeau' ? ' checked' : ''}><span>Cadeau</span></label>
          </fieldset>
          <label class="champ" data-offert${v.provenance === 'cadeau' ? '' : ' hidden'}><span>Offert par</span><input name="offert_par" maxlength="60" value="${A.esc(v.offert_par || '')}"></label>
          <label class="champ"><span>Entrée en cave</span><input name="entree_le" type="date" value="${A.esc(v.entree_le || P.aujourdhui())}" max="${P.aujourdhui()}"></label>
          <label class="champ"><span>Notes (facultatif)</span><textarea name="notes" rows="3" maxlength="1000">${A.esc(v.notes || '')}</textarea></label>
        </section>
        <div class="actions actions-bas"><button class="btn btn-large" data-envoyer>${nouveau ? 'Ajouter à la cave' : 'Enregistrer'}</button></div>
        ${nouveau ? '' : `<div class="actions actions-centre"><button type="button" class="btn btn-discret btn-alerte" data-supprimer>${A.icone('corbeille')}Supprimer ce vin</button></div>`}
      </form>`;
    const f = racine.querySelector('[data-form]');
    let reglage = v.garde_reglage || 'normal';
    let couleur = v.couleur || 'r';

    function appellationChoisie() { return parNom.get(ui.normaliser(f.appellation.value)) || null; }
    function dessinerCouleurs() {
      const a = appellationChoisie();
      const possibles = a ? ORDRE_COULEURS.filter(c => a.couleurs[c]) : ORDRE_COULEURS;
      if (a && !possibles.includes(couleur)) couleur = possibles[0];
      const autres = a ? ORDRE_COULEURS.filter(c => !a.couleurs[c]) : [];
      racine.querySelector('[data-couleurs]').innerHTML = possibles.concat(autres).map(c =>
        `<label class="puce-couleur coul-${c}${a && autres.includes(c) ? ' puce-rare' : ''}"><input type="radio" name="couleur" value="${c}"${c === couleur ? ' checked' : ''}><span>${A.esc(G.COULEURS[c])}</span></label>`).join('');
      racine.querySelectorAll('input[name="couleur"]').forEach(i => { i.onchange = () => { couleur = i.value; apercu(); }; });
      racine.querySelector('[data-aide-appellation]').textContent = a ? `${a.region} · fenêtre estimée pour ${possibles.map(c => G.COULEURS[c].toLowerCase()).join(', ')}`
        : f.appellation.value.trim() ? 'Appellation hors de la base : fenêtre par défaut selon la couleur (réglable plus bas).' : '';
    }
    function lire() {
      const a = appellationChoisie();
      const libre = f.libre.checked && f.libre_debut.value && f.libre_fin.value
        ? { debut: +f.libre_debut.value, apogee: f.libre_apogee.value ? +f.libre_apogee.value : NaN, fin: +f.libre_fin.value } : null;
      return Object.assign({}, vin || {}, {
        appellation: a ? a.nom : f.appellation.value.trim(), appellation_id: a ? a.id : null, region: a ? a.region : (vin && !vin.appellation_id ? vin.region : ''),
        couleur, millesime: f.sans_annee.checked ? null : f.millesime.value, domaine: f.domaine.value, cuvee: f.cuvee.value,
        garde_reglage: reglage, garde_libre: libre, prix: f.prix.value, provenance: f.provenance.value, offert_par: f.offert_par.value,
        entree_le: f.entree_le.value, notes: f.notes.value
      });
    }
    function apercu() {
      const x = lire();
      const fe = P.garde.fenetre(Object.assign({}, x, { millesime: x.millesime ? +x.millesime : null }));
      const tmp = { debut_garde: fe.debut, apogee: fe.apogee, fin_garde: fe.fin };
      const e = P.garde.etat(tmp);
      const style = P.garde.libelleStyle(fe.style);
      racine.querySelector('[data-apercu]').innerHTML = `<p class="doux">Fenêtre de garde ${fe.source === 'libre' ? 'saisie' : fe.source === 'base' ? 'estimée' : 'par défaut'}${x.millesime || f.sans_annee.checked ? '' : ' (indiquez le millésime)'}</p>
        <p class="apercu-annees">À boire de <b>${fe.debut}</b> à <b>${fe.fin}</b> · apogée <b>${fe.apogee}</b></p>
        <p><span class="pastille ${e.classe}">${A.esc(e.libelle)}</span>${style ? ` <span class="doux">${A.esc(style)}</span>` : ''}</p>`;
    }
    f.appellation.oninput = () => { dessinerCouleurs(); apercu(); };
    f.oninput = e => { if (e.target.name !== 'appellation') apercu(); };
    f.sans_annee.onchange = () => { f.millesime.disabled = f.sans_annee.checked; apercu(); };
    f.millesime.disabled = f.sans_annee.checked;
    f.libre.onchange = () => {
      racine.querySelector('[data-libre]').hidden = !f.libre.checked;
      if (f.libre.checked && !f.libre_debut.value) { const fe = P.garde.fenetre(Object.assign(lire(), { garde_libre: null, millesime: f.millesime.value ? +f.millesime.value : null })); f.libre_debut.value = fe.debut; f.libre_apogee.value = fe.apogee; f.libre_fin.value = fe.fin; }
      apercu();
    };
    racine.querySelectorAll('input[name="provenance"]').forEach(i => { i.onchange = () => { racine.querySelector('[data-offert]').hidden = f.provenance.value !== 'cadeau'; }; });
    ui.brancherSegments(racine, 'reglage', r => { reglage = r; apercu(); });
    racine.querySelector('[data-moins]').onclick = () => { f.quantite.value = Math.max(0, (+f.quantite.value || 0) - 1); };
    racine.querySelector('[data-plus]').onclick = () => { f.quantite.value = Math.min(500, (+f.quantite.value || 0) + 1); };
    racine.querySelectorAll('[data-photo]').forEach(inp => {
      inp.onchange = async () => {
        const fichier = inp.files && inp.files[0];
        inp.value = '';
        if (!fichier) return;
        try {
          photo = await P.reduirePhoto(fichier);
          racine.querySelector('[data-apercu-photo]').innerHTML = `<img class="vignette vignette-grande" src="${A.esc(photo.vignette)}" alt="Étiquette photographiée">`;
          if (!f.appellation.value) f.appellation.focus();
        } catch (e) { A.toast(e.message); }
      };
    });
    const sup = racine.querySelector('[data-supprimer]');
    if (sup) sup.onclick = () => supprimer(vin);

    f.onsubmit = async e => {
      e.preventDefault();
      const err = racine.querySelector('[data-err]');
      const x = lire();
      const msg = !x.appellation ? 'Indiquez l’appellation (ou au moins la région).'
        : !f.sans_annee.checked && x.millesime && (+x.millesime < 1900 || +x.millesime > annee) ? `Le millésime doit être entre 1900 et ${annee}.`
        : f.libre.checked && (!x.garde_libre || x.garde_libre.fin < x.garde_libre.debut) ? 'Fenêtre saisie : l’année de fin doit suivre l’année de début.' : '';
      err.textContent = msg;
      f.appellation.setAttribute('aria-invalid', String(!x.appellation));
      if (msg) { (x.appellation ? f.millesime : f.appellation).focus(); return; }
      const bouton = racine.querySelector('[data-envoyer]');
      bouton.disabled = true;
      try {
        if (photo) {
          x.photo_id = await P.enregistrerPhoto(photo.blob);
          x.vignette = photo.vignette;
          if (vin && vin.photo_id) await P.supprimerPhoto(vin.photo_id);
        }
        const q = Math.max(0, Math.min(500, Math.round(+f.quantite.value || 0)));
        const rg = f.rangement ? f.rangement.value : '';
        const avant = vin ? P.quantite(vin.id) : 0;
        const r = rg ? P.rangement(rg) : null;
        const nonPlacees = r && r.type === 'grille' ? Math.max(0, q - avant - P.casesLibres(r.id).length) : 0;
        const enr = await P.enregistrerVin(x, { quantite: q, rangement_id: rg || null });
        P.persister();
        A.toast(nouveau ? `Ajouté. À boire de ${enr.debut_garde} à ${enr.fin_garde}.${nonPlacees > 0 ? ' Plus de case libre pour certaines bouteilles.' : ''}` : 'Enregistré.');
        location.hash = '#/vin/' + encodeURIComponent(enr.id);
      } catch (e2) { err.textContent = e2.message; bouton.disabled = false; }
    };
    dessinerCouleurs();
    apercu();
    if (nouveau) f.appellation.focus({ preventScroll: true });
  }

  async function supprimer(vin) {
    const n = P.quantite(vin.id);
    if (!await A.confirmer('Supprimer ce vin ?', `${P.nomVin(vin)}${n ? `, ${ui.bouteilles(n)} en cave` : ''} et ses notes de dégustation seront effacés. Pour une bouteille bue, utilisez plutôt « Boire ».`, 'Supprimer', true)) return;
    const sauve = await P.supprimerVin(vin.id);
    location.hash = '#/cave';
    A.toast('Vin supprimé.', { libelle: 'Annuler', faire: async () => { await P.restaurerVin(sauve); A.toast('Vin remis dans la cave.'); location.hash = '#/vin/' + encodeURIComponent(vin.id); } });
  }

  window.ECRANS_APP.ajouter = { titre: 'Ajouter un vin', parent: 'cave', rendre: racine => formulaire(racine, null) };

  /* =================== Fiche, modifier, déguster, plats =================== */
  window.ECRANS_APP.vin = {
    titre: 'Vin', parent: 'cave',
    rendre(racine, params) {
      const v = P.vin(params[0]);
      if (!v) { racine.innerHTML = `${ui.retour('#/cave', 'Cave')}<h1>Vin introuvable</h1><p class="carte">Ce vin n’existe plus sur cet appareil.</p>`; return; }
      if (params[1] === 'modifier') return formulaire(racine, v);
      if (params[1] === 'deguster') return deguster(racine, v, params[2]);
      if (params[1] === 'plats') return plats(racine, v);
      return fiche(racine, v);
    }
  };

  function fiche(racine, v) {
    const e = P.garde.etat(v);
    const fe = P.garde.fenetre(v);
    const bs = P.enCave(v.id).sort((a, b) => P.emplacement(a).localeCompare(P.emplacement(b), 'fr', { numeric: true }));
    const degs = P.degustations(v.id);
    const sorties = P.bouteilles(v.id).filter(b => b.etat !== 'en_cave').length;
    let url = null;
    racine.innerHTML = `${ui.retour('#/cave', 'Cave')}
      <div class="fiche-tete">
        <div class="fiche-photo" data-photo>${ui.vignette(v, 'vignette-grande')}</div>
        <div class="pousse"><h1>${A.esc(P.nomVin(v, true))}</h1>
          <p class="sous-titre">${A.esc([v.appellation, G.COULEURS[v.couleur], v.millesime || 'Sans année'].filter(Boolean).join(' · '))}</p>
          <span class="pastille ${e.classe}">${A.esc(e.libelle)}</span></div>
      </div>
      <section class="carte">
        <div class="entete-liste"><h2>Fenêtre de garde</h2>${v.appellation_id ? `<a class="btn btn-discret btn-petit" href="#/garde/${encodeURIComponent(v.appellation_id)}">${A.icone('livre')}Guide</a>` : ''}</div>
        ${ui.frise(v)}
        <p class="doux">${A.esc(e.long)}. ${fe.source === 'libre' ? 'Fenêtre saisie par vous.' : `Estimation indicative${fe.source === 'defaut' ? ' (appellation hors base : valeurs par défaut de la couleur)' : ''}${v.garde_reglage !== 'normal' ? `, réglée « ${v.garde_reglage === 'plus' ? 'plus longtemps' : 'moins longtemps'} »` : ''}.`}</p>
      </section>
      <section class="carte">
        <div class="entete-liste"><h2>${bs.length ? `En cave : ${ui.bouteilles(bs.length)}` : 'Plus de bouteille en cave'}</h2><button type="button" class="btn btn-discret btn-petit" data-une-de-plus>${A.icone('ajouter')}Une de plus</button></div>
        ${bs.length ? `<ul class="liste">${bs.map(b => `<li class="ligne-bouteille"><span class="pousse"><b>${A.esc(P.emplacement(b) || 'Pas encore rangée')}</b></span>
          <span class="boutons-ligne"><a class="btn btn-petit" href="#/vin/${encodeURIComponent(v.id)}/deguster/${encodeURIComponent(b.id)}">${A.icone('verre')}Boire</a>
          <a class="btn-rond" href="#/cave/placer/${encodeURIComponent(b.id)}" aria-label="${b.rangement_id ? 'Déplacer' : 'Ranger'} cette bouteille">${A.icone('deplacer')}</a>
          <button type="button" class="btn-rond" data-sortir="${A.esc(b.id)}" aria-label="Offerte, cassée…">${A.icone('cadeau')}</button></span></li>`).join('')}</ul>` : `<p class="doux">${sorties ? `${ui.bouteilles(sorties)} sortie${sorties > 1 ? 's' : ''} de la cave.` : ''}</p>`}
      </section>
      <section class="carte">
        <div class="entete-liste"><h2>Avec quoi le servir ?</h2></div>
        ${ui.plats(v, 3)}
        <a class="btn btn-secondaire" href="#/vin/${encodeURIComponent(v.id)}/plats">${A.icone('plat')}Me conseiller d’autres plats</a>
      </section>
      <section class="carte">
        <h2>Détails</h2>
        <dl class="details">
          ${v.region ? `<dt>Région</dt><dd>${A.esc(v.region)}</dd>` : ''}
          <dt>Provenance</dt><dd>${v.provenance === 'cadeau' ? `${A.icone('cadeau')} Cadeau${v.offert_par ? ` de ${A.esc(v.offert_par)}` : ''}` : 'Achat'}</dd>
          <dt>Entrée en cave</dt><dd>${A.esc(ui.date(v.entree_le))}</dd>
          ${v.prix != null ? `<dt>Prix</dt><dd class="montant">${A.esc(ui.euros(v.prix))}</dd>` : ''}
          ${v.notes ? `<dt>Notes</dt><dd>${A.esc(v.notes)}</dd>` : ''}
        </dl>
        <a class="btn btn-secondaire btn-petit" href="#/vin/${encodeURIComponent(v.id)}/modifier">${A.icone('crayon')}Modifier</a>
      </section>
      <section class="carte">
        <div class="entete-liste"><h2>Dégustations</h2><a class="btn btn-discret btn-petit" href="#/vin/${encodeURIComponent(v.id)}/deguster">${A.icone('etoile')}Noter</a></div>
        ${degs.length ? `<ul class="liste">${degs.map(d => `<li class="degustation"><div class="entete-liste"><b>${A.esc(ui.date(d.date))}</b>${d.note ? `<span class="etoiles" aria-label="${d.note} sur 5">${'★'.repeat(d.note)}${'☆'.repeat(5 - d.note)}</span>` : ''}</div>
          ${d.ressenti ? `<span class="pastille">${{ trop_tot: 'Trop tôt', parfait: 'Parfait', trop_tard: 'Trop tard' }[d.ressenti]}</span>` : ''}
          ${d.plat || d.occasion ? `<p class="doux">${A.esc([d.occasion, d.plat && 'avec ' + d.plat].filter(Boolean).join(' · '))}</p>` : ''}
          ${d.commentaire ? `<p>${A.esc(d.commentaire)}</p>` : ''}</li>`).join('')}</ul>` : '<p class="doux">Aucune note pour l’instant. Quand vous ouvrez une bouteille, touchez « Boire ».</p>'}
      </section>`;
    ui.appliquerStyles(racine);
    // Photo en grand (chargée à part pour garder les listes rapides)
    if (v.photo_id) P.photo(v.photo_id).then(p => {
      if (!p || !p.blob || !racine.isConnected) return;
      url = URL.createObjectURL(p.blob);
      racine.querySelector('[data-photo]').innerHTML = `<a href="${A.esc(url)}" target="_blank" rel="noopener" aria-label="Voir l’étiquette en grand"><img class="vignette vignette-grande" src="${A.esc(url)}" alt="Étiquette"></a>`;
    }).catch(() => {});
    racine.querySelector('[data-une-de-plus]').onclick = async () => {
      const [b] = await P.ajouterBouteilles(v.id, 1, null);
      A.toast('Bouteille ajoutée.', { libelle: 'La ranger', faire: () => { location.hash = '#/cave/placer/' + encodeURIComponent(b.id); } });
      A.rafraichir();
    };
    racine.querySelectorAll('[data-sortir]').forEach(btn => {
      btn.onclick = () => A.feuille('Sortir cette bouteille', `<p class="doux">Elle quitte la cave et libère sa place.</p><div class="choix-liste">
        <button type="button" class="choix" data-etat="offerte">${A.icone('cadeau')}<span class="pousse"><b>Offerte</b><span class="doux">Vous l’avez donnée</span></span></button>
        <button type="button" class="choix" data-etat="perdue">${A.icone('alerte')}<span class="pousse"><b>Cassée ou bouchonnée</b><span class="doux">Perdue</span></span></button></div>`,
      f => f.querySelectorAll('[data-etat]').forEach(c => {
        c.onclick = async () => {
          A.fermerFeuille();
          const avant = await P.sortir(btn.dataset.sortir, c.dataset.etat);
          A.toast(c.dataset.etat === 'offerte' ? 'Bouteille offerte.' : 'Bouteille retirée.', { libelle: 'Annuler', faire: async () => { await P.majBouteille(avant); A.rafraichir(); } });
          A.rafraichir();
        };
      }));
    });
    return () => { if (url) URL.revokeObjectURL(url); };
  }

  /* ---------- Noter une dégustation (la bouteille sort de la cave) ---------- */
  function deguster(racine, v, bouteilleId) {
    const enCave = P.enCave(v.id);
    const b = (bouteilleId && enCave.find(x => x.id === bouteilleId)) || null;
    const proposes = P.garde.plats(v, 3).map(p => p.nom);
    racine.innerHTML = `${ui.retour('#/vin/' + encodeURIComponent(v.id), 'Fiche du vin')}
      <h1>${b ? 'Bonne dégustation' : 'Noter une dégustation'}</h1>
      <p class="sous-titre">${A.esc(P.nomVin(v))}${b ? ` · ${A.esc(P.emplacement(b) || 'bouteille non rangée')}` : ''}</p>
      <form class="carte" data-form novalidate>
        <fieldset class="champ"><legend>Votre note</legend><div class="notes-etoiles" role="radiogroup" aria-label="Note sur 5">
          ${[1, 2, 3, 4, 5].map(n => `<label class="etoile-choix"><input class="sr" type="radio" name="note" value="${n}"><span aria-hidden="true">★</span><span class="sr">${n} sur 5</span></label>`).join('')}</div></fieldset>
        <fieldset class="champ"><legend>Ouvert au bon moment ?</legend>
          ${ui.segments('ressenti', [['trop_tot', 'Trop tôt'], ['parfait', 'Parfait'], ['trop_tard', 'Trop tard']], '', 'Ressenti')}</fieldset>
        <label class="champ"><span>Date</span><input type="date" name="date" value="${P.aujourdhui()}" max="${P.aujourdhui()}"></label>
        <label class="champ"><span>Plat servi</span><input name="plat" maxlength="80" list="plats-proposes" autocomplete="off"></label>
        <datalist id="plats-proposes">${proposes.concat(AC.PLATS.map(p => p.nom).filter(n => !proposes.includes(n))).map(n => `<option value="${A.esc(n)}">`).join('')}</datalist>
        <label class="champ"><span>Occasion</span><input name="occasion" maxlength="80" placeholder="Anniversaire, dîner entre amis…"></label>
        <label class="champ"><span>Commentaire</span><textarea name="commentaire" rows="4" maxlength="1000" placeholder="Nez, bouche, ce que vous en retenez"></textarea></label>
        ${enCave.length && !b ? `<label class="case"><input type="checkbox" name="sortir" checked><span>Sortir une bouteille de la cave</span></label>` : ''}
        <p class="erreur" role="alert" data-err></p>
        <button class="btn btn-large" data-envoyer>${A.icone('verre')}Enregistrer${b || enCave.length ? ' et sortir la bouteille' : ''}</button>
      </form>`;
    const f = racine.querySelector('[data-form]');
    let ressenti = null;
    ui.brancherSegments(racine, 'ressenti', r => { ressenti = r; });
    const caseSortir = f.sortir;
    if (caseSortir) caseSortir.onchange = () => { racine.querySelector('[data-envoyer]').lastChild.textContent = caseSortir.checked ? 'Enregistrer et sortir la bouteille' : 'Enregistrer'; };
    f.onsubmit = async e => {
      e.preventDefault();
      const bouton = racine.querySelector('[data-envoyer]');
      bouton.disabled = true;
      try {
        const note = f.querySelector('input[name="note"]:checked');
        const sortie = b || (caseSortir && caseSortir.checked ? enCave.slice().sort((x, y) => (x.rangement_id ? 1 : 0) - (y.rangement_id ? 1 : 0))[0] : null);
        await P.deguster({ vin_id: v.id, bouteille_id: sortie ? sortie.id : null, date: f.date.value, note: note ? +note.value : null, ressenti, plat: f.plat.value, occasion: f.occasion.value, commentaire: f.commentaire.value });
        if (sortie) await P.sortir(sortie.id, 'bue', f.date.value);
        location.hash = '#/vin/' + encodeURIComponent(v.id);
        const suite = ressenti === 'trop_tot' && v.garde_reglage !== 'plus' && !v.garde_libre ? { libelle: 'Garder plus longtemps', r: v.garde_reglage === 'moins' ? 'normal' : 'plus' }
          : ressenti === 'trop_tard' && v.garde_reglage !== 'moins' && !v.garde_libre ? { libelle: 'Garder moins longtemps', r: v.garde_reglage === 'plus' ? 'normal' : 'moins' } : null;
        A.toast(sortie ? `Santé ! ${P.quantite(v.id) ? `Il en reste ${P.quantite(v.id)}.` : 'C’était la dernière.'}` : 'Dégustation notée.',
          suite ? { libelle: suite.libelle, faire: async () => { await P.enregistrerVin(Object.assign({}, P.vin(v.id), { garde_reglage: suite.r })); A.toast('Fenêtre de garde ajustée.'); A.rafraichir(); } } : null);
      } catch (e2) { racine.querySelector('[data-err]').textContent = e2.message; bouton.disabled = false; }
    };
  }

  /* ---------- Me conseiller des plats (3 à la fois, « Autres idées ») ---------- */
  function plats(racine, v) {
    let page = 0;
    const total = P.garde.nombrePlats(v);
    const e = P.garde.etat(v);
    racine.innerHTML = `${ui.retour('#/vin/' + encodeURIComponent(v.id), 'Fiche du vin')}
      <h1>Que servir avec ?</h1>
      <a class="carte carte-cliquable vin-resume" href="#/vin/${encodeURIComponent(v.id)}">${ui.vignette(v)}<span class="pousse"><b>${A.esc(P.nomVin(v))}</b>
        <span class="doux">${A.esc(v.appellation)} · ${A.esc(P.garde.libelleStyle(P.garde.style(v)))}</span><span class="pastille ${e.classe}">${A.esc(e.libelle)}</span></span></a>
      <section class="carte"><h2>3 plats pour ce vin</h2><div data-plats aria-live="polite"></div>
        ${total > 3 ? `<button type="button" class="btn btn-secondaire" data-autres>Autres idées</button>` : ''}</section>
      ${P.quantite(v.id) ? `<a class="btn btn-large" href="#/vin/${encodeURIComponent(v.id)}/deguster/${encodeURIComponent(P.enCave(v.id)[0].id)}">${A.icone('verre')}Ouvrir une bouteille</a>` : ''}
      <p class="doux centre">Des accords simples et classiques, pour vous guider : votre goût a le dernier mot.</p>`;
    const zone = racine.querySelector('[data-plats]');
    const dessiner = () => { zone.innerHTML = ui.plats(v, 3, page); };
    const autres = racine.querySelector('[data-autres]');
    if (autres) autres.onclick = () => { page++; dessiner(); };
    dessiner();
  }
})();
