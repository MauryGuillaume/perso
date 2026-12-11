/* rappels.js — Soleilis : rappel 30 minutes avant l'heure dorée, pour le lieu actif.
   1. Notification locale tant que l'app est ouverte ou en arrière-plan : une PWA sans serveur ne peut pas réveiller
      le téléphone à heure fixe une fois fermée.
   2. Fichier agenda (.ics) des 30 prochains jours, avec une alarme 30 minutes avant : fiable app fermée, iPhone et Android. */
(function () {
  'use strict';
  const S = window.soleilis = window.soleilis || {};
  const AVANCE = 30 * 60000;
  let minuteur = null;

  const veut = (choix, matin) => choix === 'les-deux' || (choix === 'matin' && matin) || (choix === 'soir' && !matin);

  /** Heures dorées à venir (début, fin, matin) pour un lieu, sur n jours. */
  S.heuresDorees = function (lieu, n, depuis) {
    const res = [];
    let cle = S.jourDe(depuis, lieu.fuseau);
    for (let i = 0; i < n; i++, cle = S.decalerJour(cle, 1)) {
      S.journee(lieu, cle).moments.filter(m => m.type === 'doree' && m.debut > depuis).forEach(m => res.push(m));
    }
    return res;
  };

  S.notificationsPossibles = () => 'Notification' in window && 'serviceWorker' in navigator;
  S.autoriserNotifications = async function () {
    if (!S.notificationsPossibles()) return false;
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') return false;
    return (await Notification.requestPermission()) === 'granted';
  };

  async function notifier(titre, corps) {
    try {
      const reg = await navigator.serviceWorker.ready;
      await reg.showNotification(titre, { body: corps, icon: 'icone-192.png', badge: 'icone-192.png', tag: 'soleilis-doree', lang: 'fr' });
    } catch (e) { /* notification impossible : rien de grave */ }
  }

  /** Programme la prochaine notification (dans les 24 h), d'après le réglage et le lieu actif. */
  S.planifierRappel = function () {
    clearTimeout(minuteur); minuteur = null;
    const choix = S.reglages().rappel, lieu = S.lieuActif();
    if (!choix || choix === 'aucun' || !lieu || !S.notificationsPossibles() || Notification.permission !== 'granted') return null;
    const maint = Date.now();
    const prochaine = S.heuresDorees(lieu, 3, maint).find(m => veut(choix, m.matin) && m.debut - AVANCE > maint - 60000);
    if (!prochaine) return null;
    const attente = prochaine.debut - AVANCE - maint;
    if (attente > 86400000) return prochaine;
    minuteur = setTimeout(() => {
      notifier('Heure dorée dans 30 minutes', `${lieu.nom} : lumière dorée de ${S.heure(prochaine.debut, lieu.fuseau)} à ${S.heure(prochaine.fin, lieu.fuseau)}.`);
      setTimeout(S.planifierRappel, 120000);
    }, Math.max(0, attente));
    return prochaine;
  };

  /** Fichier agenda : une entrée par heure dorée choisie sur 30 jours, alarme 30 min avant. */
  S.fichierAgenda = function () {
    const lieu = S.lieuActif();
    if (!lieu) return null;
    const choix = S.reglages().rappel === 'aucun' ? 'soir' : S.reglages().rappel;
    const z = t => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const texte = s => String(s).replace(/[\\;,]/g, c => '\\' + c).replace(/\n/g, '\\n');
    const maint = Date.now();
    const lignes = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Soleilis//Heures dorées//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Soleilis – heures dorées'];
    S.heuresDorees(lieu, 30, maint).filter(m => veut(choix, m.matin)).forEach((m, i) => {
      lignes.push('BEGIN:VEVENT', `UID:soleilis-${z(m.debut)}-${i}@soleilis`, `DTSTAMP:${z(maint)}`, `DTSTART:${z(m.debut)}`, `DTEND:${z(m.fin)}`,
        `SUMMARY:${texte('Heure dorée ' + (m.matin ? 'du matin' : 'du soir') + ' – ' + lieu.nom)}`,
        `DESCRIPTION:${texte('Lumière dorée de ' + S.heure(m.debut, lieu.fuseau) + ' à ' + S.heure(m.fin, lieu.fuseau) + ' (heure du lieu). Calculé par Soleilis.')}`,
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${texte('Heure dorée dans 30 minutes')}`, 'TRIGGER:-PT30M', 'END:VALARM', 'END:VEVENT');
    });
    lignes.push('END:VCALENDAR');
    return new Blob([lignes.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
  };

  S.demarrerRappels = function () {
    S.planifierRappel();
    S.ecouter('reglages', S.planifierRappel);
    S.ecouter('lieux', S.planifierRappel);
    S.ecouter('position', S.planifierRappel);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) S.planifierRappel(); });
  };
})();
