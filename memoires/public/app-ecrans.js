/* app-ecrans.js — écrans de Mémoires (kit « App complète », KIT.md § 8 ; ambiance Famille et souvenirs, UNIVERS.md).
   Règles : toute donnée venue de la base passe par esc() avant innerHTML ; dates par fr.* (affichage.js) ;
   chaque formulaire par appli.formulaire ; aucune couleur en dur (jetons d'univers.css, mise en page dans app.css). */
'use strict';
(function () {
  const { api, esc, toast, formulaire, ecran, aller } = window.appli;
  const $ = s => document.querySelector(s);
  const enc = encodeURIComponent;
  const RYTHMES = { hebdo: 'Une question par semaine', quinzaine: 'Une question tous les quinze jours', libre: 'À mon rythme (sans calendrier)' };
  const THEMES = { enfance: 'Enfance', jeunesse: 'Jeunesse', amour: 'Amour', famille: 'Famille', travail: 'Travail', lieux: 'Lieux', traditions: 'Traditions', epoque: 'Époque', conseils: 'Conseils' };
  const initiales = n => String(n || '?').trim().split(/\s+/).slice(0, 2).map(m => m[0]).join('').toUpperCase();
  const duree = s => { s = Math.round(Number(s) || 0); return !s ? '' : s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}`; };
  const imagePhoto = id => `/api/photos/${enc(id)}/image`;
  const STATUTS = { en_cours: 'Transcription en cours…', echec: 'Transcription impossible', faite: 'Transcrit' };

  /** Segments du livre (Questions · Histoires · Photos · Livre). */
  const segments = (id, actif) => `<nav class="segments" aria-label="Parties du livre">${[['', 'Questions'], ['/histoires', 'Histoires'], ['/photos', 'Photos'], ['/apercu', 'Livre']]
    .map(([s, l]) => `<a href="#/livre/${esc(id)}${s}"${s === actif ? ' aria-current="page"' : ''}>${l}</a>`).join('')}</nav>`;

  /** Fichier → base64 (sans l'en-tête data:). */
  const enBase64 = blob => new Promise((ok, ko) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1] || ''); r.onerror = () => ko(new Error('Lecture du fichier impossible.')); r.readAsDataURL(blob); });
  /** Durée d'un audio, décodé en mémoire (la CSP n'autorise pas la lecture d'un blob) ; 0 si le format n'est pas décodable ici. */
  async function dureeAudio(blob) {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return 0;
      const c = new Ctx();
      const b = await c.decodeAudioData(await blob.arrayBuffer());
      c.close();
      return b.duration || 0;
    } catch (e) { return 0; }
  }
  /** Photo réduite à 1 600 px et réencodée en JPEG dans le téléphone (envoi léger, données EXIF retirées). */
  async function reduirePhoto(fichier) {
    const url = URL.createObjectURL(fichier);
    try {
      const img = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ko(new Error('Image illisible : choisis une photo JPEG, PNG ou HEIC.')); i.src = url; });
      const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.naturalWidth * k); canvas.height = Math.round(img.naturalHeight * k);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
      return await new Promise(ok => canvas.toBlob(ok, 'image/jpeg', 0.85));
    } finally { URL.revokeObjectURL(url); }
  }
  /** Le micro est-il permis sur cette page ? (le kit 1.6.0 l'interdit ; MICRO_WEB=1 du kit 1.6.1 l'ouvrira) */
  function microPermis() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return false;
    const pol = document.permissionsPolicy || document.featurePolicy;
    return pol && pol.allowsFeature ? pol.allowsFeature('microphone') : true;
  }
  /** Barres de progression : largeur posée par le script (aucun style en ligne, CSP). */
  function remplirProgres(vue) { vue.querySelectorAll('.progres > i[data-part]').forEach(i => { i.style.width = Math.max(0, Math.min(100, Number(i.dataset.part) || 0)) + '%'; }); }

  /* ======================= Mes livres (accueil) ======================= */
  ecran('#/livres', { titre: 'Mes livres', onglet: 'Livres', icone: 'accueil' }, async vue => {
    const d = await api('GET', '/api/livres');
    const prochaines = d.livres.filter(l => l.prochaine);
    const aRelire = d.livres.reduce((t, l) => t + l.a_relire, 0);
    vue.innerHTML = `<h1>Mes livres</h1>
      ${d.message ? `<p class="sous-titre">${esc(d.message)}</p>` : ''}
      <nav class="cercles" aria-label="Mes livres">
        ${d.livres.map(l => `<a href="#/livre/${esc(l.id)}">${l.photo_id ? `<img src="${esc(imagePhoto(l.photo_id))}" alt="">` : `<i aria-hidden="true">${esc(initiales(l.conteur_nom))}</i>`}<span>${esc(l.conteur_nom)}</span></a>`).join('')}
        <a class="ajout" href="#/livres/nouveau"><i aria-hidden="true">+</i><span>Ajouter</span></a>
      </nav>
      ${d.livres.length ? '' : `<div class="carte centre-texte"><div class="illustration" aria-hidden="true"></div>
        <h2>Ton premier livre de souvenirs</h2><p class="doux">Choisis des questions, pose-les à ton grand-parent en direct ou par message, et garde ses réponses dans un vrai livre.</p>
        <a class="btn btn-large" href="#/livres/nouveau">Créer un livre</a></div>`}
      ${prochaines.map(l => `<div class="carte carte-teinte"><p class="doux">${l.prochaine.prevue_le ? 'Question de la semaine' : 'Prochaine question'} pour ${esc(l.conteur_nom)}</p>
        <p class="question-carte">${esc(l.prochaine.texte)}</p>
        <div class="actions"><a class="btn" href="#/question/${esc(l.prochaine.id)}">Poser maintenant</a><a class="btn btn-secondaire" href="#/livre/${esc(l.id)}">Le livre</a></div></div>`).join('')}
      ${aRelire ? `<a class="carte carte-cliquable" href="#/a-relire"><div class="ligne"><span class="pousse"><strong>${esc(fr.pluriel(aRelire, 'histoire'))} à relire</strong><br>
        <span class="doux">Corrige le texte puis valide-le pour qu’il entre dans le livre.</span></span><span class="pastille">${esc(aRelire)}</span></div></a>` : ''}
      ${d.photos.length ? `<h2>Photos récentes</h2><div class="photos">${d.photos.map(p => `<a href="#/livre/${esc(p.livre_id)}/photos"><img src="${esc(imagePhoto(p.id))}" alt="${esc(p.legende || 'Photo')}"></a>`).join('')}</div>` : ''}
      ${d.livres.map(l => `<a class="carte carte-cliquable" href="#/livre/${esc(l.id)}"><strong>${esc(l.titre)}</strong>
        <div class="progres" aria-hidden="true"><i data-part="${esc(l.questions ? Math.round(100 * l.validees / l.questions) : 0)}"></i></div>
        <span class="doux">${esc(fr.pluriel(l.validees, 'histoire validée', 'histoires validées'))} sur ${esc(fr.pluriel(l.questions, 'question'))} · ${esc(fr.pluriel(l.photos, 'photo'))}</span></a>`).join('')}`;
    remplirProgres(vue);
  });

  /* ======================= Nouveau livre ======================= */
  ecran('#/livres/nouveau', { titre: 'Nouveau livre' }, async vue => {
    vue.innerHTML = `<p><a href="#/livres">← Mes livres</a></p><h1>Nouveau livre</h1>
      <form class="carte" id="f" novalidate>
        <label class="champ"><span>Qui va raconter ? (prénom ou surnom)</span><input name="conteur_nom" required maxlength="60" placeholder="Mamie Jeanne" autocomplete="off"></label>
        <label class="champ"><span>Titre du livre</span><input name="titre" required maxlength="100" placeholder="Les souvenirs de Mamie Jeanne"></label>
        <label class="champ"><span>Rythme des questions</span><select name="rythme">${Object.entries(RYTHMES).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label>
        <p class="doux">Pense à lui demander son accord : sa voix, ses récits et ses photos seront gardés dans ton compte, et toi seul y as accès.</p>
        <button class="btn btn-large" type="submit">Créer le livre et choisir les questions</button></form>`;
    const f = $('#f');
    f.conteur_nom.addEventListener('input', () => { if (!f.titre.dataset.touche) f.titre.value = f.conteur_nom.value ? `Les souvenirs de ${f.conteur_nom.value}` : ''; });
    f.titre.addEventListener('input', () => { f.titre.dataset.touche = '1'; });
    formulaire(f, async d => { const { livre } = await api('POST', '/api/livres', d); toast('Livre créé.'); aller(`#/livre/${enc(livre.id)}/banque`); });
  });

  /* ======================= Livre : questions (calendrier) ======================= */
  ecran('#/livre/:id', { titre: 'Livre' }, async (vue, { id }) => {
    const [{ livre }, { questions }] = await Promise.all([api('GET', `/api/livres/${enc(id)}`), api('GET', `/api/livres/${enc(id)}/questions`)]);
    const premiere = questions.find(q => !q.posee_le);
    vue.innerHTML = `<p><a href="#/livres">← Mes livres</a></p><h1>${esc(livre.titre)}</h1>
      <p class="sous-titre">Raconté par ${esc(livre.conteur_nom)} · <a href="#/livre/${esc(livre.id)}/reglages">Réglages</a></p>
      ${segments(livre.id, '')}
      <div class="carte"><div class="progres" aria-hidden="true"><i data-part="${esc(livre.questions ? Math.round(100 * livre.validees / livre.questions) : 0)}"></i></div>
        <p class="doux">${esc(fr.pluriel(livre.validees, 'histoire validée', 'histoires validées'))} · ${esc(fr.pluriel(livre.repondues, 'question répondue', 'questions répondues'))} sur ${esc(livre.questions)}</p></div>
      <div class="actions"><a class="btn" href="#/livre/${esc(livre.id)}/banque">Choisir dans la banque</a></div>
      <form class="carte" id="ajout" novalidate><label class="champ"><span>Ou écris ta propre question</span>
        <textarea name="texte" rows="2" maxlength="300" required placeholder="Raconte-moi ton premier métier."></textarea></label>
        <button class="btn btn-secondaire" type="submit">Ajouter au calendrier</button></form>
      ${questions.length ? `<ol class="liste carte questions">${questions.map((q, i) => `<li><div class="ligne">
        <a class="pousse" href="#/question/${esc(q.id)}"><strong>${esc(q.texte)}</strong><br><span class="doux">${esc(etatQuestion(q, q === premiere))}</span></a>
        <span class="ordre">${i ? `<button class="btn btn-discret" type="button" data-deplacer="haut" data-id="${esc(q.id)}" aria-label="Monter">↑</button>` : ''}${i < questions.length - 1 ? `<button class="btn btn-discret" type="button" data-deplacer="bas" data-id="${esc(q.id)}" aria-label="Descendre">↓</button>` : ''}</span>
        </div></li>`).join('')}</ol>` : '<p class="vide">Aucune question pour l’instant. Choisis-en dans la banque.</p>'}`;
    remplirProgres(vue);
    formulaire($('#ajout'), async (d, form) => { await api('POST', `/api/livres/${enc(livre.id)}/questions`, d); form.reset(); toast('Question ajoutée.'); aller(location.hash); });
    vue.querySelectorAll('[data-deplacer]').forEach(b => b.addEventListener('click', async () => {
      b.disabled = true;
      try { await api('PATCH', `/api/questions/${enc(b.dataset.id)}`, { deplacer: b.dataset.deplacer }); aller(location.hash); } catch (e) { toast(e.message, true); b.disabled = false; }
    }));
  });
  function etatQuestion(q, laProchaine) {
    if (q.validees) return fr.pluriel(q.validees, 'histoire validée', 'histoires validées');
    if (q.reponses) return `${fr.pluriel(q.reponses, 'réponse')} à relire`;
    if (q.posee_le) return `Posée ${q.canal === 'message' ? 'par message' : 'en direct'} le ${fr.date(q.posee_le, 'abrege')}, en attente de réponse`;
    if (q.prevue_le) return laProchaine ? `Semaine du ${fr.date(q.prevue_le, 'abrege')} · la prochaine` : `Semaine du ${fr.date(q.prevue_le, 'abrege')}`;
    return laProchaine ? 'La prochaine à poser' : 'À poser';
  }

  /* ======================= Banque de questions ======================= */
  ecran('#/livre/:id/banque', { titre: 'Banque de questions' }, async (vue, { id }) => {
    let theme = '';
    const choisies = new Set();
    vue.innerHTML = `<p><a href="#/livre/${esc(id)}">← Le livre</a></p><h1>Banque de questions</h1>
      <p class="sous-titre">Coche celles que tu veux poser : elles s’ajoutent au calendrier dans l’ordre.</p>
      <div class="segments themes" role="group" aria-label="Thèmes"><button type="button" data-theme="" aria-pressed="true">Toutes</button>
        ${Object.entries(THEMES).map(([k, v]) => `<button type="button" data-theme="${k}" aria-pressed="false">${v}</button>`).join('')}</div>
      <ul class="liste carte" id="banque"><li class="vide">Chargement…</li></ul>
      <div class="barre-action"><button class="btn btn-large" type="button" id="ajouter" disabled>Ajouter au calendrier</button></div>`;
    const bouton = $('#ajouter');
    const compter = () => { bouton.disabled = !choisies.size; bouton.textContent = choisies.size ? `Ajouter ${fr.pluriel(choisies.size, 'question')} au calendrier` : 'Ajouter au calendrier'; };
    async function charger() {
      const { questions } = await api('GET', `/api/banque?livre=${enc(id)}&theme=${enc(theme)}`);
      $('#banque').innerHTML = questions.length ? questions.map(q => `<li><label class="ligne case"><input type="checkbox" value="${esc(q.id)}"${choisies.has(q.id) ? ' checked' : ''}>
        <span class="pousse">${esc(q.texte)}<br><span class="doux">${esc(THEMES[q.theme] || q.theme)}</span></span></label></li>`).join('')
        : '<li class="vide">Tu as déjà pris toutes les questions de ce thème.</li>';
      $('#banque').querySelectorAll('input').forEach(c => c.addEventListener('change', () => { if (c.checked) choisies.add(c.value); else choisies.delete(c.value); compter(); }));
    }
    vue.querySelectorAll('[data-theme]').forEach(b => b.addEventListener('click', () => {
      theme = b.dataset.theme;
      vue.querySelectorAll('[data-theme]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      charger().catch(e => toast(e.message, true));
    }));
    bouton.addEventListener('click', async () => {
      bouton.disabled = true;
      try { const r = await api('POST', `/api/livres/${enc(id)}/questions`, { banque_ids: [...choisies] }); toast(`${fr.pluriel(r.questions.length, 'question ajoutée', 'questions ajoutées')}.`); aller(`#/livre/${enc(id)}`); }
      catch (e) { toast(e.message, true); bouton.disabled = false; }
    });
    await charger();
  });

  /* ======================= Poser une question (devant le grand-parent) ======================= */
  ecran('#/question/:id', { titre: 'Poser la question', pub: false }, async (vue, { id }) => {
    const d = await api('GET', `/api/questions/${enc(id)}`);
    const q = d.question;
    const micro = microPermis();
    vue.innerHTML = `<p><a href="#/livre/${esc(q.livre_id)}">← Le livre</a></p>
      <h1>Pour ${esc(q.conteur_nom)}</h1>
      ${q.posee_le ? `<p class="doux">Posée ${q.canal === 'message' ? 'par message' : 'en direct'} le ${esc(fr.date(q.posee_le, 'abrege'))}</p>` : ''}
      <p class="question-geante">${esc(q.texte)}</p>
      <div class="gros-boutons">
        ${micro ? '<button class="btn" type="button" data-panneau="enregistrer">Enregistrer</button>' : ''}
        <button class="btn${micro ? ' btn-secondaire' : ''}" type="button" data-panneau="ecrire">Écrire la réponse</button>
        <button class="btn btn-secondaire" type="button" data-panneau="importer">Importer un audio</button>
        <button class="btn btn-secondaire" type="button" id="message">Envoyer par message</button>
      </div>
      <section class="carte panneau" id="p-enregistrer" hidden><h2>Enregistrer</h2>
        <p class="doux">Pose la question, puis laisse ${esc(q.conteur_nom)} raconter. ${esc(d.audio_minutes_max)} minutes au plus.</p>
        <div class="enregistreur"><button class="rond" type="button" id="micro" aria-pressed="false">Commencer</button><p class="minuteur" id="minuteur" aria-live="polite">0:00</p></div></section>
      <form class="carte panneau" id="p-ecrire" hidden novalidate><h2>Écrire la réponse</h2>
        <label class="champ"><span>Sa réponse (tape, dicte avec le micro du clavier, ou colle son message)</span><textarea name="texte" rows="9" maxlength="20000" required></textarea></label>
        <label class="ligne case"><input type="checkbox" name="relue" value="1"><span>Le texte est prêt : le mettre directement dans le livre</span></label>
        <input type="hidden" name="canal" value="${q.canal === 'message' ? 'message' : 'direct'}">
        <button class="btn btn-large" type="submit">Enregistrer la réponse</button></form>
      <section class="carte panneau" id="p-importer" hidden><h2>Importer un audio</h2>
        <p class="doux">Une note vocale reçue sur WhatsApp ou par SMS (enregistre-la d’abord dans tes fichiers), ou un enregistrement du dictaphone. ${esc(d.audio_minutes_max)} minutes au plus.</p>
        <label class="btn btn-secondaire fichier">Choisir le fichier audio<input type="file" id="audio" accept="audio/*,.m4a,.opus,.ogg,.mp3,.wav,.aac,.webm"></label>
        <p class="doux" id="etat-import" aria-live="polite"></p></section>
      <h2>Réponses</h2>
      ${d.reponses.length ? d.reponses.map(r => `<a class="carte carte-cliquable" href="#/histoire/${esc(r.id)}">
        <div class="ligne"><span class="pousse"><strong>${esc(r.source === 'texte' ? 'Réponse écrite' : r.source === 'import' ? 'Audio importé' : 'Enregistrement')}</strong>
        <span class="doux"> · ${esc(fr.date(r.cree_le, 'abrege'))}${r.duree_s ? ' · ' + esc(duree(r.duree_s)) : ''}</span></span>
        <span class="pastille${r.relue ? ' pastille-2' : ''}">${r.relue ? 'Dans le livre' : 'À relire'}</span></div>
        <p class="extrait">${esc(r.transcription ? r.transcription.slice(0, 220) : (STATUTS[r.transcription_statut] || 'Texte à écrire en réécoutant'))}</p></a>`).join('')
      : '<p class="vide">Pas encore de réponse.</p>'}
      ${micro ? '' : '<p class="doux petit">L’enregistrement direct dans l’app arrive bientôt. En attendant, écris la réponse (le micro du clavier marche très bien) ou importe une note vocale.</p>'}`;

    const panneaux = ['enregistrer', 'ecrire', 'importer'];
    vue.querySelectorAll('[data-panneau]').forEach(b => b.addEventListener('click', () => {
      panneaux.forEach(p => { const el = $('#p-' + p); if (el) el.hidden = p !== b.dataset.panneau; });
      const el = $('#p-' + b.dataset.panneau); el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const champ = el.querySelector('textarea'); if (champ) champ.focus();
    }));

    // Par message : partage du téléphone (SMS, WhatsApp…), sinon copie dans le presse-papiers
    $('#message').addEventListener('click', async () => {
      const { conteur_nom: nom, texte: question } = q;
      const texte = `${nom}, une question pour notre livre de souvenirs :\n« ${question} »\nTu peux me répondre par écrit ou par un message vocal.`;
      try {
        if (navigator.share) await navigator.share({ text: texte });
        else { await navigator.clipboard.writeText(texte); toast('Question copiée : colle-la dans ton message.'); }
        await api('POST', `/api/questions/${enc(q.id)}/posee`, { canal: 'message' });
        $('#p-ecrire').querySelector('[name=canal]').value = 'message';
        toast('Question envoyée. Quand la réponse arrive, colle-la ou importe la note vocale.');
      } catch (e) { if (e.name !== 'AbortError') toast(e.message || 'Partage impossible.', true); }
    });

    formulaire($('#p-ecrire'), async dd => {
      const { reponse } = await api('POST', `/api/questions/${enc(q.id)}/reponses`, { texte: dd.texte, relue: !!dd.relue, canal: dd.canal });
      toast(reponse.relue ? 'Réponse ajoutée au livre.' : 'Réponse enregistrée : tu pourras la relire.');
      aller(location.hash);
    });

    async function envoyerAudio(blob, source, secondes, etat) {
      const max = d.audio_minutes_max;
      if (blob.size > max * 60 * 16000) throw new Error(`Fichier trop volumineux pour ${max} minutes.`);
      etat('Envoi…');
      const contenu = await enBase64(blob);
      const { reponse } = await api('POST', `/api/questions/${enc(q.id)}/reponses`, { contenu, duree_s: Math.round(secondes || 0), source });
      toast(reponse.transcription_lancee ? 'Audio enregistré, transcription en cours.' : 'Audio enregistré : écris le texte en le réécoutant.');
      aller(`#/histoire/${enc(reponse.id)}`);
    }
    $('#audio').addEventListener('change', async ev => {
      const f = ev.target.files[0]; if (!f) return;
      const etat = t => { $('#etat-import').textContent = t; };
      try { etat('Lecture…'); await envoyerAudio(f, 'import', await dureeAudio(f), etat); }
      catch (e) { etat(''); toast(e.message, true); ev.target.value = ''; }
    });

    // Enregistrement direct (seulement si le micro est permis)
    const bMicro = $('#micro');
    if (bMicro) {
      let rec = null, morceaux = [], debut = 0, minuterie = null, flux = null;
      const arreter = () => { if (rec && rec.state !== 'inactive') rec.stop(); };
      bMicro.addEventListener('click', async () => {
        if (rec && rec.state === 'recording') return arreter();
        try { flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
        catch (e) { toast('Micro indisponible : écris la réponse ou importe une note vocale.', true); return; }
        const type = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
        rec = new MediaRecorder(flux, Object.assign({ audioBitsPerSecond: 32000 }, type ? { mimeType: type } : {}));
        morceaux = [];
        rec.ondataavailable = e => { if (e.data && e.data.size) morceaux.push(e.data); };
        rec.onstop = async () => {
          clearInterval(minuterie); flux.getTracks().forEach(t => t.stop());
          bMicro.setAttribute('aria-pressed', 'false'); bMicro.textContent = 'Envoi…'; bMicro.disabled = true;
          const blob = new Blob(morceaux, { type: rec.mimeType || type || 'audio/webm' });
          try { await envoyerAudio(blob, 'enregistrement', (Date.now() - debut) / 1000, t => { bMicro.textContent = t; }); }
          catch (e) { toast(e.message, true); bMicro.disabled = false; bMicro.textContent = 'Recommencer'; }
        };
        rec.start(1000); debut = Date.now();
        bMicro.setAttribute('aria-pressed', 'true'); bMicro.textContent = 'J’ai fini';
        minuterie = setInterval(() => {
          const s = Math.floor((Date.now() - debut) / 1000);
          $('#minuteur').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
          if (s >= d.audio_minutes_max * 60) arreter();
        }, 500);
        window.addEventListener('hashchange', function quitter() {
          window.removeEventListener('hashchange', quitter);
          if (rec && rec.state === 'recording') { rec.onstop = null; rec.stop(); clearInterval(minuterie); flux.getTracks().forEach(t => t.stop()); }
        });
      });
    }
  });

  /* ======================= Relire une histoire ======================= */
  ecran('#/histoire/:id', { titre: 'Relire une histoire' }, async (vue, { id }) => {
    const d = await api('GET', `/api/reponses/${enc(id)}`);
    const r = d.reponse;
    vue.innerHTML = `<p><a href="#/question/${esc(r.question_id)}">← La question</a></p><h1>Relire</h1>
      <p class="sous-titre">${esc(r.conteur_nom)} · ${esc(r.livre_titre)}</p>
      <div class="carte carte-teinte"><p class="question-carte">${esc(r.question)}</p></div>
      ${r.audio_id ? `<div class="carte"><audio controls preload="metadata" src="/api/fichiers/${esc(r.audio_id)}"></audio>
        <p class="doux">${esc(r.source === 'import' ? 'Audio importé' : 'Enregistrement')}${r.duree_s ? ' · ' + esc(duree(r.duree_s)) : ''}${STATUTS[r.transcription_statut] ? ' · ' + esc(STATUTS[r.transcription_statut]) : ''}</p>
        ${d.transcription && r.transcription_statut !== 'en_cours' ? `<button class="btn btn-secondaire" type="button" id="transcrire">${r.transcription_statut === 'faite' ? 'Transcrire à nouveau' : 'Transcrire automatiquement'}</button>` : ''}</div>` : ''}
      <form class="carte" id="f" novalidate>
        <label class="champ"><span>Texte de l’histoire, tel qu’il sera imprimé</span><textarea name="transcription" rows="14" maxlength="20000"${r.audio_id ? ' placeholder="Réécoute l’audio et écris (ou dicte) ce qu’il raconte."' : ''}>${esc(r.transcription || '')}</textarea></label>
        <div class="actions"><button class="btn" type="submit" data-relue="1">${r.relue ? 'Enregistrer' : 'Valider pour le livre'}</button>
          <button class="btn btn-secondaire" type="submit" data-relue="0">${r.relue ? 'Retirer du livre' : 'Enregistrer sans valider'}</button></div></form>
      <div class="carte"><h2>Photos de cette histoire</h2>
        ${d.photos.length ? `<div class="photos-grille">${d.photos.map(p => `<figure><img src="${esc(imagePhoto(p.id))}" alt="${esc(p.legende || 'Photo')}"><figcaption>${esc(p.legende || '')}</figcaption></figure>`).join('')}</div>` : '<p class="doux">Aucune photo liée.</p>'}
        <a class="btn btn-secondaire" href="#/livre/${esc(r.livre_id)}/photos/${esc(r.question_id)}">Ajouter une photo</a></div>
      <p class="centre-texte"><button class="btn btn-discret danger" type="button" id="ecarter">Écarter cette réponse</button></p>`;
    const f = $('#f');
    let relue = r.relue;
    f.querySelectorAll('[data-relue]').forEach(b => b.addEventListener('click', () => { relue = b.dataset.relue === '1'; }));
    formulaire(f, async dd => {
      await api('PATCH', `/api/reponses/${enc(r.id)}`, { transcription: dd.transcription, relue });
      toast(relue ? 'Histoire validée : elle est dans le livre.' : 'Texte enregistré.');
      aller(`#/question/${enc(r.question_id)}`);
    });
    const bt = $('#transcrire');
    if (bt) bt.addEventListener('click', async () => {
      bt.disabled = true;
      try { await api('POST', `/api/reponses/${enc(r.id)}/transcrire`); toast('Transcription lancée.'); aller(location.hash); }
      catch (e) { if (e.statut !== 402) toast(e.message, true); bt.disabled = false; }
    });
    $('#ecarter').addEventListener('click', async () => {
      if (!window.confirm('Écarter cette réponse ? Elle sortira du livre et son audio sera effacé.')) return;
      try { await api('DELETE', `/api/reponses/${enc(r.id)}`); toast('Réponse écartée.'); aller(`#/question/${enc(r.question_id)}`); } catch (e) { toast(e.message, true); }
    });
    if (r.transcription_statut === 'en_cours') {   // vérifie toutes les 5 secondes, 2 minutes au plus
      let n = 0; const ici = location.hash;
      const t = setInterval(async () => {
        if (location.hash !== ici || ++n > 24) return clearInterval(t);
        try { const x = await api('GET', `/api/reponses/${enc(r.id)}`); if (x.reponse.transcription_statut !== 'en_cours') { clearInterval(t); aller(ici); } } catch (e) { clearInterval(t); }
      }, 5000);
    }
  });

  /* ======================= Listes d'histoires ======================= */
  function listeHistoires(reponses, avecLivre) {
    return reponses.map(r => `<a class="carte carte-cliquable" href="#/histoire/${esc(r.id)}">
      <div class="ligne"><span class="pousse"><strong>${esc(r.question)}</strong>${avecLivre ? `<br><span class="doux">${esc(r.conteur_nom)}</span>` : ''}</span>
      <span class="pastille${r.relue ? ' pastille-2' : ''}">${r.relue ? 'Dans le livre' : 'À relire'}</span></div>
      <p class="extrait">${esc(r.extrait || STATUTS[r.transcription_statut] || 'Texte à écrire en réécoutant')}</p></a>`).join('');
  }
  ecran('#/a-relire', { titre: 'À relire', onglet: 'À relire', icone: 'document' }, async vue => {
    const { reponses } = await api('GET', '/api/reponses?a_relire=1');
    vue.innerHTML = `<h1>À relire</h1><p class="sous-titre">Corrige chaque texte puis valide-le : il entre dans le livre.</p>
      ${listeHistoires(reponses, true) || '<p class="vide">Tout est relu. Pose une nouvelle question !</p>'}`;
  });
  ecran('#/livre/:id/histoires', { titre: 'Histoires' }, async (vue, { id }) => {
    const [{ livre }, { reponses }] = await Promise.all([api('GET', `/api/livres/${enc(id)}`), api('GET', `/api/reponses?livre=${enc(id)}`)]);
    vue.innerHTML = `<p><a href="#/livres">← Mes livres</a></p><h1>${esc(livre.titre)}</h1>${segments(livre.id, '/histoires')}
      ${listeHistoires(reponses, false) || '<p class="vide">Pas encore d’histoire. Pose une première question !</p>'}`;
  });

  /* ======================= Photos ======================= */
  async function ecranPhotos(vue, { id, question }) {
    const pourQuestion = question || '';
    const [{ livre }, d] = await Promise.all([api('GET', `/api/livres/${enc(id)}`), api('GET', `/api/livres/${enc(id)}/photos`)]);
    const choix = sel => `<option value="">Album (sans histoire)</option>${d.questions.map(q => `<option value="${esc(q.id)}"${q.id === sel ? ' selected' : ''}>${esc(q.texte.slice(0, 70))}</option>`).join('')}`;
    vue.innerHTML = `<p><a href="#/livres">← Mes livres</a></p><h1>${esc(livre.titre)}</h1>${segments(livre.id, '/photos')}
      <form class="carte" id="ajout" novalidate><h2>Ajouter une photo</h2>
        <label class="btn btn-secondaire fichier">Choisir une photo<input type="file" name="fichier" accept="image/*"></label>
        <p class="doux" id="choisie" aria-live="polite"></p>
        <label class="champ"><span>Légende</span><input name="legende" maxlength="300" placeholder="Mariage à Quimper, 1962"></label>
        <label class="champ"><span>Placer à côté de l’histoire</span><select name="question_id">${choix(pourQuestion)}</select></label>
        <button class="btn" type="submit">Ajouter</button></form>
      ${d.photos.length ? `<div class="photos-grille">${d.photos.map(p => `<figure class="carte">
        <img src="${esc(imagePhoto(p.id))}" alt="${esc(p.legende || 'Photo')}">
        <label class="champ"><span>Légende</span><input data-legende="${esc(p.id)}" maxlength="300" value="${esc(p.legende || '')}"></label>
        <label class="champ"><span>Histoire</span><select data-question="${esc(p.id)}">${choix(p.question_id)}</select></label>
        <button class="btn btn-discret danger" type="button" data-supprimer="${esc(p.id)}">Supprimer</button></figure>`).join('')}</div>`
      : '<p class="vide">Pas encore de photo. Les photos de famille donnent vie au livre.</p>'}`;
    const form = $('#ajout');
    form.fichier.addEventListener('change', () => { $('#choisie').textContent = form.fichier.files[0] ? form.fichier.files[0].name : ''; });
    formulaire(form, async dd => {
      const f = form.fichier.files[0];
      if (!f) throw new Error('Choisis d’abord une photo.');
      const jpeg = await reduirePhoto(f);
      await api('POST', `/api/livres/${enc(id)}/photos`, { contenu: await enBase64(jpeg), legende: dd.legende, question_id: dd.question_id || null });
      toast('Photo ajoutée.'); aller(location.hash);
    });
    vue.querySelectorAll('[data-legende]').forEach(i => i.addEventListener('change', () => api('PATCH', `/api/photos/${enc(i.dataset.legende)}`, { legende: i.value }).then(() => toast('Légende enregistrée.')).catch(e => toast(e.message, true))));
    vue.querySelectorAll('[data-question]').forEach(s => s.addEventListener('change', () => api('PATCH', `/api/photos/${enc(s.dataset.question)}`, { question_id: s.value || null }).then(() => toast('Photo placée.')).catch(e => toast(e.message, true))));
    vue.querySelectorAll('[data-supprimer]').forEach(b => b.addEventListener('click', async () => {
      if (!window.confirm('Supprimer cette photo du livre ?')) return;
      try { await api('DELETE', `/api/photos/${enc(b.dataset.supprimer)}`); toast('Photo supprimée.'); aller(location.hash); } catch (e) { toast(e.message, true); }
    }));
  }
  ecran('#/livre/:id/photos', { titre: 'Photos' }, ecranPhotos);
  ecran('#/livre/:id/photos/:question', { titre: 'Photos' }, ecranPhotos);

  /* ======================= Aperçu du livre et PDF ======================= */
  ecran('#/livre/:id/apercu', { titre: 'Aperçu du livre' }, async (vue, { id }) => {
    const d = await api('GET', `/api/livres/${enc(id)}/apercu`);
    const placees = new Set();
    const fig = p => { placees.add(p.id); return `<figure><img src="${esc(imagePhoto(p.id))}" alt="${esc(p.legende || 'Photo')}">${p.legende ? `<figcaption>${esc(p.legende)}</figcaption>` : ''}</figure>`; };
    const histoires = d.histoires.map(h => `<article class="carte page-livre"><h2>${esc(h.question)}</h2>
      ${String(h.texte || '').split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}
      ${d.photos.filter(p => p.question_id === h.id).map(fig).join('')}</article>`).join('');
    const album = d.photos.filter(p => !placees.has(p.id));
    vue.innerHTML = `<p><a href="#/livres">← Mes livres</a></p><h1>${esc(d.livre.titre)}</h1>${segments(d.livre.id, '/apercu')}
      <div class="actions"><button class="btn" type="button" id="pdf"${d.histoires.length || d.photos.length ? '' : ' disabled'}>Télécharger le PDF</button>
        <a class="btn btn-secondaire" href="#/livre/${esc(d.livre.id)}/commander">Faire imprimer</a></div>
      <article class="carte page-livre couverture"><p class="titre-livre">${esc(d.livre.titre)}</p><p>Racontés par ${esc(d.livre.conteur_nom)}</p>${d.auteur ? `<p class="doux">Recueillis par ${esc(d.auteur)}</p>` : ''}</article>
      ${histoires || '<p class="vide">Le livre est encore vide : relis et valide une première histoire.</p>'}
      ${album.length ? `<article class="carte page-livre"><h2>Album</h2>${album.map(fig).join('')}</article>` : ''}
      ${d.mention ? '<p class="doux centre-texte petit">Dernière page : « Fait avec Mémoires » (retirée avec Premium).</p>' : ''}`;
    $('#pdf').addEventListener('click', async ev => {
      const b = ev.currentTarget; b.disabled = true; b.textContent = 'Mise en page…';
      try {
        const res = await fetch(`/api/livres/${enc(id)}/pdf`, { method: 'POST', credentials: 'same-origin', headers: { 'X-Appli': '1' } });
        if (!res.ok) { const e = await res.json().catch(() => ({})); const statut = res.status; throw new Error(e.erreur || `Erreur ${statut}`); }
        const url = URL.createObjectURL(await res.blob());
        const a = document.createElement('a');
        a.href = url; a.download = ((res.headers.get('Content-Disposition') || '').match(/filename="([^"]+)"/) || [])[1] || 'livre.pdf';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        toast('PDF prêt.');
      } catch (e) { toast(e.message, true); }
      finally { b.disabled = false; b.textContent = 'Télécharger le PDF'; }
    });
  });

  /* ======================= Commander (V1 : conseils pour faire imprimer) ======================= */
  ecran('#/livre/:id/commander', { titre: 'Commander' }, async (vue, { id }) => {
    vue.innerHTML = `<p><a href="#/livre/${esc(id)}/apercu">← Aperçu du livre</a></p><h1>Faire imprimer le livre</h1>
      <div class="carte carte-teinte"><span class="pastille">Bientôt</span><p>La commande du livre imprimé directement dans Mémoires arrive bientôt.</p></div>
      <div class="carte"><h2>En attendant, en 3 étapes</h2><ol class="etapes">
        <li><strong>Télécharge le PDF</strong> depuis l’aperçu du livre (format A5, 14,8 × 21 cm).</li>
        <li><strong>Choisis un imprimeur en ligne</strong> de livres photo ou de livres à l’unité, et dépose le PDF comme « intérieur ». Compte environ 20 à 35 € pour un exemplaire relié.</li>
        <li><strong>Commande d’abord un exemplaire</strong> pour vérifier les photos et les couleurs, puis les autres pour la famille.</li></ol>
        <a class="btn" href="#/livre/${esc(id)}/apercu">Aller à l’aperçu</a></div>`;
  });

  /* ======================= Réglages du livre ======================= */
  ecran('#/livre/:id/reglages', { titre: 'Réglages du livre' }, async (vue, { id }) => {
    const { livre } = await api('GET', `/api/livres/${enc(id)}`);
    vue.innerHTML = `<p><a href="#/livre/${esc(id)}">← Le livre</a></p><h1>Réglages du livre</h1>
      <form class="carte" id="f" novalidate>
        <label class="champ"><span>Titre du livre</span><input name="titre" required maxlength="100" value="${esc(livre.titre)}"></label>
        <label class="champ"><span>Prénom ou surnom du conteur</span><input name="conteur_nom" required maxlength="60" value="${esc(livre.conteur_nom)}"></label>
        <label class="champ"><span>Rythme des questions</span><select name="rythme">${Object.entries(RYTHMES).map(([k, v]) => `<option value="${k}"${k === livre.rythme ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
        <label class="champ"><span>Livre terminé pour le</span><input name="fin_prevue_le" type="date" value="${esc(livre.fin_prevue_le ? fr.dateIso(livre.fin_prevue_le) : '')}"></label>
        <button class="btn" type="submit">Enregistrer</button></form>
      <div class="carte"><h2>Retirer le livre</h2><p class="doux">Il disparaît de ta liste et sera effacé définitivement au bout de 12 mois, avec ses enregistrements et ses photos.</p>
        <button class="btn btn-secondaire danger" type="button" id="retirer">Retirer ce livre</button></div>`;
    formulaire($('#f'), async d => { await api('PATCH', `/api/livres/${enc(id)}`, d); toast('Livre enregistré.'); aller(`#/livre/${enc(id)}`); });
    $('#retirer').addEventListener('click', async () => {
      if (!window.confirm('Retirer ce livre ?')) return;
      try { await api('DELETE', `/api/livres/${enc(id)}`); toast('Livre retiré.'); aller('#/livres'); } catch (e) { toast(e.message, true); }
    });
  });

  ecran('#/compte', { titre: 'Mon compte', onglet: 'Compte', icone: 'compte' }, null);   // écran du socle
})();
