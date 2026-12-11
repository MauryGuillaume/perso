-- 0001_init.sql — tables de Quizio (cadrage validé le 27/11/2026, voir README).
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).
-- Les packs Quizio et leurs questions sont chargés au démarrage depuis db/questions/*.json (app/app.js → demarrage).

create table if not exists quiz (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid references utilisateurs(id) on delete cascade,
  code text unique check (code ~ '^[a-z0-9-]{2,40}$'),
  sorte text not null default 'perso' check (sorte in ('pack', 'perso')),
  titre text not null check (length(titre) between 1 and 80),
  theme text not null check (length(theme) between 1 and 40),
  description text check (length(description) <= 200),
  icone text not null default 'etoile' check (icone in ('etoile', 'coeur', 'cinema', 'musique', 'anime', 'mode', 'people', 'serie', 'sport', 'monde', 'manette', 'maison')),
  public boolean not null default false,
  origine text not null default 'manuel' check (origine in ('quizio', 'manuel', 'ia')),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'pret')),
  ordre integer not null default 0,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint quiz_pack_sans_auteur check ((sorte = 'pack') = (auteur_id is null)),
  constraint quiz_pack_code check (sorte = 'perso' or code is not null)
);
create index if not exists quiz_auteur_id_idx on quiz (auteur_id, modifie_le desc);
create index if not exists quiz_sorte_idx on quiz (sorte, statut, ordre);
comment on table quiz is 'Quiz : packs Quizio (thèmes, sans auteur) et quiz personnels des hôtes';
comment on column quiz.auteur_id is 'Compte qui a écrit le quiz ; vide pour un pack Quizio';
comment on column quiz.code is 'Code stable d''un pack (cinema, musique…) : sert au chargement des fichiers de questions';
comment on column quiz.sorte is 'pack (thème Quizio) ou perso (quiz écrit par un hôte)';
comment on column quiz.theme is 'Thème affiché dans les cercles de l''accueil';
comment on column quiz.icone is 'Pictogramme du thème';
comment on column quiz.public is 'Réservé pour plus tard : quiz partagé avec tous (faux en V1)';
comment on column quiz.origine is 'quizio (pack), manuel (écrit à la main) ou ia (brouillon généré, à relire)';
comment on column quiz.statut is 'brouillon ou pret (jouable : 5 questions relues au moins)';
comment on column quiz.ordre is 'Ordre des packs ; les premiers sont ceux de l''offre Gratuite (limite themes)';
comment on column quiz.archive_le is 'Retiré sans effacer l''historique ; null = actif';
drop trigger if exists quiz_modifie_le on quiz;
create trigger quiz_modifie_le before update on quiz for each row execute function maj_modifie_le();

create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references quiz(id) on delete cascade,
  cle text unique check (cle ~ '^[a-z0-9-]{2,60}$'),
  ordre integer not null default 0,
  texte text not null check (length(texte) between 5 and 220),
  choix jsonb not null check (jsonb_typeof(choix) = 'array' and jsonb_array_length(choix) between 2 and 4),
  bonne smallint not null check (bonne >= 0 and bonne <= 3),
  difficulte text not null default 'moyen' check (difficulte in ('facile', 'moyen', 'difficile')),
  explication text check (length(explication) <= 240),
  image text,
  annee smallint check (annee between 2000 and 2100),
  echantillon boolean not null default false,
  verifiee boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint questions_bonne_dans_choix check (bonne < jsonb_array_length(choix))
);
create index if not exists questions_quiz_id_idx on questions (quiz_id, ordre);
create index if not exists questions_quiz_difficulte_idx on questions (quiz_id, difficulte);
create index if not exists questions_echantillon_idx on questions (quiz_id) where echantillon;
comment on table questions is 'Questions à choix multiples d''un quiz';
comment on column questions.cle is 'Identifiant stable d''une question de pack (cinema-0001) ; vide pour un quiz personnel';
comment on column questions.ordre is 'Ordre dans le quiz';
comment on column questions.texte is 'La question';
comment on column questions.choix is 'Tableau JSON de 2 à 4 réponses proposées';
comment on column questions.bonne is 'Rang de la bonne réponse dans choix (0 = la première)';
comment on column questions.difficulte is 'facile, moyen ou difficile : sert au tirage de la partie';
comment on column questions.explication is 'Montrée après la réponse';
comment on column questions.image is 'Réservé pour plus tard (images dans les questions), vide en V1';
comment on column questions.annee is 'Année où la réponse était vraie (actualité, people, mode) : à rafraîchir';
comment on column questions.echantillon is 'Fait partie de l''échantillon fixe de l''offre Gratuite (limite questions)';
comment on column questions.verifiee is 'Faux pour une question proposée par l''IA tant que l''auteur ne l''a pas relue';
drop trigger if exists questions_modifie_le on questions;
create trigger questions_modifie_le before update on questions for each row execute function maj_modifie_le();

create table if not exists parties (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid references quiz(id) on delete set null,
  titre text not null check (length(titre) between 1 and 80),
  hote_id uuid not null references utilisateurs(id) on delete cascade,
  code text not null check (code ~ '^[0-9]{4}$'),
  etat text not null default 'attente' check (etat in ('attente', 'question', 'correction', 'terminee', 'abandonnee')),
  format text not null default 'choix' check (format in ('choix', 'buzzer')),
  nb_equipes smallint not null default 0 check (nb_equipes = 0 or nb_equipes between 2 and 4),
  difficulte text not null default 'melange' check (difficulte in ('facile', 'moyen', 'difficile', 'melange')),
  nb_questions smallint not null default 10 check (nb_questions between 3 and 30),
  duree_s smallint not null default 20 check (duree_s between 10 and 60),
  tirage jsonb not null default '[]' check (jsonb_typeof(tirage) = 'array'),
  question_num smallint not null default 0 check (question_num >= 0),
  question_fin_le timestamptz,
  hote_joue boolean not null default true,
  demarre_le timestamptz,
  termine_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists parties_quiz_id_idx on parties (quiz_id);
create index if not exists parties_hote_id_idx on parties (hote_id, cree_le desc);
create index if not exists parties_etat_idx on parties (etat, modifie_le);
create unique index if not exists parties_code_en_cours_uidx on parties (code) where etat in ('attente', 'question', 'correction');
comment on table parties is 'Parties lancées par un hôte : salon, questions en direct, classement';
comment on column parties.quiz_id is 'Quiz joué (vide s''il a été supprimé depuis)';
comment on column parties.hote_id is 'Compte qui a lancé et mène la partie';
comment on column parties.code is 'Code à 4 chiffres que tapent les joueurs, unique parmi les parties en cours';
comment on column parties.etat is 'attente (salon), question, correction, terminee ou abandonnee';
comment on column parties.format is 'choix (tout le monde répond) ou buzzer (le plus rapide répond)';
comment on column parties.nb_equipes is '0 = chacun pour soi ; 2 à 4 = mode équipes';
comment on column parties.difficulte is 'Difficulté des questions tirées (melange = toutes)';
comment on column parties.nb_questions is 'Nombre de questions de la partie';
comment on column parties.duree_s is 'Chrono de chaque question, en secondes';
comment on column parties.tirage is 'Identifiants des questions tirées au départ, dans l''ordre';
comment on column parties.question_num is 'Question en cours (0 = salon d''attente)';
comment on column parties.question_fin_le is 'Fin du chrono de la question en cours (heure du serveur)';
comment on column parties.hote_joue is 'L''hôte répond aussi depuis son écran';
comment on column parties.demarre_le is 'Début de la première question';
comment on column parties.termine_le is 'Fin de la partie';
drop trigger if exists parties_modifie_le on parties;
create trigger parties_modifie_le before update on parties for each row execute function maj_modifie_le();

create table if not exists joueurs_partie (
  id uuid primary key default gen_random_uuid(),
  partie_id uuid not null references parties(id) on delete cascade,
  pseudo text not null check (length(pseudo) between 1 and 20),
  avatar text not null default 'chat' check (avatar in ('chat', 'chien', 'lapin', 'renard', 'ours', 'panda', 'koala', 'tigre', 'lion', 'grenouille', 'singe', 'chouette')),
  equipe smallint check (equipe between 1 and 4),
  score integer not null default 0 check (score >= 0),
  compte_id uuid references utilisateurs(id) on delete set null,
  jeton_empreinte text not null,
  exclu boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists joueurs_partie_pseudo_uidx on joueurs_partie (partie_id, lower(pseudo));
create index if not exists joueurs_partie_compte_id_idx on joueurs_partie (compte_id);
create unique index if not exists joueurs_partie_jeton_uidx on joueurs_partie (jeton_empreinte, partie_id);
comment on table joueurs_partie is 'Joueurs d''une partie (sans compte : un pseudo et un avatar)';
comment on column joueurs_partie.pseudo is 'Pseudo choisi en rejoignant, unique dans la partie';
comment on column joueurs_partie.avatar is 'Animal affiché à côté du pseudo';
comment on column joueurs_partie.equipe is 'Équipe (1 à 4) en mode équipes ; vide sinon';
comment on column joueurs_partie.score is 'Points cumulés';
comment on column joueurs_partie.compte_id is 'Compte lié : l''hôte qui joue, ou un joueur connecté';
comment on column joueurs_partie.jeton_empreinte is 'Empreinte SHA-256 du jeton du joueur (cookie) ; le jeton lui-même n''est jamais gardé ; le même joueur le garde quand l''hôte relance une partie';
comment on column joueurs_partie.exclu is 'Retiré de la partie par l''hôte';
drop trigger if exists joueurs_partie_modifie_le on joueurs_partie;
create trigger joueurs_partie_modifie_le before update on joueurs_partie for each row execute function maj_modifie_le();

create table if not exists reponses (
  id uuid primary key default gen_random_uuid(),
  joueur_id uuid not null references joueurs_partie(id) on delete cascade,
  partie_id uuid not null references parties(id) on delete cascade,
  question_id uuid not null references questions(id) on delete cascade,
  choix smallint check (choix between 0 and 3),
  correcte boolean not null,
  temps_ms integer not null check (temps_ms >= 0),
  points integer not null default 0,
  cree_le timestamptz not null default now(),
  unique (joueur_id, question_id)
);
create index if not exists reponses_partie_question_idx on reponses (partie_id, question_id);
create index if not exists reponses_question_id_idx on reponses (question_id);
comment on table reponses is 'Réponses des joueurs : une par joueur et par question (une seule tentative au buzzer)';
comment on column reponses.choix is 'Rang de la réponse choisie ; vide = temps écoulé au buzzer';
comment on column reponses.correcte is 'Bonne réponse';
comment on column reponses.temps_ms is 'Temps de réponse mesuré par le serveur, en millisecondes';
comment on column reponses.points is 'Points gagnés (négatifs pour une erreur au buzzer)';

create table if not exists usage_ia (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  jour date not null,
  generations integer not null default 0 check (generations >= 0),
  ia_entree integer not null default 0 check (ia_entree >= 0),
  ia_sortie integer not null default 0 check (ia_sortie >= 0),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (compte_id, jour)
);
create index if not exists usage_ia_jour_idx on usage_ia (jour);
comment on table usage_ia is 'Brouillons de quiz demandés à l''IA, par compte et par jour (garde-fou du coût)';
comment on column usage_ia.jour is 'Jour à l''heure de FUSEAU';
comment on column usage_ia.generations is 'Brouillons générés ce jour-là';
comment on column usage_ia.ia_entree is 'Jetons envoyés à l''IA (coût réel)';
comment on column usage_ia.ia_sortie is 'Jetons reçus de l''IA (coût réel)';
drop trigger if exists usage_ia_modifie_le on usage_ia;
create trigger usage_ia_modifie_le before update on usage_ia for each row execute function maj_modifie_le();
