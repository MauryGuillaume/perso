/* rappels.js — Respiraly : trois rappels par jour.
   1. Notification locale tant que l'app est ouverte ou en arrière-plan (une PWA sans serveur ne peut pas réveiller
      le téléphone à heure fixe une fois fermée).
   2. Fichier agenda (.ics) avec trois événements quotidiens et une alarme : fiable app fermée, sur iPhone et Android.
   3. Bandeau dans l'app quand l'heure d'un rappel est passée sans séance depuis. */
(function () {
  'use strict';
  const R = window.respi = window.respi || {};
  let minuteur = null;
  const MESSAGE = 'Prenez le temps de respirer : une minute suffit.';

  const enMinutes = h => { const [a, b] = String(h).split(':').map(Number); return a * 60 + b; };
  const heureValide = h => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(h));

  R.rappels = {
    heureValide,
    notificationsPossibles: () => 'Notification' in window && 'serviceWorker' in navigator,

    /** Demande l'autorisation (dans un geste de l'utilisateur). Renvoie true si accordée. */
    async autoriser() {
      if (!R.rappels.notificationsPossibles()) return false;
      if (Notification.permission === 'granted') return true;
      if (Notification.permission === 'denied') return false;
      return (await Notification.requestPermission()) === 'granted';
    },

    /** Programme la prochaine notification du jour (ou du lendemain). */
    planifier(reglages) {
      clearTimeout(minuteur); minuteur = null;
      if (!reglages || !reglages.rappels || !R.rappels.notificationsPossibles() || Notification.permission !== 'granted') return;
      const heures = (reglages.heures || []).filter(heureValide).map(enMinutes).sort((a, b) => a - b);
      if (!heures.length) return;
      const maintenant = new Date(), m = maintenant.getHours() * 60 + maintenant.getMinutes();
      const prochaine = heures.find(h => h > m);
      const cible = new Date(maintenant);
      if (prochaine === undefined) { cible.setDate(cible.getDate() + 1); cible.setHours(Math.floor(heures[0] / 60), heures[0] % 60, 0, 0); }
      else cible.setHours(Math.floor(prochaine / 60), prochaine % 60, 0, 0);
      minuteur = setTimeout(async () => {
        await R.rappels.notifier();
        R.reglages.lire().then(r => R.rappels.planifier(r)).catch(() => {});
      }, Math.max(1000, cible - maintenant));
    },

    async notifier(texte) {
      if (!R.rappels.notificationsPossibles() || Notification.permission !== 'granted') return false;
      const options = { body: texte || MESSAGE, icon: 'icone-192.png', badge: 'icone-192.png', tag: 'respiraly-rappel', lang: 'fr' };
      try { const reg = await navigator.serviceWorker.ready; await reg.showNotification('Respiraly', options); return true; }
      catch (e) { try { new Notification('Respiraly', options); return true; } catch (e2) { return false; } }
    },

    /** Heure du dernier rappel passé aujourd'hui sans séance depuis (pour le bandeau), sinon null. */
    enAttente(reglages, seances) {
      if (!reglages.rappels) return null;
      const maintenant = new Date(), m = maintenant.getHours() * 60 + maintenant.getMinutes();
      const passees = (reglages.heures || []).filter(heureValide).filter(h => enMinutes(h) <= m).sort();
      if (!passees.length) return null;
      const derniere = passees[passees.length - 1];
      const debut = new Date(maintenant); debut.setHours(Math.floor(enMinutes(derniere) / 60), enMinutes(derniere) % 60, 0, 0);
      return seances.some(s => new Date(s.date) >= debut) ? null : derniere;
    },

    /** Contenu du fichier agenda : un événement quotidien de 5 min par heure, avec alarme à l'heure. */
    ics(heures) {
      const d = new Date(), deux = n => String(n).padStart(2, '0');
      const jour = `${d.getFullYear()}${deux(d.getMonth() + 1)}${deux(d.getDate())}`;
      const tampon = d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
      const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Respiraly//Rappels//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
      heures.filter(heureValide).forEach(h => {
        const hm = h.replace(':', '');
        lignes.push('BEGIN:VEVENT', `UID:respiraly-rappel-${hm}-${jour}@respiraly.app`, `DTSTAMP:${tampon}`,
          `DTSTART:${jour}T${hm}00`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY', 'SUMMARY:Respiraly : pause respiration',
          'DESCRIPTION:' + MESSAGE.replace(/[,;]/g, m => '\\' + m), 'TRANSP:TRANSPARENT',
          'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Respiraly', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT');
      });
      lignes.push('END:VCALENDAR');
      return lignes.join('\r\n') + '\r\n';
    },

    /** Télécharge le fichier agenda : l'ouvrir l'ajoute au calendrier du téléphone. */
    telechargerIcs(heures) {
      const blob = new Blob([R.rappels.ics(heures)], { type: 'text/calendar;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'respiraly-rappels.ics';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  };
})();
