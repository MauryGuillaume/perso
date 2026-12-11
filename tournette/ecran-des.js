/* ecran-des.js — Tournette : pile ou face (en tête) et dés D4 à D20 (1 à 6 dés, total).
   Un tirage à la fois : aucun compteur ni historique. La secousse relance le dernier outil touché (dés par défaut, pièce depuis #/des/piece). */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const ECRANS = window.ECRANS_APP = window.ECRANS_APP || {};
  const A = window.appli = window.appli || {};
  const TYPES = [4, 6, 8, 10, 12, 20];
  let angle = 0; // rotation de la pièce, gardée d'un affichage à l'autre

  ECRANS.des = {
    titre: 'Pile ou face et dés', onglet: 'Dés', icone: 'de',
    rendre(racine, [ancre]) {
      const D = T.donnees, H = T.hasard, E = T.effets, R = D.reglages();
      let type = TYPES.includes(R.desType) ? R.desType : 6, nombre = Math.min(6, Math.max(1, R.desNombre || 1));
      let dernier = ancre === 'piece' ? 'piece' : 'des', pieceEnCours = false, desEnCours = false, minuteurs = [];

      racine.innerHTML = `<h1>Pile ou face et dés</h1>
        <section class="carte piece-carte" id="piece-carte" aria-labelledby="t-piece">
          <h2 id="t-piece">Pile ou face</h2>
          <button type="button" class="piece-zone" id="piece" aria-label="Lancer la pièce">
            <span class="piece"><span class="piece-face piece-pile">Pile</span><span class="piece-face piece-dos">Face</span></span>
          </button>
          <p class="resultat" id="res-piece" aria-live="polite">Touchez la pièce pour la lancer.</p>
          <button type="button" class="btn btn-secondaire btn-large" id="lancer-piece">${A.icone('piece')}Lancer la pièce</button>
        </section>
        <section class="carte" aria-labelledby="t-des">
          <h2 id="t-des">Dés</h2>
          <div class="segments segments-des" role="group" aria-label="Type de dé">
            ${TYPES.map(t => `<button type="button" data-type="${t}" aria-pressed="${t === type}">D${t}</button>`).join('')}
          </div>
          <div class="compteur" role="group" aria-label="Nombre de dés">
            <button type="button" class="btn-rond" id="moins" aria-label="Un dé de moins">−</button>
            <span id="nombre" class="compteur-valeur"></span>
            <button type="button" class="btn-rond" id="plus" aria-label="Un dé de plus">+</button>
          </div>
          <div class="des" id="des" aria-hidden="true"></div>
          <p class="resultat" id="res-des" aria-live="polite"></p>
          <button type="button" class="btn btn-large" id="lancer-des">${A.icone('de')}Lancer les dés</button>
        </section>
        ${E.bandeauSecousse()}`;

      const piece = racine.querySelector('.piece'), resPiece = racine.querySelector('#res-piece');
      const zoneDes = racine.querySelector('#des'), resDes = racine.querySelector('#res-des');

      /* ---------- Pièce ---------- */
      piece.style.transform = `rotateY(${angle}deg)`;
      const lancerPiece = () => {
        if (pieceEnCours) return;
        E.debloquer(); dernier = 'piece'; pieceEnCours = true;
        const cote = H.piece();
        const vise = cote === 'pile' ? 0 : 180;
        angle = angle + 1800 + ((vise - angle) % 360 + 360) % 360;
        piece.classList.add('piece-lancee');
        piece.style.transform = `rotateY(${angle}deg)`;
        resPiece.classList.remove('resultat-gagne');
        resPiece.textContent = 'La pièce tourne…';
        E.son('piece');
        minuteurs.push(setTimeout(() => {
          pieceEnCours = false; piece.classList.remove('piece-lancee');
          angle = angle % 360; piece.classList.add('sans-transition'); piece.style.transform = `rotateY(${angle}deg)`;
          void piece.offsetWidth; piece.classList.remove('sans-transition');
          const mot = cote === 'pile' ? 'Pile' : 'Face';
          resPiece.innerHTML = `<span class="doux">Résultat</span><b>${mot}</b>`;
          resPiece.classList.add('resultat-gagne');
          A.annoncer('Résultat : ' + mot); E.vibrer(40);
        }, E.reduit() ? 0 : 1050));
      };
      racine.querySelector('#piece').onclick = lancerPiece;
      racine.querySelector('#lancer-piece').onclick = lancerPiece;

      /* ---------- Dés ---------- */
      const dessinerDes = valeurs => {
        zoneDes.innerHTML = valeurs.map(v => `<span class="de de-${type}"><b>${v == null ? '?' : v}</b></span>`).join('');
      };
      const majNombre = () => {
        racine.querySelector('#nombre').textContent = `${nombre} dé${nombre > 1 ? 's' : ''} D${type}`;
        racine.querySelector('#moins').disabled = nombre <= 1;
        racine.querySelector('#plus').disabled = nombre >= 6;
        dessinerDes(Array(nombre).fill(null));
        resDes.textContent = '';
      };
      const lancerDes = () => {
        if (desEnCours) return;
        E.debloquer(); dernier = 'des'; desEnCours = true;
        const valeurs = H.des(nombre, type);
        resDes.classList.remove('resultat-gagne'); resDes.textContent = 'Les dés roulent…';
        E.son('des');
        const finir = () => {
          desEnCours = false;
          dessinerDes(valeurs);
          const total = valeurs.reduce((s, v) => s + v, 0);
          resDes.innerHTML = nombre > 1 ? `<span class="doux">Total de ${nombre}D${type}</span><b>${total}</b>` : `<span class="doux">D${type}</span><b>${total}</b>`;
          resDes.classList.add('resultat-gagne');
          A.annoncer(nombre > 1 ? `${valeurs.join(', ')} : total ${total}` : `Résultat : ${total}`);
          E.vibrer(40);
        };
        if (E.reduit()) { finir(); return; }
        zoneDes.classList.add('des-roulent');
        let k = 0;
        const iv = setInterval(() => {
          dessinerDes(valeurs.map(() => H.entre(1, type)));
          if (++k >= 9) { clearInterval(iv); zoneDes.classList.remove('des-roulent'); finir(); }
        }, 65);
        minuteurs.push(iv);
      };
      racine.querySelectorAll('[data-type]').forEach(b => {
        b.onclick = () => {
          type = Number(b.dataset.type); D.regler('desType', type);
          racine.querySelectorAll('[data-type]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          majNombre();
        };
      });
      racine.querySelector('#moins').onclick = () => { nombre = Math.max(1, nombre - 1); D.regler('desNombre', nombre); majNombre(); };
      racine.querySelector('#plus').onclick = () => { nombre = Math.min(6, nombre + 1); D.regler('desNombre', nombre); majNombre(); };
      racine.querySelector('#lancer-des').onclick = lancerDes;
      majNombre();
      E.brancherBandeau(racine);

      if (ancre === 'piece') racine.querySelector('#lancer-piece').focus({ preventScroll: true });
      const stop = E.surSecousse(() => (dernier === 'piece' ? lancerPiece() : lancerDes()));
      return () => { stop(); minuteurs.forEach(m => { clearTimeout(m); clearInterval(m); }); };
    }
  };
})();
