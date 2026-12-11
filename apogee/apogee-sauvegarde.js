/* apogee-sauvegarde.js — Apogée : sauvegarde complète (JSON, photos comprises), inventaire en CSV (tableur), import,
   rappels dans l'agenda du téléphone (.ics) et pastille sur l'icône de l'app. Tout se fait dans l'appareil. */
(function () {
  'use strict';
  const P = window.apogee = window.apogee || {};
  const G = window.APOGEE_GARDE;
  const S = P.sauvegarde = {};

  /** Propose un fichier : partage natif si possible (téléphone), sinon téléchargement. */
  S.offrir = async function (nom, contenu, type) {
    const blob = contenu instanceof Blob ? contenu : new Blob([contenu], { type });
    try {
      const fichier = new File([blob], nom, { type });
      if (navigator.canShare && navigator.canShare({ files: [fichier] }) && /Android|iPhone|iPad/i.test(navigator.userAgent)) {
        await navigator.share({ files: [fichier], title: nom });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = nom; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  const versData = blob => new Promise((resolve, reject) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.onerror = () => reject(r.error); r.readAsDataURL(blob); });
  /** data:…;base64 → Blob, sans fetch (la CSP n'autorise pas fetch sur data:). */
  function versBlob(data) {
    const [entete, b64] = data.split(',');
    const type = (/data:([^;]+)/.exec(entete) || [])[1] || 'image/jpeg';
    const bin = atob(b64 || ''), octets = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) octets[i] = bin.charCodeAt(i);
    return new Blob([octets], { type });
  }

  /* ---------- Sauvegarde JSON ---------- */
  S.exporterJson = async function () {
    const d = await P.toutLire();
    for (const p of d.photos) p.blob = p.blob ? await versData(p.blob) : null;
    const contenu = JSON.stringify({ app: 'apogee', format: 1, exporte_le: new Date().toISOString(), version: P.CONFIG.VERSION, donnees: d });
    await S.offrir(`apogee-sauvegarde-${P.aujourdhui()}.json`, contenu, 'application/json');
    await P.poserMeta('derniere_sauvegarde', new Date().toISOString());
    await P.poserMeta('changements', 0);
    P.signaler('donnees');
  };
  /** Lit un fichier de sauvegarde ; renvoie un résumé et une fonction pour l'appliquer. */
  S.lireSauvegarde = async function (fichier) {
    let j;
    try { j = JSON.parse(await fichier.text()); } catch (e) { throw new Error('Ce fichier n’est pas une sauvegarde Apogée lisible.'); }
    if (!j || j.app !== 'apogee' || !j.donnees || !Array.isArray(j.donnees.vins)) throw new Error('Ce fichier n’est pas une sauvegarde Apogée.');
    const d = j.donnees;
    const resume = { vins: d.vins.length, bouteilles: (d.bouteilles || []).filter(b => b.etat === 'en_cave').length, date: j.exporte_le };
    return {
      resume,
      appliquer: async mode => {
        const propre = { vins: d.vins, bouteilles: d.bouteilles || [], rangements: d.rangements || [], degustations: d.degustations || [], meta: [], photos: [] };
        for (const p of d.photos || []) if (p && p.id && typeof p.blob === 'string' && p.blob.startsWith('data:image/')) propre.photos.push({ id: p.id, blob: await versBlob(p.blob) });
        await P.toutEcrire(propre, mode);
      }
    };
  };

  /* ---------- Inventaire CSV (tableur, séparateur « ; » pour Excel en français) ---------- */
  S.exporterCsv = async function () {
    const cel = v => { const s = String(v == null ? '' : v); return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const lignes = [['Domaine', 'Cuvée', 'Appellation', 'Région', 'Couleur', 'Millésime', 'Quantité', 'Prix unitaire', 'Provenance', 'Offert par', 'Entrée en cave', 'Début de garde', 'Apogée', 'Fin de garde', 'État', 'Emplacements', 'Notes']];
    P.vinsEnCave().sort(P.garde.parUrgence).forEach(v => {
      const empl = P.enCave(v.id).map(P.emplacement).filter(Boolean).join(', ');
      lignes.push([v.domaine, v.cuvee, v.appellation, v.region, G.COULEURS[v.couleur], v.millesime || 'Sans année', P.quantite(v.id),
        v.prix == null ? '' : String(v.prix).replace('.', ','), v.provenance === 'cadeau' ? 'Cadeau' : 'Achat', v.offert_par, v.entree_le,
        v.debut_garde, v.apogee, v.fin_garde, P.garde.etat(v).libelle, empl, v.notes]);
    });
    await S.offrir(`apogee-inventaire-${P.aujourdhui()}.csv`, '\uFEFF' + lignes.map(l => l.map(cel).join(';')).join('\r\n'), 'text/csv');
  };

  /* ---------- Rappels dans l'agenda (.ics) ---------- */
  const icsTexte = s => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
  /** Coupe les lignes à 75 octets (règle iCalendar). */
  function plier(ligne) {
    const octets = new TextEncoder().encode(ligne);
    if (octets.length <= 75) return ligne;
    const out = []; let cour = '', taille = 0;
    for (const c of ligne) {
      const t = new TextEncoder().encode(c).length;
      if (taille + t > (out.length ? 74 : 75)) { out.push(cour); cour = ''; taille = 0; }
      cour += c; taille += t;
    }
    out.push(cour);
    return out.join('\r\n ');
  }
  const jour = d => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  /** Les rappels à venir : apogée (au mois de rappel) et « à boire avant » (délai avant la fin de garde). */
  S.rappels = function () {
    const R = P.reglages(), auj = new Date(), liste = [];
    const demain = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate() + 1);
    P.vinsEnCave().forEach(v => {
      const nom = P.nomVin(v);
      const n = P.quantite(v.id);
      const apogee = new Date(v.apogee, (R.rappel_mois || 1) - 1, 1);
      if (apogee > auj) liste.push({ vin: v, date: apogee, titre: `${nom} entre à son apogée`, texte: `${n} bouteille${n > 1 ? 's' : ''} : à boire de ${v.apogee} à ${v.fin_garde}.` });
      let avant = new Date(v.fin_garde, 11 - (R.delai_fin_mois || 6) + 1, 1);
      if (avant <= auj && v.fin_garde >= auj.getFullYear()) avant = demain;
      if (avant > auj) liste.push({ vin: v, date: avant, titre: `À boire avant fin ${v.fin_garde} : ${nom}`, texte: `Il est temps de le boire. ${n} bouteille${n > 1 ? 's' : ''} en cave.` });
    });
    return liste.sort((a, b) => a.date - b.date);
  };
  S.exporterIcs = async function () {
    const rappels = S.rappels();
    if (!rappels.length) throw new Error('Aucun rappel à venir : ajoutez des bouteilles d’abord.');
    const base = location.origin + location.pathname;
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
    const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Apogee//Cave a vin//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Apogée — à boire'];
    rappels.forEach((r, i) => {
      const fin = new Date(r.date.getFullYear(), r.date.getMonth(), r.date.getDate() + 1);
      const lien = `${base}#/vin/${encodeURIComponent(r.vin.id)}/plats`;
      l.push('BEGIN:VEVENT', `UID:${r.vin.id}-${i}-${jour(r.date)}@apogee`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${jour(r.date)}`, `DTEND;VALUE=DATE:${jour(fin)}`,
        `SUMMARY:${icsTexte(r.titre)}`, `DESCRIPTION:${icsTexte(r.texte + '\nMe conseiller des plats : ' + lien)}`, `URL:${lien}`, 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${icsTexte(r.titre)}`, 'TRIGGER:PT10H', 'END:VALARM', 'END:VEVENT');
    });
    l.push('END:VCALENDAR');
    await S.offrir(`apogee-rappels-${P.aujourdhui()}.ics`, l.map(plier).join('\r\n') + '\r\n', 'text/calendar');
    return rappels.length;
  };

  /* ---------- Pastille sur l'icône (bouteilles passées ou à boire vite) ---------- */
  S.majPastille = function () {
    const n = P.vinsEnCave().filter(P.garde.urgent).reduce((s, v) => s + P.quantite(v.id), 0);
    try {
      if (n && navigator.setAppBadge) navigator.setAppBadge(n).catch(() => {});
      else if (!n && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
    } catch (e) { /* non pris en charge */ }
    return n;
  };
  /** Faut-il rappeler de faire une sauvegarde ? */
  S.rappelSauvegarde = function () {
    const K = P.CONFIG;
    const changements = P.meta('changements') || 0;
    if (!P.vins().length || changements === 0) return false;
    const derniere = P.meta('derniere_sauvegarde');
    if (!derniere) return changements >= 5;
    return changements >= K.RAPPEL_SAUVEGARDE_CHANGEMENTS || (Date.now() - new Date(derniere)) / 864e5 > K.RAPPEL_SAUVEGARDE_JOURS;
  };
})();
