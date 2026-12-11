/* ecran-resultat.js — Résultat d'un code (#/resultat/<id>) : type, contenu décodé, et pour un lien l'adresse complète
   avec le verdict. Un lien « À vérifier » demande une confirmation avant ouverture ; un lien « bloqué » ne s'ouvre jamais. */
(function () {
  'use strict';

  /** Adresse complète, nom du site surligné. Chaque morceau est échappé. */
  function adresseSurlignee(A, a) {
    const href = a.adresse, u = a.url;
    if (!u) return A.esc(href);
    let debut = href.indexOf('//') + 2;
    if (u.username || u.password) debut = href.indexOf('@', debut) + 1;
    const fin = debut + u.host.length;
    return A.esc(href.slice(0, debut)) + '<strong>' + A.esc(href.slice(debut, fin)) + '</strong>' + A.esc(href.slice(fin));
  }

  function bloc(A, verdict, titre, raisons, note) {
    const icone = { ok: 'ok', verifier: 'alerte', bloque: 'bloque' }[verdict];
    return `<div class="verdict verdict-${verdict}">
      <p class="verdict-titre">${A.ico(icone)}<span>${A.esc(titre)}</span></p>
      ${raisons.length ? `<ul>${raisons.map(r => `<li>${A.esc(r)}</li>`).join('')}</ul>` : ''}
      ${note ? `<p class="doux">${note}</p>` : ''}</div>`;
  }

  const dl = (A, lignes) => `<dl class="infos">${lignes.filter(([, v]) => v !== undefined && v !== null && String(v) !== '')
    .map(([k, v]) => `<dt>${A.esc(k)}</dt><dd>${A.esc(v)}</dd>`).join('')}</dl>`;

  const vcardDepuis = k => ['BEGIN:VCARD', 'VERSION:3.0', `FN:${k.nom}`, ...k.telephones.map(t => `TEL:${t}`), ...k.emails.map(e => `EMAIL:${e}`),
    k.organisation ? `ORG:${k.organisation}` : '', k.site ? `URL:${k.site}` : '', 'END:VCARD'].filter(Boolean).join('\r\n');

  (window.ECRANS_APP = window.ECRANS_APP || {}).resultat = {
    titre: 'Résultat',
    rendre(racine, [id]) {
      const A = window.appli, D = window.qodoDonnees, AN = window.qodoAnalyse, Q = window.qodoQR;
      let actif = true;
      racine.innerHTML = '<p class="doux">Chargement…</p>';

      D.lire(id).then(el => {
        if (!actif) return;
        if (!el) {
          racine.innerHTML = `<h1 class="titre">Code introuvable</h1><div class="carte"><p>Ce code n’est plus dans l’historique.</p>
            <a class="btn" href="#/scanner">${A.ico('scanner')}<span>Scanner un code</span></a></div>`;
          return;
        }
        const c = el.contenu, t = el.type || AN.type(c);
        let corps = '', actions = [];
        const btnCopier = (texte, libelle, msg) => { const i = actions.length; actions.push(['copier', texte, msg]); return `<button class="btn btn-secondaire" type="button" data-action="${i}">${A.ico('copier')}<span>${A.esc(libelle)}</span></button>`; };
        const btnTelecharger = (contenu, nom, typeMime, libelle) => { const i = actions.length; actions.push(['fichier', contenu, nom, typeMime]); return `<button class="btn" type="button" data-action="${i}">${A.ico('telecharger')}<span>${A.esc(libelle)}</span></button>`; };
        const btnPartager = texte => { if (!A.peutPartager()) return ''; const i = actions.length; actions.push(['partager', texte]); return `<button class="btn btn-secondaire" type="button" data-action="${i}">${A.ico('partager')}<span>Partager</span></button>`; };
        const lienBtn = (href, icone, libelle, secondaire) => `<a class="btn${secondaire ? ' btn-secondaire' : ''}" href="${A.esc(href)}" rel="noopener noreferrer">${A.ico(icone)}<span>${A.esc(libelle)}</span></a>`;

        switch (t) {
          case 'lien': {
            const a = AN.lien(c);
            const fin = a.domaine ? `<strong>${A.esc(a.domaine)}</strong>` : 'le nom du site';
            const prudence = `La détection n’est pas infaillible : vérifiez que la fin du nom de site (${fin}) est bien celle que vous attendez.`;
            if (a.verdict === 'ok') corps += bloc(A, 'ok', 'Rien de suspect repéré', [], prudence);
            else if (a.verdict === 'verifier') corps += bloc(A, 'verifier', `À vérifier : ${a.raisons.length} signe${a.raisons.length > 1 ? 's' : ''} d’alerte`, a.raisons, prudence);
            else corps += bloc(A, 'bloque', 'Lien bloqué', a.raisons, '');
            corps += `<div class="carte">
              ${a.hote ? `<p class="doux">Nom du site</p><p class="domaine">${A.esc(a.hote)}</p>` : ''}
              <p class="doux">Adresse complète</p>
              <p class="adresse" id="adresse">${adresseSurlignee(A, a)}</p>
              ${a.infos.length ? `<p class="doux">${A.esc(a.infos.join(' '))}</p>` : ''}
              ${a.brut !== a.adresse ? `<details class="brut"><summary>Contenu brut du code</summary><p class="adresse">${A.esc(a.brut)}</p></details>` : ''}
              <div class="actions">
                ${a.ouvrable && a.verdict === 'ok' ? `<a class="btn" href="${A.esc(a.adresse)}" target="_blank" rel="noopener noreferrer">${A.ico('ouvrir')}<span>Ouvrir le lien</span></a>` : ''}
                ${a.ouvrable && a.verdict === 'verifier' ? `<button class="btn btn-secondaire" type="button" id="ouvrir-risque" aria-expanded="false" aria-controls="confirmation">${A.ico('alerte')}<span>Ouvrir quand même…</span></button>` : ''}
                ${btnCopier(a.adresse, 'Copier l’adresse', 'Adresse copiée')}
                ${a.ouvrable ? btnPartager(a.adresse) : ''}
              </div>
              ${a.ouvrable && a.verdict === 'verifier' ? `<div class="confirmation" id="confirmation" hidden>
                <p>Ouvrir <strong>${A.esc(a.hote)}</strong> malgré les alertes ? Ne saisissez ni mot de passe ni carte bancaire si vous avez un doute.</p>
                <a class="btn btn-risque" href="${A.esc(a.adresse)}" target="_blank" rel="noopener noreferrer">${A.ico('ouvrir')}<span>Oui, ouvrir ce lien</span></a></div>` : ''}
            </div>`;
            break;
          }
          case 'wifi': {
            const w = AN.wifi(c);
            corps += `<div class="carte">${dl(A, [['Réseau', w.ssid || '(sans nom)'], ['Sécurité', w.securite === 'aucune' ? 'Aucune (réseau ouvert)' : w.securite], ['Réseau masqué', w.masque ? 'Oui' : '']])}
              ${w.motDePasse ? `<label class="champ mdp"><span>Mot de passe</span><input type="password" id="mdp" readonly value="${A.esc(w.motDePasse)}">
                <button type="button" id="voir" aria-label="Afficher le mot de passe" aria-pressed="false">${A.ico('oeil')}</button></label>` : ''}
              <div class="actions">${w.motDePasse ? btnCopier(w.motDePasse, 'Copier le mot de passe', 'Mot de passe copié') : ''}${btnCopier(w.ssid, 'Copier le nom du réseau', 'Nom du réseau copié')}</div>
              <p class="doux">Pour vous connecter : copiez le mot de passe, puis choisissez « ${A.esc(w.ssid)} » dans les réglages wifi du téléphone.</p></div>`;
            break;
          }
          case 'contact': {
            const k = AN.contact(c);
            const vcf = /^begin:vcard/i.test(c) ? c : vcardDepuis(k);
            corps += `<div class="carte">${dl(A, [['Nom', k.nom], ...k.telephones.map(x => ['Téléphone', x]), ...k.emails.map(x => ['E-mail', x]), ['Organisation', k.organisation], ['Adresse', k.adresse], ['Site', k.site]])}
              <div class="actions">${btnTelecharger(vcf, AN.resume(c, t).titre + '.vcf', 'text/vcard', 'Ajouter aux contacts')}${btnCopier(c, 'Copier', 'Contact copié')}</div>
              ${k.site ? '<p class="doux">Le site de la fiche n’est pas ouvert depuis ici : copiez-le et scannez-le comme un lien si besoin.</p>' : ''}</div>`;
            break;
          }
          case 'evenement': {
            const e = AN.evenement(c);
            const ics = /begin:vcalendar/i.test(c) ? c : `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Qodo//FR\r\n${c.trim()}\r\nEND:VCALENDAR`;
            corps += `<div class="carte">${dl(A, [['Titre', e.titre], ['Début', e.debut], ['Fin', e.fin], ['Lieu', e.lieu], ['Description', e.description]])}
              <div class="actions">${btnTelecharger(ics, (e.titre || 'evenement') + '.ics', 'text/calendar', 'Ajouter au calendrier')}${btnCopier(c, 'Copier', 'Événement copié')}</div></div>`;
            break;
          }
          case 'email': {
            const m = AN.email(c);
            const q = [m.sujet && 'subject=' + encodeURIComponent(m.sujet), m.corps && 'body=' + encodeURIComponent(m.corps)].filter(Boolean).join('&');
            const destinataire = m.a.replace(/[^\w.+\-@,]/g, '');
            corps += `<div class="carte">${dl(A, [['À', m.a], ['Sujet', m.sujet], ['Message', m.corps]])}
              <div class="actions">${lienBtn('mailto:' + destinataire + (q ? '?' + q : ''), 'email', 'Écrire l’e-mail')}${btnCopier(m.a, 'Copier l’adresse', 'Adresse copiée')}</div></div>`;
            break;
          }
          case 'tel': {
            const n = AN.telephone(c), propre = n.replace(/[^\d+]/g, '');
            corps += `<div class="carte">${dl(A, [['Numéro', n]])}<div class="actions">${lienBtn('tel:' + propre, 'tel', 'Appeler')}${btnCopier(n, 'Copier', 'Numéro copié')}</div>
              <p class="doux">Méfiez-vous des numéros surtaxés (en France : commençant par 08 9).</p></div>`;
            break;
          }
          case 'sms': {
            const s = AN.sms(c), propre = s.numero.replace(/[^\d+]/g, '');
            corps += `<div class="carte">${dl(A, [['Numéro', s.numero], ['Message', s.message]])}
              <div class="actions">${lienBtn('sms:' + propre + (s.message ? '?body=' + encodeURIComponent(s.message) : ''), 'sms', 'Préparer le SMS')}${btnCopier(s.numero, 'Copier le numéro', 'Numéro copié')}</div>
              <p class="doux">Rien n’est envoyé sans votre accord. Méfiez-vous des numéros courts surtaxés.</p></div>`;
            break;
          }
          case 'geo': {
            const g = AN.geo(c);
            corps += `<div class="carte">${dl(A, [['Latitude', g ? g.lat : ''], ['Longitude', g ? g.lon : ''], ['Contenu', g ? '' : c]])}
              <div class="actions">${g ? lienBtn(`geo:${g.lat},${g.lon}`, 'geo', 'Ouvrir dans les cartes') : ''}${btnCopier(g ? `${g.lat}, ${g.lon}` : c, 'Copier', 'Coordonnées copiées')}</div></div>`;
            break;
          }
          default:
            corps += `<div class="carte"><p class="texte-brut">${A.esc(c)}</p><div class="actions">${btnCopier(c, 'Copier le texte', 'Texte copié')}${btnPartager(c)}</div></div>`;
        }

        const modifiable = el.origine === 'creation' && (t === 'lien' || t === 'wifi');
        racine.innerHTML = `
          <span class="type">${A.ico(t)}${A.esc(AN.NOMS_TYPES[t] || 'Texte')}</span>
          <p class="doux">${el.origine === 'creation' ? 'Créé' : 'Scanné'} · ${A.esc(A.date(el.date))}</p>
          ${corps}
          <div class="actions">
            ${modifiable ? `<a class="btn btn-secondaire" href="#/creer/${A.esc(t)}/${A.esc(el.id)}">${A.ico('creer')}<span>Voir le QR code</span></a>` : ''}
            <a class="btn${modifiable ? ' btn-secondaire' : ''}" href="#/scanner">${A.ico('scanner')}<span>Scanner un autre code</span></a>
            <button class="btn btn-danger" type="button" id="supprimer">${A.ico('supprimer')}<span>Supprimer</span></button>
          </div>`;

        racine.querySelectorAll('[data-action]').forEach(b => {
          const [quoi, ...args] = actions[Number(b.dataset.action)];
          b.onclick = () => {
            if (quoi === 'copier') A.copier(args[0], args[1]);
            else if (quoi === 'partager') A.partager({ text: args[0] });
            else if (quoi === 'fichier') {
              const nom = String(args[1]).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w.-]+/g, '-');
              Q.telecharger(new Blob([args[0]], { type: args[2] }), nom);
            }
          };
        });
        const risque = racine.querySelector('#ouvrir-risque');
        if (risque) risque.onclick = () => {
          const conf = racine.querySelector('#confirmation');
          conf.hidden = !conf.hidden;
          risque.setAttribute('aria-expanded', String(!conf.hidden));
          if (!conf.hidden) conf.querySelector('a').focus();
        };
        const voir = racine.querySelector('#voir');
        if (voir) voir.onclick = () => {
          const champ = racine.querySelector('#mdp'), visible = champ.type === 'password';
          champ.type = visible ? 'text' : 'password';
          voir.setAttribute('aria-pressed', String(visible));
          voir.setAttribute('aria-label', visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe');
          voir.innerHTML = A.ico(visible ? 'oeilBarre' : 'oeil');
        };
        const suppr = racine.querySelector('#supprimer');
        suppr.onclick = async () => {
          suppr.disabled = true;
          try { await D.supprimer(el.id); A.toast('Supprimé de l’historique'); A.aller('#/historique'); }
          catch (x) { suppr.disabled = false; A.toast('Suppression impossible : ' + x.message); }
        };
      }).catch(e => { if (actif) racine.innerHTML = `<p class="erreur" role="alert">${A.esc(e.message)}</p>`; });

      return () => { actif = false; };
    }
  };
})();
