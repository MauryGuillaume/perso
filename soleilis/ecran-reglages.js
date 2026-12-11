/* ecran-reglages.js — Soleilis : réglages (prénom, rappel de l'heure dorée, agenda, à propos, tout effacer). Adresse #/reglages. */
(function () {
  'use strict';
  const S = window.soleilis, A = window.appli;
  S.VERSION = '1.0.0';
  const CHOIX = [['aucun', 'Aucun'], ['soir', 'Soir'], ['matin', 'Matin'], ['les-deux', 'Les deux']];

  window.ECRANS_APP = window.ECRANS_APP || {};
  window.ECRANS_APP.reglages = {
    titre: 'Réglages', onglet: 'Réglages', icone: 'reglages',
    rendre(racine) {
      const rendre = () => {
        const reg = S.reglages(), lieu = S.lieuActif();
        const possible = S.notificationsPossibles();
        const perm = possible ? Notification.permission : 'indisponible';
        const prochaine = reg.rappel !== 'aucun' && lieu ? S.planifierRappel() : null;
        let etatNotif = '';
        if (reg.rappel !== 'aucun') {
          if (!possible) etatNotif = "Ce navigateur ne propose pas de notifications. Sur iPhone, installez d'abord Soleilis sur l'écran d'accueil (Partager › Sur l'écran d'accueil). L'agenda reste possible.";
          else if (perm === 'denied') etatNotif = "Les notifications sont bloquées pour Soleilis dans les réglages du téléphone. L'agenda reste possible.";
          else if (perm === 'default') etatNotif = 'Autorisez les notifications pour recevoir le rappel.';
          else if (prochaine && lieu) etatNotif = `Prochain rappel : ${S.dateCourte(prochaine.debut - 1800000, lieu.fuseau)} à ${S.heure(prochaine.debut - 1800000, lieu.fuseau)} (${lieu.nom}).`;
          else if (!lieu) etatNotif = 'Choisissez un lieu pour programmer le rappel.';
        }
        racine.innerHTML = `
          <h1>Réglages</h1>
          <section class="carte">
            <h2>Vous</h2>
            <label class="champ"><span>Prénom (facultatif, pour « Bonjour »)</span><input name="prenom" maxlength="40" autocomplete="given-name" value="${A.esc(reg.prenom)}"></label>
            <p class="doux">Il reste sur ce téléphone.</p>
          </section>
          <section class="carte">
            <h2>Rappel de l'heure dorée</h2>
            <p class="doux" id="rappel-aide">30 minutes avant le début de l'heure dorée, pour le lieu actif.</p>
            <div class="segments" role="group" aria-describedby="rappel-aide">${CHOIX.map(([v, l]) => `<button type="button" data-rappel="${v}" aria-pressed="${reg.rappel === v}">${l}</button>`).join('')}</div>
            ${reg.rappel !== 'aucun' && possible && perm === 'default' ? `<button type="button" class="btn" data-autoriser>${A.icone('cloche')}Autoriser les notifications</button>` : ''}
            <p class="doux" role="status">${A.esc(etatNotif)}</p>
            <p class="doux">Une app web ne peut pas sonner quand elle est fermée. Pour un rappel sûr, ajoutez les heures dorées à votre agenda : les 30 prochains jours, avec une alarme 30 minutes avant.</p>
            <button type="button" class="btn btn-secondaire" data-agenda${lieu ? '' : ' disabled'}>${A.icone('agenda')}Ajouter à mon agenda</button>
          </section>
          <section class="carte">
            <h2>À propos</h2>
            <p>Soleilis ${A.esc(S.VERSION)} · « Heures, lunes : tout au même endroit ».</p>
            <p class="doux">Tous les calculs sont faits sur votre téléphone, avec la bibliothèque SunCalc 1.9.0 (licence BSD, Vladimir Agafonkin). Aucune donnée n'est envoyée : vos lieux et vos réglages restent sur l'appareil, et la position n'est jamais enregistrée.</p>
            <p class="doux">Heure dorée : soleil entre −4° et +6° au-dessus de l'horizon. Heure bleue : entre −6° et −4°. Nuit noire : soleil sous −18°.</p>
            <p class="doux">Communes : INSEE (Code officiel géographique), centres d'après IGN Admin Express et La Poste, sous Licence ouverte.</p>
          </section>
          <section class="carte">
            <h2>Effacer</h2>
            <p class="doux">Supprime vos lieux, votre prénom et vos réglages de ce téléphone.</p>
            <button type="button" class="btn btn-danger" data-effacer>Tout effacer</button>
          </section>`;

        const prenom = racine.querySelector('[name="prenom"]');
        prenom.onchange = () => { S.regler('prenom', prenom.value.trim().slice(0, 40)); A.toast('Prénom enregistré'); };
        racine.querySelectorAll('[data-rappel]').forEach(b => {
          b.onclick = async () => {
            S.regler('rappel', b.dataset.rappel);
            if (b.dataset.rappel !== 'aucun' && S.notificationsPossibles() && Notification.permission === 'default') await S.autoriserNotifications();
            rendre();
            const n = racine.querySelector(`[data-rappel="${b.dataset.rappel}"]`); if (n) n.focus();
          };
        });
        const aut = racine.querySelector('[data-autoriser]');
        if (aut) aut.onclick = async () => { const ok = await S.autoriserNotifications(); A.toast(ok ? 'Notifications autorisées' : 'Notifications non autorisées'); rendre(); };
        racine.querySelector('[data-agenda]').onclick = () => {
          const blob = S.fichierAgenda();
          if (!blob) { A.toast('Choisissez d\'abord un lieu.'); return; }
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob); a.download = 'soleilis-heures-dorees.ics';
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(a.href), 5000);
          A.toast('Fichier agenda prêt : ouvrez-le pour ajouter les heures dorées.');
        };
        const eff = racine.querySelector('[data-effacer]');
        eff.onclick = () => {
          A.feuille('Tout effacer ?', `<p>Vos lieux favoris, votre prénom et vos réglages seront supprimés de ce téléphone. Cette action ne peut pas être annulée.</p>
            <div class="actions"><button type="button" class="btn btn-danger" data-confirmer>Tout effacer</button><button type="button" class="btn btn-discret" data-fermer data-focus>Garder mes données</button></div>`, f => {
            f.querySelector('[data-confirmer]').onclick = () => { S.toutEffacer(); A.fermerFeuille(); A.toast('Données effacées'); rendre(); };
          });
        };
      };
      rendre();
      const stop = S.ecouter('lieux', rendre);
      return stop;
    }
  };
})();
