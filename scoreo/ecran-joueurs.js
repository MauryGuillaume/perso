/* ecran-joueurs.js — Scoreo : joueurs (ajout, couleur, suppression), fiche et statistiques d'un joueur, sauvegarde. */
(function () {
  'use strict';
  const S = window.scoreo, A = window.appli, ui = S.ui;

  window.ECRANS_APP.joueurs = {
    titre: 'Joueurs', onglet: 'Joueurs', icone: 'compte',
    async rendre(racine, params, actif) {
      const dessiner = async () => {
        const parties = await S.parties();
        if (!actif()) return;
        const joueurs = S.joueurs();
        racine.innerHTML = `<h1>Joueurs</h1>
          ${joueurs.length ? `<ul class="liste-joueurs">${joueurs.map(j => {
            const st = S.statsJoueur(j.id, parties);
            return `<li><a class="carte carte-cliquable ligne-joueur" href="#/joueur/${A.esc(j.id)}">${ui.avatar(j)}
              <span class="pousse"><b>${A.esc(j.nom)}</b><span class="doux">${st.parties ? ui.pluriel(st.parties, 'partie') + ' · ' + ui.pluriel(st.victoires, 'victoire') : 'Pas encore de partie terminée'}</span></span>${A.icone('droite')}</a></li>`;
          }).join('')}</ul>` : ui.vide('Ajoute les personnes avec qui tu joues : un prénom et une couleur suffisent.')}
          <button type="button" class="btn btn-large" data-ajouter>${A.icone('plus')}Ajouter un joueur</button>
          <section class="carte sauvegarde" aria-labelledby="t-sauvegarde">
            <h2 id="t-sauvegarde">Sauvegarde</h2>
            <p class="doux">Tout reste sur ce téléphone. Garde une copie (joueurs, règles perso et parties) dans un fichier, pour changer de téléphone ou ne rien perdre.</p>
            <div class="actions"><button type="button" class="btn btn-secondaire btn-petit" data-exporter>${A.icone('telecharger')}Télécharger la sauvegarde</button>
              <label class="btn btn-discret btn-petit bouton-fichier">${A.icone('envoyer')}Restaurer un fichier<input type="file" accept=".json,application/json" data-importer></label></div>
          </section>`;
        racine.querySelector('[data-ajouter]').onclick = () => ui.feuilleJoueur(null);
        racine.querySelector('[data-exporter]').onclick = exporter;
        racine.querySelector('[data-importer]').onchange = importer;
      };
      await dessiner();
      const stops = [S.ecouter('joueurs', dessiner), S.ecouter('parties', dessiner)];
      return () => stops.forEach(s => s());
    }
  };

  window.ECRANS_APP.joueur = {
    titre: 'Joueur', parent: 'joueurs',
    async rendre(racine, params, actif) {
      const id = params[0];
      const dessiner = async () => {
        const j = S.joueur(id);
        const parties = await S.parties();
        if (!actif()) return;
        if (!j) { racine.innerHTML = `<h1>Joueur</h1>${ui.vide('Ce joueur n’existe plus.', '<div class="actions actions-centre"><a class="btn" href="#/joueurs">Tous les joueurs</a></div>')}`; return; }
        const st = S.statsJoueur(id, parties);
        const pct = st.parties ? Math.round(st.victoires / st.parties * 100) : 0;
        const enCours = parties.filter(p => p.statut === 'en-cours' && p.joueurs.some(x => x.id === id)).length;
        racine.innerHTML = `<div class="tete-joueur">${ui.avatar(j, 'grand')}<h1>${A.esc(j.nom)}</h1></div>
          <div class="actions"><button type="button" class="btn btn-secondaire btn-petit" data-modifier>${A.icone('crayon')}Modifier</button>
            <button type="button" class="btn btn-discret btn-petit texte-danger" data-supprimer>${A.icone('corbeille')}Supprimer</button></div>
          ${st.serie >= 2 ? `<p class="serie">${A.icone('trophee')}${st.serie} victoires de suite !</p>` : ''}
          <div class="chiffres">
            <div class="carte"><span class="doux">Parties terminées</span><span class="chiffre">${ui.nombre(st.parties)}</span></div>
            <div class="carte"><span class="doux">Victoires</span><span class="chiffre">${ui.nombre(st.victoires)}</span></div>
            <div class="carte"><span class="doux">Taux de victoire</span><span class="chiffre">${pct} %</span></div>
            <div class="carte"><span class="doux">Meilleure série</span><span class="chiffre">${ui.nombre(st.serieMax)}</span></div>
          </div>
          ${enCours ? `<p class="doux">${ui.pluriel(enCours, 'partie')} en cours.</p>` : ''}
          ${Object.keys(st.parJeu).length ? `<section class="carte"><h2>Par jeu</h2><ul class="liste">${Object.entries(st.parJeu).sort((a, b) => b[1].parties - a[1].parties).map(([nom, x]) => `<li class="ligne-stat"><span class="pousse">${A.esc(nom)}</span><span class="doux">${ui.pluriel(x.victoires, 'victoire')} sur ${x.parties}</span>
              <span class="progres progres-court" aria-hidden="true"><i data-prog="${Math.round(x.victoires / x.parties * 100)}"></i></span></li>`).join('')}</ul></section>` : ''}
          ${st.prises ? `<section class="carte"><h2>Au tarot</h2><p>${ui.pluriel(st.prises, 'prise')}, dont ${ui.nombre(st.prisesReussies)} réussie${st.prisesReussies > 1 ? 's' : ''} (${Math.round(st.prisesReussies / st.prises * 100)} %).</p></section>` : ''}
          ${st.meilleur ? `<section class="carte"><h2>Meilleur score</h2><p><span class="chiffre">${ui.nombre(st.meilleur.total)}</span> <span class="doux">au jeu ${A.esc(st.meilleur.jeu)}</span></p></section>` : ''}
          ${st.dernieres.length ? `<h2>Dernières parties</h2><ul class="liste carte">${st.dernieres.map(p => {
            const c = S.calculer(p); const part = c.participants.find(x => x.membres.includes(id));
            const gagne = part && (p.gagnant || []).includes(part.id);
            return `<li><a class="ligne-lien" href="#/partie/${A.esc(p.id)}"><span class="pousse"><b>${A.esc(p.modele.nom)}</b><span class="doux">${A.esc(ui.date(p.date))}</span></span>${gagne ? `<span class="pastille pastille-2">${A.icone('trophee')}Gagné</span>` : part ? `<span class="doux">${ui.nombre(c.totaux[part.id])}</span>` : ''}</a></li>`;
          }).join('')}</ul>` : ui.vide('Pas encore de partie terminée pour ' + A.esc(j.nom) + '.')}`;
        racine.querySelectorAll('[data-prog]').forEach(i => { i.style.width = i.dataset.prog + '%'; });
        racine.querySelector('[data-modifier]').onclick = () => ui.feuilleJoueur(j);
        racine.querySelector('[data-supprimer]').onclick = async () => {
          if (!await A.confirmer('Supprimer ' + j.nom + ' ?', 'Ses parties passées gardent son nom et ses scores.', 'Supprimer', true)) return;
          const sauve = S.supprimerJoueur(j.id);
          location.hash = '#/joueurs';
          A.toast(j.nom + ' a été supprimé.', { libelle: 'Annuler', faire: () => S.remettreJoueur(sauve) });
        };
      };
      await dessiner();
      return S.ecouter('joueurs', dessiner);
    }
  };

  /** Feuille d'ajout ou de modification d'un joueur (prénom et couleur). */
  ui.feuilleJoueur = function (j) {
    let couleur = j ? j.couleur : S.couleurLibre();
    const html = `<form id="form-joueur" novalidate>
        <label class="champ"><span>Prénom</span><input name="nom" maxlength="30" autocomplete="off" value="${j ? A.esc(j.nom) : ''}" required data-focus></label>
        <fieldset class="couleurs"><legend>Couleur</legend>${Array.from({ length: S.COULEURS }, (_, k) => k + 1).map(c => `<button type="button" class="pastille-couleur ${ui.c(c)}" data-couleur="${c}" aria-pressed="${c === couleur}" aria-label="Couleur ${c}"></button>`).join('')}</fieldset>
        <p class="erreur" role="alert" id="err-joueur"></p>
        <button class="btn btn-large">${A.icone('ok')}${j ? 'Enregistrer' : 'Ajouter'}</button></form>`;
    A.feuille(j ? 'Modifier ' + j.nom : 'Nouveau joueur', html, f => {
      f.querySelectorAll('[data-couleur]').forEach(b => { b.onclick = () => { couleur = +b.dataset.couleur; f.querySelectorAll('[data-couleur]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); }; });
      f.querySelector('#form-joueur').onsubmit = e => {
        e.preventDefault();
        const champ = f.querySelector('[name="nom"]');
        try {
          if (j) { S.modifierJoueur(j.id, { nom: champ.value, couleur }); A.fermerFeuille(); A.toast('Enregistré.'); }
          else { const n = S.ajouterJoueur(champ.value, couleur); A.fermerFeuille(); A.toast(n.nom + ' fait partie des joueurs.'); }
        } catch (ex) { f.querySelector('#err-joueur').textContent = ex.message; champ.setAttribute('aria-invalid', 'true'); champ.focus(); }
      };
    });
  };

  async function exporter() {
    const d = await S.exporter();
    const blob = new Blob([JSON.stringify(d, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'scoreo-sauvegarde-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    A.toast('Sauvegarde téléchargée (' + ui.pluriel(d.parties.length, 'partie') + ').');
  }
  async function importer(e) {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) { A.toast('Ce fichier est trop gros pour être une sauvegarde.'); return; }
    try {
      const d = JSON.parse(await f.text());
      const r = await S.importer(d);
      A.toast(`Restauré : ${ui.pluriel(r.joueurs, 'joueur')}, ${ui.pluriel(r.regles, 'règle')}, ${ui.pluriel(r.parties, 'partie')} en plus.`);
    } catch (ex) { A.toast(ex instanceof SyntaxError ? 'Ce fichier n’est pas lisible.' : ex.message); }
  }
})();
