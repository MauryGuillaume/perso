/* outils/recette-app.js — recette de bout en bout d'une app du kit « App complète » (OUTIL DE DÉVELOPPEMENT)
   Kit « App complète » de l'Atelier de Blocs. Node 18+, utilise le pg de l'app (npm install d'abord).

   node outils/recette-app.js postgres://utilisateur:motdepasse@localhost:5432/postgres
     (ou la variable RECETTE_DATABASE_URL) : un serveur PostgreSQL de TEST, jamais celui de production.
   L'outil crée une base jetable « recette_xxxxxx », lance l'app dessus avec des variables de test, joue les
   scénarios (KIT.md § 13), arrête l'app et supprime la base. Rien n'est touché dans les autres bases.
   → « Conforme » (code 0) ou « Non conforme » (code 1). */
'use strict';
const path = require('path'), crypto = require('crypto'), { spawn } = require('child_process'), net = require('net');
const racine = path.resolve(process.argv.slice(2).find(a => !a.startsWith('--') && !/^postgres/.test(a)) || '.');
const urlServeur = process.argv.slice(2).find(a => /^postgres(ql)?:\/\//.test(a)) || process.env.RECETTE_DATABASE_URL;
if (!urlServeur) { console.error('Indique un serveur PostgreSQL de test : node outils/recette-app.js postgres://…/postgres'); process.exit(2); }
let pg;
try { pg = require(require.resolve('pg', { paths: [racine] })); } catch (e) { console.error('Module pg introuvable : lance « npm install » dans l’app.'); process.exit(2); }

const nomBase = 'recette_' + crypto.randomBytes(3).toString('hex');
const bases = [nomBase];
const urlBase = (() => { const u = new URL(urlServeur); u.pathname = '/' + nomBase; return u.toString(); })();
const urlAdmin = (() => { const u = new URL(urlServeur); u.pathname = '/postgres'; return u.toString(); })();
const CLE = crypto.randomBytes(24).toString('base64url'), CODE = crypto.randomBytes(6).toString('hex');
const MDP = 'Recette-' + crypto.randomBytes(6).toString('hex');
const resultats = [];
const regle = (num, texte, ok, detail, recommande) => { resultats.push({ num, texte, ok: !!ok, detail, recommande }); };
const port = () => new Promise(ok => { const s = net.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)); }); });

function lancer(variables, attendreFin) {
  return new Promise(resolve => {
    const p = spawn(process.execPath, ['serveur.js'], { cwd: racine, env: Object.assign({ PATH: process.env.PATH }, variables) });
    let sortie = '';
    p.stdout.on('data', d => { sortie += d; if (!attendreFin && /prête sur le port/.test(sortie)) resolve({ p, sortie: () => sortie }); });
    p.stderr.on('data', d => { sortie += d; });
    p.on('exit', code => resolve({ p, code, sortie: () => sortie, fini: true }));
    setTimeout(() => resolve({ p, sortie: () => sortie, delai: true }), 20000).unref();
  });
}

(async () => {
  const P = await port();
  const base = 'http://127.0.0.1:' + P;
  const ENV = { APP_ENV: 'developpement', PORT: String(P), DATABASE_URL: urlBase, DB_CREER_BASE: '1', ADMIN_API_KEY: CLE, INSTALL_CODE: CODE, ADMIN_DEFAUT: '0', REQUETES_PAR_MINUTE: '10000' };
  let cookie = '', serveur = null;
  const appel = async (methode, chemin, corps, o = {}) => {
    const h = Object.assign({ Accept: 'application/json' }, o.sansAppli ? {} : { 'X-Appli': '1' }, o.cle ? { Authorization: 'Bearer ' + o.cle } : {}, !o.cle && cookie && !o.sansCookie ? { Cookie: cookie } : {});
    if (corps !== undefined) h['Content-Type'] = o.type || 'application/json';
    const r = await fetch(base + chemin, { method: methode, headers: h, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const sc = r.headers.get('set-cookie'); if (sc && o.garder !== false) cookie = sc.split(';')[0];
    const texte = await r.text(); let json = null; try { json = JSON.parse(texte); } catch (e) { /* CSV, HTML */ }
    return { statut: r.status, json: json || {}, texte, entetes: r.headers, setCookie: sc };
  };
  try {
    // 01 Refus de démarrer sans configuration
    const sans = await lancer({ APP_ENV: 'production', PORT: String(P) }, true);
    regle('01', 'Refuse de démarrer si une variable obligatoire manque, en le disant', sans.fini && sans.code !== 0 && /DATABASE_URL/.test(sans.sortie()), 'code ' + sans.code);

    // 02 Démarrage : base créée, migrations appliquées
    serveur = await lancer(ENV);
    regle('02', 'Démarre sur une base neuve : base créée, migrations du socle et de l’app appliquées', !serveur.fini && !serveur.delai && /migration|à jour/i.test(serveur.sortie()), serveur.sortie().trim().split('\n').slice(-3).join(' | '));
    if (serveur.fini || serveur.delai) throw new Error('arrêt : le serveur ne démarre pas');
    const sante = await appel('GET', '/api/sante');
    const accueil = await fetch(base + '/');
    const csp = accueil.headers.get('content-security-policy') || '';
    regle('03', 'Santé et en-têtes de sécurité (CSP sans unsafe-inline, nosniff, DENY)', sante.statut === 200 && /default-src 'self'/.test(csp) && !/unsafe-inline/.test(csp)
      && accueil.headers.get('x-content-type-options') === 'nosniff' && accueil.headers.get('x-frame-options') === 'DENY', `santé ${sante.statut}`);

    // Installation
    const s0 = await appel('GET', '/api/session');
    const faux = await appel('POST', '/api/installation', { code: 'faux', email: 'admin@recette.test', mdp: MDP });
    const vrai = await appel('POST', '/api/installation', { code: CODE, email: 'admin@recette.test', nom: 'Admin', mdp: MDP, appNom: 'Recette' });
    regle('04', 'Première installation : code exigé, compte admin créé, cookie HttpOnly', s0.json.installation === true && faux.statut === 403 && vrai.statut === 201
      && /HttpOnly/i.test(vrai.setCookie || '') && /SameSite=Lax/i.test(vrai.setCookie || '') && vrai.json.utilisateur && vrai.json.utilisateur.role === 'admin', `faux ${faux.statut}, vrai ${vrai.statut} ${vrai.json.erreur || ''}`);
    const encore = await appel('POST', '/api/installation', { code: CODE, email: 'x@recette.test', mdp: MDP }, { garder: false });
    regle('05', 'Installation impossible une seconde fois', encore.statut === 409, 'statut ' + encore.statut);
    const csrf = await appel('POST', '/api/deconnexion', {}, { sansAppli: true, garder: false, type: 'text/plain' });
    regle('06', 'Écriture refusée sans en-tête X-Appli, jeton ni corps JSON (CSRF)', csrf.statut === 403, 'statut ' + csrf.statut);
    const fauxMdp = await appel('POST', '/api/connexion', { email: 'admin@recette.test', mdp: 'mauvais-mdp-123' }, { garder: false });
    const inconnu = await appel('POST', '/api/connexion', { email: 'personne@recette.test', mdp: 'mauvais-mdp-123' }, { garder: false });
    const bon = await appel('POST', '/api/connexion', { email: 'admin@recette.test', mdp: MDP });
    regle('07', 'Connexion : même message pour compte inconnu et mauvais mot de passe, bonne connexion acceptée', fauxMdp.statut === 401 && inconnu.statut === 401 && fauxMdp.json.erreur === inconnu.json.erreur && bon.statut < 300, `${fauxMdp.statut}/${inconnu.statut}/${bon.statut}`);
    const court = await appel('POST', '/api/admin/utilisateurs', { email: 'court@recette.test', mdp: 'abc' });
    regle('08', 'Mot de passe trop court refusé', court.statut === 400, 'statut ' + court.statut);

    // Clé de l'Atelier
    const etat = await appel('GET', '/api/admin/etat', undefined, { cle: CLE });
    const mauvaiseCle = await appel('GET', '/api/admin/etat', undefined, { cle: 'x'.repeat(40) });
    const cleAilleurs = await appel('GET', '/api/moi', undefined, { cle: CLE });
    regle('09', 'Clé de l’Atelier : acceptée sur l’admin, refusée si fausse et hors admin', etat.statut === 200 && mauvaiseCle.statut === 401 && cleAilleurs.statut === 403, `${etat.statut}/${mauvaiseCle.statut}/${cleAilleurs.statut}`);
    const texteEtat = etat.texte;
    regle('10', 'Aucun secret renvoyé par l’état (clé, code, mot de passe de base)', !texteEtat.includes(CLE) && !texteEtat.includes(CODE) && !texteEtat.includes(urlBase), 'un secret apparaît dans /api/admin/etat');
    const nonDef = (etat.json.variables || []).filter(v => v.obligatoire && !v.definie).map(v => v.cle);
    regle('11', 'Toutes les variables obligatoires définies', !nonDef.length, nonDef.join(', '));
    const optim = (etat.json.optimisation || []).filter(o => o.niveau === 'erreur').map(o => o.texte);
    regle('12', 'Base optimisée sur la vraie base (clés, index des liens, fuseaux, montants)', !optim.length, optim.slice(0, 5).join(' ; '));
    const conseils = (etat.json.optimisation || []).filter(o => o.niveau !== 'erreur').map(o => o.texte);
    regle('13', 'Tables décrites et datées (cree_le)', !conseils.length, conseils.slice(0, 5).join(' ; '), true);

    // Tableur
    const tables = await appel('GET', '/api/admin/tables', undefined, { cle: CLE });
    const liste = (tables.json.tables || []);
    const lectures = await Promise.all(liste.map(t => appel('GET', `/api/admin/tables/${t.nom}?par=5`, undefined, { cle: CLE }).then(r => [t.nom, r.statut])));
    const ko = lectures.filter(x => x[1] !== 200).map(x => x.join(' '));
    regle('14', 'Chaque table se lit dans le tableur de l’Atelier', tables.statut === 200 && liste.length >= 4 && !ko.length, ko.join(', ') || 'tables ' + tables.statut);
    const sensibles = liste.filter(t => t.colonnes.some(c => /mdp|hash|secret|token|jeton/i.test(c.nom))).map(t => t.nom);
    regle('15', 'Colonnes sensibles masquées (mots de passe, jetons)', !sensibles.length && !liste.some(t => t.nom === 'sessions'), sensibles.join(', '));
    const app = liste.filter(t => !t.socle && !t.lectureSeule);
    const vides = await Promise.all(app.map(t => appel('POST', `/api/admin/tables/${t.nom}`, {}, { cle: CLE }).then(r => [t, r])));
    const sansMessage = vides.filter(([t, r]) => t.colonnes.some(c => c.obligatoire && !c.lectureSeule) && !(r.statut === 400 && /obligatoire|manquant|à remplir/i.test(r.json.erreur || ''))).map(([t, r]) => `${t.nom} (${r.statut} ${r.json.erreur || ''})`);
    regle('16', 'Ajout incomplet refusé avec un message clair (colonnes obligatoires)', !sansMessage.length, sansMessage.join(', '));
    const nonAppli = await appel('POST', `/api/admin/tables/${(app[0] || {}).nom || 'x'}`, {}, { sansAppli: true, type: 'text/plain' });
    regle('17', 'Le tableur exige une session admin ou la clé', nonAppli.statut === 403 || nonAppli.statut === 401, 'statut ' + nonAppli.statut);

    // Comptes
    const cree = await appel('POST', '/api/admin/utilisateurs', { email: 'membre@recette.test', role: 'utilisateur' }, { cle: CLE });
    const sauve = cookie;
    cookie = '';
    const cx = await appel('POST', '/api/connexion', { email: 'membre@recette.test', mdp: cree.json.mdpProvisoire || '' });
    const bloque = await appel('GET', '/api/admin/etat');
    const routesApp = [];
    try { delete require.cache[path.join(racine, 'app/app.js')]; require(path.join(racine, 'app/app.js')).routes(new Proxy({}, { get: (_, m) => (c, o) => routesApp.push({ m, c, role: typeof o === 'object' ? o.role || 'utilisateur' : 'utilisateur', provisoire: typeof o === 'object' && !!o.mdpProvisoire }) }), { base: {}, journal() {}, env: { get() {} }, erreur: (s, m) => new Error(m) }); } catch (e) { /* routes lues avant l'erreur */ }
    const getSansParam = routesApp.filter(r => r.m === 'get' && !r.c.includes(':') && ![].concat(r.role).includes('public'));
    const getBloquees = getSansParam.filter(r => !r.provisoire);   // routes permises avec un mot de passe provisoire : à part
    const force = getBloquees.length ? await appel('GET', getBloquees[0].c) : { statut: 403 };
    regle('18', 'Compte créé par l’admin : mot de passe provisoire, changement imposé, pas d’accès admin', cree.statut === 201 && cree.json.mdpProvisoire && cx.statut < 300 && cx.json.utilisateur.mdp_a_changer && force.statut === 403 && bloque.statut === 403,
      `création ${cree.statut}, connexion ${cx.statut}, route ${force.statut}, admin ${bloque.statut}`);
    cookie = '';
    const anonymes = await Promise.all(getSansParam.map(r => appel('GET', r.c, undefined, { sansCookie: true }).then(x => [r.c, x.statut])));
    const ouvertes = anonymes.filter(x => x[1] !== 401).map(x => x.join(' '));
    regle('19', 'Routes de l’app fermées sans connexion', !ouvertes.length, ouvertes.join(', '));
    cookie = sauve;

    // Journal, RGPD, sauvegarde, réglages
    const j = await appel('GET', '/api/admin/journal?par=200', undefined, { cle: CLE });
    const actions = new Set((j.json.lignes || []).map(l => l.action));
    const fuite = (j.texte || '').includes(MDP) || (cree.json.mdpProvisoire && j.texte.includes(cree.json.mdpProvisoire));
    regle('20', 'Journal : installation, connexions refusées, comptes ; jamais de mot de passe', ['installation', 'connexion_refusee', 'connexion', 'compte_cree'].every(a => actions.has(a)) && !fuite, [...actions].join(', ') + (fuite ? ' — MOT DE PASSE DANS LE JOURNAL' : ''));
    const rg = await appel('GET', '/api/admin/rgpd?email=membre@recette.test', undefined, { cle: CLE });
    const sup0 = await appel('POST', '/api/admin/rgpd/supprimer', { email: 'membre@recette.test', confirmer: 'non' }, { cle: CLE });
    const sup = await appel('POST', '/api/admin/rgpd/supprimer', { email: 'membre@recette.test', confirmer: 'membre@recette.test' }, { cle: CLE });
    regle('21', 'RGPD : export des données d’une personne, suppression avec confirmation', rg.statut === 200 && rg.json.donnees && rg.json.donnees.utilisateurs && sup0.statut === 400 && sup.statut < 300, `${rg.statut}/${sup0.statut}/${sup.statut}`);
    const sv = await appel('GET', '/api/admin/sauvegarde', undefined, { cle: CLE });
    regle('22', 'Sauvegarde lisible sans mot de passe ni session', sv.statut === 200 && sv.json.tables && !/mdp_hash|scrypt\$/.test(sv.texte) && !sv.json.tables.sessions, 'statut ' + sv.statut);
    const rgl = await appel('PUT', '/api/admin/reglages', { app_nom: 'Recette 2' }, { cle: CLE });
    const s2 = await appel('GET', '/api/session');
    regle('23', 'Réglages partagés modifiables depuis l’Atelier', rgl.statut === 200 && s2.json.app && s2.json.app.nom === 'Recette 2', `${rgl.statut} ${s2.json.app && s2.json.app.nom}`);
    const dernier = await appel('PATCH', `/api/admin/utilisateurs/${vrai.json.utilisateur.id}`, { actif: false }, { cle: CLE });
    regle('24', 'Le dernier admin ne peut pas être retiré', dernier.statut === 400, 'statut ' + dernier.statut);

    // Offre commune : éteinte par défaut
    const sOff = await appel('GET', '/api/session');
    const payer = await appel('POST', '/api/offre/payer', { palier: ((sOff.json.offre || {}).paliers || [{}]).slice(-1)[0].id, periode: 'mois' });
    const wh = await appel('POST', '/api/offre/stripe', {}, { sansAppli: true, sansCookie: true, garder: false });
    regle('28', 'Offre commune éteinte par défaut : pas de pub, paiement fermé, webhooks non configurés refusés', sOff.json.offre && sOff.json.offre.pub === false && sOff.json.offre.paiement === false
      && payer.statut === 409 && wh.statut === 503, `pub ${sOff.json.offre && sOff.json.offre.pub}, paiement ${payer.statut}, webhook ${wh.statut}`);

    // Redémarrage : migrations rejouables
    serveur.p.kill('SIGTERM'); await new Promise(ok => serveur.p.once('exit', ok)); serveur = null;
    serveur = await lancer(ENV);
    const s3 = !serveur.fini && !serveur.delai ? await appel('GET', '/api/sante') : { statut: 0 };
    regle('25', 'Redémarrage sur la même base sans rien réappliquer', s3.statut === 200 && !/appliquée|appliquee/i.test(serveur.sortie().replace(/base à jour/, '')), serveur.sortie().trim().split('\n').slice(-2).join(' | '));

    // Compte admin par défaut sur une base neuve (ADMIN_DEFAUT=1)
    serveur.p.kill('SIGTERM'); await new Promise(ok => serveur.p.once('exit', ok)); serveur = null;
    const nomBase2 = nomBase + '_d';
    bases.push(nomBase2);
    serveur = await lancer(Object.assign({}, ENV, { ADMIN_DEFAUT: '1', DATABASE_URL: urlBase.replace('/' + nomBase, '/' + nomBase2) }));
    cookie = '';
    const sd = await appel('GET', '/api/session');
    const cd = await appel('POST', '/api/connexion', { email: 'admin', mdp: 'adminadmin' });
    const bloqueD = await appel('GET', '/api/admin/utilisateurs');
    const alerte = await appel('GET', '/api/admin/etat', undefined, { cle: CLE });
    const differente = await appel('POST', '/api/moi/mdp', { ancien: 'adminadmin', nouveau: MDP, confirmation: MDP + 'x' });
    const change = await appel('POST', '/api/moi/mdp', { ancien: 'adminadmin', nouveau: MDP, confirmation: MDP });
    const alerte2 = await appel('GET', '/api/admin/etat', undefined, { cle: CLE });
    const aDefaut = r => (r.json.alertes || []).some(a => /adminadmin/.test(a.texte));
    regle('26', 'Compte admin par défaut (admin / adminadmin) : créé, changement imposé (confirmation vérifiée), alerte dans l’Atelier jusqu’au changement', sd.json.installation === false && cd.statut < 300
      && cd.json.utilisateur.role === 'admin' && cd.json.utilisateur.mdp_a_changer && bloqueD.statut === 403 && aDefaut(alerte) && differente.statut === 400 && change.statut < 300 && !aDefaut(alerte2),
      `connexion ${cd.statut}, admin avant changement ${bloqueD.statut}, alerte ${aDefaut(alerte)}, confirmation différente ${differente.statut}, changement ${change.statut}, alerte après ${aDefaut(alerte2)}`);

    // Connexion par jetons (front séparé, app mobile)
    const jx = await appel('POST', '/api/jetons', { email: 'admin', mdp: MDP }, { sansCookie: true, garder: false });
    const moiJ = await appel('GET', '/api/moi', undefined, { cle: jx.json.accessToken, sansAppli: true });
    const ren = await appel('POST', '/api/jetons/renouveler', { refreshToken: jx.json.refreshToken }, { sansCookie: true, garder: false });
    const ren2 = await appel('POST', '/api/jetons/renouveler', { refreshToken: jx.json.refreshToken }, { sansCookie: true, garder: false });
    const fauxJ = await appel('GET', '/api/moi', undefined, { cle: String(jx.json.accessToken || 'a.b.c').slice(0, -3) + 'abc' });
    const cleToujours = await appel('GET', '/api/admin/etat', undefined, { cle: CLE });
    const sortieJ = await appel('DELETE', '/api/jetons', undefined, { cle: ren.json.accessToken });
    const apresSortie = await appel('POST', '/api/jetons/renouveler', { refreshToken: ren.json.refreshToken }, { sansCookie: true, garder: false });
    regle('27', 'Connexion par jetons : accès par jeton, renouvellement à usage unique, jeton falsifié refusé, déconnexion', jx.statut < 300 && jx.json.accessToken && moiJ.statut === 200
      && moiJ.json.utilisateur && moiJ.json.utilisateur.email === 'admin' && ren.statut < 300 && ren.json.refreshToken && ren2.statut === 401 && fauxJ.statut === 401 && cleToujours.statut === 200
      && sortieJ.statut < 300 && apresSortie.statut === 401, `jetons ${jx.statut}, moi ${moiJ.statut}, renouvellement ${ren.statut}/${ren2.statut}, falsifié ${fauxJ.statut}, clé ${cleToujours.statut}, sortie ${sortieJ.statut}/${apresSortie.statut}`);

    // Offre commune allumée : rôles admin / vip / utilisateur, paliers, limites, abonnements, webhooks
    serveur.p.kill('SIGTERM'); await new Promise(ok => serveur.p.once('exit', ok)); serveur = null;
    const STRIPE_WH = 'whsec_' + crypto.randomBytes(16).toString('hex'), RC = 'rc_' + crypto.randomBytes(16).toString('hex');
    serveur = await lancer(Object.assign({}, ENV, { ADMIN_DEFAUT: '1', DATABASE_URL: urlBase.replace('/' + nomBase, '/' + nomBase2), PUB_ACTIVE: '1', STRIPE_WEBHOOK_SECRET: STRIPE_WH, REVENUECAT_WEBHOOK_CLE: RC }));
    if (serveur.fini || serveur.delai) throw new Error('arrêt : le serveur ne redémarre pas avec l’offre allumée');
    const appDecl = (() => { delete require.cache[path.join(racine, 'app/app.js')]; return require(path.join(racine, 'app/app.js')); })();
    const paliers = ((appDecl.offre || {}).paliers || [{ id: 'gratuit' }]).map(p => p.id), haut = paliers[paliers.length - 1];
    const sess = async c => { const s0 = cookie; cookie = c; const r = await appel('GET', '/api/session', undefined, { garder: false }); cookie = s0; return r.json; };
    const compte = async (email, role) => {
      await appel('POST', '/api/admin/utilisateurs', { email, role, mdp: MDP }, { cle: CLE });
      const s0 = cookie; cookie = ''; const r = await appel('POST', '/api/connexion', { email, mdp: MDP }); const c = cookie; cookie = s0;
      return { id: r.json.utilisateur && r.json.utilisateur.id, cookie: c };
    };
    const vip = await compte('vip@recette.test', 'vip'), simple = await compte('simple@recette.test', 'utilisateur');
    const sVip = await sess(vip.cookie), su = await sess(simple.cookie);
    const ids = (sVip.roles || []).map(r => r.id);
    const metier = (appDecl.roles || []).map(r => r.id || r);
    regle('29', 'Rôles : admin, vip et utilisateur toujours présents, plus les rôles métier de l’app', ['admin', 'vip', 'utilisateur'].concat(metier).every(r => ids.includes(r)) && vip.id && simple.id, 'rôles ' + ids.join(', '));
    const routesP = [];
    try { appDecl.routes(new Proxy({}, { get: (_, m) => (c, o) => routesP.push({ m, c, o: typeof o === 'object' ? o : {} }) }), { base: {}, journal() {}, env: { get() {} }, erreur: (st, m) => new Error(m), offre: {} }); } catch (e) { /* lues avant l'erreur */ }
    const reservee = routesP.find(r => r.m === 'get' && r.o.palier && !r.c.includes(':'));
    const avecCookie = async (c, m, ch, corps) => { const s0 = cookie; cookie = c; const r = await appel(m, ch, corps, { garder: false }); cookie = s0; return r; };
    const rv = reservee ? await avecCookie(vip.cookie, 'GET', reservee.c) : { statut: 200 };
    const ru = reservee ? await avecCookie(simple.cookie, 'GET', reservee.c) : { statut: 402, json: { palier: 'x' } };
    const vipAdmin = await avecCookie(vip.cookie, 'GET', '/api/admin/etat');
    regle('30', 'VIP : tous les avantages du palier le plus haut sans payer, sans pub, sans droit d’administration ; utilisateur au palier gratuit', sVip.offre && sVip.offre.palier === haut && sVip.offre.source === 'vip'
      && sVip.offre.pub === false && su.offre && su.offre.palier === paliers[0] && rv.statut !== 402 && ru.statut === 402 && ru.json.palier && vipAdmin.statut === 403,
      `vip ${sVip.offre && sVip.offre.palier}/${sVip.offre && sVip.offre.pub}, utilisateur ${su.offre && su.offre.palier}, route réservée ${reservee ? reservee.c : '(aucune)'} vip ${rv.statut} utilisateur ${ru.statut}, admin ${vipAdmin.statut}`);
    const gratuit = ((appDecl.offre || {}).paliers || [{}])[0];
    regle('31', 'Publicité : un seul bandeau, seulement pour les paliers avec pub (PUB_ACTIVE=1)', su.offre.pub === !!gratuit.pub && sVip.offre.pub === false, `gratuit ${su.offre.pub}, vip ${sVip.offre.pub}`);
    const offert = await appel('POST', '/api/admin/tables/abonnements', { utilisateur_id: simple.id, palier: haut, source: 'manuel', note: 'recette' }, { cle: CLE });
    const su2 = await sess(simple.cookie);
    const ru2 = reservee ? await avecCookie(simple.cookie, 'GET', reservee.c) : { statut: 200 };
    const idAbo = offert.json.ligne && offert.json.ligne.id || (await appel('GET', '/api/admin/tables/abonnements?par=5', undefined, { cle: CLE })).json.lignes?.[0]?.id;
    const fin = await appel('PATCH', `/api/admin/tables/abonnements/${idAbo}`, { statut: 'expire' }, { cle: CLE });
    const su3 = await sess(simple.cookie);
    regle('32', 'Abonnement offert depuis l’Atelier : palier donné tout de suite, retiré à l’expiration', haut === paliers[0] || (offert.statut < 300 && su2.offre.palier === haut && ru2.statut !== 402 && fin.statut < 300 && su3.offre.palier === paliers[0]),
      `ajout ${offert.statut} → ${su2.offre && su2.offre.palier}, route ${ru2.statut}, expiration ${fin.statut} → ${su3.offre && su3.offre.palier}`);
    const t = Math.floor(Date.now() / 1000);
    const evStripe = JSON.stringify({ type: 'customer.subscription.updated', data: { object: { id: 'sub_recette', customer: 'cus_recette', status: 'active', cancel_at_period_end: false,
      current_period_end: t + 30 * 86400, metadata: { utilisateur_id: simple.id, palier: haut, periode: 'mois' } } } });
    const signe = (corps, secret) => `t=${t},v1=` + crypto.createHmac('sha256', secret).update(`${t}.${corps}`).digest('hex');
    const brut = async (chemin, corps, entetes) => { const r = await fetch(base + chemin, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, entetes), body: corps }); return r.status; };
    const sFaux = await brut('/api/offre/stripe', evStripe, { 'Stripe-Signature': signe(evStripe, 'whsec_faux_faux_faux_faux') });
    const sBon = await brut('/api/offre/stripe', evStripe, { 'Stripe-Signature': signe(evStripe, STRIPE_WH) });
    const su4 = await sess(simple.cookie);
    const evAnnule = JSON.stringify({ type: 'customer.subscription.deleted', data: { object: JSON.parse(evStripe).data.object } });
    await brut('/api/offre/stripe', evAnnule, { 'Stripe-Signature': signe(evAnnule, STRIPE_WH) });
    const su5 = await sess(simple.cookie);
    const evRc = typ => JSON.stringify({ event: { type: typ, app_user_id: simple.id, entitlement_ids: [haut], product_id: 'premium_mensuel', store: 'PLAY_STORE', original_transaction_id: 'GPA.recette', expiration_at_ms: Date.now() + 86400e3 } });
    const rFaux = await brut('/api/offre/revenuecat', evRc('INITIAL_PURCHASE'), { Authorization: 'faux' });
    const rBon = await brut('/api/offre/revenuecat', evRc('INITIAL_PURCHASE'), { Authorization: RC });
    const su6 = await sess(simple.cookie);
    await brut('/api/offre/revenuecat', evRc('EXPIRATION'), { Authorization: RC });
    const su7 = await sess(simple.cookie);
    regle('33', 'Webhooks de paiement : signature Stripe et clé RevenueCat vérifiées, abonnement ouvert puis fermé', haut === paliers[0] || (sFaux === 400 && sBon < 300 && su4.offre.palier === haut && su4.offre.gere
      && su5.offre.palier === paliers[0] && rFaux === 401 && rBon < 300 && su6.offre.palier === haut && su6.offre.source === 'google' && su7.offre.palier === paliers[0]),
      `stripe faux ${sFaux} bon ${sBon} → ${su4.offre && su4.offre.palier}, résilié → ${su5.offre && su5.offre.palier} ; revenuecat faux ${rFaux} bon ${rBon} → ${su6.offre && su6.offre.palier}, expiré → ${su7.offre && su7.offre.palier}`);

    // 34 Suppression de son propre compte (App Store 5.1.1(v), Google Play) : mot de passe, données effacées, abonnement Stripe d'abord résilié
    const partant = await compte('partant@recette.test', 'utilisateur'), abonne = await compte('abonne@recette.test', 'utilisateur');
    const evAbonne = JSON.stringify({ type: 'customer.subscription.updated', data: { object: { id: 'sub_abonne', customer: 'cus_abonne', status: 'active', cancel_at_period_end: false,
      current_period_end: t + 30 * 86400, metadata: { utilisateur_id: abonne.id, palier: haut, periode: 'mois' } } } });
    if (haut !== paliers[0]) await brut('/api/offre/stripe', evAbonne, { 'Stripe-Signature': signe(evAbonne, STRIPE_WH) });
    const delMauvais = await avecCookie(partant.cookie, 'POST', '/api/moi/supprimer', { mdp: 'pas-le-bon-mdp' });
    const delSans = await appel('POST', '/api/moi/supprimer', { mdp: MDP }, { sansCookie: true, garder: false });
    const delBon = await avecCookie(partant.cookie, 'POST', '/api/moi/supprimer', { mdp: MDP });
    const apres = await appel('POST', '/api/connexion', { email: 'partant@recette.test', mdp: MDP }, { garder: false });
    const sApres = await sess(partant.cookie);
    const delAbonne = haut === paliers[0] ? { statut: 409 } : await avecCookie(abonne.cookie, 'POST', '/api/moi/supprimer', { mdp: MDP });
    const jx34 = await appel('GET', '/api/admin/journal?action=compte_supprime_par_soi', undefined, { cle: CLE });
    const traces = JSON.stringify(jx34.json);
    regle('34', 'Suppression de son compte depuis l’app : mot de passe exigé, compte et données effacés, session fermée, abonnement Stripe à résilier d’abord, journalisé sans mot de passe',
      delMauvais.statut === 400 && delSans.statut === 401 && delBon.statut < 300 && /Max-Age=0/.test(delBon.setCookie || '') && apres.statut === 401 && !sApres.utilisateur
        && delAbonne.statut === 409 && traces.includes('partant@recette.test') && !traces.includes(MDP),
      `mauvais mdp ${delMauvais.statut}, sans session ${delSans.statut}, bon ${delBon.statut}, reconnexion ${apres.statut}, abonné Stripe ${delAbonne.statut}, journal ${jx34.statut}`);

    // 36 Question secrète (kit 1.6.1) : mot de passe oublié sans email
    const oubli = await compte('oubli@recette.test', 'utilisateur');
    const qPut = await avecCookie(oubli.cookie, 'PUT', '/api/moi/question', { question: 'Nom de mon premier chien ?', reponse: 'Médor' });
    const sQ = await sess(oubli.cookie);
    const qLue = await appel('POST', '/api/mdp-oublie/question', { email: 'oubli@recette.test' }, { sansCookie: true, garder: false });
    const qInconnu = await appel('POST', '/api/mdp-oublie/question', { email: 'personne@recette.test' }, { sansCookie: true, garder: false });
    const NOUVEAU = 'Nouveau-' + crypto.randomBytes(6).toString('hex');
    const oFaux = await appel('POST', '/api/mdp-oublie', { email: 'oubli@recette.test', reponse: 'Rex', nouveau: NOUVEAU }, { sansCookie: true, garder: false });
    const oBon = await appel('POST', '/api/mdp-oublie', { email: 'oubli@recette.test', reponse: ' medor ', nouveau: NOUVEAU, confirmation: NOUVEAU }, { sansCookie: true, garder: false });
    const ancienSess = await sess(oubli.cookie);
    const reAncien = await appel('POST', '/api/connexion', { email: 'oubli@recette.test', mdp: MDP }, { garder: false });
    const reNouveau = await appel('POST', '/api/connexion', { email: 'oubli@recette.test', mdp: NOUVEAU }, { garder: false });
    const jx36 = await appel('GET', '/api/admin/journal?action=mdp_reinitialise_par_question', undefined, { cle: CLE });
    const tr36 = JSON.stringify(jx36.json) + JSON.stringify((await appel('GET', '/api/admin/tables/utilisateurs?q=oubli', undefined, { cle: CLE })).json);
    regle('36', 'Question secrète : choisie par le compte, réponse jamais lisible, mot de passe changé avec la bonne réponse (majuscules et accents ignorés), sessions fermées, journalisé',
      qPut.statut < 300 && sQ.question === true && qLue.json.question === 'Nom de mon premier chien ?' && qInconnu.statut < 300 && !!qInconnu.json.question
        && oFaux.statut === 400 && oBon.statut < 300 && /sid=/.test(oBon.setCookie || '') && !ancienSess.utilisateur && reAncien.statut === 401 && reNouveau.statut < 300
        && tr36.includes('oubli@recette.test') && !/m[ée]dor/i.test(tr36) && !tr36.includes(NOUVEAU),
      `session.question ${sQ.question}, journal ${tr36.includes('oubli@recette.test')}, choix ${qPut.statut}, question ${qLue.statut} (inconnu ${qInconnu.statut}), mauvaise réponse ${oFaux.statut}, bonne ${oBon.statut}, ancienne session ${!!ancienSess.utilisateur}, ancien mdp ${reAncien.statut}, nouveau ${reNouveau.statut}`);

    // 37 Tarifs modifiés depuis l'Atelier (kit 1.7.0) : prix, périodes (semaine… an) et essai changés à chaud, sans redéployer
    if (haut !== paliers[0]) {
      const o0 = await appel('GET', '/api/admin/offre', undefined, { cle: CLE });
      const oSans = await appel('PUT', '/api/admin/offre', { paliers: { [haut]: { prix: { semaine: 4 } } } }, { sansCookie: true, garder: false });
      const oPeriode = await appel('PUT', '/api/admin/offre', { paliers: { [haut]: { prix: { decennie: 3 } } } }, { cle: CLE });
      const oGratuit = await appel('PUT', '/api/admin/offre', { paliers: { [paliers[0]]: { prix: { mois: 3 } } } }, { cle: CLE });
      const oVide = await appel('PUT', '/api/admin/offre', { paliers: { [haut]: { prix: {} } } }, { cle: CLE });
      const oBon = await appel('PUT', '/api/admin/offre', { paliers: { [haut]: { prix: { semaine: 4, an: 99.9 }, essaiJours: 7 } } }, { cle: CLE });
      const cat = ((await appel('GET', '/api/offre', undefined, { sansCookie: true, garder: false })).json.paliers || []).find(p => p.id === haut) || {};
      const evSem = JSON.stringify({ type: 'customer.subscription.updated', data: { object: { id: 'sub_semaine', customer: 'cus_semaine', status: 'active', cancel_at_period_end: false,
        current_period_end: t + 7 * 86400, metadata: { utilisateur_id: oubli.id, palier: haut, periode: 'semaine' } } } });
      const sSem = await brut('/api/offre/stripe', evSem, { 'Stripe-Signature': signe(evSem, STRIPE_WH) });
      const aboSem = ((await appel('GET', '/api/admin/tables/abonnements?par=50', undefined, { cle: CLE })).json.lignes || []).find(l => l.id_externe === 'sub_semaine') || {};
      const jx37 = await appel('GET', '/api/admin/journal?action=offre_modifiee', undefined, { cle: CLE });
      const oRetour = await appel('PUT', '/api/admin/offre', { paliers: null }, { cle: CLE });
      const catCode = ((await appel('GET', '/api/offre', undefined, { sansCookie: true, garder: false })).json.paliers || []).find(p => p.id === haut) || {};
      const code37 = (o0.json.code || []).find(p => p.id === haut) || {};
      const rcSem = require(path.join(racine, 'noyau/offre.js')).periodeProduit;
      regle('37', 'Tarifs modifiés depuis l’Atelier : prix, périodes (semaine à an) et essai appliqués à chaud et contrôlés, abonnement à la semaine enregistré, retour aux prix du code, journalisé',
        o0.statut === 200 && (o0.json.periodes || []).length === 5 && oSans.statut === 401 && oPeriode.statut === 400 && oGratuit.statut === 400 && oVide.statut === 400 && oBon.statut === 200
          && cat.prix && cat.prix.semaine === 4 && cat.prix.an === 99.9 && !cat.prix.mois && cat.essaiJours === 7 && JSON.stringify(cat.periodes) === '["semaine","an"]'
          && sSem < 300 && aboSem.periode === 'semaine' && (jx37.json.lignes || []).length > 0
          && oRetour.statut === 200 && oRetour.json.modifie === false && JSON.stringify(catCode.prix) === JSON.stringify(code37.prix)
          && rcSem('premium_hebdo') === 'semaine' && rcSem('fr.app.premium.trimestriel') === 'trimestre' && rcSem('premium_annuel') === 'an' && rcSem('premium_mensuel') === 'mois' && rcSem('premium_semestriel') === 'semestre',
        `lecture ${o0.statut}, sans clé ${oSans.statut}, période inconnue ${oPeriode.statut}, gratuit ${oGratuit.statut}, sans prix ${oVide.statut}, bon ${oBon.statut} → ${JSON.stringify(cat.prix)} essai ${cat.essaiJours}, `
          + `${(o0.json.periodes || []).length} périodes, proposées ${JSON.stringify(cat.periodes)}, webhook semaine ${sSem} → ${aboSem.periode}, journal ${jx37.statut} (${(jx37.json.lignes || []).length}), `
          + `retour ${oRetour.statut} (modifié ${oRetour.json.modifie}) → ${JSON.stringify(catCode.prix)} (code ${JSON.stringify(code37.prix)})`);
    }

    // 35 Capteurs du téléphone (kit 1.6.1) : fermés par défaut, ouverts un à un par APPAREIL_PERMIS
    const pp1 = (await appel('GET', '/api/sante')).entetes.get('permissions-policy') || '';
    serveur.p.kill('SIGTERM'); await new Promise(ok => serveur.p.once('exit', ok)); serveur = null;
    serveur = await lancer(Object.assign({}, ENV, { ADMIN_DEFAUT: '1', DATABASE_URL: urlBase.replace('/' + nomBase, '/' + nomBase2), APPAREIL_PERMIS: 'geolocation,payment' }));
    if (serveur.fini || serveur.delai) throw new Error('arrêt : le serveur ne redémarre pas avec APPAREIL_PERMIS');
    const pp2 = (await appel('GET', '/api/sante')).entetes.get('permissions-policy') || '';
    regle('35', 'Capteurs du téléphone : tous fermés par défaut ; APPAREIL_PERMIS n’ouvre que la position, la caméra ou le micro demandés, à l’app seule',
      /geolocation=\(\)/.test(pp1) && /camera=\(\)/.test(pp1) && /microphone=\(\)/.test(pp1) && /geolocation=\(self\)/.test(pp2) && /camera=\(\)/.test(pp2) && /payment=\(\)/.test(pp2),
      `défaut « ${pp1} », avec geolocation « ${pp2} »`);
  } catch (e) {
    regle('00', 'Recette menée jusqu’au bout', false, e.message);
  } finally {
    if (serveur && serveur.p && serveur.p.exitCode === null) { serveur.p.kill('SIGTERM'); await new Promise(ok => { serveur.p.once('exit', ok); setTimeout(ok, 6000); }); }
    const c = new pg.Client({ connectionString: urlAdmin });
    try { await c.connect(); for (const b of bases) await c.query(`drop database if exists "${b}" with (force)`); } catch (e) { console.error(`Base ${nomBase} non supprimée : ${e.message}`); } finally { await c.end().catch(() => {}); }
  }
  console.log(`Recette de bout en bout — ${racine} (base jetable ${nomBase}, supprimée)\n`);
  resultats.sort((a, b) => a.num.localeCompare(b.num)).forEach(r => console.log(`  ${r.ok ? '✓' : r.recommande ? '!' : '✗'} ${r.num} ${r.texte}${!r.ok && r.detail ? ' : ' + r.detail : ''}${!r.ok && r.recommande ? ' (recommandé)' : ''}`));
  const ko = resultats.filter(r => !r.ok && !r.recommande).length;
  console.log(ko ? `\nNon conforme : ${ko} règle(s) obligatoire(s) en échec.` : '\nConforme.');
  process.exitCode = ko ? 1 : 0;
})();
