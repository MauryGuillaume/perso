/* ecran-scanner.js — Scanner : caméra arrière en direct, ou image choisie. Un code lu → historique → écran Résultat. */
(function () {
  'use strict';
  (window.ECRANS_APP = window.ECRANS_APP || {}).scanner = {
    titre: 'Scanner', onglet: 'Scanner', icone: 'scanner',
    rendre(racine) {
      const A = window.appli, Q = window.qodoQR, D = window.qodoDonnees, AN = window.qodoAnalyse;
      racine.innerHTML = `
        <h1 class="titre">Scanner un QR code</h1>
        <div class="camera">
          <video id="video" playsinline muted aria-label="Image de la caméra"></video>
          <div class="camera-viseur" id="viseur" hidden></div>
          <button class="camera-lampe" id="lampe" type="button" aria-pressed="false" aria-label="Lampe" hidden>${A.ico('lampe')}</button>
          <div class="camera-message" id="message" role="status"><p>Démarrage de la caméra…</p></div>
        </div>
        <p class="doux" id="aide">Visez le code : Qodo vous montre l’adresse réelle avant de l’ouvrir.</p>
        <div class="actions">
          <label class="btn btn-secondaire label-fichier">${A.ico('image')}<span>Choisir une image</span>
            <input class="cache-visuel" type="file" id="fichier" accept="image/*"></label>
        </div>
        <p class="erreur" id="err" role="alert"></p>`;

      const video = racine.querySelector('#video'), message = racine.querySelector('#message'), viseur = racine.querySelector('#viseur');
      const lampe = racine.querySelector('#lampe'), err = racine.querySelector('#err');
      let flux = null, minuteur = null, fini = false, demarrage = 0;

      function afficherMessage(html, avecBouton) {
        message.hidden = false; viseur.hidden = true; lampe.hidden = true;
        message.innerHTML = `<p>${html}</p>${avecBouton ? '<button class="btn" type="button" id="reessayer">Réessayer</button>' : ''}`;
        const b = message.querySelector('#reessayer');
        if (b) b.onclick = demarrer;
      }

      function arreter() {
        clearTimeout(minuteur); minuteur = null;
        if (flux) { flux.getTracks().forEach(t => t.stop()); flux = null; }
        video.srcObject = null;
      }

      async function trouve(contenu) {
        if (fini) return;
        fini = true; arreter();
        if (navigator.vibrate) navigator.vibrate(40);
        try {
          const id = await D.ajouter({ contenu, type: AN.type(contenu), origine: 'scan' });
          A.aller('#/resultat/' + id);
        } catch (e) {
          fini = false; err.textContent = 'Code lu, mais l’historique n’a pas pu être enregistré : ' + e.message;
        }
      }

      async function boucle() {
        if (!flux || fini) return;
        try {
          const contenu = await Q.lireVideo(video);
          if (contenu) return trouve(contenu);
        } catch (e) {
          if (!flux) return;
          afficherMessage(A.esc(e.message) + '. Choisissez plutôt une image.', false);
          return arreter();
        }
        minuteur = setTimeout(boucle, 180);
      }

      async function demarrer() {
        const essai = ++demarrage;
        err.textContent = '';
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          return afficherMessage(location.protocol === 'https:' || location.hostname === 'localhost'
            ? 'Ce navigateur ne donne pas accès à la caméra. Choisissez une image du code.'
            : 'La caméra demande une connexion sécurisée (https). Choisissez une image du code.', false);
        }
        afficherMessage('Démarrage de la caméra…', false);
        try {
          const f = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
          if (essai !== demarrage || fini || !document.body.contains(video)) { f.getTracks().forEach(t => t.stop()); return; }
          flux = f;
          video.srcObject = flux;
          await video.play();
          message.hidden = true; viseur.hidden = false;
          const piste = flux.getVideoTracks()[0];
          const capacites = piste && piste.getCapabilities ? piste.getCapabilities() : {};
          if (capacites.torch) { lampe.hidden = false; lampe.setAttribute('aria-pressed', 'false'); }
          Q.natif(); // prépare le lecteur natif
          boucle();
        } catch (e) {
          arreter();
          if (e.name === 'NotAllowedError' || e.name === 'SecurityError') afficherMessage('Accès à la caméra refusé. Autorisez-le dans les réglages du navigateur, ou choisissez une image du code.', true);
          else if (e.name === 'NotFoundError' || e.name === 'OverconstrainedError') afficherMessage('Aucune caméra trouvée. Choisissez une image du code.', false);
          else if (e.name === 'NotReadableError') afficherMessage('La caméra est utilisée par une autre app. Fermez-la puis réessayez.', true);
          else afficherMessage('Caméra indisponible. Choisissez une image du code.', true);
        }
      }

      lampe.onclick = async () => {
        const piste = flux && flux.getVideoTracks()[0];
        if (!piste) return;
        const allumee = lampe.getAttribute('aria-pressed') !== 'true';
        try { await piste.applyConstraints({ advanced: [{ torch: allumee }] }); lampe.setAttribute('aria-pressed', String(allumee)); }
        catch (e) { A.toast('Lampe indisponible'); }
      };

      racine.querySelector('#fichier').onchange = async e => {
        const fichier = e.target.files && e.target.files[0];
        e.target.value = '';
        if (!fichier) return;
        err.textContent = '';
        A.toast('Lecture de l’image…');
        try {
          const contenu = await Q.lireFichier(fichier);
          if (contenu) return trouve(contenu);
          err.textContent = 'Aucun QR code trouvé dans cette image. Essayez une image plus nette, avec le code entier et bien droit.';
        } catch (x) { err.textContent = x.message; }
      };

      // Caméra coupée quand l'app passe en arrière-plan, relancée au retour
      const visibilite = () => {
        if (document.hidden) { arreter(); demarrage++; }
        else if (!fini && !flux) demarrer();
      };
      document.addEventListener('visibilitychange', visibilite);
      demarrer();

      return () => { fini = true; demarrage++; arreter(); document.removeEventListener('visibilitychange', visibilite); };
    }
  };
})();
