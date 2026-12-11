/* ecran-noms.js — Tournette : tirage de noms sans remise. L'état (« restants ») est enregistré dans la liste :
   on reprend le lendemain là où on s'était arrêté. Un tirage à la fois : seul le dernier nom tiré est affiché. */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const ECRANS = window.ECRANS_APP = window.ECRANS_APP || {};
  const A = window.appli = window.appli || {};

  /** Écran de choix d'une liste, partagé par Tirage de noms et Équipes. */
  T.choixListe = function (racine, titre, texte, chemin, listes) {
    racine.innerHTML = `<h1>${A.esc(titre)}</h1><p class="sous-titre">${A.esc(texte)}</p>
      ${listes.length ? `<h2>Choisissez une liste</h2><ul class="carte liste liste-montants">${listes.map(l => `<li><a href="#/${chemin}/${encodeURIComponent(l.id)}">
        <span class="pousse">${A.esc(l.nom)}</span><span class="montant">${l.elements.length}</span>${A.icone('droite', 'ic-doux')}</a></li>`).join('')}</ul>
        <a class="btn btn-secondaire" href="#/listes/nouvelle">${A.icone('ajouter')}Nouvelle liste</a>`
      : `<div class="carte vide-carte"><span class="illustration" aria-hidden="true"></span><p>Il faut d'abord une liste de noms. Créez-la une fois : elle resservira à chaque tirage.</p>
        <div class="actions actions-centre"><a class="btn" href="#/listes/nouvelle">${A.icone('ajouter')}Créer une liste</a></div></div>`}`;
  };

  ECRANS.noms = {
    titre: 'Tirage de noms', parent: 'accueil',
    async rendre(racine, [idListe]) {
      const D = T.donnees, H = T.hasard, E = T.effets, moi = A.jeton();
      if (!idListe) {
        const listes = await D.listes();
        if (moi === A.jeton()) T.choixListe(racine, 'Tirage de noms', 'Chacun son tour : un nom tiré ne revient pas avant que tout le monde soit passé.', 'noms', listes);
        return;
      }
      let liste = await D.liste(idListe);
      if (moi !== A.jeton()) return;
      if (!liste) { racine.innerHTML = `<h1>Tirage de noms</h1><p class="carte" role="alert">Cette liste n'existe plus. <a href="#/noms">Choisir une autre liste</a></p>`; return; }
      let enCours = false, dernier = null, minuteurs = [];

      racine.innerHTML = `<h1>Tirage de noms</h1>
        <p class="sous-titre"><a href="#/liste/${encodeURIComponent(liste.id)}">${A.esc(liste.nom)}</a> · <a href="#/noms">changer de liste</a></p>
        <div class="carte carte-teinte nom-carte">
          <p class="nom-tire" id="nom" aria-live="polite"></p>
          <p class="cle-libelle" id="compte"></p>
          <div class="progres" aria-hidden="true"><i id="barre"></i></div>
        </div>
        <button type="button" class="btn btn-large" id="tirer">${A.icone('noms')}Tirer un nom</button>
        ${E.bandeauSecousse()}
        <div class="actions">
          <button type="button" class="btn btn-secondaire btn-petit" id="plusieurs">Tirer plusieurs noms</button>
          <button type="button" class="btn btn-discret btn-petit" id="remettre">${A.icone('relancer')}Remettre tout le monde</button>
        </div>
        <details class="carte details-noms"><summary id="resume"></summary><div id="detail"></div></details>`;

      const nom = racine.querySelector('#nom'), btn = racine.querySelector('#tirer');
      const restants = () => D.restants(liste);

      const maj = () => {
        const r = restants(), total = liste.elements.length, faits = total - r.length;
        racine.querySelector('#compte').textContent = r.length ? `${r.length} restant${r.length > 1 ? 's' : ''} sur ${total}` : `Tout le monde est passé (${total})`;
        racine.querySelector('#barre').style.width = (total ? Math.round(100 * faits / total) : 0) + '%';
        btn.disabled = !r.length || enCours;
        racine.querySelector('#plusieurs').disabled = r.length < 2 || enCours;
        if (!dernier && !enCours) nom.innerHTML = r.length ? `<span class="doux">Prêt</span>${faits ? 'On reprend où vous en étiez.' : 'Touchez « Tirer un nom ».'}` : '<span class="doux">Terminé</span>Tout le monde est passé.';
        const setR = new Set(r);
        const passes = liste.elements.filter(e => !setR.has(e.id)), attente = liste.elements.filter(e => setR.has(e.id));
        racine.querySelector('#resume').textContent = `Déjà passés : ${passes.length} · À venir : ${attente.length}`;
        racine.querySelector('#detail').innerHTML = `<h3>À venir</h3><p>${attente.map(e => A.esc(e.texte)).join(', ') || '—'}</p>
          <h3>Déjà passés</h3><p class="doux">${passes.map(e => A.esc(e.texte)).join(', ') || '—'} (ordre de la liste)</p>`;
      };

      const enregistrer = () => D.utiliser(liste).then(l => { liste = l; }).catch(e => A.toast(e.message));

      const tirer = combien => {
        const r = restants();
        if (enCours || !r.length) return;
        E.debloquer();
        combien = Math.min(combien || 1, r.length);
        const choisis = H.melanger(r).slice(0, combien);
        liste.restants = r.filter(id => !choisis.includes(id));
        enregistrer();
        const textes = choisis.map(id => liste.elements.find(e => e.id === id).texte);
        dernier = textes;
        enCours = true; maj();
        const finir = () => {
          enCours = false;
          nom.innerHTML = `<span class="doux">${textes.length > 1 ? textes.length + ' noms tirés' : 'Nom tiré'}</span>${textes.map(t => `<b>${A.esc(t)}</b>`).join('')}`;
          nom.classList.add('resultat-gagne');
          A.annoncer((textes.length > 1 ? 'Noms tirés : ' : 'Nom tiré : ') + textes.join(', '));
          E.son('gagne'); E.vibrer([30, 50, 80]);
          maj();
        };
        nom.classList.remove('resultat-gagne');
        if (E.reduit()) { finir(); return; }
        // Défilement façon machine à sous (visuel seulement : le tirage est déjà fait)
        const pool = liste.elements;
        let k = 0;
        const iv = setInterval(() => {
          nom.innerHTML = `<span class="doux">Tirage…</span><b class="defile">${A.esc(pool[H.entier(pool.length)].texte)}</b>`;
          E.son('nom');
          if (++k >= 12) { clearInterval(iv); finir(); }
        }, 70);
        minuteurs.push(iv);
      };

      btn.onclick = () => tirer(1);
      racine.querySelector('#plusieurs').onclick = () => {
        const max = restants().length;
        A.feuille('Tirer plusieurs noms', `<label class="champ"><span>Combien de noms ? (2 à ${max})</span><input type="number" id="combien" inputmode="numeric" min="2" max="${max}" value="2" data-focus></label>
          <div class="actions"><button type="button" class="btn" id="ok">Tirer</button></div>`, f => {
          f.querySelector('#ok').onclick = () => {
            const n = Math.round(Number(f.querySelector('#combien').value));
            if (!(n >= 1 && n <= max)) { f.querySelector('#combien').setAttribute('aria-invalid', 'true'); return; }
            A.fermerFeuille(); tirer(n);
          };
        });
      };
      racine.querySelector('#remettre').onclick = () => {
        const avant = liste.restants;
        liste.restants = null; dernier = null; nom.classList.remove('resultat-gagne');
        enregistrer().then(maj);
        A.toast('Tout le monde est de retour.', { libelle: 'Annuler', faire: () => { liste.restants = avant; enregistrer().then(maj); } });
      };
      E.brancherBandeau(racine);
      maj();
      const stopListes = D.ecouter('listes', () => D.liste(liste.id).then(l => { if (l && !enCours) { liste = l; maj(); } }));
      const stop = E.surSecousse(() => tirer(1));
      return () => { stop(); stopListes(); minuteurs.forEach(m => clearInterval(m)); };
    }
  };
})();
