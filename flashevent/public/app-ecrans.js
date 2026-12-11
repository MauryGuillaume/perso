/* app-ecrans.js — écrans de l'organisateur de FlashEvent. Kit « App complète » : KIT.md § 8.
   Les invités n'ont pas de compte : leur page est /invite.html (invite.js).
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; dates par fr.* (affichage.js) ;
   formulaires par appli.formulaire ; fonctions Premium par l'invitation du socle (402). */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = s => document.querySelector(s);
  const lienInvite = ev => location.origin + '/invite.html?e=' + encodeURIComponent(ev.slug) + '&c=' + encodeURIComponent(ev.code);
  const pastilleOffre = ev => ev.offre === 'premium' ? '<span class="pastille pastille-offre">Premium</span>' : '<span class="pastille">Gratuit</span>';
  const etatEvenement = ev => new Date(ev.expire_le) < new Date() ? '<span class="pastille pastille-2">Expiré</span>'
    : ev.archive_le ? '<span class="pastille pastille-2">Envois clos</span>' : '<span class="pastille pastille-succes">Ouvert</span>';
  const premiumRequis = () => window.appli.aPalier('premium') ? '' : ' <span class="pastille pastille-offre">Premium</span>';

  /* ---------- Accueil : mes événements (ambiance Famille : cercles des albums, photos mises en avant) ---------- */
  const initiales = t => String(t || '').split(/[\s'’-]+/).filter(m => m.length > 2 || /^\d/.test(m)).slice(0, 2).map(m => m[0].toUpperCase()).join('') || '★';
  ecran('#/evenements', { titre: 'Mes événements', onglet: 'Événements', icone: 'photo' }, async vue => {
    const { evenements, photos } = await api('GET', '/api/evenements');
    vue.innerHTML = `<h1>Mes événements</h1>
      <nav class="cercles" aria-label="Mes albums">${evenements.map(ev => `<a href="#/evenements/${esc(ev.id)}"><i aria-hidden="true">${esc(initiales(ev.titre))}</i>${esc(ev.titre.length > 11 ? ev.titre.slice(0, 10) + '…' : ev.titre)}</a>`).join('')}
        <a class="ajout" href="#/evenements/nouveau"><i aria-hidden="true">+</i>Ajouter</a></nav>
      ${photos && photos.length ? `<h2>Les dernières photos</h2><div class="photos">${photos.map(m => `<a href="#/evenements/${esc(m.evenement_id)}" aria-label="${esc(m.invite_nom ? 'Photo de ' + m.invite_nom : 'Photo')}"><img loading="lazy" alt="" src="${esc(m.vignette_url || m.url || '')}"></a>`).join('')}</div>` : ''}
      <h2>Tous mes albums</h2>
      <ul class="liste">${evenements.length ? evenements.map(ev => `<li><a class="carte carte-cliquable" href="#/evenements/${esc(ev.id)}">
          <div class="ligne"><span class="pousse"><strong>${esc(ev.titre)}</strong><br><span class="doux">${esc(fr.date(ev.date_le))}</span></span>${etatEvenement(ev)}</div>
          <p class="doux">${esc(fr.pluriel(ev.nb_medias, 'photo ou vidéo', 'photos et vidéos'))} · ${esc(fr.pluriel(ev.nb_messages, 'message'))}
            ${ev.nb_attente ? ` · <strong>${esc(fr.pluriel(ev.nb_attente, 'à valider', 'à valider'))}</strong>` : ''}
            ${ev.nb_signalements ? ` · <strong class="erreur">${esc(fr.pluriel(ev.nb_signalements, 'signalement'))}</strong>` : ''}</p></a></li>`).join('')
        : '<li class="vide"><p>Aucun événement pour l’instant. Crée le premier : un QR code à poser sur les tables, et tes invités partagent leurs photos.</p><p><a class="btn" href="#/evenements/nouveau">Créer un événement</a></p></li>'}</ul>`;
  });

  ecran('#/evenements/nouveau', { titre: 'Nouvel événement' }, async vue => {
    vue.innerHTML = `<p><a href="#/evenements">← Mes événements</a></p><h1>Nouvel événement</h1>
      <form class="carte" id="creer" novalidate>
        <label class="champ"><span>Titre</span><input name="titre" required maxlength="120" placeholder="Mariage de Léa et Hugo"></label>
        <label class="champ"><span>Date</span><input name="date_le" type="date" required></label>
        <label class="champ"><span>Mot d’accueil pour tes invités</span><textarea name="accueil" maxlength="500" rows="2">Partagez vos plus belles photos de la journée !</textarea></label>
        <label class="champ"><span>Publication des photos</span><select name="moderation">
          <option value="apres">Tout de suite (je peux masquer ensuite)</option><option value="avant">Après ma validation (Premium)</option></select></label>
        <label class="case"><input type="checkbox" name="galerie_invites" checked> <span>Les invités voient la galerie (sinon : album privé)</span></label>
        <button class="btn btn-large" type="submit">Créer l’événement</button></form>`;
    formulaire($('#creer'), async d => {
      const { evenement } = await api('POST', '/api/evenements', Object.assign(d, { galerie_invites: !!d.galerie_invites }));
      toast('Événement créé.'); aller('#/evenements/' + evenement.id);
    });
  });

  /* ---------- Un événement : QR, lien, réglages ---------- */
  ecran('#/evenements/:id', { titre: 'Événement' }, async (vue, { id }) => {
    const { evenement: ev, stats, limites, stockage } = await api('GET', `/api/evenements/${encodeURIComponent(id)}`);
    const lien = lienInvite(ev);
    vue.innerHTML = `<p class="pas-imprimer"><a href="#/evenements">← Mes événements</a></p>
      <div class="ligne pas-imprimer"><h1 class="pousse">${esc(ev.titre)}</h1>${pastilleOffre(ev)} ${etatEvenement(ev)}</div>
      ${stockage || !window.appli.utilisateur || window.appli.utilisateur.role !== 'admin' ? '' : '<p class="carte erreur pas-imprimer">Le stockage des photos n’est pas encore configuré (variables S3_* et CSP_MEDIAS) : les invités ne peuvent pas envoyer.</p>'}
      <section class="carte carte-table a-imprimer"><h2>${esc(ev.titre)}</h2><p class="accroche">Partagez vos photos et vidéos : scannez-moi !</p>
        <div id="qr"></div><p>ou rendez-vous sur <strong>${esc(location.host)}/invite.html</strong> avec le code</p><p class="code-invite">${esc(ev.code)}</p>
        <p class="doux">FlashEvent · L’événement en un clin d’œil, toutes les photos en un lieu</p></section>
      <div class="actions pas-imprimer"><button class="btn" type="button" id="imprimer">Imprimer la carte de table</button>
        <button class="btn btn-secondaire" type="button" id="copier">Copier le lien invité</button></div>
      <p class="doux lien-invite pas-imprimer">${esc(lien)}</p>
      <div class="chiffres pas-imprimer"><div><strong>${esc(fr.nombre(stats.photos))}</strong><span>photos${limites.medias ? ' / ' + esc(fr.nombre(limites.medias)) : ''}</span></div>
        <div><strong>${esc(fr.nombre(stats.videos))}</strong><span>vidéos</span></div><div><strong>${esc(fr.nombre(stats.invites))}</strong><span>invités</span></div>
        <div><strong>${esc(fr.nombre(stats.messages))}</strong><span>messages</span></div><div><strong>${esc(fr.taille(Number(stats.octets)))}</strong><span>au total</span></div></div>
      <nav class="segments pas-imprimer"><a href="#/evenements/${esc(ev.id)}/moderation">Modération</a><a href="#/evenements/${esc(ev.id)}/diaporama">Diaporama${ev.offre === 'premium' ? '' : ' (Premium)'}</a>
        <a href="#/evenements/${esc(ev.id)}/telecharger">Télécharger (ZIP)</a><a href="${esc(lien)}" target="_blank" rel="noopener">Page invité</a></nav>
      ${ev.offre === 'gratuit' ? `<div class="carte carte-teinte pas-imprimer"><h2>Passer cet événement en Premium</h2><p>Photos illimitées, vidéos, diaporama en direct, modération avant publication et album gardé 12 mois. L’événement reste Premium jusqu’à son expiration, même si tu arrêtes l’abonnement.</p>
        <button class="btn" type="button" id="premium">Passer en Premium</button></div>` : ''}
      <form class="carte pas-imprimer" id="reglages" novalidate><h2>Réglages</h2>
        <label class="champ"><span>Titre</span><input name="titre" required maxlength="120" value="${esc(ev.titre)}"></label>
        <label class="champ"><span>Date</span><input name="date_le" type="date" required value="${esc(ev.date_le)}"></label>
        <label class="champ"><span>Mot d’accueil</span><textarea name="accueil" maxlength="500" rows="2">${esc(ev.accueil || '')}</textarea></label>
        <label class="champ"><span>Publication des photos${ev.offre === 'premium' ? '' : premiumRequis()}</span><select name="moderation">
          <option value="apres"${ev.moderation === 'apres' ? ' selected' : ''}>Tout de suite (je peux masquer ensuite)</option>
          <option value="avant"${ev.moderation === 'avant' ? ' selected' : ''}>Après ma validation</option></select></label>
        <label class="case"><input type="checkbox" name="galerie_invites"${ev.galerie_invites ? ' checked' : ''}> <span>Les invités voient la galerie (sinon : album privé)</span></label>
        <label class="case"><input type="checkbox" name="clos"${ev.archive_le ? ' checked' : ''}> <span>Clore les envois</span></label>
        <p class="doux">Album conservé jusqu’au ${esc(fr.date(ev.expire_le))}, puis effacé (photos, vidéos, messages).</p>
        <button class="btn" type="submit">Enregistrer</button></form>
      <div class="carte pas-imprimer"><h2>Sécurité</h2><p>Un code a circulé trop largement ? Change-le : l’ancien QR ne fonctionnera plus.</p>
        <div class="actions"><button class="btn btn-secondaire" type="button" id="code">Nouveau code</button>
        <button class="btn btn-danger" type="button" id="supprimer">Supprimer l’événement</button></div></div>`;
    $('#qr').innerHTML = window.qrSvg(lien);
    $('#imprimer').onclick = () => window.print();
    $('#copier').onclick = async () => { try { await navigator.clipboard.writeText(lien); toast('Lien copié.'); } catch (e) { toast('Copie impossible : sélectionne le lien sous les boutons.', true); } };
    if ($('#premium')) $('#premium').onclick = async () => {
      if (!window.appli.exiger('premium')) return;
      try { await api('POST', `/api/evenements/${encodeURIComponent(ev.id)}/premium`, {}); toast('Événement passé en Premium.'); aller(location.hash); } catch (e) { toast(e.message, true); }
    };
    formulaire($('#reglages'), async d => {
      await api('PATCH', `/api/evenements/${encodeURIComponent(ev.id)}`, Object.assign(d, { galerie_invites: !!d.galerie_invites, clos: !!d.clos }));
      toast('Réglages enregistrés.'); aller(location.hash);
    });
    $('#code').onclick = async () => {
      if (!confirm('Changer le code ? Les cartes déjà imprimées ne fonctionneront plus.')) return;
      try { await api('PATCH', `/api/evenements/${encodeURIComponent(ev.id)}`, { nouveau_code: true }); toast('Nouveau code créé : réimprime la carte.'); aller(location.hash); } catch (e) { toast(e.message, true); }
    };
    $('#supprimer').onclick = async () => {
      if (prompt('Toutes les photos, vidéos et messages seront effacés définitivement. Recopie le titre pour confirmer :\n' + ev.titre) !== ev.titre) return;
      try { await api('DELETE', `/api/evenements/${encodeURIComponent(ev.id)}`); toast('Événement supprimé.'); aller('#/evenements'); } catch (e) { toast(e.message, true); }
    };
  });

  /* ---------- Modération ---------- */
  ecran('#/evenements/:id/moderation', { titre: 'Modération' }, async (vue, { id }) => {
    const filtre = sessionStorage.getItem('flashevent:filtre') || 'tout';
    const d = await api('GET', `/api/evenements/${encodeURIComponent(id)}/moderation?filtre=${encodeURIComponent(filtre)}`);
    const FILTRES = { tout: 'Tout', attente: 'À valider', signales: 'Signalés', masques: 'Masqués' };
    vue.innerHTML = `<p><a href="#/evenements/${esc(id)}">← ${esc(d.evenement.titre)}</a></p><h1>Modération</h1>
      <p class="doux">${d.evenement.moderation === 'avant' ? 'Les photos sont publiées après ta validation.' : 'Les photos sont publiées tout de suite ; masque celles qui ne conviennent pas.'}</p>
      <div class="segments">${Object.entries(FILTRES).map(([k, l]) => `<button type="button" data-filtre="${k}" aria-pressed="${k === d.filtre}">${l}</button>`).join('')}</div>
      ${d.medias.length ? `<div class="galerie">${d.medias.map(m => `<div><button type="button" class="vignette${m.masque ? ' masquee' : ''}" data-voir="${esc(m.id)}" aria-label="Voir">
          ${m.vignette_url || m.type === 'photo' ? `<img loading="lazy" alt="" src="${esc(m.vignette_url || m.url || '')}">` : '<span class="vignette-video">▶</span>'}
          ${m.signalements ? `<span class="pastille pastille-2 marque">${esc(fr.pluriel(m.signalements, 'signalement'))}</span>` : m.masque && !m.modere_le ? '<span class="pastille marque">À valider</span>' : m.masque ? '<span class="pastille marque">Masquée</span>' : ''}</button>
          <div class="actions">${m.masque ? `<button class="btn btn-secondaire" type="button" data-afficher="${esc(m.id)}">${m.modere_le ? 'Réafficher' : 'Valider'}</button>`
            : `<button class="btn btn-secondaire" type="button" data-masquer="${esc(m.id)}">Masquer</button>`}</div></div>`).join('')}</div>`
        : '<p class="vide">Rien à afficher ici.</p>'}
      <h2>Livre d’or</h2><ul class="livre">${d.messages.length ? d.messages.map(g => `<li class="carte"><strong>${esc(g.auteur)}</strong> <span class="doux">· ${esc(fr.relatif(g.cree_le))}</span>
          ${g.signalements ? `<span class="pastille pastille-2">${esc(fr.pluriel(g.signalements, 'signalement'))}</span>` : ''}${g.masque ? ' <span class="pastille">Masqué</span>' : ''}
          <p>${esc(g.texte)}</p><button class="btn btn-discret" type="button" data-message="${esc(g.id)}" data-masque="${g.masque ? '0' : '1'}">${g.masque ? 'Réafficher' : 'Masquer'}</button></li>`).join('')
        : '<li class="vide">Aucun message.</li>'}</ul>`;
    vue.onclick = async ev => {
      const b = ev.target.closest('button'); if (!b) return;
      try {
        if (b.dataset.filtre) { sessionStorage.setItem('flashevent:filtre', b.dataset.filtre); return aller(location.hash); }
        if (b.dataset.voir) { const m = d.medias.find(x => x.id === b.dataset.voir); if (m && m.url) window.open(m.url, '_blank', 'noopener'); return; }
        if (b.dataset.masquer || b.dataset.afficher) {
          await api('PATCH', `/api/medias/${encodeURIComponent(b.dataset.masquer || b.dataset.afficher)}`, { masque: !!b.dataset.masquer });
          toast(b.dataset.masquer ? 'Masquée.' : 'Visible.'); return aller(location.hash);
        }
        if (b.dataset.message) { await api('PATCH', `/api/messages/${encodeURIComponent(b.dataset.message)}`, { masque: b.dataset.masque === '1' }); return aller(location.hash); }
      } catch (e) { toast(e.message, true); }
    };
  });

  /* ---------- Téléchargement de l'album (ZIP) ---------- */
  ecran('#/evenements/:id/telecharger', { titre: 'Télécharger l’album' }, async (vue, { id }) => {
    const chemin = `/api/evenements/${encodeURIComponent(id)}/export`;
    const dessiner = async () => {
      if (!document.body.contains(vue) || !location.hash.endsWith('/telecharger')) return;
      const { export: x } = await api('GET', chemin);
      const enCours = x && (x.statut === 'attente' || x.statut === 'en_cours');
      vue.innerHTML = `<p><a href="#/evenements/${esc(id)}">← Retour à l’événement</a></p><h1>Télécharger l’album</h1>
        <div class="carte"><p>Toutes les photos et vidéos visibles, en qualité originale, et le livre d’or, dans un seul fichier ZIP.</p>
        ${!x ? '' : enCours ? '<p><strong>Préparation en cours…</strong> Tu peux quitter cet écran : le ZIP sera prêt ici dans quelques minutes.</p><progress></progress>'
          : x.statut === 'erreur' ? `<p class="erreur">${esc(x.erreur || 'La préparation a échoué.')}</p>`
          : x.url ? `<p class="succes">ZIP prêt : ${esc(fr.pluriel(x.nb_fichiers, 'fichier'))}, ${esc(fr.taille(Number(x.taille)))}. Lien valable jusqu’au ${esc(fr.dateHeure(x.expire_le))}.</p>
              <p><a class="btn" href="${esc(x.url)}" download>Télécharger le ZIP</a></p>`
          : '<p class="doux">Le dernier ZIP a expiré : prépares-en un nouveau.</p>'}
        ${enCours ? '' : `<button class="btn${x && x.url ? ' btn-secondaire' : ''}" type="button" id="preparer">${x ? 'Préparer un nouveau ZIP' : 'Préparer le ZIP'}</button>`}</div>`;
      const b = $('#preparer');
      if (b) b.onclick = async () => { b.disabled = true; try { await api('POST', chemin, {}); toast('Préparation lancée.'); await dessiner(); } catch (e) { toast(e.message, true); b.disabled = false; } };
      if (enCours) setTimeout(() => dessiner().catch(() => {}), 5000);
    };
    await dessiner();
  });

  /* ---------- Diaporama en direct (Premium), plein écran, sans pub ---------- */
  ecran('#/evenements/:id/diaporama', { titre: 'Diaporama', pub: false }, async (vue, { id }) => {
    const chemin = `/api/evenements/${encodeURIComponent(id)}/diaporama`;
    const premiere = await api('GET', chemin);
    const ev = premiere.evenement;
    let medias = premiere.medias;
    let nouveaux = [], dernier = medias.length ? medias[medias.length - 1].visible_le : '', index = -1, minuteur = null, sonde = null, fini = false;
    vue.innerHTML = `<div class="diaporama" id="diaporama"><div class="titre-diapo">${esc(ev.titre)}</div>
      <div class="commandes"><button class="btn btn-secondaire" type="button" id="plein">Plein écran</button><button class="btn btn-secondaire" type="button" id="quitter">Quitter</button></div>
      <div class="vide-diapo" id="vide-diapo"${medias.length ? ' hidden' : ''}><h2>Les photos arrivent ici en direct</h2><p>Scannez le QR code pour partager les vôtres.</p></div>
      <div class="auteur" id="auteur"></div>
      <div class="coin"><div id="qr-diapo"></div><span>Code</span><strong>${esc(ev.code)}</strong></div></div>`;
    $('#qr-diapo').innerHTML = window.qrSvg(lienInvite(ev), { marge: 2 });
    const scene = $('#diaporama');
    const arreter = () => { fini = true; clearTimeout(minuteur); clearInterval(sonde); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
    $('#plein').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : scene.requestFullscreen()).catch(() => {});
    $('#quitter').onclick = () => { arreter(); aller('#/evenements/' + id); };
    window.addEventListener('hashchange', arreter, { once: true });

    function suivant() {
      if (fini) return;
      clearTimeout(minuteur);
      let m;
      if (nouveaux.length) { m = nouveaux.shift(); medias.push(m); index = medias.length - 1; }
      else if (medias.length) { index = (index + 1) % medias.length; m = medias[index]; }
      if (!m) { minuteur = setTimeout(suivant, 3000); return; }
      $('#vide-diapo').hidden = true;
      const el = document.createElement(m.type === 'video' ? 'video' : 'img');
      el.className = 'diapo'; el.alt = '';
      if (m.type === 'video') { el.muted = true; el.playsInline = true; el.autoplay = true; el.onended = suivant; }
      el.onload = el.onloadeddata = () => { el.classList.add('visible'); scene.querySelectorAll('.diapo.visible').forEach(x => { if (x !== el) { x.classList.remove('visible'); setTimeout(() => x.remove(), 450); } }); };
      el.onerror = () => { el.remove(); minuteur = setTimeout(suivant, 200); };
      el.src = m.url;
      scene.insertBefore(el, scene.firstChild);
      $('#auteur').textContent = m.invite_nom ? 'Photo de ' + m.invite_nom : '';
      minuteur = setTimeout(suivant, m.type === 'video' ? Math.min(30, Math.max(6, m.duree_s || 15)) * 1000 : 6000);
    }
    /** Les adresses des photos expirent (LECTURE_MINUTES) : la liste entière est rechargée toutes les 45 minutes. */
    let recharge = Date.now();
    async function toutRecharger() {
      let tous = [], apres = '';
      for (;;) {
        const r = await api('GET', chemin + (apres ? '?apres=' + encodeURIComponent(apres) : ''));
        tous = tous.concat(r.medias);
        if (r.medias.length < 300) break;
        apres = r.medias[r.medias.length - 1].visible_le;
      }
      const neufs = new Map(tous.map(m => [m.id, m]));
      medias = medias.filter(m => neufs.has(m.id)).map(m => neufs.get(m.id));
      nouveaux = nouveaux.filter(m => neufs.has(m.id)).map(m => neufs.get(m.id));
      recharge = Date.now();
    }
    sonde = setInterval(async () => {
      try {
        if (Date.now() - recharge > 45 * 60e3) await toutRecharger();
        const r = await api('GET', chemin + (dernier ? '?apres=' + encodeURIComponent(dernier) : ''));
        const vus = new Set(medias.concat(nouveaux).map(m => m.id));
        const arrives = r.medias.filter(m => !vus.has(m.id));
        if (r.medias.length) dernier = r.medias[r.medias.length - 1].visible_le;
        nouveaux = nouveaux.concat(arrives);
      } catch (e) { /* réseau du lieu instable : on réessaie au prochain tour */ }
    }, 10000);
    if (medias.length >= 300) await toutRecharger().catch(() => {});
    suivant();
  });

  ecran('#/abonnement', { onglet: 'Offre', icone: 'etoile' }, null);
  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);   // onglet vers l'écran du socle
})();
