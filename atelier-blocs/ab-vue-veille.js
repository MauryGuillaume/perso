/* ==========================================================================
   ab-vue-veille.js — « Veille technologique » : trois idées d'app par jour
   #/veille                    idées du jour : une très simple, une intermédiaire, une complète
   #/veille/jour/AAAA-MM-JJ    idées de n'importe quel jour (précédent, suivant, choix de date) ; tirées à la première visite puis gardées
   #/veille/historique         tous les jours passés et leurs idées
   #/veille/idee/<id>          une fiche
   #/veille/toutes             toutes les idées (filtres niveau, déjà proposées, catégorie, recherche)
   #/veille/favoris            idées gardées
   #/veille/ia                 idées générées par l'IA
   Données et logique : ab-veille.js.
   ========================================================================== */
(function () {
  const U = AB.u, esc = U.esc, V = () => AB.veille;
  AB.vues = AB.vues || {};

  const chipNiveau = n => { const x = V().NIVEAUX[n] || V().NIVEAUX.intermediaire; return `<span class="chip ${x.chip}"><span class="mdi ${x.icone}"></span>${esc(x.label)}</span>`; };
  const chipServeur = i => i.serveur ? '<span class="chip chip-warning"><span class="mdi mdi-server-outline"></span>Avec serveur</span>' : '<span class="chip chip-success"><span class="mdi mdi-cellphone-check"></span>Sans serveur</span>';
  const ul = l => (l || []).length ? `<ul class="vt-liste">${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '<p class="muted">—</p>';
  const ulCode = l => (l || []).length ? `<ul class="vt-liste vt-code">${l.map(x => { const i = x.indexOf(' : '); return `<li><code>${esc(i > 0 ? x.slice(0, i) : x)}</code>${i > 0 ? ' ' + esc(x.slice(i + 3)) : ''}</li>`; }).join('')}</ul>` : '<p class="muted">—</p>';
  const dateLongue = jour => new Date(jour + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const dateCourte = jour => new Date(jour + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  const proposee = (etat, id) => etat.vues[id] === V().AVANT_137 ? 'Déjà proposée (avant la v1.37)' : `Proposée le ${dateCourte(etat.vues[id])}`;
  const decaler = (jour, n) => { const d = new Date(jour + 'T12:00:00'); d.setDate(d.getDate() + n); return V().jour(d); };

  function section(icone, titre, contenu, large) {
    return `<div class="panel ${large ? 'vt-large' : ''}"><div class="panel-head"><span class="panel-label"><span class="mdi ${icone}"></span>${esc(titre)}</span></div><div class="panel-body">${contenu}</div></div>`;
  }

  const chipVerdict = e => { if (!e) return ''; const v = V().VERDICTS[e.verdict]; return `<span class="chip ${v.chip}" title="${esc(v.phrase)}"><span class="mdi ${v.icone}"></span>${esc(v.label)}${e.concurrents.length ? ` · ${e.concurrents.length} concurrent${e.concurrents.length > 1 ? 's' : ''}` : ''}</span>`; };

  /** Encadré mis en avant : ce qui existe déjà et notre différence (v1.39). */
  function blocExistant(i, etat) {
    const e = V().existant(etat, i);
    const bouton = `<button class="btn btn-outline btn-sm" data-act="verifier" title="Recherche les apps semblables (recherche web avec le serveur local) et met à jour la différenciation"><span class="mdi mdi-web-check"></span>${e ? 'Vérifier à nouveau' : 'Vérifier l’existant'}</button>`;
    if (!e) return `<div class="panel vt-existant"><div class="panel-head"><span class="panel-label"><span class="mdi mdi-magnify-scan"></span>Ça existe déjà ? Concurrents et différenciation</span>${bouton}</div>
      <div class="panel-body"><p class="muted" style="margin:0">Pas encore vérifié pour cette idée. « Vérifier l’existant » cherche les apps semblables et propose comment s’en différencier.</p></div></div>`;
    const v = V().VERDICTS[e.verdict];
    const conc = e.concurrents.length ? `<div class="table-wrap"><table class="tv-table vt-conc"><thead><tr><th>Concurrent</th><th>Ce qu’il fait bien</th><th>Ce qui lui manque</th><th>Prix</th></tr></thead><tbody>
      ${e.concurrents.map(c => `<tr><td><b>${c.url ? `<a href="${esc(c.url)}" target="_blank" rel="noopener noreferrer">${esc(c.nom)}</a>` : esc(c.nom)}</b></td><td>${esc(c.quoi)}</td><td>${esc(c.limite)}</td><td style="white-space:nowrap">${esc(c.prix)}</td></tr>`).join('')}</tbody></table></div>`
      : '<p class="muted">Aucune app équivalente trouvée.</p>';
    return `<div class="panel vt-existant vt-${esc(e.verdict)}"><div class="panel-head"><span class="panel-label"><span class="mdi mdi-magnify-scan"></span>Ça existe déjà ? Concurrents et différenciation</span>
        <span class="row">${chipVerdict(e)}${bouton}</span></div>
      <div class="panel-body stack">
        <p style="margin:0"><b>${esc(v.label)}.</b> ${esc(e.resume || v.phrase)}</p>
        <div class="vt-ex-cols"><div>${conc}</div>
          <div class="vt-diff"><h4><span class="mdi mdi-star-four-points-outline"></span>Notre différence</h4><p>${esc(e.angle || '—')}</p>
            ${e.ajouts.length ? `<div class="small" style="font-weight:600;margin-bottom:4px">Ce que nous ajoutons :</div><ul>${e.ajouts.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div></div>
        <p class="small muted" style="margin:0">Vérifié le ${esc(e.verifie)} ${esc(V().methodeTexte(e))}.${e.sources.length ? ` Sources : ${e.sources.map(x => `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer">${esc(x.titre)}</a>`).join(', ')}` : ''}</p>
      </div></div>`;
  }

  /** Vérifie l'existant : par le serveur local si l'IA est prête, sinon prompt à copier et réponse à coller. */
  async function dialogueVerifier(i, etat, apres) {
    const ia = await AB.ia.etat();
    if (ia.ia) {
      U.toast('info', 'Vérification en cours', 'L’IA cherche les apps semblables (20 à 60 s)…', 6000);
      try { await V().verifier(etat, i); U.toast('success', 'Existant vérifié', i.titre); apres(); }
      catch (e) { U.toast('warning', 'Vérification impossible', e.message, 8000); }
      return;
    }
    const d = U.dialog({
      title: 'Vérifier l’existant', size: 'md',
      body: `<div class="stack"><div class="bar warn"><span class="mdi mdi-information-outline"></span><div>Le serveur local ${ia.joignable ? 'n’a pas de clé IA' : 'n’est pas lancé'} : copie le prompt dans Claude (avec la recherche web activée si possible), puis colle sa réponse ci-dessous.</div></div>
        <button class="btn btn-outline" id="vvCopier"><span class="mdi mdi-content-copy"></span>Copier le prompt</button>
        <textarea class="tv-textarea code" id="vvReponse" placeholder="Réponse de Claude (JSON)"></textarea><div id="vvEtat"></div></div>`,
      actions: [{ label: 'Annuler', cls: 'btn-outline' }, { label: 'Enregistrer', cls: 'btn-primary', icon: 'mdi-check', onClick: async ({ body }) => {
        try { await V().enregistrerExistant(etat, i, V().lireVerification(body.querySelector('#vvReponse').value, 'ia')); apres(); }
        catch (e) { body.querySelector('#vvEtat').innerHTML = `<div class="bar crit"><span class="mdi mdi-alert-circle-outline"></span><div>${esc(e.message)}</div></div>`; return false; }
      } }]
    });
    d.body.querySelector('#vvCopier').onclick = async () => {
      const t = V().promptVerifier(i);
      try { await navigator.clipboard.writeText(t); U.toast('success', 'Prompt copié', 'Colle-le dans Claude.'); } catch (e) { U.download('prompt-existant.md', t, 'text/markdown;charset=utf-8'); }
    };
  }

  /** Fiche complète d'une idée. */
  function fiche(i, etat) {
    const m = i.monetisation || {}, cts = V().couts(i);
    const fav = etat.favoris.includes(i.id), faite = etat.faites.includes(i.id), ecartee = etat.ecartees.includes(i.id);
    const kits = (i.kits || []).map(id => { const k = AB.kits.derniers().find(x => x.id === id); return `<a class="chip chip-accent" href="#/kits/${esc(id)}/${esc(k ? k.version : '')}">${esc(k ? k.nom : id)}</a>`; }).join(' ');
    return `<div class="vt-tete panel"><div class="panel-body">
        <div class="vt-titre"><span class="vt-icone"><span class="mdi ${esc(i.icone || 'mdi-lightbulb-on-outline')}"></span></span>
          <div style="min-width:0"><h2>${esc(i.titre)}</h2><p class="vt-accroche">${esc(i.accroche || '')}</p>
            <div class="row">${chipNiveau(i.niveau)}<span class="chip">${esc(i.categorie || '')}</span><span class="chip chip-info"><span class="mdi mdi-timer-outline"></span>${esc(i.duree || '')}</span>${chipServeur(i)}
              ${i.source === 'ia' ? '<span class="chip chip-primary"><span class="mdi mdi-robot-outline"></span>Générée par l’IA</span>' : ''}${faite ? '<span class="chip chip-success"><span class="mdi mdi-check"></span>Réalisée</span>' : ''}${ecartee ? '<span class="chip"><span class="mdi mdi-thumb-down-outline"></span>Écartée</span>' : ''}${etat.vues[i.id] ? `<span class="chip"><span class="mdi mdi-calendar-check-outline"></span>${esc(proposee(etat, i.id))}</span>` : ''}</div>
            <p class="small muted" style="margin:8px 0 0">${esc((V().NIVEAUX[i.niveau] || {}).resume || '')}</p></div></div>
        <div class="row" style="margin-top:14px">
          <button class="btn btn-primary" data-act="creer"><span class="mdi mdi-rocket-launch-outline"></span>Créer cette app</button>
          <button class="btn btn-outline" data-act="fav"><span class="mdi ${fav ? 'mdi-star' : 'mdi-star-outline'}"></span>${fav ? 'Dans mes favoris' : 'Garder'}</button>
          <button class="btn btn-outline" data-act="faite"><span class="mdi mdi-check-circle-outline"></span>${faite ? 'Pas encore réalisée' : 'Marquer réalisée'}</button>
          <button class="btn btn-outline" data-act="ecarter" title="Une idée écartée n’est plus jamais proposée"><span class="mdi ${ecartee ? 'mdi-undo' : 'mdi-thumb-down-outline'}"></span>${ecartee ? 'Proposer de nouveau' : 'Pas pour moi'}</button>
          <button class="btn btn-outline" data-act="copier"><span class="mdi mdi-content-copy"></span>Copier la fiche</button>
          <button class="btn btn-outline" data-act="md"><span class="mdi mdi-download"></span>.md</button>
          ${i.source === 'ia' ? '<button class="btn btn-danger-text" data-act="suppr"><span class="mdi mdi-delete-outline"></span>Supprimer</button>' : ''}
        </div></div></div>
      ${blocExistant(i, etat)}
      <div class="vt-grille">
        ${section('mdi-account-group-outline', 'Pour qui', `<p>${esc(i.cible || '')}</p>`)}
        ${section('mdi-alert-decagram-outline', 'Le problème', `<p>${esc(i.probleme || '')}</p>`)}
        ${section('mdi-lightbulb-on-outline', 'La solution', `<p>${esc(i.solution || '')}</p>`)}
        ${section('mdi-trending-up', 'Pourquoi maintenant', `<p>${esc(i.pourquoi || '')}</p>`)}
        ${section('mdi-format-list-checks', 'Fonctionnalités', ul(i.fonctionnalites))}
        ${section('mdi-cellphone-screenshot', 'Écrans', ul(i.ecrans))}
        ${section('mdi-database-outline', i.serveur ? 'Données (tables)' : 'Données (sur l’appareil)', ulCode(i.donnees), true)}
        ${section('mdi-api', 'API et sources de données', ulCode(i.api), true)}
        ${section('mdi-shield-account-outline', 'Rôles', `<p>${esc(i.roles || '')}</p>`)}
        ${section('mdi-layers-outline', 'Stack technique', ul(i.stack))}
        ${section('mdi-package-variant-closed', 'Kits de l’Atelier', `<div class="row">${kits || '<span class="muted">—</span>'}</div>`)}
        ${section('mdi-connection', 'Services externes', ul(i.services))}
        ${section('mdi-rocket-launch-outline', 'Mise en production, étape par étape', `<ol class="vt-liste">${V().etapesProduction(i).map(e => `<li>${esc(e)}</li>`).join('')}</ol>`, true)}
        ${section('mdi-cash-multiple', 'Monétisation', `<dl class="vt-dl"><dt>Modèle</dt><dd>${esc(m.modele || '—')}</dd><dt>Prix</dt><dd>${esc(m.prix || '—')}</dd><dt>Objectif</dt><dd>${esc(m.objectif || '—')}</dd><dt>Coûts au départ</dt><dd>${esc(cts.totalDepart)}${cts.unique ? ` + ${esc(cts.unique)}` : ''} <span class="muted">(détail ci-dessous)</span></dd></dl>`)}
        ${section('mdi-calculator-variant-outline', 'Coûts détaillés : démarrer gratuitement, améliorer quand l’app rapporte', `
          <div class="table-wrap"><table class="tv-table"><thead><tr><th>Poste</th><th>Offre de départ</th><th>Prix</th></tr></thead>
            <tbody>${cts.depart.map(x => `<tr><td><b>${esc(x.poste)}</b></td><td>${esc(x.offre)}</td><td style="white-space:nowrap">${esc(x.prix)}</td></tr>`).join('')}
            <tr><td><b>Total au départ</b></td><td></td><td style="white-space:nowrap"><b>${esc(cts.totalDepart)}</b>${cts.unique ? `<br><span class="small muted">+ ${esc(cts.unique)}</span>` : ''}</td></tr></tbody></table></div>
          ${cts.evolution.length ? `<p style="margin:14px 0 6px"><b>Quand l’app rapporte, améliorer dans cet ordre :</b></p>
          <div class="table-wrap"><table class="tv-table"><thead><tr><th>Quand</th><th>Amélioration</th><th>Prix</th></tr></thead>
            <tbody>${cts.evolution.map(x => `<tr><td>${esc(x.quand)}</td><td>${esc(x.action)}</td><td style="white-space:nowrap">${esc(x.prix)}</td></tr>`).join('')}</tbody></table></div>` : ''}
          ${cts.totalEnsuite ? `<p class="small muted" style="margin-top:8px">Avec toutes les offres payantes : ${esc(cts.totalEnsuite)}.</p>` : ''}
          <p class="small muted" style="margin-top:4px">Prix indicatifs, à vérifier sur le site de chaque service.</p>`, true)}
        ${section('mdi-alert-outline', 'Risques et parades', ul(i.risques))}
        ${section('mdi-flag-checkered', 'Version minimale (à sortir d’abord)', `<p>${esc(i.mvp || '')}</p>`)}
        ${section('mdi-arrow-expand-right', 'Évolutions', ul(i.evolutions))}
      </div>`;
  }

  function carte(i, etat) {
    return `<a class="app-card" href="#/veille/idee/${esc(i.id)}">
      <div class="app-card-head"><span class="app-card-icon"><span class="mdi ${esc(i.icone || 'mdi-lightbulb-on-outline')}"></span></span>
        <div style="min-width:0"><div class="app-card-name">${esc(i.titre)}${etat.favoris.includes(i.id) ? ' <span class="mdi mdi-star" style="color:var(--color-warning)"></span>' : ''}</div><div class="small muted">${esc(i.categorie || '')} · ${esc(i.duree || '')}</div></div></div>
      <p>${esc(i.accroche || '')}</p>
      <div class="row">${chipNiveau(i.niveau)}${chipServeur(i)}${chipVerdict(V().existant(etat, i))}${i.source === 'ia' ? '<span class="chip chip-primary">IA</span>' : ''}${etat.faites.includes(i.id) ? '<span class="chip chip-success">Réalisée</span>' : ''}${etat.ecartees.includes(i.id) ? '<span class="chip">Écartée</span>' : etat.vues[i.id] ? `<span class="chip">${esc(proposee(etat, i.id))}</span>` : '<span class="chip chip-accent">Neuve</span>'}</div></a>`;
  }

  /** Génère une idée : par le serveur local si l'IA est prête, sinon prompt à copier et réponse à coller. */
  async function dialogueGenerer(etat, apres, niveauDefaut) {
    const ia = await AB.ia.etat();
    const d = U.dialog({
      title: 'Nouvelle idée par l’IA', size: 'md',
      body: `<div class="stack">
        <div class="input-group"><label class="input-label">Niveau</label><select class="tv-select" id="vgNiveau">
          <option value="">Au choix de l’IA</option>${V().NIVEAUX_ORDRE.map(n => `<option value="${n}" ${n === niveauDefaut ? 'selected' : ''}>${esc(V().NIVEAUX[n].label)} : ${esc(V().NIVEAUX[n].resume)}</option>`).join('')}</select></div>
        <div class="input-group"><label class="input-label">Orientation (facultatif ; sans orientation, un domaine peu exploré est tiré au hasard)</label><input class="tv-input" id="vgConsigne" placeholder="ex. sans serveur, pour les voyageurs, avec la caméra, jeu simple…"></div>
        ${ia.ia ? '<div class="bar ok"><span class="mdi mdi-check-circle-outline"></span><div>Le serveur local est prêt : l’idée est demandée directement à l’IA.</div></div>'
          : `<div class="bar warn"><span class="mdi mdi-information-outline"></span><div>Le serveur local ${ia.joignable ? 'n’a pas de clé IA' : 'n’est pas lancé'} : copie le prompt dans Claude, puis colle sa réponse ci-dessous.</div></div>
          <button class="btn btn-outline" id="vgCopier"><span class="mdi mdi-content-copy"></span>Copier le prompt</button>
          <textarea class="tv-textarea code" id="vgReponse" placeholder="Réponse de Claude (JSON)"></textarea>`}
        <div id="vgEtat"></div></div>`,
      actions: [{ label: 'Annuler', cls: 'btn-outline' }, {
        label: ia.ia ? 'Générer' : 'Ajouter l’idée', cls: 'btn-primary', icon: 'mdi-creation-outline',
        onClick: async ({ body }) => {
          const consigne = body.querySelector('#vgConsigne').value.trim(), niveau = body.querySelector('#vgNiveau').value;
          const etatEl = body.querySelector('#vgEtat');
          try {
            let idee;
            if (ia.ia) {
              etatEl.innerHTML = '<span class="mdi mdi-loading mdi-spin"></span> L’IA réfléchit (20 à 60 s)…';
              idee = await V().generer(etat, consigne, { niveau });
            } else {
              idee = V().normaliser(AB.ia.lireReponse(body.querySelector('#vgReponse').value), null, niveau);
              const proche = V().procheDe(etat, idee);
              if (proche) throw new Error(`Cette idée ressemble trop à « ${proche} ». Copie de nouveau le prompt (un autre domaine sera tiré) et redemande à Claude.`);
            }
            etat.ia.push(idee);
            etat.vues[idee.id] = V().jour();
            await V().garder(etat);
            U.toast('success', 'Idée ajoutée', idee.titre);
            apres(idee);
          } catch (e) {
            etatEl.innerHTML = `<div class="bar crit"><span class="mdi mdi-alert-circle-outline"></span><div>${esc(e.message)}</div></div>`;
            return false;
          }
        }
      }]
    });
    const copier = d.body.querySelector('#vgCopier');
    if (copier) copier.onclick = async () => {
      const t = V().systeme(etat, d.body.querySelector('#vgConsigne').value.trim(), { niveau: d.body.querySelector('#vgNiveau').value, apps: await V().nomsApps() });
      try { await navigator.clipboard.writeText(t); U.toast('success', 'Prompt copié', 'Colle-le dans Claude.'); } catch (e) { U.download('prompt-veille.md', t, 'text/markdown;charset=utf-8'); }
    };
  }

  /** Une colonne des idées du jour (un niveau). */
  function colonne(n, idee, etat, opts) {
    const x = V().NIVEAUX[n];
    const tete = `<div class="panel-head"><span class="panel-label">${chipNiveau(n)}</span></div>`;
    const resume = `<p class="small muted" style="margin:0">${esc(x.resume)}</p>`;
    if (!idee) return `<div class="panel vt-niveau">${tete}<div class="panel-body stack">${resume}
      ${opts.enCours ? '<div class="empty"><span class="mdi mdi-loading mdi-spin"></span>L’IA écrit une idée neuve et vérifie ce qui existe déjà (20 à 60 s)…</div>'
        : `<div class="empty"><span class="mdi mdi-lightbulb-off-outline"></span>Toutes les idées de ce niveau du catalogue ont déjà été proposées. Plutôt que de te les remontrer, l’Atelier en fait écrire une neuve par l’IA.</div>`}
      ${opts.aujourdhui && !opts.enCours ? `<button class="btn btn-primary btn-sm" data-gen="${n}"><span class="mdi mdi-creation-outline"></span>Nouvelle idée par l’IA</button>
        <button class="btn btn-ghost btn-sm" data-recycler="${n}" title="Reprendre l’idée proposée il y a le plus longtemps"><span class="mdi mdi-history"></span>Revoir une ancienne idée</button>` : ''}</div></div>`;
    const ex = V().existant(etat, idee);
    return `<div class="panel vt-niveau">${tete}<div class="panel-body stack">${resume}
      <a class="vt-mini" href="#/veille/idee/${esc(idee.id)}"><span class="app-card-icon"><span class="mdi ${esc(idee.icone || 'mdi-lightbulb-on-outline')}"></span></span><b>${esc(idee.titre)}</b></a>
      <p style="margin:0">${esc(idee.accroche || '')}</p>
      ${ex && ex.angle ? `<p class="vt-diff-mini"><b><span class="mdi mdi-star-four-points-outline"></span> Différence :</b> ${esc(ex.angle)}</p>` : ''}
      <div class="row">${chipVerdict(ex)}<span class="chip">${esc(idee.categorie || '')}</span><span class="chip chip-info"><span class="mdi mdi-timer-outline"></span>${esc(idee.duree || '')}</span>${chipServeur(idee)}${idee.source === 'ia' ? '<span class="chip chip-primary"><span class="mdi mdi-robot-outline"></span>IA</span>' : ''}${etat.favoris.includes(idee.id) ? '<span class="chip chip-warning"><span class="mdi mdi-star"></span>Favori</span>' : ''}</div>
      ${opts.epuise ? `<div class="bar warn small"><span class="mdi mdi-information-outline"></span><div>C’était la dernière idée neuve de ce niveau dans le catalogue. Ensuite, l’IA en écrit des neuves (avec le serveur local et sa clé IA) ; sinon « Nouvelle idée par l’IA » donne le prompt à copier dans Claude.</div></div>` : ''}
      <div class="row vt-actions"><a class="btn btn-primary btn-sm" href="#/veille/idee/${esc(idee.id)}"><span class="mdi mdi-file-document-outline"></span>Voir la fiche</a>
        ${opts.aujourdhui ? `<button class="btn btn-outline btn-sm" data-autre="${n}" title="Une autre idée de ce niveau, jamais proposée"><span class="mdi mdi-refresh"></span>Autre idée</button>
        <button class="btn btn-ghost btn-sm" data-ecarter="${esc(idee.id)}" data-niveau="${n}" title="Ne plus jamais proposer cette idée"><span class="mdi mdi-thumb-down-outline"></span>Pas pour moi</button>` : ''}</div>
    </div></div>`;
  }

  /** Écrit avec l'IA les idées du jour des niveaux demandés (génération automatique, ou niveau sans idée neuve). */
  const EN_COURS = new Set();   // « jour|niveau » en cours d'écriture (évite deux demandes pour la même place)
  const ECHECS = new Set();     // places dont l'écriture a échoué : pas de nouvel essai automatique avant de relancer l'Atelier
  function genererDuJour(niveaux, jour, apres, auto) {
    niveaux = niveaux.filter(n => !EN_COURS.has(jour + '|' + n) && (auto || !ECHECS.has(jour + '|' + n)));
    if (!niveaux.length) return;
    niveaux.forEach(n => EN_COURS.add(jour + '|' + n));
    const fin = () => niveaux.forEach(n => EN_COURS.delete(jour + '|' + n));
    AB.ia.etat().then(async e => {
      if (!e.ia) return fin();
      let etat = await V().etat();
      if (auto) { if (etat.derniereAuto === jour) return fin(); etat.derniereAuto = jour; await V().garder(etat); }
      let faites = 0;
      for (const n of niveaux) {
        try {
          etat = await V().etat();
          const idee = await V().generer(etat, '', { niveau: n });
          etat = await V().etat();
          etat.ia.push(idee);
          await V().placer(etat, jour, n, idee);
          faites++;
        } catch (err) { niveaux.forEach(x => ECHECS.add(jour + '|' + x)); U.toast('warning', 'Génération par l’IA impossible', err.message, 6000); break; }
      }
      fin();
      if (faites) U.toast('success', 'Idées du jour', `${faites} idée${faites > 1 ? 's' : ''} neuve${faites > 1 ? 's' : ''} écrite${faites > 1 ? 's' : ''} par l’IA, concurrents vérifiés`);
      apres();
    });
  }

  AB.vues.veille = async function (root, params) {
    const mode = params[0] || 'jour', arg = params[1];
    const etat = await V().etat();
    const aujourdhui = V().jour();
    const jour = mode === 'jour' && /^\d{4}-\d{2}-\d{2}$/.test(arg || '') ? arg : aujourdhui;
    const recharger = () => AB.vues.veille(root, params);
    const surLaVeille = () => location.hash.replace(/^#\/?/, '') === 'veille';

    const duJour = mode === 'jour' ? await V().ideesDuJour(etat, jour) : null;
    const surCeJour = () => { const h = location.hash.replace(/^#\/?/, ''); return jour === aujourdhui ? h === 'veille' : h === 'veille/jour/' + jour; };
    const iaPrete = duJour ? (await AB.ia.etat()).ia : false;
    // L'IA prend le relais : chaque jour si la case est cochée ; et toujours (aujourd'hui et jours à venir) pour une place sans idée neuve
    if (duJour && iaPrete) {
      if (etat.auto && jour === aujourdhui && etat.derniereAuto !== aujourdhui) {
        const niveaux = V().NIVEAUX_ORDRE.filter(n => !(duJour[n] && duJour[n].source === 'ia'));
        if (niveaux.length) genererDuJour(niveaux, aujourdhui, () => { if (surLaVeille()) recharger(); }, true);
      }
      const vides = jour >= aujourdhui ? V().NIVEAUX_ORDRE.filter(n => !duJour[n]) : [];
      if (vides.length) genererDuJour(vides, jour, () => { if (surCeJour()) recharger(); });
    }

    const toutes = V().toutes(etat);
    const historique = V().historique(etat).filter(j => j < aujourdhui);
    const onglet = mode === 'idee' ? '' : mode;
    const tabs = [['jour', 'Idées du jour', 'mdi-calendar-star', '#/veille'], ['historique', `Historique (${historique.length})`, 'mdi-history', '#/veille/historique'],
      ['toutes', `Toutes les idées (${toutes.length})`, 'mdi-view-grid-outline', '#/veille/toutes'],
      ['favoris', `Favoris (${etat.favoris.length})`, 'mdi-star-outline', '#/veille/favoris'], ['ia', `Générées par l’IA (${etat.ia.length})`, 'mdi-robot-outline', '#/veille/ia']];

    let corps = '', courante = null;
    if (mode === 'jour') {
      {
        const nav = `<div class="row vt-jours">
            <a class="btn btn-outline btn-sm" href="#/veille/jour/${decaler(jour, -1)}"><span class="mdi mdi-chevron-left"></span>Jour précédent</a>
            <span class="row"><b class="vt-date">${esc(dateLongue(jour))}</b>${jour === aujourdhui ? ' <span class="chip chip-accent">aujourd’hui</span>' : ` <a class="btn btn-ghost btn-sm" href="#/veille">Revenir à aujourd’hui</a>`}
              <input type="date" class="tv-input" id="vtDate" value="${esc(jour)}" style="max-width:160px" title="Aller à un jour"></span>
            <a class="btn btn-outline btn-sm" href="#/veille/jour/${decaler(jour, 1)}">Jour suivant<span class="mdi mdi-chevron-right"></span></a></div>`;
        const nouvelles = V().NIVEAUX_ORDRE.map(n => V().neuves(etat, n));
        const modifiable = jour >= aujourdhui;
        corps = `${nav}
          <div class="grid grid-3 vt-trois">${V().NIVEAUX_ORDRE.map(n => colonne(n, duJour[n], etat, { aujourdhui: modifiable, epuise: jour === aujourdhui && duJour[n] && duJour.epuise.includes(n) && !etat.auto && !iaPrete, enCours: EN_COURS.has(jour + '|' + n) })).join('')}</div>
          ${jour === aujourdhui ? `<p class="small muted">Idées jamais proposées restantes : ${V().NIVEAUX_ORDRE.map((n, k) => `${esc(V().NIVEAUX[n].label)} ${nouvelles[k]}`).join(' · ')}. Une idée proposée ne revient plus ; « Pas pour moi » l’écarte pour de bon.</p>` : ''}`;
      }
    } else if (mode === 'idee') {
      courante = V().trouver(etat, arg);
      corps = courante ? fiche(courante, etat) : `<div class="empty"><span class="mdi mdi-lightbulb-off-outline"></span>Idée introuvable. <a href="#/veille">Idées du jour</a></div>`;
    } else if (mode === 'historique') {
      const jours = historique;
      corps = `<div class="row"><p class="small muted" style="margin:0;flex:1">${Object.keys(etat.vues).length} idée(s) déjà proposée(s), ${etat.ecartees.length} écartée(s). Les idées proposées ne reviennent que lorsqu’il n’en reste plus de neuves.</p>
          <button class="btn btn-outline btn-sm" id="vtOublier"><span class="mdi mdi-restore"></span>Tout reproposer</button></div>
        ${jours.length ? jours.map(j => { const d = etat.jours[j] || {}; return `<div class="panel"><div class="panel-body row"><a href="#/veille/jour/${j}" class="vt-date" style="min-width:230px"><b>${esc(dateLongue(j))}</b></a>
          ${V().NIVEAUX_ORDRE.map(n => { const i = d[n] && V().trouver(etat, d[n]); return i ? `<a class="chip ${V().NIVEAUX[n].chip}" href="#/veille/idee/${esc(i.id)}" title="${esc(V().NIVEAUX[n].label)}">${esc(i.titre)}</a>` : ''; }).join('')}</div></div>`; }).join('')
          : '<div class="empty"><span class="mdi mdi-history"></span>Pas encore d’historique : les idées de chaque jour s’ajoutent ici.</div>'}`;
    } else {
      const source = mode === 'favoris' ? toutes.filter(i => etat.favoris.includes(i.id)) : mode === 'ia' ? toutes.filter(i => i.source === 'ia').reverse() : toutes;
      const categories = [...new Set(toutes.map(i => i.categorie).filter(Boolean))].sort();
      corps = `<div class="row vt-filtres">
          <input class="tv-input" id="vtQ" placeholder="Rechercher (titre, cible, techno…)" style="max-width:320px">
          <select class="tv-select" id="vtNiveau" style="max-width:180px"><option value="">Tous niveaux</option>${V().NIVEAUX_ORDRE.map(k => `<option value="${k}">${esc(V().NIVEAUX[k].label)}</option>`).join('')}</select>
          <select class="tv-select" id="vtVue" style="max-width:200px"><option value="">Toutes sauf écartées</option><option value="neuves">Jamais proposées</option><option value="vues">Déjà proposées</option><option value="ecartees">Écartées</option></select>
          <select class="tv-select" id="vtCat" style="max-width:200px"><option value="">Toutes catégories</option>${categories.map(c => `<option>${esc(c)}</option>`).join('')}</select>
          <select class="tv-select" id="vtServeur" style="max-width:180px"><option value="">Avec ou sans serveur</option><option value="non">Sans serveur</option><option value="oui">Avec serveur</option></select>
          <label class="row small"><input type="checkbox" id="vtFaites"> Masquer les réalisées</label></div>
        <div class="card-list" id="vtCartes"></div>`;
      root._source = source;
    }

    root.innerHTML = `<div class="page">
      <div class="page-head"><div><div class="section-tag">Veille technologique</div><h2 class="section-title">Trois idées d’app par jour</h2>
        <p class="section-desc">Chaque jour, trois apps grand public : une <b>très simple</b> (sans back-end), une <b>intermédiaire</b> et une <b>complète</b> (comptes, partage, paiement), avec tout leur fonctionnement. Pour chacune : les apps qui existent déjà et comment s’en différencier. Une idée déjà proposée ne revient plus. « Créer cette app » remplit le prompt pour Claude.</p></div>
        <div class="row"><label class="row small" title="À la première ouverture de chaque jour, si le serveur local a une clé IA : les trois idées du jour sont écrites par l’IA"><input type="checkbox" id="vtAuto" ${etat.auto ? 'checked' : ''}> Idées du jour par l’IA</label>
          <button class="btn btn-outline" id="vtHasard"><span class="mdi mdi-dice-5-outline"></span>Au hasard</button>
          <button class="btn btn-primary" id="vtGenerer"><span class="mdi mdi-creation-outline"></span>Nouvelle idée par l’IA</button></div></div>
      <div class="tabs">${tabs.map(t => `<a class="tab ${t[0] === onglet ? 'active' : ''}" href="${t[3]}"><span class="mdi ${t[2]}"></span>${esc(t[1])}</a>`).join('')}</div>
      <div class="stack">${corps}</div></div>`;
    AB.app.setCrumbs(['Veille technologique'].concat(courante ? [courante.titre] : []));
    const $ = s => root.querySelector(s);

    $('#vtAuto').onchange = async e => {
      etat.auto = e.target.checked; await V().garder(etat);
      const ia = await AB.ia.etat();
      U.toast(etat.auto && !ia.ia ? 'warning' : 'success', etat.auto ? 'Idées du jour par l’IA activées' : 'Idées du jour tirées du catalogue',
        etat.auto && !ia.ia ? 'Le serveur local n’a pas de clé IA : le catalogue reste utilisé en attendant.' : etat.auto ? 'À partir de demain, les trois idées du jour sont écrites par l’IA.' : '');
    };
    $('#vtHasard').onclick = () => {
      const l = toutes.filter(i => (!courante || i.id !== courante.id) && !etat.ecartees.includes(i.id) && !etat.faites.includes(i.id));
      const neuves = l.filter(i => !etat.vues[i.id]);
      const choix = (neuves.length ? neuves : l);
      if (choix.length) AB.app.go('veille/idee/' + choix[Math.floor(Math.random() * choix.length)].id);
    };
    $('#vtGenerer').onclick = () => dialogueGenerer(etat, idee => AB.app.go('veille/idee/' + idee.id));

    if (mode === 'jour' && duJour) {
      const date = root.querySelector('#vtDate');
      if (date) date.onchange = () => { if (/^\d{4}-\d{2}-\d{2}$/.test(date.value)) AB.app.go(date.value === aujourdhui ? 'veille' : 'veille/jour/' + date.value); };
      // Plus d'idée neuve dans le catalogue : la place se vide et l'IA en écrit une (au rechargement), sinon le bouton reste
      const vider = n => { etat.jours[jour] = Object.assign({}, etat.jours[jour], { [n]: null }); return V().garder(etat); };
      root.querySelectorAll('[data-autre]').forEach(b => b.onclick = async () => {
        const idee = await V().autre(etat, jour, b.dataset.autre);
        if (!idee) {
          await vider(b.dataset.autre);
          if (!iaPrete) U.toast('warning', 'Plus d’idée neuve de ce niveau dans le catalogue', 'Utilise « Nouvelle idée par l’IA ».');
        }
        recharger();
      });
      root.querySelectorAll('[data-recycler]').forEach(b => b.onclick = async () => {
        const t = V().tirer(etat, b.dataset.recycler, jour, Object.values(etat.jours[jour] || {}), true);
        if (t.idee) await V().placer(etat, jour, b.dataset.recycler, t.idee);
        recharger();
      });
      root.querySelectorAll('[data-ecarter]').forEach(b => b.onclick = async () => {
        await V().basculerEcartee(etat, b.dataset.ecarter);
        if (!await V().autre(etat, jour, b.dataset.niveau)) await vider(b.dataset.niveau);
        U.toast('success', 'Idée écartée', 'Elle ne sera plus proposée (onglet Toutes les idées › Écartées pour revenir en arrière).');
        recharger();
      });
      root.querySelectorAll('[data-gen]').forEach(b => b.onclick = () => dialogueGenerer(etat, async idee => { await V().placer(etat, jour, b.dataset.gen, idee); recharger(); }, b.dataset.gen));
    } else if (mode === 'historique') {
      $('#vtOublier').onclick = async () => {
        if (!await U.confirm('Tout reproposer', 'Toutes les idées déjà proposées redeviennent neuves (les idées écartées et réalisées restent à l’écart). Continuer ?', { okLabel: 'Tout reproposer' })) return;
        await V().oublierVues(etat); U.toast('success', 'Idées remises à neuf'); recharger();
      };
    } else if (courante) {
      root.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => {
        const act = b.dataset.act;
        if (act === 'creer') return V().creerApp(courante, etat);
        if (act === 'verifier') return dialogueVerifier(courante, etat, recharger);
        if (act === 'md') return U.download(`idee-${U.slug(courante.titre)}.md`, V().versMarkdown(courante, etat), 'text/markdown;charset=utf-8');
        if (act === 'copier') {
          try { await navigator.clipboard.writeText(V().versMarkdown(courante, etat)); U.toast('success', 'Fiche copiée', 'En Markdown.'); }
          catch (e) { U.download(`idee-${U.slug(courante.titre)}.md`, V().versMarkdown(courante, etat), 'text/markdown;charset=utf-8'); }
          return;
        }
        if (act === 'suppr') {
          if (!await U.confirm('Supprimer l’idée', `Supprimer « ${courante.titre} » ?`, { okLabel: 'Supprimer', danger: true })) return;
          etat.ia = etat.ia.filter(i => i.id !== courante.id);
          etat.favoris = etat.favoris.filter(id => id !== courante.id);
          await V().garder(etat);
          return AB.app.go('veille/ia');
        }
        if (act === 'ecarter') {
          const ecartee = await V().basculerEcartee(etat, courante.id);
          U.toast('success', ecartee ? 'Idée écartée' : 'Idée de nouveau proposable', ecartee ? 'Elle ne sera plus proposée.' : '');
          return recharger();
        }
        const cle = act === 'fav' ? 'favoris' : 'faites';
        etat[cle] = etat[cle].includes(courante.id) ? etat[cle].filter(id => id !== courante.id) : etat[cle].concat(courante.id);
        await V().garder(etat);
        recharger();
      });
    } else if ($('#vtCartes')) {
      const source = root._source;
      const filtrer = () => {
        const q = $('#vtQ').value.trim().toLowerCase(), n = $('#vtNiveau').value, sv = $('#vtServeur').value, c = $('#vtCat').value, vu = $('#vtVue').value, sansFaites = $('#vtFaites').checked;
        const etatVue = i => etat.ecartees.includes(i.id) ? 'ecartees' : etat.vues[i.id] ? 'vues' : 'neuves';
        const l = source.filter(i => (!n || i.niveau === n) && (!sv || !!i.serveur === (sv === 'oui')) && (!c || i.categorie === c) && (!sansFaites || !etat.faites.includes(i.id))
          && (vu ? etatVue(i) === vu : etatVue(i) !== 'ecartees' || mode === 'favoris')
          && (!q || JSON.stringify(i).toLowerCase().includes(q)));
        $('#vtCartes').innerHTML = l.map(i => carte(i, etat)).join('') || `<div class="empty"><span class="mdi mdi-lightbulb-outline"></span>${mode === 'favoris' ? 'Aucun favori : « Garder » sur une fiche l’ajoute ici.' : mode === 'ia' ? 'Aucune idée générée. Bouton « Nouvelle idée par l’IA ».' : 'Aucune idée ne correspond.'}</div>`;
      };
      ['#vtQ', '#vtNiveau', '#vtVue', '#vtServeur', '#vtCat', '#vtFaites'].forEach(s => { $(s).oninput = filtrer; $(s).onchange = filtrer; });
      filtrer();
    }
    return {};
  };
})();
