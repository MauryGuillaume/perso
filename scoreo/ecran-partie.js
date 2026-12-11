/* ecran-partie.js — Scoreo : feuille de score (classement en direct, manches, annuler, mode table, fin de partie). */
(function () {
  'use strict';
  const S = window.scoreo, A = window.appli, ui = S.ui;

  const DONNE = ['tarot', 'belote', 'coinche', 'gagnant-ramasse', 'perdants-marquent', 'classement', 'retourner'];

  window.ECRANS_APP.partie = {
    titre: 'Partie', onglet: 'Partie', icone: 'liste',
    async rendre(racine, params, actif) {
      let id = params[0];
      if (!id) {
        const enCours = await S.partiesEnCours();
        if (!actif()) return;
        if (enCours[0]) id = enCours[0].id;
        else {
          racine.innerHTML = `<h1>Partie</h1>${ui.vide('Pas de partie en cours. Choisis un jeu et tes joueurs pour commencer.', '<div class="actions actions-centre"><a class="btn" href="#/accueil">' + A.icone('ajouter') + 'Nouvelle partie</a></div>')}`;
          return;
        }
      }
      let table = null;
      const dessiner = async () => {
        const p = await S.partie(id);
        if (!actif()) return;
        if (!p) { racine.innerHTML = `<h1>Partie</h1>${ui.vide('Cette partie n’existe plus.', '<div class="actions actions-centre"><a class="btn" href="#/accueil">Retour à l’accueil</a></div>')}`; return; }
        rendrePartie(racine, p);
        if (table) table.maj(p);
      };
      function rendrePartie(r, p) {
        const calc = S.calculer(p);
        const m = p.modele;
        const enCours = p.statut === 'en-cours';
        const parts = calc.participants;
        const partDe = pid => parts.find(x => x.id === pid);
        const nbM = p.manches.length;
        const donneur = DONNE.includes(m.saisie) && p.joueurs.length ? p.joueurs[nbM % p.joueurs.length] : null;
        const premier = calc.classement[0];
        const gagnants = (p.gagnant && p.gagnant.length ? p.gagnant : calc.gagnants).map(partDe).filter(Boolean);

        r.innerHTML = `<h1>${A.esc(m.nom)}</h1>
          <p class="sous-titre">${A.esc(ui.resumeModele(m, p.reglages))} · ${A.esc(ui.date(p.date))}</p>
          ${!enCours ? `<div class="carte carte-teinte bravo">
              <span class="bravo-icone">${A.icone('trophee')}</span>
              <div class="pousse"><h2>${gagnants.length ? 'Bravo ' + A.esc(gagnants.map(g => g.nom).join(' et ')) + ' !' : 'Partie terminée'}</h2>
              <p class="doux">${ui.pluriel(nbM, 'manche')}${p.fin ? ' · terminée le ' + A.esc(ui.dateHeure(p.fin)) : ''}</p></div></div>` : ''}
          <ol class="classement" aria-label="Classement">${calc.classement.map(c => ligneClassement(c, partDe(c.id), calc, p, premier)).join('')}</ol>
          ${enCours ? `<div class="actions-partie">
              <a class="btn btn-large" href="#/manche/${A.esc(p.id)}" data-focus-manche>${A.icone('plus')}${m.saisie === 'des' ? 'Remplir une case' : 'Nouvelle manche'}</a>
              ${m.saisie === 'des' ? `<p class="doux centre-texte">À <b>${A.esc((partDe(S.joueurSuivantDes(calc)) || {}).nom || '')}</b> de jouer</p>`
                : donneur ? `<p class="doux centre-texte">${nbM ? 'Manche ' + (nbM + 1) + ' : ' : ''}à <b>${A.esc(donneur.nom)}</b> de distribuer</p>`
                : `<p class="doux centre-texte">Manche ${nbM + 1}${S.typeFin(p) === 'manches' && S.nbManches(p) ? ' sur ' + S.nbManches(p) : ''}</p>`}
            </div>` : `<div class="actions actions-centre"><button type="button" class="btn" data-rejouer>${A.icone('rejouer')}Rejouer avec les mêmes</button></div>`}
          <div class="outils-partie" role="group" aria-label="Actions de la partie">
            ${enCours && nbM ? `<button type="button" class="btn btn-secondaire btn-petit" data-annuler>${A.icone('annuler')}Annuler la dernière</button>` : ''}
            <button type="button" class="btn btn-secondaire btn-petit" data-table>${A.icone('pleinEcran')}Mode table</button>
            <button type="button" class="btn btn-discret btn-petit" data-regles>${A.icone('livre')}Règles</button>
            <button type="button" class="btn btn-discret btn-petit" data-partager>${A.icone('partager')}Partager</button>
          </div>
          ${m.saisie === 'des' ? grilleDes(p, calc) : tableauManches(p, calc)}
          <div class="actions actions-fin">
            ${enCours ? `<button type="button" class="btn btn-discret" data-terminer>${A.icone('ok')}Terminer la partie</button>` : `<button type="button" class="btn btn-discret" data-reprendre>${A.icone('rejouer')}Reprendre la partie</button>`}
            <button type="button" class="btn btn-discret texte-danger" data-supprimer>${A.icone('corbeille')}Supprimer</button>
          </div>`;

        const q = s => r.querySelector(s);
        if (q('[data-annuler]')) q('[data-annuler]').onclick = () => annulerDerniere(p);
        q('[data-table]').onclick = () => { table = modeTable(p, () => { table = null; }); };
        q('[data-regles]').onclick = () => ui.ouvrirRegles(m);
        q('[data-partager]').onclick = () => ui.partager('Scoreo · ' + m.nom, texteResultat(p, calc));
        if (q('[data-terminer]')) q('[data-terminer]').onclick = async () => {
          if (!await A.confirmer('Terminer la partie ?', 'Le classement actuel devient le résultat final. Tu pourras la reprendre depuis l’historique.', 'Terminer')) return;
          p.statut = 'terminee'; p.fin = new Date().toISOString(); p.finAuto = false;
          await S.enregistrerPartie(p);
        };
        if (q('[data-reprendre]')) q('[data-reprendre]').onclick = async () => { p.statut = 'en-cours'; p.fin = null; p.finAuto = false; await S.enregistrerPartie(p); A.toast('La partie reprend.'); };
        if (q('[data-rejouer]')) q('[data-rejouer]').onclick = () => rejouer(p);
        q('[data-supprimer]').onclick = async () => {
          if (!await A.confirmer('Supprimer la partie ?', 'Elle disparaît de l’historique et des statistiques.', 'Supprimer', true)) return;
          const copie = JSON.parse(JSON.stringify(p));
          await S.supprimerPartie(p.id);
          location.hash = '#/historique';
          A.toast('Partie supprimée.', { libelle: 'Annuler', faire: async () => { await S.enregistrerPartie(copie); A.aller('#/partie/' + copie.id); } });
        };
        r.querySelectorAll('[data-manche]').forEach(tr => {
          const aller = () => { location.hash = '#/manche/' + p.id + '/' + tr.dataset.manche; };
          tr.onclick = aller;
          tr.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aller(); } };
        });
        r.querySelectorAll('[data-prog]').forEach(i => { i.style.width = i.dataset.prog + '%'; });
        r.querySelectorAll('[data-case]').forEach(b => { b.onclick = () => { location.hash = '#/manche/' + p.id + '/' + b.dataset.case; }; });
      }
      await dessiner();
      if (actif() && sessionStorage.getItem('scoreo-table') === id) { sessionStorage.removeItem('scoreo-table'); const p = await S.partie(id); if (p && actif()) table = modeTable(p, () => { table = null; }); }
      const stop = S.ecouter('parties', dessiner);
      return () => { stop(); if (table) table.fermer(); };
    }
  };

  function ligneClassement(c, part, calc, p, premier) {
    const prog = S.progression(calc, p, c.id);
    const ecart = premier && c.id !== premier.id && !c.elimine ? Math.abs(c.total - premier.total) : null;
    const gagnant = p.statut === 'terminee' && (p.gagnant || []).includes(c.id);
    const derniere = calc.detail.length ? calc.detail[calc.detail.length - 1] : null;
    const delta = derniere ? derniere.points[c.id] : null;
    return `<li class="carte ligne-classement${c.elimine ? ' elimine' : ''}${gagnant ? ' gagnant' : ''}">
      <span class="rang" aria-label="${c.rang}e">${c.rang}</span>
      ${ui.avatar(part)}
      <span class="pousse"><b class="nom-classement">${A.esc(part.nom)}</b>
        <span class="doux">${c.elimine ? 'Éliminé' : !calc.detail.length ? 'Pas encore de points' : ecart != null ? (ecart ? 'à ' + ui.nombre(ecart) + ' du premier' : 'à égalité') : gagnant ? 'Gagnant' : calc.detail.length ? 'En tête' : ' '}${delta ? ' · dernière manche ' + ui.signe(delta) : ''}</span>
        ${prog != null ? `<span class="progres" aria-hidden="true"><i data-prog="${Math.round(prog * 100)}"></i></span>` : ''}</span>
      <span class="chiffre total">${ui.nombre(c.total)}</span>
    </li>`;
  }

  function tableauManches(p, calc) {
    if (!calc.detail.length) return `<p class="doux centre-texte">Aucune manche pour l’instant.</p>`;
    const parts = calc.participants;
    const lignes = calc.detail.slice().reverse().map(d => {
      const notes = Object.values(d.notes).concat(d.note ? [d.note] : []);
      return `<tr data-manche="${d.index}" tabindex="0" aria-label="Manche ${d.index + 1}, toucher pour corriger">
        <th scope="row">${d.index + 1}</th>
        ${parts.map(x => `<td class="${d.points[x.id] < 0 ? 'negatif' : ''}${d.notes[x.id] ? ' marque' : ''}">${ui.nombre(d.points[x.id])}</td>`).join('')}
      </tr>${notes.length ? `<tr class="ligne-note" aria-hidden="true"><td></td><td colspan="${parts.length}">${A.esc(notes.join(' · '))}</td></tr>` : ''}`;
    }).join('');
    return `<h2>Manches</h2><p class="doux">Touche une manche pour la corriger ou la supprimer.</p>
      <div class="tableau-defile" tabindex="0" role="region" aria-label="Tableau des manches"><table class="tableau-manches">
        <thead><tr><th scope="col">N°</th>${parts.map(x => `<th scope="col">${ui.puce(x.couleur)}${A.esc(x.court)}</th>`).join('')}</tr></thead>
        <tbody>${lignes}</tbody>
        <tfoot><tr><th scope="row">Total</th>${parts.map(x => `<td>${ui.nombre(calc.totaux[x.id])}</td>`).join('')}</tr></tfoot>
      </table></div>`;
  }

  function grilleDes(p, calc) {
    const parts = calc.participants;
    const enCours = p.statut === 'en-cours';
    const ligne = c => `<tr><th scope="row">${A.esc(c.nom)}</th>${parts.map(x => {
      const g = calc.grilles[x.id] || {};
      const v = g[c.id];
      const idx = p.manches.findIndex(mm => mm.saisie.joueur === x.id && mm.saisie.case === c.id);
      if (v === undefined) return `<td>${enCours ? `<button type="button" class="case-vide" data-case="${A.esc(x.id)}~${c.id}" aria-label="${A.esc(c.nom)} pour ${A.esc(x.nom)}">${A.icone('plus')}</button>` : '–'}</td>`;
      return `<td><button type="button" class="case-pleine${v === 0 ? ' barree' : ''}" data-case="${idx}" aria-label="${A.esc(c.nom)} de ${A.esc(x.nom)} : ${v}, corriger">${v === 0 ? '✕' : ui.nombre(v)}</button></td>`;
    }).join('')}</tr>`;
    const totaux = parts.map(x => S.totalDes(calc.grilles[x.id]));
    return `<h2>Grille</h2><p class="doux">Touche une case vide pour la remplir, une case pleine pour la corriger.</p>
      <div class="tableau-defile" tabindex="0" role="region" aria-label="Grille des 5 dés"><table class="tableau-manches grille-des">
        <thead><tr><th scope="col">Case</th>${parts.map(x => `<th scope="col">${ui.puce(x.couleur)}${A.esc(x.court)}</th>`).join('')}</tr></thead>
        <tbody>${S.DES.cases.filter(c => c.haut).map(ligne).join('')}
          <tr class="sous-total"><th scope="row">Haut (bonus dès 63)</th>${totaux.map(t => `<td>${t.haut}${t.bonus ? ' +' + t.bonus : ''}</td>`).join('')}</tr>
          ${S.DES.cases.filter(c => !c.haut).map(ligne).join('')}</tbody>
        <tfoot><tr><th scope="row">Total</th>${totaux.map(t => `<td>${ui.nombre(t.total)}</td>`).join('')}</tr></tfoot>
      </table></div>`;
  }

  async function annulerDerniere(p) {
    const retiree = p.manches.pop();
    await S.enregistrerPartie(p);
    A.toast('Manche ' + (p.manches.length + 1) + ' annulée.', { libelle: 'Rétablir', faire: async () => { const q = await S.partie(p.id); q.manches.push(retiree); await S.enregistrerPartie(q); } });
  }

  async function rejouer(p) {
    const jeu = S.modele(p.jeu) ? p.jeu : null;
    if (!jeu) { A.toast('Cette règle n’existe plus.'); return; }
    const presents = p.joueurs.filter(j => S.joueur(j.id)).map(j => j.id);
    const q = await S.nouvellePartie({ jeu, joueurs: presents, equipes: p.equipes, reglages: p.reglages });
    A.aller('#/partie/' + q.id);
    A.toast('Nouvelle partie, mêmes joueurs. Bonne chance !');
  }

  function texteResultat(p, calc) {
    const parts = calc.participants;
    const lignes = calc.classement.map(c => `${c.rang}. ${parts.find(x => x.id === c.id).nom} : ${ui.nombre(c.total)}${c.elimine ? ' (éliminé)' : ''}`);
    const etat = p.statut === 'terminee' ? 'Résultat final' : 'Après ' + ui.pluriel(p.manches.length, 'manche');
    return `${p.modele.nom} · ${ui.date(p.date)}\n${etat} :\n${lignes.join('\n')}\n\nCompté avec Scoreo`;
  }

  /* ---------- Mode table : grands chiffres, écran allumé ---------- */
  function modeTable(p, apresFermeture) {
    const fond = document.createElement('div');
    fond.className = 'mode-table';
    fond.setAttribute('role', 'dialog');
    fond.setAttribute('aria-modal', 'true');
    fond.setAttribute('aria-label', 'Mode table : ' + p.modele.nom);
    document.body.appendChild(fond);
    const retour = document.activeElement;
    const remplir = partie => {
      const calc = S.calculer(partie);
      const parts = calc.participants;
      fond.innerHTML = `<div class="mode-table-tete"><b>${A.esc(partie.modele.nom)}</b><span>${ui.pluriel(partie.manches.length, 'manche')}</span>
          <button type="button" class="btn-rond" data-fermer aria-label="Quitter le mode table">${A.icone('fermer')}</button></div>
        <ol class="mode-table-liste">${calc.classement.map(c => { const x = parts.find(y => y.id === c.id); return `<li class="${ui.c(x.couleur)}${c.elimine ? ' elimine' : ''}"><span class="mt-rang">${c.rang}</span><span class="mt-nom">${A.esc(x.nom)}</span><span class="mt-total">${ui.nombre(c.total)}</span></li>`; }).join('')}</ol>
        ${partie.statut === 'en-cours' ? `<a class="btn btn-large" href="#/manche/${A.esc(partie.id)}" data-nouvelle>${A.icone('plus')}${partie.modele.saisie === 'des' ? 'Remplir une case' : 'Nouvelle manche'}</a>` : ''}`;
      fond.querySelector('[data-fermer]').onclick = fermer;
      const n = fond.querySelector('[data-nouvelle]');
      if (n) n.onclick = () => { sessionStorage.setItem('scoreo-table', partie.id); };
      fond.querySelector('[data-fermer]').focus();
    };
    const touche = e => { if (e.key === 'Escape') fermer(); };
    function fermer() {
      document.removeEventListener('keydown', touche);
      ui.garderAllume(false);
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
      fond.remove();
      if (retour && document.body.contains(retour)) retour.focus();
      apresFermeture();
    }
    document.addEventListener('keydown', touche);
    remplir(p);
    ui.garderAllume(true);
    if (fond.requestFullscreen) fond.requestFullscreen().catch(() => {});
    return { maj: remplir, fermer };
  }
  S.ui.modeTable = modeTable;
})();
