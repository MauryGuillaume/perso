/* ecran-comprendre.js — Fiches « Comprendre » (#/comprendre, #/fiche/<id>) : pédagogie courte, sans promesse de soin. */
(function () {
  'use strict';
  const R = window.respi;
  // Contenu statique : paragraphes (texte simple) et listes. Aucune allégation médicale.
  R.FICHES = [
    { id: 'installer', titre: 'Bien s’installer', resume: 'Posture, mains, regard : une minute pour être à l’aise.', exercice: 'coherence', blocs: [
      ['p', 'Il n’y a pas de position parfaite : la meilleure est celle où vous pouvez rester quelques minutes sans y penser.'],
      ['ul', ['Assis : le dos droit sans être raide, les pieds à plat, les mains posées sur les cuisses.', 'Allongé (le soir) : sur le dos, les bras le long du corps, un oreiller sous les genoux si besoin.', 'Debout (au travail, dans une file d’attente) : les genoux légèrement fléchis, les épaules relâchées.']],
      ['p', 'Fermez les yeux si vous le souhaitez, ou posez le regard sur un point fixe. Activez la voix ou la vibration pour suivre le rythme sans regarder l’écran.']
    ] },
    { id: 'expiration', titre: 'Pourquoi une expiration longue ?', resume: 'Ce qui se passe quand on souffle plus longtemps qu’on inspire.', exercice: 'apaisante', blocs: [
      ['p', 'Quand on est agité, la respiration a tendance à devenir rapide et haute. Allonger volontairement l’expiration est une façon simple de ralentir le rythme.'],
      ['p', 'Beaucoup de personnes trouvent qu’un souffle plus long que l’inspiration les aide à se poser. C’est le principe de la respiration apaisante (4-6), du rythme progressif et du 4-7-8.'],
      ['p', 'Le bon rythme est celui qui reste confortable : si vous manquez d’air, raccourcissez les durées dans le rythme personnalisé.']
    ] },
    { id: 'coherence', titre: 'La cohérence cardiaque', resume: 'Six respirations par minute, trois fois par jour : d’où vient cette méthode.', exercice: 'coherence', blocs: [
      ['p', 'La cohérence cardiaque consiste à respirer à environ six cycles par minute : 5 secondes d’inspiration, 5 secondes d’expiration.'],
      ['p', 'On la présente souvent avec la règle « 3-6-5 » : 3 fois par jour, 6 respirations par minute, pendant 5 minutes. C’est un repère pratique pour installer une habitude, pas une obligation.'],
      ['p', 'Les rappels de Respiraly (matin, midi, soir) et l’objectif du jour sont pensés pour ce rythme.']
    ] },
    { id: 'soupir', titre: 'Le soupir, un réflexe naturel', resume: 'Deux inspirations, une longue expiration : le soupir guidé.', exercice: 'soupir', blocs: [
      ['p', 'Nous soupirons tous spontanément plusieurs fois par heure, souvent sans nous en rendre compte. Le soupir guidé reprend ce geste naturel.'],
      ['ul', ['Inspirez par le nez.', 'Ajoutez une seconde petite inspiration, toujours par le nez, pour remplir un peu plus.', 'Expirez lentement et longuement par la bouche.']],
      ['p', 'Une à deux minutes suffisent. C’est l’exercice du moment « Coup de stress ».']
    ] },
    { id: 'nez', titre: 'Respirer par le nez', resume: 'Pourquoi la plupart des exercices proposent d’inspirer par le nez.', exercice: 'coherence', blocs: [
      ['p', 'Inspirer par le nez ralentit naturellement l’entrée de l’air et rend le souffle plus régulier. L’air y est aussi réchauffé et humidifié.'],
      ['p', 'Pour l’expiration, le nez ou la bouche conviennent : la bouche (lèvres légèrement pincées) aide souvent à allonger le souffle.'],
      ['p', 'Nez bouché ? Respirez par la bouche, doucement : l’essentiel est le rythme.']
    ] },
    { id: 'prudence', titre: 'Quand s’arrêter', resume: 'Les signaux à écouter et les limites de l’app.', exercice: null, blocs: [
      ['p', 'Les exercices doivent rester confortables. Arrêtez-vous et respirez normalement si vous ressentez un vertige, des fourmillements, une gêne ou un essoufflement.'],
      ['p', 'Ne forcez jamais les rétentions (4-7-8, respiration carrée). Les femmes enceintes et les personnes qui ont un problème respiratoire ou cardiaque peuvent demander conseil à un professionnel de santé avant de pratiquer.'],
      ['p', 'Respiraly n’est pas un dispositif médical : l’app accompagne des moments de pause et ne remplace ni un diagnostic ni un traitement. En cas d’anxiété, de troubles du sommeil ou de mal-être qui durent, parlez-en à un médecin.']
    ] }
  ];

  const E = window.ECRANS_APP = window.ECRANS_APP || {};
  E.comprendre = {
    titre: 'Comprendre',
    rendre(racine) {
      const A = window.appli;
      racine.innerHTML = `<a class="retour" href="#/accueil">‹ Accueil</a><h1 class="titre">Comprendre la respiration</h1>
        <p class="doux">Des fiches de deux minutes pour pratiquer en confiance.</p>
        ${R.FICHES.map(f => `<a class="carte lien-carte" href="#/fiche/${A.esc(f.id)}"><div><b>${A.esc(f.titre)}</b><span class="doux">${A.esc(f.resume)}</span></div><span aria-hidden="true">›</span></a>`).join('')}`;
    }
  };
  E.fiche = {
    titre: 'Comprendre',
    rendre(racine, params) {
      const A = window.appli;
      const f = R.FICHES.find(x => x.id === params[0]);
      if (!f) { location.replace('#/comprendre'); return; }
      const i = R.FICHES.indexOf(f), suivante = R.FICHES[i + 1];
      racine.innerHTML = `<a class="retour" href="#/comprendre">‹ Toutes les fiches</a>
        <article class="carte fiche"><h1 class="titre">${A.esc(f.titre)}</h1>
          ${f.blocs.map(([type, contenu]) => type === 'ul' ? `<ul>${contenu.map(li => `<li>${A.esc(li)}</li>`).join('')}</ul>` : `<p>${A.esc(contenu)}</p>`).join('')}
        </article>
        ${f.exercice ? `<a class="btn btn-large" id="essayer" href="#/seance/${A.esc(f.exercice)}/2">Essayer 2 minutes : ${A.esc(R.EXERCICES[f.exercice].nom)}</a>` : ''}
        ${suivante ? `<a class="carte lien-carte" href="#/fiche/${A.esc(suivante.id)}"><div><span class="doux">Fiche suivante</span><b>${A.esc(suivante.titre)}</b></div><span aria-hidden="true">›</span></a>` : ''}`;
      const b = racine.querySelector('#essayer');
      if (b) b.onclick = () => R.son.deverrouiller();
    }
  };
})();
