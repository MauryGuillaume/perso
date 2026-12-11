/* ecran-nouvelle.js — Scoreo : réglages d'une nouvelle partie (joueurs, ordre, équipes, objectif, options). */
(function () {
  'use strict';
  const S = window.scoreo, A = window.appli, ui = S.ui;

  const OBJECTIFS = { belote: [501, 701, 1000, 1500], coinche: [1000, 1500, 2000, 3000], defausse: [250, 500], retourner: [50, 100], rami: [100, 200, 500], huit: [100, 250, 500], president: [10, 20, 30], petanque: [11, 13, 15], quilles: [30, 50], flechettes: [301, 501, 701], dixmille: [5000, 10000] };

  window.ECRANS_APP.nouvelle = {
    titre: 'Nouvelle partie', parent: 'accueil',
    async rendre(racine, params, actif) {
      const m = S.modele(params[0]);
      if (!m) { racine.innerHTML = `<h1>Nouvelle partie</h1>${ui.vide('Ce jeu n’existe pas (ou plus).', '<div class="actions actions-centre"><a class="btn" href="#/accueil">Choisir un jeu</a></div>')}`; return; }
      // Joueurs et réglages de la dernière partie de ce jeu, pour aller vite
      const parties = await S.parties();
      if (!actif()) return;
      const derniere = parties.find(p => p.jeu === m.id);
      const choisis = derniere ? derniere.joueurs.map(j => j.id).filter(id => S.joueur(id)) : [];
      const equipeDe = {};
      if (derniere && derniere.equipes) derniere.equipes.forEach((e, i) => e.forEach(id => { equipeDe[id] = i + 1; }));
      const r0 = derniere ? derniere.reglages || {} : {};
      const reg = {
        fin: m.saisie === 'des' ? 'grille' : r0.fin || m.fin,
        objectif: r0.objectif !== undefined ? r0.objectif : m.objectif,
        manches: r0.manches || m.manches || 10,
        arrondi: !!r0.arrondi,
        sens: r0.sens || m.sens
      };
      const nbEquipes = m.equipes || 0;

      function dessiner() {
        const tous = S.joueurs();
        const pris = choisis.filter(id => S.joueur(id));
        choisis.length = 0; pris.forEach(id => choisis.push(id));
        if (nbEquipes) choisis.forEach((id, i) => { if (!equipeDe[id] || equipeDe[id] > nbEquipes) equipeDe[id] = (i % nbEquipes) + 1; });
        const fins = [{ valeur: 'objectif', libelle: 'Objectif' }, { valeur: 'manches', libelle: 'Manches' }, { valeur: 'main', libelle: 'Quand on veut' }];

        racine.innerHTML = `<h1>${A.esc(m.nom)}</h1>
          <p class="sous-titre">${A.esc(m.court || '')}</p>
          <div class="actions"><button type="button" class="btn btn-discret btn-petit" data-regles>${A.icone('livre')}Lire les règles</button>
            ${m.integre ? `<a class="btn btn-discret btn-petit" href="#/regle/copie-${A.esc(m.id)}">${A.icone('copier')}Adapter ces règles</a>` : `<a class="btn btn-discret btn-petit" href="#/regle/${A.esc(m.id)}">${A.icone('crayon')}Modifier la règle</a>`}</div>
          <form id="form-partie" novalidate>
          <section class="carte" aria-labelledby="t-joueurs">
            <h2 id="t-joueurs">Joueurs <span class="doux">(${m.joueursMin === m.joueursMax ? m.joueursMin : m.joueursMin + ' à ' + m.joueursMax})</span></h2>
            ${tous.length ? `<div class="choix choix-joueurs" role="group" aria-label="Qui joue ?">${tous.map(j => `<button type="button" data-joueur="${A.esc(j.id)}" aria-pressed="${choisis.includes(j.id)}">${ui.puce(j.couleur)}<span>${A.esc(j.nom)}</span></button>`).join('')}</div>` : '<p class="doux">Ajoute les joueurs autour de la table.</p>'}
            <div class="ajout-rapide"><label class="champ"><span>Nouveau joueur</span><input name="nouveau" maxlength="30" autocomplete="off" placeholder="Prénom" enterkeyhint="done"></label>
              <button type="button" class="btn btn-secondaire" data-ajouter>${A.icone('plus')}Ajouter</button></div>
            ${choisis.length ? `<h3>${nbEquipes ? 'Ordre et équipes' : 'Ordre autour de la table'}</h3><p class="doux">${nbEquipes ? 'Choisis l’équipe de chacun. ' : ''}Le premier distribue en premier.</p>
              <ol class="ordre">${choisis.map((id, i) => { const j = S.joueur(id); return `<li>
                ${ui.avatar(j, 'petit')}<span class="pousse">${A.esc(j.nom)}</span>
                ${nbEquipes ? `<span class="segments segments-equipe" role="group" aria-label="Équipe de ${A.esc(j.nom)}">${Array.from({ length: nbEquipes }, (_, k) => `<button type="button" data-equipe="${A.esc(id)}" data-n="${k + 1}" aria-pressed="${equipeDe[id] === k + 1}">É${k + 1}</button>`).join('')}</span>` : ''}
                <button type="button" class="btn-rond btn-mini" data-monter="${i}" aria-label="Monter ${A.esc(j.nom)}" ${i === 0 ? 'disabled' : ''}>${A.icone('haut')}</button>
                <button type="button" class="btn-rond btn-mini" data-descendre="${i}" aria-label="Descendre ${A.esc(j.nom)}" ${i === choisis.length - 1 ? 'disabled' : ''}>${A.icone('bas')}</button></li>`; }).join('')}</ol>` : ''}
          </section>
          <section class="carte" aria-labelledby="t-fin">
            <h2 id="t-fin">${m.descendre ? 'Points de départ' : 'Fin de la partie'}</h2>
            ${m.saisie === 'des' ? '<p class="doux">La partie s’arrête quand toutes les grilles sont pleines.</p>'
              : m.descendre ? ui.champPoints({ nom: 'objectif', libelle: 'Départ', valeur: reg.objectif || 501, min: 1, max: 100000, rapides: [], pas: 100 }) + rapidesObjectif()
              : m.exact ? ui.champPoints({ nom: 'objectif', libelle: 'Score exact à atteindre', valeur: reg.objectif, min: 1, max: 100000, pas: 5 }) + rapidesObjectif() + (m.retour != null ? `<p class="doux">Au-delà, retour à ${ui.nombre(m.retour)}.</p>` : '')
              : `<div class="segments" role="group" aria-label="Fin de la partie">${fins.map(f => `<button type="button" data-fin="${f.valeur}" aria-pressed="${reg.fin === f.valeur}">${f.libelle}</button>`).join('')}</div>
                ${reg.fin === 'objectif' ? ui.champPoints({ nom: 'objectif', libelle: m.sens === 'bas' && reg.sens !== 'haut' ? 'La partie s’arrête quand un joueur atteint' : 'Points à atteindre', valeur: reg.objectif, min: 1, max: 1000000, pas: pasObjectif(reg.objectif) }) + rapidesObjectif() : ''}
                ${reg.fin === 'manches' ? ui.champPoints({ nom: 'manches', libelle: 'Nombre de manches', valeur: reg.manches, min: 1, max: 200, pas: 1 }) : ''}
                ${reg.fin === 'main' ? '<p class="doux">Tu arrêtes la partie quand tu veux avec « Terminer la partie ».</p>' : ''}`}
            ${m.id === 'libre' ? `<h3>Qui gagne ?</h3><div class="segments" role="group" aria-label="Qui gagne">
                <button type="button" data-sens="haut" aria-pressed="${reg.sens !== 'bas'}">Le plus haut total</button><button type="button" data-sens="bas" aria-pressed="${reg.sens === 'bas'}">Le plus bas total</button></div>` : ''}
            ${['belote', 'coinche'].includes(m.saisie) ? `<label class="interrupteur"><input type="checkbox" name="arrondi" ${reg.arrondi ? 'checked' : ''}><span>Arrondir les points à la dizaine <span class="doux">(86 → 90, total 160)</span></span></label>` : ''}
          </section>
          <p class="erreur" id="erreur" role="alert"></p>
          <button class="btn btn-large" data-commencer>${A.icone('ok')}Commencer</button>
          </form>`;

        const q = s => racine.querySelector(s);
        q('[data-regles]').onclick = () => ui.ouvrirRegles(m);
        racine.querySelectorAll('[data-joueur]').forEach(b => {
          b.onclick = () => {
            const id = b.dataset.joueur; const i = choisis.indexOf(id);
            if (i >= 0) choisis.splice(i, 1); else choisis.push(id);
            garder(); dessiner();
            const x = racine.querySelector(`[data-joueur="${CSS.escape(id)}"]`); if (x) x.focus();
          };
        });
        const ajouter = () => {
          const champ = q('[name="nouveau"]');
          try { const j = S.ajouterJoueur(champ.value); choisis.push(j.id); garder(); dessiner(); q('[name="nouveau"]').focus(); A.toast(j.nom + ' rejoint la partie.'); }
          catch (e) { q('#erreur').textContent = e.message; champ.setAttribute('aria-invalid', 'true'); champ.focus(); }
        };
        q('[data-ajouter]').onclick = ajouter;
        q('[name="nouveau"]').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ajouter(); } };
        racine.querySelectorAll('[data-monter],[data-descendre]').forEach(b => {
          b.onclick = () => {
            const i = +(b.dataset.monter ?? b.dataset.descendre); const k = b.dataset.monter !== undefined ? i - 1 : i + 1;
            [choisis[i], choisis[k]] = [choisis[k], choisis[i]]; garder(); dessiner();
            const x = racine.querySelector(b.dataset.monter !== undefined ? `[data-monter="${k}"]` : `[data-descendre="${k}"]`) || racine.querySelector(`[data-monter="${k}"],[data-descendre="${k}"]`); if (x && !x.disabled) x.focus();
          };
        });
        racine.querySelectorAll('[data-equipe]').forEach(b => { b.onclick = () => { equipeDe[b.dataset.equipe] = +b.dataset.n; garder(); dessiner(); racine.querySelector(`[data-equipe="${CSS.escape(b.dataset.equipe)}"][data-n="${b.dataset.n}"]`).focus(); }; });
        racine.querySelectorAll('[data-fin]').forEach(b => { b.onclick = () => { garder(); reg.fin = b.dataset.fin; if (reg.fin === 'objectif' && reg.objectif == null) reg.objectif = m.objectif || 100; dessiner(); racine.querySelector(`[data-fin="${b.dataset.fin}"]`).focus(); }; });
        racine.querySelectorAll('[data-sens]').forEach(b => { b.onclick = () => { garder(); reg.sens = b.dataset.sens; dessiner(); racine.querySelector(`[data-sens="${b.dataset.sens}"]`).focus(); }; });
        racine.querySelectorAll('[data-objectif-rapide]').forEach(b => { b.onclick = () => { reg.objectif = +b.dataset.objectifRapide; const i = q('[name="objectif"]'); if (i) i.value = b.dataset.objectifRapide; }; });
        ui.brancherPoints(racine, input => { garder(); if (input.name === 'objectif') { const n = ui.lireNombre(input); if (Number.isFinite(n)) reg.objectif = n; } });
        const arr = q('[name="arrondi"]'); if (arr) arr.onchange = () => { reg.arrondi = arr.checked; };
        q('#form-partie').onsubmit = e => { e.preventDefault(); commencer(); };
      }

      function rapidesObjectif() {
        const v = OBJECTIFS[m.id] || (m.integre ? [] : []);
        return v.length ? `<div class="rapides" role="group" aria-label="Objectifs courants">${v.map(n => `<button type="button" data-objectif-rapide="${n}">${ui.nombre(n)}</button>`).join('')}</div>` : '';
      }
      function pasObjectif(o) { return o >= 1000 ? 100 : o >= 200 ? 50 : o >= 50 ? 10 : 1; }
      /** Garde ce qui a été tapé avant de redessiner. */
      function garder() {
        const o = racine.querySelector('[name="objectif"]'); if (o) { const n = ui.lireNombre(o); if (Number.isFinite(n)) reg.objectif = n; }
        const mm = racine.querySelector('[name="manches"]'); if (mm) { const n = ui.lireNombre(mm); if (Number.isFinite(n)) reg.manches = n; }
      }

      async function commencer() {
        garder();
        const err = racine.querySelector('#erreur');
        const n = choisis.length;
        const dire = t => { err.textContent = t; err.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
        if (n < m.joueursMin) return dire(m.joueursMin === m.joueursMax ? `Il faut ${m.joueursMin} joueurs.` : `Il faut au moins ${m.joueursMin} joueur${m.joueursMin > 1 ? 's' : ''}.`);
        if (n > m.joueursMax) return dire(`${m.joueursMax} joueurs au plus pour ce jeu.`);
        let equipes = null;
        if (nbEquipes) {
          equipes = Array.from({ length: nbEquipes }, (_, k) => choisis.filter(id => equipeDe[id] === k + 1));
          if (equipes.some(e => !e.length)) return dire('Chaque équipe doit avoir au moins un joueur.');
          if (m.parEquipe && equipes.some(e => e.length !== m.parEquipe)) return dire(`Il faut ${m.parEquipe} joueurs par équipe.`);
        }
        const reglages = { fin: reg.fin };
        if (m.saisie !== 'des') {
          if (m.descendre || m.exact || reg.fin === 'objectif') {
            const o = racine.querySelector('[name="objectif"]'); const v = o ? ui.lireNombre(o) : null;
            if (!Number.isFinite(v) || v <= 0) { if (o) { o.setAttribute('aria-invalid', 'true'); o.focus(); } return dire('Donne un nombre de points supérieur à 0.'); }
            reglages.objectif = Math.round(v);
            if (m.descendre || m.exact) reglages.fin = 'objectif';
          } else reglages.objectif = null;
          if (reg.fin === 'manches' && !m.descendre && !m.exact) {
            const v = ui.lireNombre(racine.querySelector('[name="manches"]'));
            if (!Number.isInteger(v) || v < 1) return dire('Donne un nombre de manches (1 ou plus).');
            reglages.manches = v;
          }
        }
        if (['belote', 'coinche'].includes(m.saisie)) reglages.arrondi = reg.arrondi;
        if (m.id === 'libre') reglages.sens = reg.sens;
        const bouton = racine.querySelector('[data-commencer]');
        bouton.disabled = true;
        try {
          const p = await S.nouvellePartie({ jeu: m.id, joueurs: choisis.slice(), equipes, reglages });
          location.hash = '#/partie/' + p.id;
          A.toast('C’est parti ! Bonne partie.');
        } catch (e) { bouton.disabled = false; dire(e.message); }
      }
      dessiner();
      return S.ecouter('joueurs', () => { garder(); dessiner(); });
    }
  };
})();
