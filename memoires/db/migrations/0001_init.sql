-- 0001_init.sql — tables de Mémoires (modèle validé le 27/11/2026, voir CADRAGE.md).
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).

-- ---------- livres ----------
create table if not exists livres (
  id uuid primary key default gen_random_uuid(),
  proprietaire_id uuid not null references utilisateurs(id) on delete cascade,
  titre text not null check (length(titre) between 1 and 100),
  conteur_nom text not null check (length(conteur_nom) between 1 and 60),
  rythme text not null default 'hebdo' check (rythme in ('hebdo', 'quinzaine', 'libre')),
  debut_le date not null default current_date,
  fin_prevue_le date check (fin_prevue_le is null or fin_prevue_le >= debut_le),
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists livres_proprietaire_id_idx on livres (proprietaire_id);
comment on table livres is 'Livres de souvenirs : un proche pose des questions à un grand-parent (le conteur)';
comment on column livres.proprietaire_id is 'Compte du proche qui crée le livre et pose les questions';
comment on column livres.titre is 'Titre du livre (« Les souvenirs de Mamie Jeanne »)';
comment on column livres.conteur_nom is 'Prénom ou surnom du grand-parent qui raconte';
comment on column livres.rythme is 'Calendrier des questions : hebdo (une par semaine), quinzaine, libre (sans calendrier)';
comment on column livres.debut_le is 'Début du calendrier des questions';
comment on column livres.fin_prevue_le is 'Date visée pour terminer le livre (un an après le début par défaut)';
comment on column livres.archive_le is 'Livre retiré par le proche ; null = en cours (effacé au bout de livres_retires_mois)';
drop trigger if exists livres_modifie_le on livres;
create trigger livres_modifie_le before update on livres for each row execute function maj_modifie_le();

-- ---------- banque_questions ----------
create table if not exists banque_questions (
  id uuid primary key default gen_random_uuid(),
  theme text not null check (theme in ('enfance', 'jeunesse', 'amour', 'famille', 'travail', 'lieux', 'traditions', 'epoque', 'conseils')),
  texte text not null unique check (length(texte) between 1 and 300),
  ordre integer not null default 0,
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists banque_questions_theme_ordre_idx on banque_questions (theme, ordre);
comment on table banque_questions is 'Questions prêtes, rangées par thème, proposées à la création d''un livre';
comment on column banque_questions.theme is 'enfance, jeunesse, amour, famille, travail, lieux, traditions, epoque ou conseils';
comment on column banque_questions.ordre is 'Ordre d''affichage dans le thème';
comment on column banque_questions.actif is 'Décocher pour ne plus proposer la question (sans l''effacer)';
drop trigger if exists banque_questions_modifie_le on banque_questions;
create trigger banque_questions_modifie_le before update on banque_questions for each row execute function maj_modifie_le();

-- ---------- questions ----------
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  livre_id uuid not null references livres(id) on delete cascade,
  texte text not null check (length(texte) between 1 and 300),
  banque_id uuid references banque_questions(id) on delete set null,
  ordre integer not null default 0,
  prevue_le date,
  posee_le timestamptz,
  canal text check (canal in ('direct', 'message')),
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists questions_livre_id_ordre_idx on questions (livre_id, ordre);
create index if not exists questions_livre_id_prevue_le_idx on questions (livre_id, prevue_le);
create index if not exists questions_banque_id_idx on questions (banque_id);
comment on table questions is 'Questions d''un livre, dans l''ordre du calendrier';
comment on column questions.texte is 'Texte de la question, modifiable par le proche';
comment on column questions.banque_id is 'Question de la banque dont elle vient (évite les doublons)';
comment on column questions.ordre is 'Ordre dans le livre et dans le calendrier';
comment on column questions.prevue_le is 'Semaine prévue par le rythme du livre ; vide en rythme libre';
comment on column questions.posee_le is 'Quand la question a été posée (en direct ou envoyée par message)';
comment on column questions.canal is 'Comment elle a été posée : direct ou message';
comment on column questions.archive_le is 'Question retirée du livre ; null = active';
drop trigger if exists questions_modifie_le on questions;
create trigger questions_modifie_le before update on questions for each row execute function maj_modifie_le();

-- ---------- fichiers ----------
create table if not exists fichiers (
  id uuid primary key default gen_random_uuid(),
  livre_id uuid not null references livres(id) on delete cascade,
  type text not null check (type in ('audio', 'photo')),
  mime text not null check (mime in ('audio/webm', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/mpeg', 'audio/wav', 'image/jpeg')),
  taille integer not null check (taille > 0),
  contenu bytea not null,
  cree_le timestamptz not null default now()
);
create index if not exists fichiers_livre_id_idx on fichiers (livre_id);
comment on table fichiers is 'Enregistrements audio et photos des livres, stockés dans la base';
comment on column fichiers.type is 'audio ou photo';
comment on column fichiers.mime is 'Format du fichier (vérifié aussi sur ses premiers octets)';
comment on column fichiers.taille is 'Taille en octets';
comment on column fichiers.contenu is 'Contenu du fichier (jamais renvoyé dans les listes)';

-- ---------- reponses ----------
create table if not exists reponses (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references questions(id) on delete cascade,
  source text not null default 'texte' check (source in ('texte', 'import', 'enregistrement')),
  audio_id uuid references fichiers(id) on delete set null,
  duree_s integer not null default 0 check (duree_s >= 0),
  transcription text check (transcription is null or length(transcription) <= 20000),
  transcription_statut text not null default 'aucune' check (transcription_statut in ('aucune', 'en_cours', 'faite', 'echec')),
  relue boolean not null default false,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists reponses_question_id_cree_le_idx on reponses (question_id, cree_le);
create index if not exists reponses_audio_id_idx on reponses (audio_id);
comment on table reponses is 'Réponses du grand-parent : texte saisi ou audio (importé ou enregistré), puis relu';
comment on column reponses.source is 'texte (saisi, dicté ou collé), import (note vocale, dictaphone) ou enregistrement (dans l''app)';
comment on column reponses.audio_id is 'Enregistrement audio de la réponse ; vide pour une réponse en texte';
comment on column reponses.duree_s is 'Durée de l''audio en secondes';
comment on column reponses.transcription is 'Texte de l''histoire (saisi ou transcrit), corrigé par le proche';
comment on column reponses.transcription_statut is 'Transcription automatique : aucune, en_cours, faite ou echec';
comment on column reponses.relue is 'Le proche a validé le texte : la réponse entre dans le livre';
comment on column reponses.archive_le is 'Réponse écartée du livre ; null = gardée';
drop trigger if exists reponses_modifie_le on reponses;
create trigger reponses_modifie_le before update on reponses for each row execute function maj_modifie_le();

-- ---------- photos ----------
create table if not exists photos (
  id uuid primary key default gen_random_uuid(),
  livre_id uuid not null references livres(id) on delete cascade,
  fichier_id uuid not null references fichiers(id) on delete cascade,
  legende text check (legende is null or length(legende) <= 300),
  question_id uuid references questions(id) on delete set null,
  ordre integer not null default 0,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists photos_livre_id_ordre_idx on photos (livre_id, ordre);
create index if not exists photos_fichier_id_idx on photos (fichier_id);
create index if not exists photos_question_id_idx on photos (question_id);
comment on table photos is 'Photos du livre, avec leur légende';
comment on column photos.fichier_id is 'Image JPEG (réduite par le téléphone avant l''envoi)';
comment on column photos.legende is 'Légende imprimée sous la photo';
comment on column photos.question_id is 'Histoire à côté de laquelle la photo est placée dans le livre';
comment on column photos.ordre is 'Ordre des photos';
drop trigger if exists photos_modifie_le on photos;
create trigger photos_modifie_le before update on photos for each row execute function maj_modifie_le();

-- ---------- banque de questions de départ ----------
insert into banque_questions (theme, ordre, texte) values
  ('enfance', 1, 'Où es-tu né, et comment était la maison de ton enfance ?'),
  ('enfance', 2, 'Quel est ton plus beau souvenir d''école ?'),
  ('enfance', 3, 'À quoi jouais-tu quand tu étais petit, et avec qui ?'),
  ('enfance', 4, 'Quelle bêtise d''enfant te fait encore sourire aujourd''hui ?'),
  ('enfance', 5, 'Qu''est-ce qu''on mangeait à la maison quand tu étais enfant ?'),
  ('enfance', 6, 'Qui était ton meilleur ami d''enfance ? Que faisiez-vous ensemble ?'),
  ('enfance', 7, 'Que voulais-tu faire plus tard, quand tu étais petit ?'),
  ('jeunesse', 1, 'Comment occupais-tu tes dimanches quand tu avais vingt ans ?'),
  ('jeunesse', 2, 'Quelle musique écoutais-tu, et où allais-tu danser ?'),
  ('jeunesse', 3, 'Raconte-moi ton premier voyage loin de chez toi.'),
  ('jeunesse', 4, 'Quelle a été ta première grande fierté ?'),
  ('jeunesse', 5, 'Comment as-tu appris à conduire, ou à faire du vélo ?'),
  ('jeunesse', 6, 'Quel film ou quel livre t''a marqué quand tu étais jeune ?'),
  ('amour', 1, 'Comment as-tu rencontré ton grand amour ?'),
  ('amour', 2, 'Raconte-moi votre premier rendez-vous.'),
  ('amour', 3, 'Comment s''est passé ton mariage, ou le jour où vous avez décidé de vivre ensemble ?'),
  ('amour', 4, 'Qu''est-ce qui t''a fait tomber amoureux ?'),
  ('amour', 5, 'Quel est le secret d''un couple qui dure, selon toi ?'),
  ('amour', 6, 'Quel souvenir à deux aimerais-tu qu''on garde ?'),
  ('famille', 1, 'Parle-moi de tes parents : qui étaient-ils, que faisaient-ils ?'),
  ('famille', 2, 'Tu avais des frères et sœurs ? Raconte-moi un souvenir avec eux.'),
  ('famille', 3, 'Comment as-tu vécu la naissance de ton premier enfant ?'),
  ('famille', 4, 'Quelle histoire de famille raconte-t-on à chaque repas ?'),
  ('famille', 5, 'Qu''as-tu ressenti en devenant grand-parent ?'),
  ('famille', 6, 'Quel trait de caractère retrouves-tu chez tes petits-enfants ?'),
  ('famille', 7, 'Qui, dans la famille, t''a le plus appris ?'),
  ('travail', 1, 'Quel a été ton premier métier, et comment l''as-tu trouvé ?'),
  ('travail', 2, 'Raconte-moi une journée de travail ordinaire.'),
  ('travail', 3, 'Quel collègue ou quel patron t''a marqué, et pourquoi ?'),
  ('travail', 4, 'De quoi es-tu le plus fier dans ta vie professionnelle ?'),
  ('travail', 5, 'Combien gagnais-tu à tes débuts, et que pouvais-tu t''acheter ?'),
  ('travail', 6, 'Si tu avais pu faire un autre métier, lequel aurais-tu choisi ?'),
  ('lieux', 1, 'Dans quelles villes ou quels villages as-tu vécu ?'),
  ('lieux', 2, 'Quel endroit te manque le plus aujourd''hui ?'),
  ('lieux', 3, 'Raconte-moi les vacances dont tu te souviens le mieux.'),
  ('lieux', 4, 'Comment était ton quartier : les commerces, les voisins ?'),
  ('lieux', 5, 'Y a-t-il un endroit où tu aimerais retourner une dernière fois ?'),
  ('lieux', 6, 'Quelle maison as-tu préférée parmi toutes celles où tu as habité ?'),
  ('traditions', 1, 'Comment fêtait-on Noël quand tu étais enfant ?'),
  ('traditions', 2, 'Quelle recette de famille aimerais-tu nous transmettre ?'),
  ('traditions', 3, 'Quelles chansons chantait-on à la maison ?'),
  ('traditions', 4, 'Y avait-il des expressions ou des mots de patois dans ta famille ?'),
  ('traditions', 5, 'Comment se passaient les anniversaires et les grandes fêtes ?'),
  ('traditions', 6, 'Quel objet de famille a une histoire particulière ?'),
  ('epoque', 1, 'Quel grand événement de l''histoire as-tu vécu, et où étais-tu ce jour-là ?'),
  ('epoque', 2, 'Quelle invention a le plus changé ta vie ?'),
  ('epoque', 3, 'Comment était la vie sans téléphone portable ni internet ?'),
  ('epoque', 4, 'Quand as-tu vu la télévision pour la première fois ?'),
  ('epoque', 5, 'Qu''est-ce qui coûtait cher autrefois et qui ne coûte presque plus rien ?'),
  ('epoque', 6, 'Qu''est-ce qui était mieux avant, et qu''est-ce qui est mieux maintenant ?'),
  ('conseils', 1, 'Quel conseil donnerais-tu à tes petits-enfants pour être heureux ?'),
  ('conseils', 2, 'Quelle a été la décision la plus importante de ta vie ?'),
  ('conseils', 3, 'Qu''aurais-tu aimé savoir à vingt ans ?'),
  ('conseils', 4, 'De quoi es-tu le plus reconnaissant ?'),
  ('conseils', 5, 'Comment as-tu traversé les moments difficiles ?'),
  ('conseils', 6, 'Qu''aimerais-tu qu''on retienne de toi ?'),
  ('conseils', 7, 'Quel est le plus beau compliment qu''on t''ait fait ?'),
  ('conseils', 8, 'Si tu pouvais revivre une journée de ta vie, laquelle choisirais-tu ?')
on conflict (texte) do nothing;
