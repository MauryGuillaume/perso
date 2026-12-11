/* ecran-reglages.js — Réglages (onglet) : séance (son, voix, ambiance, vibration, animation), objectif du jour,
   rythme personnalisé, rappels, apparence, sauvegarde, à propos. Chaque changement est enregistré tout de suite (IndexedDB). */
(function () {
  'use strict';
  const R = window.respi;
  const ICONE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
  R.VERSION = '1.2.0';
  const THEMES = { auto: 'Comme le téléphone', clair: 'Clair', sombre: 'Sombre' };

  (window.ECRANS_APP = window.ECRANS_APP || {}).reglages = {
    titre: 'Réglages', onglet: 'Réglages', icone: ICONE,
    async rendre(racine) {
      const A = window.appli, jeton = A.jeton;
      let r = await R.reglages.lire();
      if (!A.actif(jeton)) return;
      const options = (n, min, max, suffixe, pas) => { let s = ''; for (let i = min; i <= max; i += (pas || 1)) s += `<option value="${i}"${i === n ? ' selected' : ''}>${i}${suffixe}</option>`; return s; };
      const liste = (obj, valeur) => Object.entries(obj).map(([k, v]) => `<option value="${A.esc(k)}"${k === valeur ? ' selected' : ''}>${A.esc(v)}</option>`).join('');
      const notifPossibles = R.rappels.notificationsPossibles();
      const vibrationPossible = R.vibration.disponible();
      const voixPossible = R.voix.disponible();
      const objMinutes = r.objectif.type !== 'seances';

      racine.innerHTML = `
        <h1 class="titre">Réglages</h1>
        <form id="form" novalidate>
          <div class="carte">
            <h2 class="sous-titre">Séance</h2>
            <label class="interrupteur"><span>Son doux</span><input type="checkbox" role="switch" name="son"${r.son ? ' checked' : ''}></label>
            <label class="champ"><span>Volume : <output id="vol">${A.esc(r.volume)} %</output></span>
              <input type="range" name="volume" min="10" max="100" step="10" value="${A.esc(r.volume)}"></label>
            <label class="interrupteur"><span>Voix qui guide</span><input type="checkbox" role="switch" name="voix"${r.voix ? ' checked' : ''}${voixPossible ? '' : ' disabled'}></label>
            <p class="note">${voixPossible ? 'Une voix dit « Inspirez », « Expirez »… : idéal les yeux fermés.' : 'La synthèse vocale n’est pas disponible sur ce navigateur.'}</p>
            <div class="deux-colonnes">
              <label class="champ"><span>Ambiance</span><select name="ambiance">${liste(R.AMBIANCES, r.ambiance)}</select></label>
              <label class="champ"><span>Volume de l’ambiance</span><select name="volumeAmbiance">${options(r.volumeAmbiance, 10, 100, ' %', 10)}</select></label>
            </div>
            <div class="btn-ligne"><button class="btn btn-secondaire" type="button" id="essai">Écouter</button><button class="btn btn-secondaire" type="button" id="stop-essai" hidden>Arrêter</button></div>
            <label class="interrupteur"><span>Vibration à chaque phase</span><input type="checkbox" role="switch" name="vibration"${r.vibration ? ' checked' : ''}${vibrationPossible ? '' : ' disabled'}></label>
            ${vibrationPossible ? '' : '<p class="note">Ce téléphone ne permet pas aux apps web de vibrer (c’est le cas de l’iPhone) : activez plutôt la voix.</p>'}
            <div class="deux-colonnes">
              <label class="champ"><span>Animation</span><select name="animation">${liste(R.ANIMATIONS, r.animation)}</select></label>
              <label class="champ"><span>Durée par défaut</span><select name="duree">${options(r.duree, 1, 10, ' min')}</select></label>
            </div>
            <label class="interrupteur"><span>Noter mon ressenti avant et après</span><input type="checkbox" role="switch" name="ressenti"${r.ressenti ? ' checked' : ''}></label>
          </div>

          <div class="carte">
            <h2 class="sous-titre">Objectif du jour</h2>
            <div class="deux-colonnes">
              <label class="champ"><span>Compter en</span><select name="objType"><option value="minutes"${objMinutes ? ' selected' : ''}>Minutes</option><option value="seances"${objMinutes ? '' : ' selected'}>Séances</option></select></label>
              <label class="champ"><span>Objectif</span><select name="objValeur" id="obj-valeur">${objMinutes ? options(r.objectif.valeur, 5, 30, ' min', 5) : options(r.objectif.valeur, 1, 6, '')}</select></label>
            </div>
          </div>

          <div class="carte">
            <h2 class="sous-titre">Rythme personnalisé</h2>
            <div class="rythme-perso">
              ${R.NOMS_PHASES.map((nom, i) => `<label class="champ"><span>${A.esc(nom)}</span><select name="p${i}">${options(r.perso[i], 0, 10, ' s')}</select></label>`).join('')}
            </div>
            <p class="erreur" id="err-perso" role="alert"></p>
          </div>

          <div class="carte">
            <h2 class="sous-titre">Rappels</h2>
            <label class="interrupteur"><span>Trois rappels par jour</span><input type="checkbox" role="switch" name="rappels"${r.rappels ? ' checked' : ''}></label>
            <div class="heures">
              ${r.heures.map((h, i) => `<label class="champ"><span>Rappel ${i + 1}</span><input type="time" name="h${i}" value="${A.esc(h)}" required></label>`).join('')}
            </div>
            <p class="erreur" id="err-heures" role="alert"></p>
            <p class="note" id="etat-notif"></p>
            <p><button class="btn btn-secondaire btn-large" type="button" id="agenda">Ajouter à mon agenda</button></p>
            <p class="note">Le plus fiable : votre agenda vous prévient chaque jour à ces heures, même quand Respiraly est fermée.</p>
          </div>

          <div class="carte">
            <h2 class="sous-titre">Apparence</h2>
            <label class="champ"><span>Thème</span><select name="theme">${liste(THEMES, r.theme)}</select></label>
          </div>
        </form>

        <div class="carte">
          <h2 class="sous-titre">Mes données</h2>
          <p class="doux">Vos séances restent sur ce téléphone : rien n’est envoyé sur internet. Pour changer de téléphone, enregistrez une sauvegarde puis restaurez-la sur le nouveau.</p>
          <div class="btn-ligne">
            <button class="btn btn-secondaire" type="button" id="exporter">Enregistrer une sauvegarde</button>
            <label class="btn btn-secondaire" for="fichier">Restaurer</label>
            <input type="file" id="fichier" accept="application/json,.json" class="lecteur">
          </div>
          <p><button class="btn btn-danger" type="button" id="vider">Effacer l’historique</button></p>
        </div>

        <a class="carte lien-carte" href="#/comprendre"><div><b>Comprendre la respiration</b><span class="doux">Fiches courtes pour bien pratiquer</span></div><span aria-hidden="true">›</span></a>
        <a class="carte lien-carte" href="#/bienvenue"><div><b>Revoir la présentation</b><span class="doux">Objectif, rappels et séance d’essai</span></div><span aria-hidden="true">›</span></a>

        <div class="carte mention">
          <h2 class="sous-titre">À propos</h2>
          <p>Respiraly ${A.esc(R.VERSION)} propose des exercices de respiration pour faire une pause. Ce n’est pas un dispositif médical : l’app ne pose aucun diagnostic et ne remplace pas l’avis d’un professionnel de santé.</p>
          <p>Si vous ressentez un vertige ou une gêne pendant un exercice, arrêtez-vous et respirez normalement.</p>
        </div>`;

      const form = racine.querySelector('#form');
      const $ = s => racine.querySelector(s);

      function etatNotifications() {
        const e = $('#etat-notif');
        if (!notifPossibles) e.textContent = 'Sur iPhone, les notifications marchent une fois Respiraly ajoutée à l’écran d’accueil (Partager › Sur l’écran d’accueil). Sinon, utilisez l’agenda.';
        else if (Notification.permission === 'denied') e.textContent = 'Les notifications sont bloquées pour Respiraly dans les réglages du téléphone ou du navigateur. Utilisez l’agenda.';
        else e.textContent = 'La notification s’affiche quand Respiraly est ouverte ou en arrière-plan.';
      }
      etatNotifications();

      async function enregistrer(modif, message) {
        try { r = await R.reglages.ecrire(modif); R.rappels.planifier(r); if (message) A.toast(message); }
        catch (e) { A.toast('Réglage non enregistré. Réessayez.'); }
      }

      let essaiEnCours = false;
      const arreterEssai = () => { if (essaiEnCours) { R.son.toutArreter(); essaiEnCours = false; $('#stop-essai').hidden = true; } };

      form.onsubmit = e => e.preventDefault();
      form.volume.oninput = () => { $('#vol').textContent = form.volume.value + ' %'; };
      form.onchange = async e => {
        const n = e.target.name;
        if (['son', 'vibration', 'voix', 'ressenti'].includes(n)) return enregistrer({ [n]: e.target.checked }, 'Enregistré');
        if (['volume', 'duree', 'volumeAmbiance'].includes(n)) {
          if (n === 'volumeAmbiance' && essaiEnCours) R.son.volumeAmbiance(Number(e.target.value));
          return enregistrer({ [n]: Number(e.target.value) }, 'Enregistré');
        }
        if (n === 'ambiance' || n === 'animation') { arreterEssai(); return enregistrer({ [n]: e.target.value }, 'Enregistré'); }
        if (n === 'theme') { await enregistrer({ theme: e.target.value }, 'Thème enregistré'); return A.appliquerTheme(r.theme); }
        if (n === 'objType' || n === 'objValeur') {
          const type = form.objType.value;
          if (n === 'objType') form.objValeur.innerHTML = type === 'minutes' ? options(10, 5, 30, ' min', 5) : options(3, 1, 6, '');
          return enregistrer({ objectif: { type, valeur: Number(form.objValeur.value) } }, 'Objectif enregistré');
        }
        if (/^p\d$/.test(n)) {
          const perso = [0, 1, 2, 3].map(i => Number(form['p' + i].value));
          if (!R.rythmeValide(perso)) { $('#err-perso').textContent = 'L’inspiration et l’expiration durent au moins 1 seconde.'; return; }
          $('#err-perso').textContent = '';
          return enregistrer({ perso }, `Rythme enregistré : ${R.rythmeTexte(perso)}`);
        }
        if (/^h\d$/.test(n)) {
          const heures = [0, 1, 2].map(i => form['h' + i].value);
          if (!heures.every(R.rappels.heureValide)) { $('#err-heures').textContent = 'Indiquez une heure pour chaque rappel.'; return; }
          $('#err-heures').textContent = '';
          return enregistrer({ heures }, 'Heures des rappels enregistrées');
        }
        if (n === 'rappels') {
          const actif = e.target.checked;
          if (actif && notifPossibles) {
            const ok = await R.rappels.autoriser();
            etatNotifications();
            if (!ok) A.toast('Notifications refusées : le bandeau dans l’app et l’agenda restent possibles.');
          }
          return enregistrer({ rappels: actif }, actif ? 'Rappels activés' : 'Rappels désactivés');
        }
      };

      $('#essai').onclick = () => {
        R.son.deverrouiller();
        R.son.fondu(1, 0.05);
        R.son.phase(0, 3, Number(form.volume.value));
        if (form.voix.checked) R.voix.dire('Inspirez', Number(form.volume.value));
        if (form.vibration.checked) R.vibration.phase(0);
        if (form.ambiance.value !== 'aucune') { R.son.ambiance(form.ambiance.value, Number(form.volumeAmbiance.value)); essaiEnCours = true; $('#stop-essai').hidden = false; }
      };
      $('#stop-essai').onclick = arreterEssai;
      $('#agenda').onclick = () => {
        const heures = [0, 1, 2].map(i => form['h' + i].value).filter(R.rappels.heureValide);
        if (!heures.length) { $('#err-heures').textContent = 'Indiquez au moins une heure.'; return; }
        R.rappels.telechargerIcs(heures);
        A.toast('Ouvrez le fichier téléchargé pour l’ajouter à votre agenda');
      };
      $('#exporter').onclick = async () => {
        try {
          const donnees = await R.sauvegarde.exporter();
          const blob = new Blob([JSON.stringify(donnees, null, 1)], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = `respiraly-sauvegarde-${R.jour(new Date())}.json`;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 10000);
          A.toast(`Sauvegarde enregistrée (${R.pluriel(donnees.seances.length, 'séance')})`);
        } catch (e) { A.toast('Sauvegarde impossible. Réessayez.'); }
      };
      $('#fichier').onchange = async e => {
        const f = e.target.files[0];
        e.target.value = '';
        if (!f) return;
        if (f.size > 5 * 1024 * 1024) { A.toast('Fichier trop lourd pour une sauvegarde Respiraly.'); return; }
        try {
          const n = await R.sauvegarde.importer(JSON.parse(await f.text()));
          A.toast(`Sauvegarde restaurée : ${R.pluriel(n, 'séance ajoutée', 'séances ajoutées')}`);
          const nouv = await R.reglages.lire(); A.appliquerTheme(nouv.theme);
          if (A.actif(jeton)) window.dispatchEvent(new HashChangeEvent('hashchange'));
        } catch (x) { A.toast(x instanceof SyntaxError ? 'Ce fichier n’est pas une sauvegarde Respiraly.' : x.message); }
      };
      $('#vider').onclick = async () => {
        if (!confirm('Effacer toutes les séances de ce téléphone ? C’est définitif. Pensez à enregistrer une sauvegarde avant.')) return;
        const b = $('#vider'); b.disabled = true;
        try { await R.seances.vider(); A.toast('Historique effacé'); }
        catch (e) { A.toast('Effacement impossible. Réessayez.'); }
        b.disabled = false;
      };
      return () => { if (essaiEnCours) R.son.toutArreter(); else R.son.arreter(); };
    }
  };
})();
