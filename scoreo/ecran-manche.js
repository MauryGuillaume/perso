/* ecran-manche.js — Scoreo : saisie (ou correction) d'une manche, formulaire propre à chaque façon de compter, aperçu avant d'enregistrer. */
(function () {
  'use strict';
  const S = window.scoreo, A = window.appli, ui = S.ui;

  window.ECRANS_APP.manche = {
    titre: 'Manche', parent: 'partie',
    async rendre(racine, params, actif) {
      const p = await S.partie(params[0]);
      if (!actif()) return;
      if (!p) { racine.innerHTML = `<h1>Manche</h1>${ui.vide('Cette partie n’existe plus.', '<div class="actions actions-centre"><a class="btn" href="#/accueil">Retour</a></div>')}`; return; }
      const m = p.modele;
      const retour = '#/partie/' + p.id;
      // Paramètre : index de la manche à corriger, ou « joueur~case » pour une case de la grille de dés
      let index = null; let preset = {};
      if (params[1] != null && params[1] !== '') {
        if (params[1].includes('~')) { const [joueur, cas] = params[1].split('~'); preset = { joueur, case: cas }; }
        else if (/^\d+$/.test(params[1]) && +params[1] < p.manches.length) index = +params[1];
      }
      const correction = index != null;
      const calcAvant = S.calculer(Object.assign({}, p, { manches: correction ? p.manches.slice(0, index) : p.manches }));
      const parts = calcAvant.participants;
      const vivants = parts.filter(x => !calcAvant.elimines.includes(x.id));
      const s = correction ? JSON.parse(JSON.stringify(p.manches[index].saisie || {})) : Object.assign({}, preset);
      const numero = correction ? index + 1 : p.manches.length + 1;
      const choixParts = liste => liste.map(x => ({ valeur: x.id, libelle: x.nom, couleur: x.couleur }));

      if (m.saisie === 'des' && !correction && !s.joueur) s.joueur = S.joueurSuivantDes(calcAvant);

      racine.innerHTML = `<h1>${m.saisie === 'des' ? (correction ? 'Corriger une case' : 'Remplir une case') : (correction ? 'Corriger la manche ' + numero : 'Manche ' + numero)}</h1>
        <p class="sous-titre">${A.esc(m.nom)}${p.statut === 'terminee' ? ' · partie terminée' : ''}</p>
        <form id="form-manche" novalidate>
          <div id="champs"></div>
          <div class="carte carte-teinte apercu" aria-live="polite"><h2>Aperçu</h2><div id="apercu"></div></div>
          <p class="erreur" id="erreur" role="alert"></p>
          <button class="btn btn-large" data-enregistrer>${A.icone('ok')}${correction ? 'Enregistrer la correction' : 'Enregistrer la manche'}</button>
          <div class="actions actions-centre">
            <a class="btn btn-discret" href="${retour}">Annuler</a>
            ${correction ? `<button type="button" class="btn btn-discret texte-danger" data-supprimer>${A.icone('corbeille')}Supprimer cette manche</button>` : ''}
          </div>
        </form>`;
      const champs = racine.querySelector('#champs');
      const err = racine.querySelector('#erreur');

      /* ---------- Formulaire selon la façon de compter ---------- */
      function dessinerChamps() {
        let h = '';
        const pointsDe = (liste, libelle, opts = {}) => `<div class="carte">${libelle ? `<h2>${libelle}</h2>` : ''}${liste.map(x => ui.champPoints(Object.assign({
          nom: 'pts-' + x.id, libelle: x.nom, etiquette: ui.nomPart(x), valeur: s.points && s.points[x.id] != null ? s.points[x.id] : '',
          rapides: m.rapides, negatifs: m.negatifs, min: m.negatifs ? null : 0, max: m.maxManche, pas: 1
        }, opts))).join('')}</div>`;
        switch (m.saisie) {
          case 'points':
            h = pointsDe(vivants, m.descendre ? 'Points de la volée' : 'Points de la manche');
            if (calcAvant.elimines.length) h += `<p class="doux">Éliminés : ${A.esc(parts.filter(x => calcAvant.elimines.includes(x.id)).map(x => x.nom).join(', '))}.</p>`;
            break;
          case 'retourner':
            h = pointsDe(parts, 'Points de chacun') + `<div class="carte"><h2>Qui a tout retourné en premier ?</h2><p class="doux">Son score est doublé s’il n’est pas strictement le plus bas.</p>
              ${ui.choix('finisseur', choixParts(parts), s.finisseur, 'Qui a fini la manche').replace('data-choix=', 'data-facultatif data-choix=')}</div>`;
            break;
          case 'gagnant-ramasse':
          case 'perdants-marquent': {
            const autres = parts.filter(x => x.id !== s.gagnant);
            h = `<div class="carte"><h2>Qui a gagné la manche ?</h2>${ui.choix('gagnant', choixParts(parts), s.gagnant, 'Gagnant de la manche')}</div>`;
            if (s.gagnant) h += pointsDe(autres, 'Points restés en main', { negatifs: false, min: 0 });
            break;
          }
          case 'un-seul':
            h = `<div class="carte"><h2>Qui marque ?</h2>${ui.choix('qui', choixParts(parts), s.qui, 'Qui marque')}
              ${ui.champPoints({ nom: 'points', libelle: 'Points', valeur: s.points != null ? s.points : '', rapides: m.rapides, remplace: m.maxManche != null, negatifs: m.negatifs, min: m.negatifs ? null : 0, max: m.maxManche })}</div>`;
            break;
          case 'classement': {
            const ordre = (s.ordre || []).filter(id => parts.some(x => x.id === id));
            s.ordre = ordre;
            const reste = parts.filter(x => !ordre.includes(x.id));
            const pts = i => (m.placePoints && m.placePoints.length ? m.placePoints[Math.min(i, m.placePoints.length - 1)] : parts.length - 1 - i);
            h = `<div class="carte"><h2>Ordre d’arrivée</h2><p class="doux">Touche les joueurs dans l’ordre où ils ont fini.</p>
              <ol class="ordre-arrivee">${ordre.map((id, i) => { const x = parts.find(y => y.id === id); return `<li>${ui.avatar(x, 'petit')}<span class="pousse">${A.esc(x.nom)}</span><span class="pastille">${ui.signe(pts(i))}</span></li>`; }).join('')}</ol>
              ${reste.length ? `<div class="choix" role="group" aria-label="Arrivé ensuite">${reste.map(x => `<button type="button" data-arrivee="${A.esc(x.id)}">${ui.puce(x.couleur)}<span>${A.esc(x.nom)}</span></button>`).join('')}</div>` : ''}
              ${ordre.length ? `<button type="button" class="btn btn-discret btn-petit" data-recommencer>${A.icone('annuler')}Recommencer l’ordre</button>` : ''}</div>`;
            break;
          }
          case 'tarot': {
            const n = parts.length;
            h = `<div class="carte"><h2>Le preneur</h2>${ui.choix('preneur', choixParts(parts), s.preneur, 'Preneur')}
                ${n === 5 ? `<h3>Partenaire appelé</h3>${ui.choix('appele', [{ valeur: s.preneur || '', libelle: 'Seul (roi appelé dans son jeu)' }].concat(choixParts(parts.filter(x => x.id !== s.preneur))), s.appele === s.preneur && s.preneur ? s.preneur : s.appele, 'Partenaire appelé')}` : ''}
                <h3>Contrat</h3>${ui.choix('contrat', S.TAROT.contrats.map(c => ({ valeur: c.id, libelle: c.nom + ' ×' + c.mult })), s.contrat || 'prise', 'Contrat')}</div>
              <div class="carte"><h2>Les plis de l’attaque</h2>
                <h3>Bouts</h3>${ui.choix('bouts', [0, 1, 2, 3].map(b => ({ valeur: b, libelle: b + ' (' + S.TAROT.requis[b] + ' à faire)' })), s.bouts != null ? s.bouts : 1, 'Nombre de bouts')}
                ${ui.champPoints({ nom: 'points', libelle: 'Points faits par l’attaque (0 à 91)', valeur: s.points != null ? s.points : '', min: 0, max: 91, pas: 0.5, rapides: [] })}
                <p class="doux" id="aide-defense"></p></div>
              <div class="carte"><h2>Primes</h2>
                <h3>Petit au bout</h3>${ui.choix('petit', [{ valeur: '', libelle: 'Non' }, { valeur: 'attaque', libelle: 'Par l’attaque' }, { valeur: 'defense', libelle: 'Par la défense' }], s.petit || '', 'Petit au bout')}
                <h3>Poignée</h3>${ui.choix('poignee', [{ valeur: '', libelle: 'Aucune' }, { valeur: 'simple', libelle: 'Simple 20' }, { valeur: 'double', libelle: 'Double 30' }, { valeur: 'triple', libelle: 'Triple 40' }], s.poignee || '', 'Poignée')}
                <h3>Chelem</h3>${ui.choix('chelem', [{ valeur: '', libelle: 'Non' }, { valeur: 'annonce-reussi', libelle: 'Annoncé, réussi' }, { valeur: 'reussi', libelle: 'Réussi sans annonce' }, { valeur: 'annonce-rate', libelle: 'Annoncé, raté' }, { valeur: 'defense', libelle: 'Par la défense' }], s.chelem || '', 'Chelem')}</div>`;
            break;
          }
          case 'belote':
          case 'coinche': {
            const coinche = m.saisie === 'coinche';
            const contrats = []; for (let c = 80; c <= 160; c += 10) contrats.push({ valeur: c, libelle: String(c) });
            contrats.push({ valeur: 250, libelle: 'Capot (250)' });
            h = `<div class="carte"><h2>Qui a pris ?</h2>${ui.choix('preneur', choixParts(parts), s.preneur, 'Équipe preneuse')}
                ${coinche ? `<h3>Contrat</h3>${ui.choix('contrat', contrats, s.contrat || 80, 'Contrat')}
                  <h3>Coinche</h3>${ui.choix('coinche', [{ valeur: 1, libelle: 'Non' }, { valeur: 2, libelle: 'Coinché ×2' }, { valeur: 4, libelle: 'Surcoinché ×4' }], s.coinche || 1, 'Coinche')}` : ''}</div>
              <div class="carte"><h2>Points de cartes</h2>
                ${ui.champPoints({ nom: 'points', libelle: 'Points faits par les preneurs (0 à 162, dix de der compris)', valeur: s.points != null ? s.points : '', min: 0, max: 162, rapides: [], pas: 1 })}
                <p class="doux" id="aide-defense"></p>
                <h3>Capot (tous les plis)</h3>${ui.choix('capot', [{ valeur: '', libelle: 'Non' }].concat(choixParts(parts)), s.capot || '', 'Capot')}</div>
              <div class="carte"><h2>Belote et annonces</h2>
                <h3>Belote-rebelote (20)</h3>${ui.choix('belote', [{ valeur: '', libelle: 'Personne' }].concat(choixParts(parts)), s.belote || '', 'Belote-rebelote')}
                ${parts.map(x => ui.champPoints({ nom: 'ann-' + x.id, libelle: 'Annonces de ' + x.nom, etiquette: 'Annonces ' + ui.nomPart(x), valeur: s.annonces && s.annonces[x.id] ? s.annonces[x.id] : '', min: 0, max: 1000, rapides: [20, 50, 100, 150, 200], pas: 10 })).join('')}</div>`;
            break;
          }
          case 'des': {
            const x = parts.find(y => y.id === s.joueur) || parts[0];
            s.joueur = x.id;
            const grille = (calcAvant.grilles[x.id]) || {};
            const libres = S.DES.cases.filter(c => grille[c.id] === undefined || (correction && c.id === s.case));
            if (!libres.some(c => c.id === s.case)) s.case = correction ? s.case : (libres[0] && libres[0].id);
            const cas = S.DES.cases.find(c => c.id === s.case);
            const valeurs = cas ? S.valeursCase(cas.id) : [];
            h = `<div class="carte"><h2>Joueur</h2>${correction ? `<p>${ui.nomPart(x)}</p>` : ui.choix('joueur', choixParts(parts), x.id, 'Joueur')}</div>
              <div class="carte"><h2>Case</h2>${correction ? `<p><b>${A.esc(cas ? cas.nom : '')}</b></p>` : libres.length ? ui.choix('case', libres.map(c => ({ valeur: c.id, libelle: c.nom })), s.case, 'Case à remplir') : '<p class="doux">La grille de ce joueur est pleine.</p>'}
              ${cas ? `<h3>Valeur</h3>${cas.somme ? ui.champPoints({ nom: 'valeur', libelle: 'Somme des 5 dés (5 à 30, 0 pour barrer)', valeur: s.valeur != null ? s.valeur : '', min: 0, max: 30, rapides: [0], pas: 1 })
                : ui.choix('valeur', valeurs.map(v => ({ valeur: v, libelle: v === 0 ? 'Barrer (0)' : cas.haut ? (v / cas.haut) + ' dé' + (v / cas.haut > 1 ? 's' : '') + ' = ' + v : String(v) })), s.valeur, 'Valeur')}` : ''}</div>`;
            break;
          }
        }
        champs.innerHTML = h;
        ui.brancherPoints(champs, () => { lire(); apercu(); });
        ui.brancherChoix(champs, (nom, v) => {
          lire();
          if (['gagnant', 'preneur', 'joueur', 'case'].includes(nom) || (nom === 'contrat' && m.saisie === 'coinche')) { if (nom === 'joueur') { s.case = null; s.valeur = undefined; } if (nom === 'case') s.valeur = undefined; dessinerChamps(); const b = champs.querySelector(`[data-choix="${nom}"] [aria-pressed="true"]`); if (b) b.focus(); }
          apercu();
        });
        champs.querySelectorAll('[data-arrivee]').forEach(b => { b.onclick = () => { s.ordre.push(b.dataset.arrivee); dessinerChamps(); apercu(); const x = champs.querySelector('[data-arrivee]') || champs.querySelector('[data-recommencer]'); if (x) x.focus(); }; });
        const rec = champs.querySelector('[data-recommencer]'); if (rec) rec.onclick = () => { s.ordre = []; dessinerChamps(); apercu(); };
        lire(); apercu();
      }

      /** Lit le formulaire dans s (la saisie) ; renvoie la liste des erreurs. */
      function lire() {
        const erreurs = [];
        const val = nom => { const i = champs.querySelector(`[name="${CSS.escape(nom)}"]`); return i ? { i, n: ui.lireNombre(i) } : null; };
        const ch = nom => ui.valeurChoix(champs, nom);
        const lirePoints = (liste, obligatoire) => {
          s.points = {};
          liste.forEach(x => {
            const r = val('pts-' + x.id); if (!r) return;
            if (Number.isNaN(r.n)) { erreurs.push({ i: r.i, t: 'Points de ' + x.nom + ' : un nombre, sans lettre.' }); return; }
            if (r.n == null) { if (obligatoire) s.points[x.id] = 0; return; }
            if (r.n < 0 && !m.negatifs) { erreurs.push({ i: r.i, t: 'Pas de points négatifs dans ce jeu.' }); return; }
            if (m.maxManche != null && r.n > m.maxManche) { erreurs.push({ i: r.i, t: x.nom + ' : ' + m.maxManche + ' au plus.' }); return; }
            s.points[x.id] = r.n;
          });
        };
        switch (m.saisie) {
          case 'points': lirePoints(vivants, true); break;
          case 'retourner': lirePoints(parts, true); s.finisseur = ch('finisseur') || ''; break;
          case 'gagnant-ramasse': case 'perdants-marquent':
            s.gagnant = ch('gagnant') || s.gagnant || '';
            if (!s.gagnant) erreurs.push({ t: 'Choisis qui a gagné la manche.' });
            else lirePoints(parts.filter(x => x.id !== s.gagnant), true);
            break;
          case 'un-seul': {
            s.qui = ch('qui'); const r = val('points');
            if (!s.qui) erreurs.push({ t: 'Choisis qui marque.' });
            if (r && (r.n == null || Number.isNaN(r.n))) erreurs.push({ i: r.i, t: 'Donne les points marqués.' });
            else if (r) { s.points = r.n; if (m.maxManche != null && r.n > m.maxManche) erreurs.push({ i: r.i, t: m.maxManche + ' points au plus.' }); }
            break;
          }
          case 'classement':
            if ((s.ordre || []).length < parts.length) erreurs.push({ t: 'Donne l’ordre de tous les joueurs (' + (s.ordre || []).length + ' sur ' + parts.length + ').' });
            break;
          case 'tarot': {
            s.preneur = ch('preneur'); s.contrat = ch('contrat') || 'prise'; s.bouts = +(ch('bouts') || 0);
            s.petit = ch('petit'); s.poignee = ch('poignee'); s.chelem = ch('chelem');
            if (parts.length === 5) { const a = ch('appele'); s.appele = a || null; if (!a && s.preneur) erreurs.push({ t: 'Choisis le partenaire appelé (ou « Seul »).' }); }
            const r = val('points');
            if (!s.preneur) erreurs.push({ t: 'Choisis le preneur.' });
            if (r.n == null || Number.isNaN(r.n) || r.n < 0 || r.n > 91) erreurs.push({ i: r.i, t: 'Points de l’attaque : entre 0 et 91.' });
            else s.points = r.n;
            const aide = champs.querySelector('#aide-defense');
            if (aide) aide.textContent = Number.isFinite(r.n) && r.n >= 0 && r.n <= 91 ? 'La défense a fait ' + String(91 - r.n).replace('.', ',') + ' points. Il en fallait ' + S.TAROT.requis[s.bouts] + ' à l’attaque.' : '';
            break;
          }
          case 'belote': case 'coinche': {
            s.preneur = ch('preneur'); s.belote = ch('belote'); s.capot = ch('capot');
            if (m.saisie === 'coinche') { s.contrat = +(ch('contrat') || 80); s.coinche = +(ch('coinche') || 1); }
            const r = val('points');
            if (!s.preneur) erreurs.push({ t: 'Choisis l’équipe qui a pris.' });
            if (s.capot && s.preneur && s.capot === s.preneur) { s.points = 162; r.i.value = '162'; }
            else if (s.capot && s.preneur) { s.points = 0; r.i.value = '0'; }
            else if (r.n == null || Number.isNaN(r.n) || r.n < 0 || r.n > 162 || !Number.isInteger(r.n)) erreurs.push({ i: r.i, t: 'Points de cartes : un nombre entier entre 0 et 162.' });
            else s.points = r.n;
            s.annonces = {};
            parts.forEach(x => { const a = val('ann-' + x.id); if (a && Number.isNaN(a.n)) erreurs.push({ i: a.i, t: 'Annonces : un nombre.' }); else if (a && a.n) s.annonces[x.id] = Math.max(0, a.n); });
            const aide = champs.querySelector('#aide-defense');
            if (aide) aide.textContent = Number.isInteger(s.points) && s.preneur ? 'La défense a fait ' + (162 - s.points) + ' points' + (p.reglages.arrondi ? ' (arrondi : ' + (160 - Math.min(160, Math.round(s.points / 10) * 10)) + ').' : '.') : '';
            break;
          }
          case 'des': {
            if (!correction) { s.joueur = ch('joueur') || s.joueur; s.case = ch('case') || s.case; }
            const cas = S.DES.cases.find(c => c.id === s.case);
            if (!cas) { erreurs.push({ t: 'Cette grille est pleine.' }); break; }
            if (cas.somme) { const r = val('valeur'); if (r.n == null || Number.isNaN(r.n) || !S.valeursCase(cas.id).includes(r.n)) erreurs.push({ i: r.i, t: 'Somme des dés : 0 (barré) ou de 5 à 30.' }); else s.valeur = r.n; }
            else { const v = ch('valeur'); if (v === '') erreurs.push({ t: 'Choisis la valeur de la case.' }); else s.valeur = +v; }
            break;
          }
        }
        return erreurs;
      }

      /** Calcule la manche telle que saisie et montre ce que chacun marque. */
      function apercu() {
        const zone = racine.querySelector('#apercu');
        const erreurs = lire();
        if (erreurs.length) { zone.innerHTML = `<p class="doux">${A.esc(erreurs[0].t)}</p>`; return; }
        const manches = p.manches.slice();
        const nouvelle = { saisie: JSON.parse(JSON.stringify(s)) };
        if (correction) manches[index] = nouvelle; else manches.push(nouvelle);
        const calc = S.calculer(Object.assign({}, p, { manches }));
        const d = calc.detail[correction ? index : manches.length - 1];
        let entete = '';
        if (m.saisie === 'tarot' && s.preneur) {
          const t = S.tarotDonne(s, parts.length);
          entete = `<p><b>${t.reussi ? 'Contrat réussi' : 'Contrat chuté'}</b> de ${String(t.ecart)} point${t.ecart > 1 ? 's' : ''} · la donne vaut ${ui.nombre(Math.abs(t.manche))}.</p>`;
        } else if (d.note) entete = `<p><b>${A.esc(d.note)}</b></p>`;
        zone.innerHTML = entete + `<ul class="liste apercu-liste">${parts.map(x => `<li>${ui.nomPart(x)}<span class="montant${d.points[x.id] < 0 ? ' negatif' : ''}">${ui.signe(d.points[x.id])}</span><span class="doux apercu-total">→ ${ui.nombre(calc.totaux[x.id])}</span>${d.notes[x.id] ? `<span class="pastille pastille-alerte apercu-note">${A.esc(d.notes[x.id])}</span>` : ''}</li>`).join('')}</ul>
          ${calc.fini && !calcAvant.fini && !correction ? `<p class="succes"><b>${A.icone('trophee')} Cette manche termine la partie.</b></p>` : ''}`;
      }

      racine.querySelector('#form-manche').onsubmit = async e => {
        e.preventDefault();
        const erreurs = lire();
        err.textContent = '';
        champs.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
        if (erreurs.length) {
          err.textContent = erreurs[0].t;
          erreurs.forEach(x => x.i && x.i.setAttribute('aria-invalid', 'true'));
          if (erreurs[0].i) erreurs[0].i.focus(); else err.scrollIntoView({ block: 'center' });
          return;
        }
        const bouton = racine.querySelector('[data-enregistrer]');
        bouton.disabled = true;
        try {
          const q = await S.partie(p.id);
          const saisie = JSON.parse(JSON.stringify(s));
          if (correction) q.manches[index] = Object.assign({}, q.manches[index], { saisie, corrigee: new Date().toISOString() });
          else q.manches.push({ saisie, date: new Date().toISOString() });
          const etaitEnCours = q.statut === 'en-cours';
          await S.enregistrerPartie(q);
          if (etaitEnCours && q.statut === 'terminee') {
            const c = S.calculer(q);
            const noms = c.gagnants.map(id => c.participants.find(x => x.id === id).nom).join(' et ');
            A.toast('Partie terminée : bravo ' + noms + ' !');
            sessionStorage.removeItem('scoreo-table');
          } else A.toast(correction ? 'Manche ' + numero + ' corrigée.' : 'Manche ' + numero + ' enregistrée.');
          location.hash = retour;
        } catch (ex) { bouton.disabled = false; err.textContent = ex.message; }
      };
      const sup = racine.querySelector('[data-supprimer]');
      if (sup) sup.onclick = async () => {
        if (!await A.confirmer('Supprimer la manche ' + numero + ' ?', 'Les totaux seront recalculés.', 'Supprimer', true)) return;
        const q = await S.partie(p.id);
        const [retiree] = q.manches.splice(index, 1);
        await S.enregistrerPartie(q);
        location.hash = retour;
        A.toast('Manche ' + numero + ' supprimée.', { libelle: 'Annuler', faire: async () => { const r = await S.partie(p.id); r.manches.splice(index, 0, retiree); await S.enregistrerPartie(r); } });
      };
      dessinerChamps();
      const premier = champs.querySelector('input, [aria-pressed]');
      if (premier && !correction) premier.focus({ preventScroll: true });
    }
  };

})();
