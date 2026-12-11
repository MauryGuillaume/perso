/* qodo-analyse.js — reconnaît le type d'un contenu de QR code, découpe les formats connus (wifi, vCard, événement…)
   et repère les signes de liens douteux. Règles simples et explicables, sans service externe :
   la détection est IMPARFAITE, l'adresse complète est donc toujours affichée. */
(function () {
  'use strict';

  /* ---------- Listes (à tenir à jour) ---------- */
  const RACCOURCISSEURS = new Set(['bit.ly', 'bitly.com', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'v.gd', 'cutt.ly', 'rebrand.ly', 'shorturl.at',
    'tiny.cc', 'buff.ly', 'bl.ink', 'rb.gy', 't.ly', 'tiny.one', 'qrco.de', 'qr.codes', 'linktr.ee', 'lnkd.in', 'shorte.st', 'adf.ly', 'bc.vc', 's.id',
    'cli.re', 'urlz.fr', 'x.co', 'trib.al', 'soo.gd', 'surl.li', 'u.to', 'clck.ru', 'qr.net', 'q-r.to', 'l.ead.me', 'me-qr.com', 'qrfy.io', 'scnv.io', 'flowcode.com']);
  const EXTENSIONS_DOUTEUSES = new Set(['zip', 'mov', 'tk', 'ml', 'ga', 'cf', 'gq', 'xyz', 'top', 'click', 'icu', 'buzz', 'rest', 'cam', 'country', 'kim',
    'loan', 'work', 'support', 'fit', 'monster', 'cyou', 'sbs', 'cfd', 'lol', 'quest', 'bond']);
  const SCHEMAS_DANGEREUX = ['javascript', 'data', 'vbscript', 'file', 'intent', 'blob', 'about', 'chrome', 'ms-msdt', 'search-ms', 'ms-settings'];
  const FICHIERS_APPLI = /\.(apk|aab|xapk|exe|msi|scr|bat|cmd|ps1|vbs|jar|dmg|pkg|iso|mobileconfig)$/i;
  const SUFFIXES_DOUBLES = new Set(['co.uk', 'org.uk', 'gov.uk', 'ac.uk', 'com.au', 'net.au', 'co.nz', 'co.jp', 'com.br', 'com.mx', 'co.za', 'com.tr', 'com.cn',
    'gouv.fr', 'asso.fr', 'nom.fr', 'com.fr', 'co.in', 'com.es', 'com.ar', 'co.kr', 'com.sg']);
  /** Marques souvent imitées → domaines officiels connus. Un nom de site qui contient la marque sans être l'un d'eux est signalé. */
  const MARQUES = {
    paypal: ['paypal.com', 'paypal.fr', 'paypal.me'],
    amazon: ['amazon.fr', 'amazon.com', 'amazon.de', 'amazon.co.uk', 'amazon.es', 'amazon.it', 'amazon.be', 'amazon.ca', 'amzn.to', 'amazonaws.com', 'amazon.jobs'],
    apple: ['apple.com', 'icloud.com', 'apple.co'],
    icloud: ['icloud.com'],
    google: ['google.com', 'google.fr', 'googleapis.com', 'googleusercontent.com', 'g.co', 'goo.gl'],
    microsoft: ['microsoft.com', 'live.com', 'office.com', 'microsoftonline.com'],
    netflix: ['netflix.com'],
    facebook: ['facebook.com', 'fb.com', 'fb.me'],
    instagram: ['instagram.com'],
    whatsapp: ['whatsapp.com', 'wa.me'],
    ameli: ['ameli.fr'],
    impots: ['impots.gouv.fr'],
    antai: ['antai.gouv.fr'],
    laposte: ['laposte.fr', 'laposte.net', 'labanquepostale.fr'],
    labanquepostale: ['labanquepostale.fr'],
    colissimo: ['colissimo.fr', 'laposte.fr'],
    chronopost: ['chronopost.fr'],
    mondialrelay: ['mondialrelay.fr', 'mondialrelay.com'],
    creditagricole: ['credit-agricole.fr', 'credit-agricole.com', 'ca-paris.fr'],
    'credit-agricole': ['credit-agricole.fr', 'credit-agricole.com'],
    bnpparibas: ['bnpparibas', 'bnpparibas.com', 'bnpparibas.net', 'mabanque.bnpparibas'],
    societegenerale: ['societegenerale.fr', 'societegenerale.com'],
    boursorama: ['boursorama.com', 'boursobank.com'],
    leboncoin: ['leboncoin.fr'],
    vinted: ['vinted.fr', 'vinted.com'],
    doctolib: ['doctolib.fr', 'doctolib.com'],
    francetravail: ['francetravail.fr', 'francetravail.org'],
    franceconnect: ['franceconnect.gouv.fr'],
    orange: ['orange.fr', 'orange.com', 'orange-business.com'],
    bouyguestelecom: ['bouyguestelecom.fr'],
    edf: ['edf.fr', 'edf.com'],
    engie: ['engie.fr', 'engie.com'],
    dhl: ['dhl.com', 'dhl.fr', 'dhl.de'],
    fedex: ['fedex.com'],
    ebay: ['ebay.fr', 'ebay.com']
  };

  /* ---------- Utilitaires ---------- */
  const minuscules = s => String(s || '').toLowerCase();

  /** Domaine « enregistrable » approximatif : les deux derniers éléments, trois pour co.uk, gouv.fr… */
  function domaineRacine(hote) {
    const p = hote.split('.').filter(Boolean);
    if (p.length <= 2) return p.join('.');
    const deux = p.slice(-2).join('.');
    return SUFFIXES_DOUBLES.has(deux) ? p.slice(-3).join('.') : deux;
  }
  const estIPv4 = h => /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
  const estIPv6 = h => h.startsWith('[');
  const appartient = (hote, domaines) => domaines.some(d => hote === d || hote.endsWith('.' + d));

  /* ---------- Type ---------- */
  function type(contenu) {
    const c = String(contenu || '').trim();
    const l = minuscules(c);
    if (/^wifi:/.test(l)) return 'wifi';
    if (/^begin:vcard/.test(l) || /^mecard:/.test(l)) return 'contact';
    if (/^begin:(vevent|vcalendar)/.test(l)) return 'evenement';
    if (/^(mailto:|matmsg:)/.test(l)) return 'email';
    if (/^tel:/.test(l)) return 'tel';
    if (/^(smsto?|mms(to)?):/.test(l)) return 'sms';
    if (/^geo:/.test(l)) return 'geo';
    if (/^https?:\/\//.test(l) || (/^www\.[^\s]+\.[a-z]{2,}/.test(l) && !/\s/.test(c))) return 'lien';
    const schema = (/^([a-z][a-z0-9+.-]*):/.exec(l) || [])[1];
    if (schema && SCHEMAS_DANGEREUX.includes(schema)) return 'lien';
    return 'texte';
  }

  /* ---------- Liens ---------- */
  /** Analyse un lien. verdict : 'ok' (rien repéré), 'verifier' (au moins une raison), 'bloque' (Qodo refuse de l'ouvrir). */
  function lien(contenu) {
    const brut = String(contenu || '').trim();
    const res = { brut, adresse: brut, url: null, hote: '', domaine: '', raisons: [], infos: [], verdict: 'ok', ouvrable: false };
    const schema = (/^([a-z][a-z0-9+.-]*):/i.exec(brut) || [])[1];
    if (schema && SCHEMAS_DANGEREUX.includes(minuscules(schema))) {
      res.verdict = 'bloque';
      res.raisons.push(`Adresse de type « ${schema}: » : elle peut exécuter du code ou ouvrir un fichier. Qodo ne l'ouvrira pas.`);
      return res;
    }
    let url;
    try { url = new URL(/^www\./i.test(brut) ? 'https://' + brut : brut); } catch (e) { url = null; }
    if (!url || !/^https?:$/.test(url.protocol) || !url.hostname) {
      res.verdict = 'bloque';
      res.raisons.push('Adresse mal formée : impossible de savoir où elle mène.');
      return res;
    }
    res.url = url; res.adresse = url.href; res.hote = url.hostname; res.ouvrable = true;
    const hote = minuscules(url.hostname).replace(/\.$/, '');
    res.domaine = estIPv4(hote) || estIPv6(hote) ? hote : domaineRacine(hote);
    const r = res.raisons;

    if (/^www\./i.test(brut)) res.infos.push('Le code ne précise pas « https:// » : Qodo l\'a ajouté pour l\'ouvrir en connexion chiffrée.');
    if (url.protocol === 'http:') r.push('Connexion non chiffrée (http) : ce que vous saisissez peut être lu en chemin.');
    if (url.username || url.password) r.push('L\'adresse contient un « @ » : ce qui est écrit avant ne compte pas, la vraie destination est après.');
    if (estIPv4(hote) || estIPv6(hote)) r.push('Adresse IP au lieu d\'un nom de site : courant dans les arnaques.');
    if (hote.split('.').some(p => p.startsWith('xn--'))) r.push('Le nom du site contient des caractères spéciaux (« xn-- ») qui peuvent imiter un autre site.');
    if (RACCOURCISSEURS.has(hote) || RACCOURCISSEURS.has(res.domaine)) r.push(`Lien raccourci (${res.domaine}) : la destination finale est cachée et peut changer à tout moment.`);
    const ext = hote.split('.').pop();
    if (EXTENSIONS_DOUTEUSES.has(ext)) r.push(`Extension « .${ext} » souvent utilisée par des sites frauduleux.`);
    if (url.port && !['80', '443'].includes(url.port)) r.push(`Port inhabituel (:${url.port}).`);
    if (hote.split('.').length >= 5) r.push('Nom de site inhabituellement long (beaucoup de sous-domaines) : vérifiez la fin, c\'est elle qui compte.');
    if (FICHIERS_APPLI.test(url.pathname)) r.push('Le lien télécharge un fichier d\'application ou un exécutable.');
    const compact = hote.replace(/-/g, '');
    for (const [marque, officiels] of Object.entries(MARQUES)) {
      const m = marque.replace(/-/g, '');
      if (compact.includes(m) && !appartient(hote, officiels)) {
        r.push(`Le nom du site contient « ${marque} » mais n'est pas un domaine officiel connu de cette marque.`);
        break;
      }
    }
    res.verdict = r.length ? 'verifier' : 'ok';
    return res;
  }

  /* ---------- Wifi ---------- */
  /** Découpe « champ:valeur;champ:valeur;; » en respectant les échappements « \ ». */
  function champsMecard(corps) {
    const champs = {};
    let cle = '', val = '', dansValeur = false;
    for (let i = 0; i < corps.length; i++) {
      const ch = corps[i];
      if (ch === '\\' && i + 1 < corps.length) { (dansValeur ? (val += corps[++i]) : (cle += corps[++i])); continue; }
      if (!dansValeur && ch === ':') { dansValeur = true; continue; }
      if (ch === ';') { if (cle) { const k = cle.trim().toUpperCase(); (champs[k] = champs[k] || []).push(val); } cle = ''; val = ''; dansValeur = false; continue; }
      if (dansValeur) val += ch; else cle += ch;
    }
    if (cle) { const k = cle.trim().toUpperCase(); (champs[k] = champs[k] || []).push(val); }
    return champs;
  }
  function wifi(contenu) {
    const f = champsMecard(String(contenu).replace(/^wifi:/i, ''));
    const premier = k => (f[k] || [''])[0];
    const t = premier('T').toUpperCase();
    return {
      ssid: premier('S'),
      securite: t === 'WEP' ? 'WEP' : t === 'NOPASS' || (!t && !premier('P')) ? 'aucune' : t === 'SAE' || t === 'WPA3' ? 'WPA3' : 'WPA/WPA2',
      code: t || (premier('P') ? 'WPA' : 'nopass'),
      motDePasse: premier('P'),
      masque: /^true$/i.test(premier('H'))
    };
  }
  const echapperWifi = s => String(s).replace(/([\\;,":])/g, '\\$1');
  /** Construit le texte d'un QR wifi standard. securite : 'WPA' | 'WEP' | 'nopass'. */
  function construireWifi({ ssid, securite, motDePasse, masque }) {
    const t = securite === 'nopass' ? 'nopass' : securite;
    return `WIFI:T:${t};S:${echapperWifi(ssid)};${t === 'nopass' ? '' : `P:${echapperWifi(motDePasse)};`}${masque ? 'H:true;' : ''};`;
  }

  /* ---------- vCard, MECARD, événement ---------- */
  function lignesVcal(contenu) {
    // Dépliage des lignes (RFC 5545/6350 : une ligne qui commence par un espace continue la précédente)
    const lignes = String(contenu).replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
    const champs = {};
    for (const l of lignes) {
      const i = l.indexOf(':');
      if (i < 1) continue;
      const nom = l.slice(0, i).split(';')[0].toUpperCase();
      const val = l.slice(i + 1).replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
      (champs[nom] = champs[nom] || []).push(val);
    }
    return champs;
  }
  function contact(contenu) {
    const c = String(contenu);
    if (/^mecard:/i.test(c)) {
      const f = champsMecard(c.replace(/^mecard:/i, ''));
      const nom = (f.N || [''])[0].split(',').reverse().join(' ').trim();
      return { nom, telephones: f.TEL || [], emails: f.EMAIL || [], organisation: (f.ORG || [''])[0], adresse: (f.ADR || [''])[0], site: (f.URL || [''])[0] };
    }
    const f = lignesVcal(c);
    const nom = (f.FN || [''])[0] || (f.N || [''])[0].split(';').slice(0, 2).reverse().join(' ').trim();
    return { nom, telephones: f.TEL || [], emails: f.EMAIL || [], organisation: (f.ORG || [''])[0].replace(/;/g, ' '),
      adresse: (f.ADR || [''])[0].split(';').filter(Boolean).join(', '), site: (f.URL || [''])[0] };
  }
  function dateIcal(v) {
    const m = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?/.exec(v || '');
    if (!m) return v || '';
    const d = m[7] ? new Date(Date.UTC(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0))) : new Date(+m[1], m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
    return m[4] ? d.toLocaleString('fr-FR', { dateStyle: 'full', timeStyle: 'short' }) : d.toLocaleDateString('fr-FR', { dateStyle: 'full' });
  }
  function evenement(contenu) {
    const f = lignesVcal(contenu);
    return { titre: (f.SUMMARY || [''])[0], debut: dateIcal((f.DTSTART || [''])[0]), fin: dateIcal((f.DTEND || [''])[0]),
      lieu: (f.LOCATION || [''])[0], description: (f.DESCRIPTION || [''])[0] };
  }
  function email(contenu) {
    const c = String(contenu);
    if (/^matmsg:/i.test(c)) {
      const f = champsMecard(c.replace(/^matmsg:/i, ''));
      return { a: (f.TO || [''])[0], sujet: (f.SUB || [''])[0], corps: (f.BODY || [''])[0] };
    }
    let u; try { u = new URL(c); } catch (e) { return { a: c.replace(/^mailto:/i, ''), sujet: '', corps: '' }; }
    return { a: decodeURIComponent(u.pathname), sujet: u.searchParams.get('subject') || '', corps: u.searchParams.get('body') || '' };
  }
  function telephone(contenu) { return decodeURIComponent(String(contenu).replace(/^tel:/i, '')); }
  function sms(contenu) {
    const corps = String(contenu).replace(/^(smsto?|mms(to)?):/i, '');
    const [numero, ...msg] = corps.split(/[:?]/);
    return { numero: decodeURIComponent(numero || ''), message: decodeURIComponent(msg.join(':').replace(/^body=/i, '')) };
  }
  function geo(contenu) {
    const [lat, lon] = String(contenu).replace(/^geo:/i, '').split(/[;?]/)[0].split(',').map(Number);
    return Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : null;
  }

  /* ---------- Résumé pour l'historique ---------- */
  const NOMS_TYPES = { lien: 'Lien', wifi: 'Wifi', contact: 'Contact', texte: 'Texte', evenement: 'Événement', email: 'E-mail', tel: 'Téléphone', sms: 'SMS', geo: 'Lieu' };
  function resume(contenu, t) {
    t = t || type(contenu);
    const c = String(contenu || '');
    switch (t) {
      case 'lien': { const a = lien(c); return { titre: a.hote || c, detail: a.adresse, verdict: a.verdict }; }
      case 'wifi': { const w = wifi(c); return { titre: w.ssid || 'Réseau sans nom', detail: 'Wifi · ' + (w.securite === 'aucune' ? 'ouvert' : w.securite) }; }
      case 'contact': { const k = contact(c); return { titre: k.nom || 'Contact', detail: [k.telephones[0], k.emails[0], k.organisation].filter(Boolean).join(' · ') || 'Fiche contact' }; }
      case 'evenement': { const e = evenement(c); return { titre: e.titre || 'Événement', detail: e.debut }; }
      case 'email': { const m = email(c); return { titre: m.a || 'E-mail', detail: m.sujet || 'E-mail' }; }
      case 'tel': return { titre: telephone(c), detail: 'Téléphone' };
      case 'sms': { const s = sms(c); return { titre: s.numero, detail: s.message || 'SMS' }; }
      case 'geo': { const g = geo(c); return { titre: g ? `${g.lat}, ${g.lon}` : c, detail: 'Coordonnées' }; }
      default: return { titre: c.split('\n')[0].slice(0, 120) || '(vide)', detail: c.length > 120 || c.includes('\n') ? `${c.length} caractères` : 'Texte' };
    }
  }

  window.qodoAnalyse = { type, lien, wifi, construireWifi, contact, evenement, email, telephone, sms, geo, resume, NOMS_TYPES, domaineRacine };
})();
