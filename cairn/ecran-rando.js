/* ecran-rando.js — Cairn : En randonnée (#/rando/<id> ou #/rando/libre) : suivi de position, enregistrement de la sortie,
   position sur la trace et le profil, alerte hors trace, mode économie, écran gardé allumé. */
(function () {
  'use strict';
  const C = window.cairn, A = window.appli;
  const g = () => C.geo;
  const K = window.CAIRN_CONFIG;
  const E = window.ECRANS_APP = window.ECRANS_APP || {};
  const CARDINAUX = ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'];
  const cap = (a, b) => { const r = Math.PI / 180, y = Math.sin((b.lon - a.lon) * r) * Math.cos(b.lat * r), x = Math.cos(a.lat * r) * Math.sin(b.lat * r) - Math.sin(a.lat * r) * Math.cos(b.lat * r) * Math.cos((b.lon - a.lon) * r); return (Math.atan2(y, x) / r + 360) % 360; };

  E.rando = {
    titre: 'En randonnée', parent: 'accueil', plein: true,
    async rendre(racine, [id]) {
      const tour = A.tour();
      const libre = !id || id === 'libre';
      const [it, enCoursTrouvee] = await Promise.all([libre ? null : C.itineraire(id), C.sortieEnCours()]);
      if (A.tour() !== tour) return;
      if (!libre && !it) { racine.innerHTML = `<div class="vue-interne"><h1>Introuvable</h1><p class="carte">Cet itinéraire n'existe plus. <a href="#/itineraires">Mes itinéraires</a></p></div>`; return; }
      let enCours = enCoursTrouvee;
      if (enCours && (enCours.itineraire_id || 'libre') !== (libre ? 'libre' : it.id)) {
        // Une autre sortie n'est pas terminée : on la propose d'abord
        racine.innerHTML = `<div class="vue-interne"><h1>Sortie en cours</h1><div class="carte"><p>« ${A.esc(enCours.nom)} » n'est pas terminée (${g().km(enCours.distance)}).</p>
          <div class="actions"><a class="btn" href="#/rando/${encodeURIComponent(enCours.itineraire_id || 'libre')}">${A.icone('jouer')}La reprendre</a><button type="button" class="btn btn-secondaire" data-terminer>Terminer et enregistrer</button></div></div></div>`;
        racine.querySelector('[data-terminer]').onclick = async () => {
          enCours.en_cours = false; enCours.fin = enCours.fin || (enCours.points.length ? enCours.points[enCours.points.length - 1].t : new Date().toISOString());
          await C.enregistrerSortie(enCours); A.router();
        };
        return;
      }
      await C.ui.avertissement();
      if (A.tour() !== tour) return;

      const r = C.reglages();
      const seuil = r.seuil_hors_trace || 50;
      const cumuls = it ? g().cumuls(it.points) : null;
      let economie = !!r.economie;
      let sortie = enCours; // null tant qu'on n'a pas démarré
      let etat = sortie ? (sortie.reprise ? 'marche' : 'pause') : 'pret';
      let derniere = null, dernierIndex = null, fait = 0, horsDepuis = null, alerte = false, arriveeDite = false, suivre = true, derniereSauvegarde = 0;

      racine.innerHTML = `<h1 class="sr">En randonnée${it ? ' : ' + A.esc(it.nom) : ''}</h1>
        <div class="rando">
          <div class="rando-carte" data-carte role="region" aria-label="Carte de suivi"></div>
          <div class="rando-panneau">
            <div class="hors-trace" data-hors role="alert" hidden></div>
            <div class="rando-titre"><b>${it ? A.esc(it.nom) : 'Sortie libre'}</b><span class="pastille" data-gps>GPS…</span></div>
            <div class="rando-chiffres" data-chiffres></div>
            <div class="actions rando-actions" data-actions></div>
            ${it ? '<div class="rando-profil" data-profil></div>' : ''}
            <p class="securite securite-petit">${A.icone('alerte')}<span>Garde une carte papier. Urgence : 112.</span></p>
          </div>
        </div>`;
      const m = C.carte.creer(racine.querySelector('[data-carte]'));
      const pos = C.carte.position(m);
      if (it) { C.carte.ligne(m, it.points, 'trace-itineraire'); C.carte.extremites(m, it.points); C.carte.cadrer(m, it.points, 30); }
      const ligneSortie = L.polyline([], { className: 'trace-sortie', weight: 4, interactive: false }).addTo(m);
      if (sortie) ligneSortie.setLatLngs(sortie.points.map(p => [p.lat, p.lon]));
      m.on('dragstart', () => { suivre = false; majActions(); });
      const profil = it ? C.ui.profil(racine.querySelector('[data-profil]'), it.points, { garder: true }) : null;
      const elChiffres = racine.querySelector('[data-chiffres]'), elActions = racine.querySelector('[data-actions]'), elGps = racine.querySelector('[data-gps]'), elHors = racine.querySelector('[data-hors]');

      const duree = () => sortie ? (sortie.duree_acc || 0) + (sortie.reprise ? (Date.now() - new Date(sortie.reprise).getTime()) / 1000 : 0) : 0;
      function majChiffres() {
        const d = sortie ? sortie.distance || 0 : 0, t = duree();
        const alt = derniere && derniere.ele != null ? g().metres(derniere.ele) : '–';
        const cases = it ? [
          ['Temps', g().chrono(t)], ['Fait', g().km(fait)], ['Reste', g().km(Math.max(0, it.distance - fait))],
          ['Altitude', alt], ['D+ fait', sortie ? g().metres(sortie.denivele ? sortie.denivele.plus : 0) : '–'], ['Fin estimée', finEstimee()]
        ] : [['Temps', g().chrono(t)], ['Distance', g().km(d)], ['Vitesse moy.', g().vitesse(d, t)], ['Altitude', alt], ['D+', sortie ? g().metres(sortie.denivele ? sortie.denivele.plus : 0) : '–'], ['Points', sortie ? sortie.points.length : 0]];
        elChiffres.innerHTML = cases.map(([l, v]) => `<div><span class="doux">${l}</span><b>${A.esc(v)}</b></div>`).join('');
        if (profil) profil.majFait(fait);
      }
      function finEstimee() {
        if (!it || !sortie) return g().duree(it ? it.duree_estimee : null);
        const reste = it.distance - fait;
        // D+ restant approché au prorata ; Naismith pour le reste
        const min = g().naismith(Math.max(0, reste), it.denivele.plus * Math.max(0, reste) / Math.max(1, it.distance), C.reglages().rythme);
        return new Date(Date.now() + min * 60000).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
      }
      function majActions() {
        const html = etat === 'pret'
          ? `<button type="button" class="btn btn-large" data-demarrer>${A.icone('jouer')}Démarrer</button>`
          : `<button type="button" class="btn" data-pause>${etat === 'marche' ? A.icone('pause') + 'Pause' : A.icone('jouer') + 'Reprendre'}</button>
             <button type="button" class="btn btn-secondaire" data-terminer>${A.icone('arret')}Terminer</button>`;
        elActions.innerHTML = html + `<button type="button" class="btn btn-discret" data-eco aria-pressed="${economie}">${A.icone('batterie')}Économie</button>
          ${suivre ? '' : `<button type="button" class="btn btn-discret" data-recentrer>${A.icone('viseur')}Recentrer</button>`}`;
        const b = s => elActions.querySelector(s);
        if (b('[data-demarrer]')) b('[data-demarrer]').onclick = demarrer;
        if (b('[data-pause]')) b('[data-pause]').onclick = basculerPause;
        if (b('[data-terminer]')) b('[data-terminer]').onclick = terminer;
        b('[data-eco]').onclick = () => { economie = !economie; C.regler({ economie }); appliquerEco(); relancerGps(); majActions(); A.toast(economie ? 'Mode économie : carte masquée, une position toutes les 10 s.' : 'Mode normal.'); };
        if (b('[data-recentrer]')) b('[data-recentrer]').onclick = () => { suivre = true; if (derniere) m.setView([derniere.lat, derniere.lon], Math.max(m.getZoom(), 15)); majActions(); };
      }
      function appliquerEco() { racine.querySelector('.rando').classList.toggle('economie', economie); if (!economie) setTimeout(() => m.invalidateSize(), 50); }

      async function demarrer() {
        C.gps.preparerSon();
        const maintenant = new Date().toISOString();
        sortie = { id: C.id('s'), itineraire_id: it ? it.id : null, nom: it ? it.nom : `Sortie du ${new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`,
          points: [], debut: maintenant, fin: null, duree_acc: 0, reprise: maintenant, en_cours: true, distance: 0, denivele: { plus: 0, moins: 0 } };
        etat = 'marche';
        if (derniere && derniere.precision <= 50) sortie.points.push(derniere);
        await sauver(true);
        majActions(); majChiffres();
        A.toast(C.gps.verrouPossible() ? 'C’est parti ! L’écran reste allumé pendant la sortie.' : 'C’est parti ! Garde l’écran allumé : sinon le suivi s’arrête.');
      }
      async function basculerPause() {
        C.gps.preparerSon();
        if (etat === 'marche') { sortie.duree_acc = duree(); sortie.reprise = null; etat = 'pause'; }
        else { sortie.reprise = new Date().toISOString(); etat = 'marche'; }
        await sauver(true); majActions();
      }
      async function terminer() {
        if (!await A.confirmer('Terminer la sortie ?', `${g().km(sortie.distance)} en ${g().chrono(duree())}. Ta trace sera enregistrée.`, 'Terminer')) return;
        sortie.duree_acc = duree(); sortie.reprise = null; sortie.duree = Math.round(sortie.duree_acc); sortie.en_cours = false;
        sortie.fin = new Date().toISOString(); etat = 'fini';
        if (sortie.points.length > 1 && navigator.onLine) {
          // Altitudes du GPS peu fiables : on prend celles de l'IGN si le réseau le permet (sinon on garde le GPS)
          const copie = sortie.points.map(p => Object.assign({}, p, { ele: null }));
          try { A.toast('Calcul du dénivelé…'); await C.ign.completerAltitudes(copie); sortie.points = copie; } catch (e) { /* on garde les altitudes du GPS */ }
        }
        const s = await C.enregistrerSortie(sortie);
        A.toast(`Bravo ! ${g().km(s.distance)} et ${s.denivele.plus} m de D+.`);
        location.hash = '#/sortie/' + encodeURIComponent(s.id);
      }
      async function sauver(forcer) {
        if (!sortie || etat === 'fini') return;
        if (!forcer && Date.now() - derniereSauvegarde < 30000) return;
        derniereSauvegarde = Date.now();
        try { sortie = Object.assign(sortie, await C.enregistrerSortie(sortie)); } catch (e) { A.toast(e.message); }
      }

      /* ---------- Positions ---------- */
      function surPosition(p) {
        derniere = p;
        elGps.textContent = p.precision <= 20 ? 'GPS précis' : p.precision <= 60 ? `GPS ± ${Math.round(p.precision)} m` : 'GPS faible';
        elGps.className = 'pastille ' + (p.precision <= 20 ? 'pastille-succes' : p.precision <= 60 ? '' : 'pastille-alerte');
        pos.maj(p);
        if (suivre && !economie) m.setView([p.lat, p.lon], Math.max(m.getZoom(), 15), { animate: false });
        if (etat === 'marche' && p.precision <= 50) {
          const der = sortie.points[sortie.points.length - 1];
          if (!der || g().distance(der, p) >= (economie ? 20 : 8)) {
            sortie.points.push({ lat: p.lat, lon: p.lon, ele: p.ele != null ? Math.round(p.ele * 10) / 10 : null, t: p.t, precision: Math.round(p.precision) });
            if (der) sortie.distance = (sortie.distance || 0) + g().distance(der, p);
            if (sortie.points.length % 10 === 0) sortie.denivele = g().denivele(sortie.points, 6);
            ligneSortie.addLatLng([p.lat, p.lon]);
          }
          sauver(false);
        }
        if (it && p.precision <= 100) {
          const st = g().surTrace(p, it.points, cumuls, dernierIndex);
          dernierIndex = st.index;
          fait = st.fait;
          if (profil) { profil.majFait(fait); profil.montrer(st.index); }
          surveiller(st, p);
          if (!arriveeDite && sortie && it.distance - fait < 60 && g().distance(p, it.points[it.points.length - 1]) < 60 && sortie.distance > it.distance * 0.5) {
            arriveeDite = true; C.gps.bip(1); A.toast('Arrivée ! Bravo, termine ta sortie pour l’enregistrer.');
          }
        }
        majChiffres();
      }
      function surveiller(st, p) {
        if (etat === 'pret' && !sortie) { horsDepuis = null; return; }
        if (st.ecart > seuil && p.precision < seuil) {
          if (horsDepuis == null) horsDepuis = Date.now();
          if (!alerte && Date.now() - horsDepuis >= K.DELAI_HORS_TRACE_S * 1000) { alerte = true; C.gps.bip(3); }
          if (alerte) {
            const s = it.points[st.index], e = it.points[Math.min(st.index + 1, it.points.length - 1)];
            const cible = g().distance(p, s) < g().distance(p, e) ? s : e;
            elHors.hidden = false;
            elHors.innerHTML = `${A.icone('alerte')}<span><b>Tu t'écartes de la trace : ${Math.round(st.ecart)} m.</b> Elle est vers le ${CARDINAUX[Math.round(cap(p, cible) / 45) % 8]}.</span>`;
          }
        } else if (st.ecart <= seuil * 0.8) {
          if (alerte) A.toast('Te revoilà sur la trace. Bien joué !');
          horsDepuis = null; alerte = false; elHors.hidden = true;
        }
      }
      let stopGps = null;
      function relancerGps() {
        if (stopGps) stopGps();
        let dejaDit = false;
        stopGps = C.gps.suivre({ economie }, surPosition, (msg, refus) => {
          elGps.textContent = refus ? 'Position refusée' : 'Signal faible';
          elGps.className = 'pastille ' + (refus ? 'pastille-danger' : 'pastille-alerte');
          if (refus || !derniere) { if (!dejaDit) A.toast(msg); dejaDit = true; }
        });
      }

      appliquerEco(); majActions(); majChiffres(); relancerGps();
      C.gps.garderAllume(true);
      const minuteur = setInterval(() => { if (etat === 'marche') majChiffres(); }, 1000);
      const cache = () => { if (document.visibilityState === 'hidden') sauver(true); };
      document.addEventListener('visibilitychange', cache);
      window.addEventListener('pagehide', cache);
      if (sortie && etat === 'marche') A.toast('Sortie reprise.');

      return () => {
        clearInterval(minuteur);
        if (stopGps) stopGps();
        C.gps.garderAllume(false);
        document.removeEventListener('visibilitychange', cache);
        window.removeEventListener('pagehide', cache);
        if (sortie && etat !== 'fini') sauver(true);
        m.remove();
      };
    }
  };
})();
