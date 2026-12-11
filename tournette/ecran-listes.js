/* ecran-listes.js — Tournette : Mes listes (onglet) et fiche d'une liste. Point fort de l'app (rétention) :
   création rapide (coller plusieurs lignes), modèles prêts, niveaux facultatifs, sauvegarde / restauration en fichier .json. */
(function () {
  'use strict';
  const T = window.tournette = window.tournette || {};
  const ECRANS = window.ECRANS_APP = window.ECRANS_APP || {};
  const A = window.appli = window.appli || {};

  /** Feuille « Nouvelle liste » : nom + éléments collés. */
  T.creerListe = function (lignesInitiales, nomInitial) {
    const D = T.donnees;
    A.feuille('Nouvelle liste', `<label class="champ"><span>Nom de la liste</span><input id="nom" maxlength="60" placeholder="Ex. Classe de CM2, Amis du jeudi" value="${A.esc(nomInitial || '')}" data-focus></label>
      <label class="champ"><span>Éléments : un par ligne (vous pouvez coller une liste entière)</span><textarea id="lignes" rows="8" placeholder="Léa&#10;Hugo&#10;Inès">${A.esc((lignesInitiales || []).join('\n'))}</textarea></label>
      <p class="erreur" id="err" role="alert"></p>
      <div class="actions"><button type="button" class="btn" id="creer">Créer la liste</button></div>`, f => {
      f.querySelector('#creer').onclick = e => {
        const nom = f.querySelector('#nom').value.trim(), l = D.lignes(f.querySelector('#lignes').value);
        const err = f.querySelector('#err');
        if (!nom) { err.textContent = 'Donnez un nom à la liste.'; f.querySelector('#nom').focus(); return; }
        if (!l.length) { err.textContent = 'Ajoutez au moins un élément.'; f.querySelector('#lignes').focus(); return; }
        if (l.length > D.MAX_ELEMENTS) { err.textContent = `${D.MAX_ELEMENTS} éléments au plus.`; return; }
        e.target.disabled = true;
        D.enregistrer(D.nouvelleListe(nom, l), true).then(liste => {
          A.fermerFeuille(); A.toast(`Liste « ${liste.nom} » créée (${liste.elements.length}).`);
          A.aller('#/liste/' + encodeURIComponent(liste.id));
        }, x => { e.target.disabled = false; err.textContent = x.message; });
      };
    });
  };

  ECRANS.listes = {
    titre: 'Mes listes', onglet: 'Mes listes', icone: 'liste', pub: true,
    async rendre(racine, [action]) {
      const D = T.donnees, moi = A.jeton();
      const dessiner = listes => {
        if (moi !== A.jeton()) return;
        racine.innerHTML = `<h1>Mes listes</h1>
          <p class="sous-titre">${listes.length ? `${listes.length} liste${listes.length > 1 ? 's' : ''}, gardée${listes.length > 1 ? 's' : ''} sur ce téléphone` : 'Gardées sur ce téléphone, prêtes pour le prochain tirage'}</p>
          ${D.enMemoire ? '<p class="carte erreur" role="alert">Ce navigateur refuse l’enregistrement : vos listes seront perdues à la fermeture. Sauvegardez-les en fichier.</p>' : ''}
          <button type="button" class="btn btn-large" id="nouvelle">${A.icone('ajouter')}Nouvelle liste</button>
          ${listes.length ? `<ul class="carte liste liste-montants">${listes.map(l => {
            const r = Array.isArray(l.restants) ? l.restants.length : null;
            return `<li><a href="#/liste/${encodeURIComponent(l.id)}"><span class="pousse"><b>${A.esc(l.nom)}</b>${r !== null && r < l.elements.length ? `<span class="doux">Tirage en cours : ${r} restant${r > 1 ? 's' : ''}</span>` : ''}</span>
              <span class="montant">${l.elements.length}</span>${A.icone('droite', 'ic-doux')}</a></li>`;
          }).join('')}</ul><p class="doux legende-montant">Nombre d'éléments par liste.</p>`
          : `<div class="carte vide-carte"><span class="illustration" aria-hidden="true"></span><p>Aucune liste. Créez-en une ou partez d'un modèle ci-dessous.</p></div>`}
          <h2>Modèles prêts</h2>
          <ul class="carte liste liste-modeles">${D.MODELES.map((m, i) => `<li><span class="pousse"><b>${A.esc(m.nom)}</b><span class="doux">${A.esc(m.elements.slice(0, 4).join(', '))}${m.elements.length > 4 ? '…' : ''}</span></span>
            <button type="button" class="btn btn-secondaire btn-petit" data-modele="${i}" aria-label="Ajouter le modèle ${A.esc(m.nom)}">Ajouter</button></li>`).join('')}</ul>
          <h2>Sauvegarde</h2>
          <div class="carte">
            <p class="doux">Vos listes ne sont que sur ce téléphone. Gardez-en une copie, ou passez-les sur un autre appareil.</p>
            <div class="actions">
              <button type="button" class="btn btn-secondaire" id="sauver"${listes.length ? '' : ' disabled'}>${A.icone('sauver')}Sauvegarder</button>
              <label class="btn btn-discret" for="fichier">${A.icone('restaurer')}Restaurer</label>
              <input type="file" id="fichier" accept="application/json,.json" class="lecteur">
            </div>
          </div>`;
        racine.querySelector('#nouvelle').onclick = () => T.creerListe();
        racine.querySelectorAll('[data-modele]').forEach(b => {
          b.onclick = () => {
            const m = D.MODELES[Number(b.dataset.modele)];
            b.disabled = true;
            D.enregistrer(D.nouvelleListe(m.nom, m.elements), true).then(l => A.toast(`Liste « ${l.nom} » ajoutée.`, { libelle: 'Ouvrir', faire: () => A.aller('#/liste/' + encodeURIComponent(l.id)) }), e => { b.disabled = false; A.toast(e.message); });
          };
        });
        racine.querySelector('#sauver').onclick = () => D.exporter().then(json => {
          const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
          const a = document.createElement('a');
          a.href = url; a.download = `tournette-listes-${new Date().toISOString().slice(0, 10)}.json`;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 2000);
          A.toast('Sauvegarde téléchargée.');
        });
        racine.querySelector('#fichier').onchange = e => {
          const fi = e.target.files && e.target.files[0];
          if (!fi) return;
          if (fi.size > 2e6) { A.toast('Fichier trop gros pour une sauvegarde Tournette.'); return; }
          fi.text().then(D.importer).then(n => A.toast(`${n} liste${n > 1 ? 's' : ''} restaurée${n > 1 ? 's' : ''}.`), x => A.toast(x.message));
        };
        A.pub('listes', racine);
      };
      const charger = () => D.listes().then(dessiner);
      const stop = D.ecouter('listes', charger);
      await charger();
      if (action === 'nouvelle' && moi === A.jeton()) { history.replaceState(null, '', '#/listes'); T.creerListe(); }
      return stop;
    }
  };

  ECRANS.liste = {
    titre: 'Liste', parent: 'listes',
    async rendre(racine, [id]) {
      const D = T.donnees, moi = A.jeton();
      let liste = await D.liste(id);
      if (moi !== A.jeton()) return;
      if (!liste) { racine.innerHTML = `<h1>Liste introuvable</h1><p class="carte" role="alert">Cette liste n'existe plus. <a href="#/listes">Retour à mes listes</a></p>`; return; }

      const sauver = (l, message) => D.enregistrer(l).then(n => { liste = n; dessiner(); if (message) A.toast(message); return n; }, e => { A.toast(e.message); dessiner(); });

      function dessiner() {
        if (moi !== A.jeton()) return;
        const enCours = Array.isArray(liste.restants) && liste.restants.length < liste.elements.length;
        const focusAvant = document.activeElement && document.activeElement.id;
        racine.innerHTML = `<div class="entete-titre"><h1>${A.esc(liste.nom)}</h1><button type="button" class="btn-rond" id="renommer" aria-label="Renommer la liste">${A.icone('crayon')}</button></div>
          <p class="sous-titre">${liste.elements.length} élément${liste.elements.length > 1 ? 's' : ''}${enCours ? ` · tirage en cours : <a href="#/noms/${encodeURIComponent(liste.id)}">${liste.restants.length} restant${liste.restants.length > 1 ? 's' : ''}</a>` : ''}</p>
          <div class="lancer-liste">
            <a class="btn" href="#/roue/${encodeURIComponent(liste.id)}">${A.icone('roue')}Roue</a>
            <a class="btn btn-secondaire" href="#/noms/${encodeURIComponent(liste.id)}">${A.icone('noms')}Tirer un nom</a>
            <a class="btn btn-secondaire" href="#/equipes/${encodeURIComponent(liste.id)}">${A.icone('equipes')}Équipes</a>
          </div>
          <form class="carte ajout" id="ajout" novalidate>
            <label class="champ"><span>Ajouter un élément</span><input id="texte" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Ex. Sacha"></label>
            <div class="actions"><button class="btn">${A.icone('ajouter')}Ajouter</button><button type="button" class="btn btn-discret" id="coller">Coller plusieurs lignes</button></div>
            <p class="erreur" id="err" role="alert"></p>
          </form>
          <label class="case carte case-carte"><input type="checkbox" id="niveaux"${liste.niveaux ? ' checked' : ''}><span><b>Niveaux pour les équipes</b><span class="doux">Désactivé : tout le monde a le même niveau. Activé : 1 à 3 étoiles par personne, pour équilibrer les équipes.</span></span></label>
          <ul class="carte liste liste-elements">${liste.elements.map(e => `<li>
            <span class="pousse">${A.esc(e.texte)}</span>
            ${liste.niveaux ? `<button type="button" class="niveau" id="niv-${A.esc(e.id)}" data-niveau="${A.esc(e.id)}" aria-label="Niveau de ${A.esc(e.texte)} : ${e.niveau} sur 3. Toucher pour changer">${'★'.repeat(e.niveau)}<span class="niveau-vide">${'★'.repeat(3 - e.niveau)}</span></button>` : ''}
            <button type="button" class="btn-rond btn-plat" data-modifier="${A.esc(e.id)}" aria-label="Modifier ${A.esc(e.texte)}">${A.icone('crayon')}</button>
            <button type="button" class="btn-rond btn-plat" data-supprimer="${A.esc(e.id)}" aria-label="Supprimer ${A.esc(e.texte)}">${A.icone('corbeille')}</button></li>`).join('')}</ul>
          <div class="actions">
            <button type="button" class="btn btn-discret btn-petit" id="trier">${A.icone('trier')}Trier de A à Z</button>
            <button type="button" class="btn btn-discret btn-petit" id="dupliquer">${A.icone('copier')}Dupliquer</button>
            <button type="button" class="btn btn-discret btn-petit texte-danger" id="supprimer">${A.icone('corbeille')}Supprimer la liste</button>
          </div>`;
        brancher();
        if (focusAvant && racine.querySelector('#' + focusAvant)) racine.querySelector('#' + focusAvant).focus({ preventScroll: true });
      }

      function brancher() {
        const err = racine.querySelector('#err');
        racine.querySelector('#ajout').onsubmit = e => {
          e.preventDefault();
          const champ = racine.querySelector('#texte'), t = champ.value.trim();
          if (!t) { err.textContent = 'Écrivez un élément.'; champ.focus(); return; }
          if (liste.elements.length >= D.MAX_ELEMENTS) { err.textContent = `${D.MAX_ELEMENTS} éléments au plus.`; return; }
          const el = D.element(t);
          liste.elements.push(el);
          if (Array.isArray(liste.restants)) liste.restants.push(el.id); // un nouveau venu n'est pas encore passé
          sauver(liste).then(() => { const c = racine.querySelector('#texte'); if (c) c.focus(); });
        };
        racine.querySelector('#coller').onclick = () => A.feuille('Coller plusieurs lignes', `<label class="champ"><span>Un élément par ligne</span><textarea id="lignes" rows="8" data-focus></textarea></label>
          <p class="erreur" id="err2" role="alert"></p><div class="actions"><button type="button" class="btn" id="ok">Ajouter</button></div>`, f => {
          f.querySelector('#ok').onclick = () => {
            const l = D.lignes(f.querySelector('#lignes').value);
            if (!l.length) { f.querySelector('#err2').textContent = 'Rien à ajouter.'; return; }
            const place = D.MAX_ELEMENTS - liste.elements.length;
            const nouveaux = l.slice(0, place).map(t => D.element(t));
            liste.elements.push(...nouveaux);
            if (Array.isArray(liste.restants)) liste.restants.push(...nouveaux.map(e => e.id));
            A.fermerFeuille();
            sauver(liste, `${nouveaux.length} élément${nouveaux.length > 1 ? 's' : ''} ajouté${nouveaux.length > 1 ? 's' : ''}${l.length > place ? ` (limite de ${D.MAX_ELEMENTS} atteinte)` : ''}.`);
          };
        });
        racine.querySelector('#niveaux').onchange = e => { liste.niveaux = e.target.checked; sauver(liste); };
        racine.querySelectorAll('[data-niveau]').forEach(b => {
          b.onclick = () => { const el = liste.elements.find(x => x.id === b.dataset.niveau); el.niveau = el.niveau % 3 + 1; sauver(liste); };
        });
        racine.querySelectorAll('[data-modifier]').forEach(b => {
          b.onclick = () => {
            const el = liste.elements.find(x => x.id === b.dataset.modifier);
            A.feuille('Modifier', `<label class="champ"><span>Élément</span><input id="txt" maxlength="60" value="${A.esc(el.texte)}" data-focus></label>
              <div class="actions"><button type="button" class="btn" id="ok">Enregistrer</button></div>`, f => {
              const ok = () => { const t = f.querySelector('#txt').value.trim(); if (!t) return; el.texte = t; A.fermerFeuille(); sauver(liste); };
              f.querySelector('#ok').onclick = ok;
              f.querySelector('#txt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
            });
          };
        });
        racine.querySelectorAll('[data-supprimer]').forEach(b => {
          b.onclick = () => {
            if (liste.elements.length <= 1) { A.toast('Une liste garde au moins un élément. Supprimez plutôt la liste.'); return; }
            const i = liste.elements.findIndex(x => x.id === b.dataset.supprimer);
            const [retire] = liste.elements.splice(i, 1);
            const avant = Array.isArray(liste.restants) ? liste.restants.slice() : null;
            sauver(liste);
            A.toast(`« ${retire.texte} » supprimé.`, { libelle: 'Annuler', faire: () => { liste.elements.splice(i, 0, retire); liste.restants = avant; sauver(liste); } });
          };
        });
        racine.querySelector('#renommer').onclick = () => A.feuille('Renommer la liste', `<label class="champ"><span>Nom</span><input id="nom" maxlength="60" value="${A.esc(liste.nom)}" data-focus></label>
          <div class="actions"><button type="button" class="btn" id="ok">Enregistrer</button></div>`, f => {
          const ok = () => { const n = f.querySelector('#nom').value.trim(); if (!n) return; liste.nom = n; A.fermerFeuille(); sauver(liste, 'Liste renommée.'); };
          f.querySelector('#ok').onclick = ok;
          f.querySelector('#nom').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); ok(); } };
        });
        racine.querySelector('#trier').onclick = () => { liste.elements.sort((a, b) => a.texte.localeCompare(b.texte, 'fr', { sensitivity: 'base', numeric: true })); sauver(liste, 'Liste triée.'); };
        racine.querySelector('#dupliquer').onclick = () => {
          const copie = D.nouvelleListe(liste.nom + ' (copie)', []);
          copie.elements = liste.elements.map(e => D.element(e.texte, e.niveau)); copie.niveaux = liste.niveaux;
          D.enregistrer(copie, true).then(c => { A.toast('Copie créée.'); A.aller('#/liste/' + encodeURIComponent(c.id)); }, e => A.toast(e.message));
        };
        racine.querySelector('#supprimer').onclick = () => A.confirmer('Supprimer la liste ?', `« ${liste.nom} » et ses ${liste.elements.length} éléments seront supprimés de ce téléphone.`, 'Supprimer').then(ok => {
          if (!ok) return;
          D.supprimer(liste.id).then(annuler => { A.aller('#/listes'); A.toast(`Liste « ${liste.nom} » supprimée.`, { libelle: 'Annuler', faire: () => annuler() }); });
        });
      }

      dessiner();
    }
  };
})();
