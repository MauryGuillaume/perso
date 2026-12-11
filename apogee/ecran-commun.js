/* ecran-commun.js — Apogée : morceaux d'écran partagés (ligne d'un vin, pastille d'état, vignette, frise de garde,
   bouton d'ajout, bandeau de pub, pastilles des onglets, liste de 3 plats). Les écrans sont déclarés dans window.ECRANS_APP. */
(function () {
  'use strict';
  window.ECRANS_APP = window.ECRANS_APP || {};
  const A = window.appli = window.appli || {};
  const P = window.apogee, G = window.APOGEE_GARDE, K = window.APOGEE_CONFIG;
  const ui = window.ui = {};

  const nf = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 });
  ui.nombre = n => nf.format(n);
  ui.euros = n => new Intl.NumberFormat('fr-FR', { style: 'currency', currency: P.reglages().devise || 'EUR', maximumFractionDigits: n >= 100 ? 0 : 2 }).format(n);
  ui.bouteilles = n => `${nf.format(n)} bouteille${n > 1 ? 's' : ''}`;
  ui.date = iso => { if (!iso) return ''; const d = new Date(iso.length === 10 ? iso + 'T12:00:00' : iso); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
  ui.couleur = c => G.COULEURS[c] || '';

  /** Pastille d'état de garde (couleur lue dans style.css : etat-…). */
  ui.pastilleEtat = v => { const e = P.garde.etat(v); return `<span class="pastille ${e.classe}">${A.esc(e.libelle)}</span>`; };
  /** Vignette de l'étiquette, ou une bouteille dessinée dans la teinte de la couleur du vin. */
  ui.vignette = (v, classe) => v.vignette && /^data:image\/(jpeg|png|webp);base64,/.test(v.vignette)
    ? `<img class="vignette${classe ? ' ' + classe : ''}" src="${A.esc(v.vignette)}" alt="">`
    : `<span class="vignette vignette-vide coul-${A.esc(v.couleur)}${classe ? ' ' + classe : ''}" aria-hidden="true">${A.icone('bouteille')}</span>`;
  /** Ligne de liste : vignette, nom, appellation, état ; à droite une valeur (année limite, quantité…). */
  ui.ligneVin = (v, droite, sousDroite) => `<li><a class="ligne-vin" href="#/vin/${encodeURIComponent(v.id)}">
      ${ui.vignette(v)}
      <span class="pousse"><b class="ligne-nom">${A.esc(P.nomVin(v))}</b><span class="doux">${A.esc(v.appellation || ui.couleur(v.couleur))}</span>${ui.pastilleEtat(v)}</span>
      <span class="ligne-droite"><span class="montant">${A.esc(droite)}</span>${sousDroite ? `<span class="doux">${A.esc(sousDroite)}</span>` : ''}</span></a></li>`;

  /** Frise de garde : de début à fin, apogée marquée, « aujourd'hui » placé dessus. */
  ui.frise = function (v) {
    const A0 = new Date().getFullYear() + new Date().getMonth() / 12;
    const de = Math.min(v.debut_garde, (v.millesime || v.debut_garde) , A0) - 0.5, a = Math.max(v.fin_garde + 1, A0) + 0.5;
    const pc = x => Math.max(0, Math.min(100, ((x - de) / (a - de)) * 100)).toFixed(2);
    const e = P.garde.etat(v);
    return `<div class="frise" role="img" aria-label="${A.esc(`À boire de ${v.debut_garde} à ${v.fin_garde}, apogée en ${v.apogee}. Aujourd’hui : ${e.libelle.toLowerCase()}.`)}">
      <div class="frise-piste">
        <span class="frise-garde" data-css="--g:${pc(v.debut_garde)}%;--d:${pc(v.fin_garde + 1)}%"></span>
        <span class="frise-apogee" data-css="--g:${pc(v.apogee)}%;--d:${pc(v.fin_garde + 1)}%"></span>
        <span class="frise-auj" data-css="--x:${pc(A0)}%"><i>Aujourd’hui</i></span>
      </div>
      <div class="frise-legende"><span><b>${v.debut_garde}</b> début</span><span><b>${v.apogee}</b> apogée</span><span><b>${v.fin_garde}</b> fin</span></div>
    </div>`;
  };
  /** Les styles en ligne (style="") sont bloqués par la CSP : les variables --g, --d, --x passent par data-css et le CSSOM. */
  ui.appliquerStyles = function (racine) {
    racine.querySelectorAll('[data-css]').forEach(el => {
      const s = el.dataset.css; el.removeAttribute('data-css');
      s.split(';').forEach(dec => { const [k, val] = dec.split(':'); if (k && val && k.trim().startsWith('--')) el.style.setProperty(k.trim(), val.trim()); });
    });
  };

  /** Bouton flottant d'ajout. */
  ui.fab = () => `<a class="fab" href="#/ajouter">${A.icone('ajouter')}<span>Ajouter</span></a>`;

  /** Bandeau de pub discret (Accueil et Cave seulement). */
  ui.pub = function () {
    if (!K.PUB_ACTIVE || !K.PUBS.length) return '';
    const i = (P.reglages().pub_index || 0) % K.PUBS.length;
    const p = K.PUBS[i];
    return `<aside class="pub" aria-label="Publicité"><span class="pastille">Pub</span><a href="${A.esc(p.lien)}" rel="noopener" target="_blank">${A.esc(p.texte)}</a></aside>`;
  };
  ui.pubSuivante = () => P.regler({ pub_index: (P.reglages().pub_index || 0) + 1 });

  /** Pastille de l'onglet « À boire » et de l'icône de l'app : bouteilles passées ou à boire vite. */
  ui.majPastilles = function () {
    const n = P.sauvegarde.majPastille();
    const b = document.querySelector('[data-pastille="a-boire"]');
    if (b) { b.hidden = !n; b.textContent = n > 99 ? '99+' : String(n); b.setAttribute('aria-label', `${n} à boire vite`); }
  };
  P.ecouter('donnees', ui.majPastilles);

  /** Liste de plats conseillés pour un vin. */
  ui.plats = (v, n, decalage) => {
    const plats = P.garde.plats(v, n || 3, decalage || 0);
    if (!plats.length) return '<p class="doux">Pas d’accord dans la base pour ce style de vin.</p>';
    return `<ul class="liste plats">${plats.map(p => `<li class="plat">${A.icone('plat')}<span class="pousse"><b>${A.esc(p.nom)}</b><span class="doux">${A.esc(p.conseil)}</span></span></li>`).join('')}</ul>`;
  };

  /** Bandeau d'alerte « il est temps de le boire » avec le bouton « Me conseiller des plats ». */
  ui.alerte = function (vins) {
    if (!vins.length) return '';
    const v = vins[0];
    const n = vins.reduce((s, x) => s + P.quantite(x.id), 0);
    const passees = vins.filter(x => P.garde.etat(x).code === 'passee').length;
    return `<section class="alerte-apogee carte" aria-labelledby="alerte-titre">
      <div class="alerte-tete">${A.icone('sablier')}<h2 id="alerte-titre">${n > 1 ? `${ui.bouteilles(n)} à boire vite` : 'Une bouteille à boire vite'}</h2></div>
      <p>Il est temps de boire <b>${A.esc(P.nomVin(v))}</b>${v.fin_garde ? ` : fin de garde estimée en ${v.fin_garde}` : ''}.${passees ? ` ${passees > 1 ? `${passees} vins ont` : 'Un vin a'} dépassé sa fin de garde.` : ''}</p>
      <div class="actions"><a class="btn" href="#/vin/${encodeURIComponent(v.id)}/plats">${A.icone('plat')}Me conseiller des plats</a>
      <a class="btn btn-discret" href="#/a-boire">Tout voir</a></div></section>`;
  };

  /** Rappel de sauvegarde (données seulement sur l'appareil). */
  ui.rappelSauvegarde = () => P.sauvegarde.rappelSauvegarde()
    ? `<p class="carte carte-teinte rappel-sauvegarde">${A.icone('exporter')}<span class="pousse">Vos bouteilles ne sont que sur cet appareil. <a href="#/reglages">Faites une sauvegarde</a>.</span></p>` : '';

  /** Segments (filtre) : boutons avec aria-pressed. */
  ui.segments = (nom, options, actif, etiquette) => `<div class="segments" role="group" aria-label="${A.esc(etiquette)}" data-segments="${A.esc(nom)}">${options.map(([v, l]) =>
    `<button type="button" data-valeur="${A.esc(v)}" aria-pressed="${v === actif}">${A.esc(l)}</button>`).join('')}</div>`;
  ui.brancherSegments = (racine, nom, faire) => racine.querySelectorAll(`[data-segments="${nom}"] button`).forEach(b => {
    b.onclick = () => { racine.querySelectorAll(`[data-segments="${nom}"] button`).forEach(x => x.setAttribute('aria-pressed', String(x === b))); faire(b.dataset.valeur); };
  });

  /** Lien de retour en haut d'un écran secondaire. */
  ui.retour = (lien, texte) => `<a class="lien-retour" href="${A.esc(lien)}">${A.icone('gauche')}${A.esc(texte)}</a>`;

  /** Recherche sans accents ni majuscules. */
  ui.normaliser = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’']/g, ' ').replace(/\s+/g, ' ').trim();
})();
