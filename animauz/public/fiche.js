/* fiche.js — page publique d'Animauz (fiche.html) : fiche partagée au gardien et désinscription des rappels par e-mail.
   Aucune session : le jeton (après #) est la seule clé. Toute donnée passe par esc() avant innerHTML. */
'use strict';
(function () {
  const vue = document.getElementById('vue');
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ESPECES = { chien: ['Chien', '🐶'], chat: ['Chat', '🐱'], lapin: ['Lapin', '🐰'], rongeur: ['Rongeur', '🐹'], furet: ['Furet', '🦦'], oiseau: ['Oiseau', '🐦'], reptile: ['Reptile', '🦎'], autre: ['Animal', '🐾'] };
  const SOINS = { vaccin: ['Vaccin', '💉'], vermifuge: ['Vermifuge', '💊'], antiparasitaire: ['Antiparasitaire', '🛡️'], traitement: ['Traitement', '🩹'], visite: ['Visite', '🩺'], autre: ['Soin', '📋'] };
  const DOCS = { ordonnance: '📝', facture: '🧾', analyse: '🔬', certificat: '📄', autre: '📎' };
  const date = iso => iso ? fr.date(iso) : '';
  const kg = g => (g / 1000).toLocaleString('fr-FR', { maximumFractionDigits: g < 10000 ? 2 : 1 }) + ' kg';
  async function api(methode, chemin, corps) {
    const o = { method: methode, headers: { 'X-Appli': '1', Accept: 'application/json' }, credentials: 'omit', referrerPolicy: 'no-referrer' };
    if (corps) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(corps); }
    const r = await fetch(chemin, o);
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.erreur || 'Erreur ' + r.status);
    return d;
  }
  const erreur = m => { vue.innerHTML = `<div class="carte centre"><p class="vide">${esc(m)}</p></div><p class="az-pied">Animauz : on s’en occupe.</p>`; };

  async function desinscrire(jeton) {
    vue.innerHTML = `<div class="carte centre"><h1>Rappels par e-mail</h1><p>Ne plus recevoir les e-mails de rappel des soins de vos animaux ?</p>
      <p class="doux">Vous pourrez les réactiver dans l’app, écran « À venir ».</p><div class="actions"><button class="btn" id="arret">Ne plus recevoir ces e-mails</button></div></div>`;
    document.getElementById('arret').addEventListener('click', async () => {
      try { await api('POST', '/api/rappels/arret', { jeton }); vue.innerHTML = '<div class="carte centre"><h1>C’est fait</h1><p>Vous ne recevrez plus d’e-mail de rappel. Les rappels restent visibles dans l’app.</p></div>'; }
      catch (e) { erreur(e.message); }
    });
  }

  async function fiche(jeton) {
    const d = await api('GET', '/api/partages/' + encodeURIComponent(jeton));
    const a = d.animal, [lib, ico] = ESPECES[a.espece] || ESPECES.autre;
    document.title = `${a.nom} · fiche partagée`;
    const ident = [['Espèce', lib], ['Race', a.race], ['Sexe', a.sexe === 'male' ? 'Mâle' : a.sexe === 'femelle' ? 'Femelle' : ''],
      ['Stérilisé(e)', a.sterilise === true ? 'Oui' : a.sterilise === false ? 'Non' : ''], ['Naissance', date(a.naissance)], ['Identification', a.puce],
      ['Poids', d.poids ? `${kg(d.poids.poids_g)} (le ${date(d.poids.date_le)})` : '']].filter(x => x[1]);
    const aVenir = d.soins.filter(s => s.prochain_le).sort((x, y) => x.prochain_le.localeCompare(y.prochain_le));
    const faits = d.soins.slice().sort((x, y) => y.date_le.localeCompare(x.date_le)).slice(0, 10);
    const soin = (s, futur) => `<li class="az-soin"><span class="az-ico" aria-hidden="true">${esc((SOINS[s.type] || SOINS.autre)[1])}</span><span class="pousse">
      <strong>${esc(s.produit)}</strong> <span class="doux">· ${esc((SOINS[s.type] || SOINS.autre)[0])}</span><br>
      <span class="doux">${futur ? `prévu le ${esc(date(s.prochain_le))}` : `fait le ${esc(date(s.date_le))}`}</span>${s.note ? `<br><span class="doux">${esc(s.note)}</span>` : ''}</span></li>`;
    vue.innerHTML = `<div class="carte az-fiche-entete"><span class="az-avatar az-grand" aria-hidden="true">${esc(ico)}</span><h1>${esc(a.nom)}</h1>
        <p class="doux">Fiche partagée${d.destinataire ? ` avec ${esc(d.destinataire)}` : ''}, valable jusqu’au ${esc(fr.date(d.expire_le))}</p></div>
      ${a.veterinaire ? `<div class="carte carte-teinte"><h2>Vétérinaire</h2><p>${esc(a.veterinaire)}</p><p class="doux">En cas de problème de santé, appelez le vétérinaire et le propriétaire.</p></div>` : ''}
      ${a.notes ? `<div class="carte"><h2>Habitudes et consignes</h2><p>${esc(a.notes)}</p></div>` : ''}
      <div class="carte"><h2>Identité</h2><dl class="az-details">${ident.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>
      ${aVenir.length ? `<div class="carte"><h2>Soins prévus</h2><ul class="liste">${aVenir.map(s => soin(s, true)).join('')}</ul></div>` : ''}
      ${faits.length ? `<div class="carte"><h2>Derniers soins</h2><ul class="liste">${faits.map(s => soin(s, false)).join('')}</ul></div>` : ''}
      ${d.documents.length ? `<div class="carte"><h2>Documents</h2><ul class="liste">${d.documents.map(x => `<li class="ligne"><span class="az-doc-ico" aria-hidden="true">${esc(DOCS[x.type] || DOCS.autre)}</span>
        <span class="pousse"><a href="/api/partages/${esc(encodeURIComponent(jeton))}/documents/${esc(x.id)}" target="_blank" rel="noopener noreferrer"><strong>${esc(x.titre)}</strong></a><br><span class="doux">${esc(date(x.date_le))}</span></span></li>`).join('')}</ul></div>` : ''}
      <p class="az-mention"><span aria-hidden="true">🩺</span><span>${esc(d.mention)} Cette fiche ne remplace pas l’avis du vétérinaire.</span></p>
      <p class="az-pied">Fiche tenue avec ${esc(d.app)} : on s’en occupe.</p>`;
  }

  function lancer() {
    const h = decodeURIComponent(location.hash.slice(1));
    const m = /^arret=([a-f0-9]{48,64})$/.exec(h);
    if (m) return desinscrire(m[1]);
    if (!/^[A-Za-z0-9_-]{32,64}$/.test(h)) return erreur('Ce lien est incomplet. Demandez au propriétaire de vous le renvoyer.');
    fiche(h).catch(e => erreur(e.message));
  }
  window.addEventListener('hashchange', lancer);
  document.addEventListener('DOMContentLoaded', lancer);
})();
