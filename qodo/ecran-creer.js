/* ecran-creer.js — Créer un QR code statique (#/creer/lien, #/creer/wifi, #/creer/<type>/<id> pour rouvrir un code de l'historique).
   Le contenu est écrit dans le code lui-même : pas de redirection, valable pour toujours. */
(function () {
  'use strict';
  const TYPES = { lien: 'Lien', wifi: 'Wifi' };

  (window.ECRANS_APP = window.ECRANS_APP || {}).creer = {
    titre: 'Créer', onglet: 'Créer', icone: 'creer',
    rendre(racine, [typeDemande, id]) {
      const A = window.appli, Q = window.qodoQR, D = window.qodoDonnees, AN = window.qodoAnalyse;
      const type = TYPES[typeDemande] ? typeDemande : 'lien';
      let actif = true, minuteur = null, contenuValide = null, touche = false; // touche : le champ a été quitté une fois, les erreurs s'affichent

      const formLien = `
        <label class="champ"><span>Adresse du site</span>
          <input name="adresse" type="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" maxlength="2000" placeholder="https://exemple.fr" required></label>`;
      const formWifi = `
        <label class="champ"><span>Nom du réseau (SSID)</span>
          <input name="ssid" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="32" required></label>
        <label class="champ"><span>Sécurité</span>
          <select name="securite"><option value="WPA">WPA / WPA2 / WPA3 (le plus courant)</option><option value="WEP">WEP (ancien)</option><option value="nopass">Aucune (réseau ouvert)</option></select></label>
        <label class="champ mdp" id="bloc-mdp"><span>Mot de passe</span>
          <input name="mdp" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="63">
          <button type="button" id="voir" aria-label="Afficher le mot de passe" aria-pressed="false">${A.ico('oeil')}</button></label>
        <label class="case"><input type="checkbox" name="masque"><span>Réseau masqué (n’apparaît pas dans la liste)</span></label>`;

      racine.innerHTML = `
        <h1 class="titre">Créer un QR code</h1>
        <nav class="segments" aria-label="Type de QR code">
          ${Object.entries(TYPES).map(([k, v]) => `<a href="#/creer/${k}"${k === type ? ' aria-current="page"' : ''}>${A.ico(k)}<span>${A.esc(v)}</span></a>`).join('')}
        </nav>
        <form class="carte" id="form" novalidate>
          ${type === 'lien' ? formLien : formWifi}
          <p class="note" id="note" role="status"></p>
          <p class="erreur" id="err" role="alert"></p>
        </form>
        <div class="carte apercu">
          <div id="apercu" class="apercu-vide">${type === 'lien' ? 'Saisissez une adresse pour voir le QR code' : 'Saisissez le nom du réseau pour voir le QR code'}</div>
          <p class="contenu-qr" id="contenu-qr"></p>
          <p class="doux">QR code statique : sans redirection ni suivi, il fonctionne pour toujours.</p>
        </div>
        <div class="actions">
          <button class="btn" type="button" id="png" disabled>${A.ico('telecharger')}<span>Télécharger en PNG</span></button>
          ${A.peutPartager() ? `<button class="btn btn-secondaire" type="button" id="partager" disabled>${A.ico('partager')}<span>Partager</span></button>` : ''}
          <button class="btn btn-secondaire" type="button" id="enregistrer" disabled>${A.ico('enregistrer')}<span>Enregistrer dans l’historique</span></button>
        </div>`;

      const form = racine.querySelector('#form'), note = racine.querySelector('#note'), err = racine.querySelector('#err');
      // L'aperçu (#apercu) est remplacé à chaque mise à jour : toujours le relire par son id
      const texteQR = racine.querySelector('#contenu-qr');
      const boutons = ['#png', '#partager', '#enregistrer'].map(s => racine.querySelector(s)).filter(Boolean);

      /** Lit le formulaire → { contenu, libelle } ou { erreur }. Le contenu est null si le formulaire est vide. */
      function lire() {
        if (type === 'lien') {
          let v = form.adresse.value.trim();
          if (!v) return { contenu: null };
          if (!/^[a-z][a-z0-9+.-]*:/i.test(v)) v = 'https://' + v;
          let u; try { u = new URL(v); } catch (e) { return { erreur: 'Adresse invalide. Exemple : https://exemple.fr' }; }
          if (!/^https?:$/.test(u.protocol)) return { erreur: 'Seules les adresses http:// et https:// sont acceptées.' };
          if (!u.hostname.includes('.') && u.hostname !== 'localhost') return { erreur: 'Adresse incomplète. Exemple : https://exemple.fr' };
          return { contenu: u.href, libelle: u.hostname };
        }
        const ssid = form.ssid.value, securite = form.securite.value, mdp = form.mdp.value;
        if (!ssid.trim()) return { contenu: null };
        if (new TextEncoder().encode(ssid).length > 32) return { erreur: 'Le nom du réseau fait 32 caractères au plus.' };
        if (securite === 'WPA' && (mdp.length < 8 || mdp.length > 63)) return { erreur: 'Le mot de passe WPA fait de 8 à 63 caractères.' };
        if (securite === 'WEP' && !mdp) return { erreur: 'Le mot de passe est obligatoire en WEP.' };
        return { contenu: AN.construireWifi({ ssid, securite, motDePasse: mdp, masque: form.masque.checked }), libelle: 'wifi-' + ssid };
      }

      function mettreAJour(montrerErreur) {
        const r = lire();
        contenuValide = null;
        note.textContent = '';
        err.textContent = r.erreur && (montrerErreur || touche) ? r.erreur : '';
        if (type === 'wifi') racine.querySelector('#bloc-mdp').hidden = form.securite.value === 'nopass';
        if (r.contenu) {
          try {
            const c = Q.dessiner(r.contenu, 480);
            c.setAttribute('role', 'img');
            c.setAttribute('aria-label', 'Aperçu du QR code');
            c.id = 'apercu';
            racine.querySelector('#apercu').replaceWith(c);
            texteQR.textContent = r.contenu;
            contenuValide = r;
            if (type === 'lien') {
              const a = AN.lien(r.contenu);
              if (a.verdict !== 'ok') note.textContent = 'Attention, Qodo signalerait ce lien « À vérifier » : ' + a.raisons.join(' ');
            }
          } catch (e) {
            err.textContent = 'Contenu trop long pour un QR code.';
          }
        }
        if (!contenuValide) {
          const vide = document.createElement('div');
          vide.className = 'apercu-vide'; vide.id = 'apercu';
          vide.textContent = r.erreur ? 'Corrigez le formulaire pour voir le QR code' : (type === 'lien' ? 'Saisissez une adresse pour voir le QR code' : 'Saisissez le nom du réseau pour voir le QR code');
          racine.querySelector('#apercu').replaceWith(vide);
          texteQR.textContent = '';
        }
        boutons.forEach(b => { b.disabled = !contenuValide; });
        return contenuValide;
      }
      form.oninput = form.onchange = () => {
        clearTimeout(minuteur);
        minuteur = setTimeout(() => { if (actif) mettreAJour(false); }, 150);
      };
      form.onsubmit = e => { e.preventDefault(); mettreAJour(true); };
      form.addEventListener('focusout', () => { touche = true; const e = lire().erreur; if (e) err.textContent = e; });

      const voir = racine.querySelector('#voir');
      if (voir) voir.onclick = () => {
        const champ = form.mdp, visible = champ.type === 'password';
        champ.type = visible ? 'text' : 'password';
        voir.setAttribute('aria-pressed', String(visible));
        voir.setAttribute('aria-label', visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
        voir.innerHTML = A.ico(visible ? 'oeilBarre' : 'oeil');
      };

      async function enregistrer(silencieux) {
        const r = mettreAJour(true);
        if (!r) return null;
        try {
          await D.ajouter({ contenu: r.contenu, type, origine: 'creation' });
          if (!silencieux) A.toast('Enregistré dans l’historique');
        } catch (e) { A.toast('Historique indisponible : ' + e.message); }
        return r;
      }

      async function avecAttente(bouton, action) {
        bouton.disabled = true;
        try { await action(); } finally { if (actif) bouton.disabled = !contenuValide; }
      }

      racine.querySelector('#png').onclick = e => avecAttente(e.currentTarget, async () => {
        const r = await enregistrer(true);
        if (!r) return;
        const blob = await Q.versPNG(Q.dessiner(r.contenu, 1024));
        Q.telecharger(blob, Q.nomFichier(r.libelle));
        A.toast('QR code téléchargé et enregistré dans l’historique');
      });
      const partager = racine.querySelector('#partager');
      if (partager) partager.onclick = e => avecAttente(e.currentTarget, async () => {
        const r = await enregistrer(true);
        if (!r) return;
        const blob = await Q.versPNG(Q.dessiner(r.contenu, 1024));
        const fichier = new File([blob], Q.nomFichier(r.libelle), { type: 'image/png' });
        const ok = await A.partager({ files: [fichier], title: 'QR code Qodo' });
        if (!ok) { Q.telecharger(blob, fichier.name); A.toast('Partage indisponible : image téléchargée'); }
      });
      racine.querySelector('#enregistrer').onclick = e => avecAttente(e.currentTarget, () => enregistrer(false));

      // Réouverture d'un code de l'historique
      if (id) {
        D.lire(id).then(el => {
          if (!actif || !el) return;
          if (type === 'lien' && el.type === 'lien') form.adresse.value = el.contenu;
          if (type === 'wifi' && el.type === 'wifi') {
            const w = AN.wifi(el.contenu);
            form.ssid.value = w.ssid;
            form.securite.value = w.code.toUpperCase() === 'WEP' ? 'WEP' : w.code.toUpperCase() === 'NOPASS' ? 'nopass' : 'WPA';
            form.mdp.value = w.motDePasse;
            form.masque.checked = w.masque;
          }
          mettreAJour(true);
        }).catch(() => {});
      } else {
        mettreAJour(false);
        const premier = form.querySelector('input');
        if (premier && window.matchMedia('(hover: hover)').matches) premier.focus({ preventScroll: true });
      }

      return () => { actif = false; clearTimeout(minuteur); };
    }
  };
})();
