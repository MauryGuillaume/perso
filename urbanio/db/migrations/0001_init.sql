-- 0001_init.sql — tables d'Urbanio (cadrage validé le 10/12/2026). Conventions : KIT.md § 9.
-- Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction. maj_modifie_le() vient du socle.
-- Coordonnées en numeric(9,6) (≈ 10 cm), jamais en float. Aucune position d'équipe n'est gardée : seulement la distance.

-- ========== Cercles (ton modèle « groupes ») ==========
create table if not exists groupes (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 2 and 60),
  code_invitation text not null unique check (code_invitation ~ '^[A-HJ-NP-Z2-9]{8}$'),
  proprietaire_id uuid references utilisateurs(id) on delete set null,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists groupes_proprietaire_id_idx on groupes (proprietaire_id);
comment on table groupes is 'Cercles : une école, un office de tourisme, une famille… ses animateurs coéditent ses parcours';
comment on column groupes.code_invitation is 'Code à 8 caractères pour rejoindre le cercle (régénérable)';
comment on column groupes.proprietaire_id is 'Compte qui a créé le cercle';
comment on column groupes.archive_le is 'Cercle fermé (null = actif)';
drop trigger if exists groupes_modifie_le on groupes;
create trigger groupes_modifie_le before update on groupes for each row execute function maj_modifie_le();

create table if not exists membres (
  id uuid primary key default gen_random_uuid(),
  groupe_id uuid not null references groupes(id) on delete cascade,
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  role text not null default 'membre' check (role in ('animateur', 'membre')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (groupe_id, compte_id)
);
create index if not exists membres_compte_id_idx on membres (compte_id);
comment on table membres is 'Comptes membres d''un cercle';
comment on column membres.role is 'animateur : édite les parcours du cercle, invite et retire ; membre : lance les parcours du cercle';
drop trigger if exists membres_modifie_le on membres;
create trigger membres_modifie_le before update on membres for each row execute function maj_modifie_le();

-- ========== Parcours (ton modèle « jeu_de_piste_urbain ») ==========
create table if not exists parcours (
  id uuid primary key default gen_random_uuid(),
  groupe_id uuid references groupes(id) on delete set null,
  auteur_id uuid references utilisateurs(id) on delete set null,
  titre text not null check (length(titre) between 2 and 80),
  description text check (length(description) <= 1000),
  ville text check (length(ville) <= 60),
  mode text not null default 'classique' check (mode in ('classique', 'anniversaire')),
  prenom_fete text check (length(prenom_fete) <= 30),
  age_fete integer check (age_fete between 3 and 14),
  fin_diplome boolean not null default true,
  fin_lot text check (length(fin_lot) <= 200),
  statut text not null default 'brouillon' check (statut in ('brouillon', 'pret', 'public', 'retire')),
  code_partage text not null unique check (code_partage ~ '^[A-HJ-NP-Z2-9]{6}$'),
  duree_min integer check (duree_min between 10 and 480),
  depart_lat numeric(9,6) check (depart_lat between -90 and 90),
  depart_lng numeric(9,6) check (depart_lng between -180 and 180),
  note_moyenne numeric(3,2) not null default 0 check (note_moyenne between 0 and 5),
  nb_notes integer not null default 0 check (nb_notes >= 0),
  publie_le timestamptz,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists parcours_groupe_id_idx on parcours (groupe_id);
create index if not exists parcours_auteur_id_idx on parcours (auteur_id);
create index if not exists parcours_statut_note_idx on parcours (statut, note_moyenne desc);
create index if not exists parcours_ville_idx on parcours (lower(ville));
comment on table parcours is 'Jeux de piste : étapes sur une carte, énigmes et indices (ta table jeu_de_piste_urbain)';
comment on column parcours.groupe_id is 'Cercle qui partage le parcours (null = parcours personnel)';
comment on column parcours.auteur_id is 'Compte qui a créé le parcours (vidé si le compte est supprimé)';
comment on column parcours.description is 'Présentation du parcours (remplace « contenu »)';
comment on column parcours.ville is 'Ville ou quartier, pour la recherche des parcours publics';
comment on column parcours.mode is 'classique, ou anniversaire : indices gratuits, pas de classement, fin « Trésor trouvé ! »';
comment on column parcours.prenom_fete is 'Mode anniversaire : prénom de l''enfant fêté (facultatif)';
comment on column parcours.age_fete is 'Mode anniversaire : âge fêté (facultatif)';
comment on column parcours.fin_diplome is 'Mode anniversaire : diplôme à imprimer pour chaque équipe à la fin';
comment on column parcours.fin_lot is 'Mode anniversaire : lot à réclamer affiché à la fin (« Montre cet écran à papa… »)';
comment on column parcours.statut is 'brouillon, pret (jouable), public (dans Explorer), retire (retiré par la modération)';
comment on column parcours.code_partage is 'Code à 6 caractères : un autre compte lance ou copie ce parcours';
comment on column parcours.duree_min is 'Durée annoncée, en minutes';
comment on column parcours.depart_lat is 'Latitude de la 1re étape (recherche « près de moi »)';
comment on column parcours.depart_lng is 'Longitude de la 1re étape';
comment on column parcours.note_moyenne is 'Moyenne des étoiles (parcours publics), mise à jour à chaque note';
comment on column parcours.nb_notes is 'Nombre de notes';
comment on column parcours.publie_le is 'Date de mise en public';
comment on column parcours.archive_le is 'Parcours archivé (on n''efface pas un parcours déjà joué)';
drop trigger if exists parcours_modifie_le on parcours;
create trigger parcours_modifie_le before update on parcours for each row execute function maj_modifie_le();

create table if not exists etapes (
  id uuid primary key default gen_random_uuid(),
  parcours_id uuid not null references parcours(id) on delete cascade,
  ordre integer not null check (ordre >= 1),
  titre text not null check (length(titre) between 1 and 60),
  enigme text not null check (length(enigme) between 1 and 1000),
  reponse text check (length(reponse) <= 60),
  latitude numeric(9,6) not null check (latitude between -90 and 90),
  longitude numeric(9,6) not null check (longitude between -180 and 180),
  rayon_m integer not null default 30 check (rayon_m between 15 and 200),
  validation text not null default 'gps' check (validation in ('gps', 'photo')),
  consigne_photo text check (length(consigne_photo) <= 200),
  affichage text not null default 'zone' check (affichage in ('point', 'zone', 'cache')),
  points integer not null default 100 check (points between 0 and 1000),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint etapes_parcours_ordre_uniq unique (parcours_id, ordre) deferrable initially deferred
);
comment on table etapes is 'Étapes d''un parcours, jouées dans l''ordre';
comment on column etapes.ordre is 'Rang de l''étape (1, 2, 3…)';
comment on column etapes.enigme is 'Texte montré à l''équipe';
comment on column etapes.reponse is 'Réponse attendue (majuscules, accents et espaces ignorés) ; null = pas de question';
comment on column etapes.latitude is 'Lieu de l''étape';
comment on column etapes.rayon_m is 'Distance acceptée pour valider par GPS, en mètres';
comment on column etapes.validation is 'gps (être sur place) ou photo (Premium)';
comment on column etapes.consigne_photo is 'Ce que la photo doit montrer';
comment on column etapes.affichage is 'Sur la carte du joueur : point (lieu exact), zone (cercle de 150 m), cache (distance seule)';
comment on column etapes.points is 'Points gagnés en validant l''étape';
drop trigger if exists etapes_modifie_le on etapes;
create trigger etapes_modifie_le before update on etapes for each row execute function maj_modifie_le();

create table if not exists indices (
  id uuid primary key default gen_random_uuid(),
  etape_id uuid not null references etapes(id) on delete cascade,
  ordre integer not null check (ordre between 1 and 3),
  texte text not null check (length(texte) between 1 and 300),
  cout_points integer not null default 20 check (cout_points between 0 and 1000),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (etape_id, ordre)
);
comment on table indices is 'Indices d''une étape (3 au plus), achetés en points';
comment on column indices.cout_points is 'Points retirés à l''équipe qui l''achète (0 en mode anniversaire)';
drop trigger if exists indices_modifie_le on indices;
create trigger indices_modifie_le before update on indices for each row execute function maj_modifie_le();

-- ========== Parties et équipes (sans compte) ==========
create table if not exists parties (
  id uuid primary key default gen_random_uuid(),
  parcours_id uuid not null references parcours(id) on delete restrict,
  organisateur_id uuid not null references utilisateurs(id) on delete cascade,
  code text not null check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  statut text not null default 'attente' check (statut in ('attente', 'en_cours', 'terminee')),
  equipes_max integer not null default 2 check (equipes_max between 1 and 20),
  classement_visible boolean not null default true,
  debut_le timestamptz,
  fin_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists parties_parcours_id_idx on parties (parcours_id);
create index if not exists parties_organisateur_id_idx on parties (organisateur_id, statut);
create unique index if not exists parties_code_uidx on parties (code) where statut <> 'terminee';
create index if not exists parties_fin_le_idx on parties (fin_le);
comment on table parties is 'Une partie jouée sur un parcours : les équipes la rejoignent avec son code';
comment on column parties.organisateur_id is 'Compte qui a lancé la partie et la suit';
comment on column parties.code is 'Code à 6 caractères donné aux équipes (unique tant que la partie n''est pas terminée)';
comment on column parties.statut is 'attente (les équipes arrivent), en_cours, terminee';
comment on column parties.equipes_max is 'Nombre d''équipes accepté (limité par le palier de l''organisateur)';
comment on column parties.classement_visible is 'Les équipes voient le classement (false en mode anniversaire)';
comment on column parties.debut_le is 'Départ donné';
comment on column parties.fin_le is 'Fin de la partie (sert à la purge)';
drop trigger if exists parties_modifie_le on parties;
create trigger parties_modifie_le before update on parties for each row execute function maj_modifie_le();

create table if not exists equipes (
  id uuid primary key default gen_random_uuid(),
  partie_id uuid not null references parties(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 30),
  emoji text not null default '🦊' check (emoji in ('🦊', '🐻', '🐼', '🦁', '🐯', '🐸', '🐙', '🦄', '🐝', '🦉', '🐬', '🐢', '🚀', '⭐', '🌈', '🔥')),
  jeton_empreinte text not null unique,
  points integer not null default 0,
  etape_courante integer not null default 1 check (etape_courante >= 1),
  derniere_validation_le timestamptz,
  termine_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists equipes_partie_nom_uidx on equipes (partie_id, lower(nom));
create index if not exists equipes_partie_points_idx on equipes (partie_id, points desc);
comment on table equipes is 'Équipes d''une partie : un téléphone chacune, sans compte';
comment on column equipes.emoji is 'Emblème de l''équipe';
comment on column equipes.jeton_empreinte is 'Empreinte SHA-256 du jeton secret gardé par le téléphone de l''équipe';
comment on column equipes.points is 'Points (étapes validées moins indices achetés)';
comment on column equipes.etape_courante is 'Rang de l''étape à trouver';
comment on column equipes.derniere_validation_le is 'Départage à points égaux';
comment on column equipes.termine_le is 'Arrivée à la dernière étape';
drop trigger if exists equipes_modifie_le on equipes;
create trigger equipes_modifie_le before update on equipes for each row execute function maj_modifie_le();

create table if not exists validations (
  id uuid primary key default gen_random_uuid(),
  equipe_id uuid not null references equipes(id) on delete cascade,
  etape_id uuid not null references etapes(id) on delete cascade,
  mode text not null check (mode in ('gps', 'photo', 'organisateur')),
  distance_m integer check (distance_m >= 0),
  precision_m integer check (precision_m >= 0),
  photo_cle text check (length(photo_cle) <= 200),
  statut text not null default 'validee' check (statut in ('validee', 'a_verifier', 'refusee')),
  points integer not null default 0,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (equipe_id, etape_id)
);
create index if not exists validations_etape_id_idx on validations (etape_id);
create index if not exists validations_statut_idx on validations (statut);
comment on table validations is 'Étapes validées par les équipes';
comment on column validations.mode is 'gps, photo, ou organisateur (validée à la main quand le GPS est capricieux)';
comment on column validations.distance_m is 'Distance à l''étape au moment de la validation (seule trace de position gardée)';
comment on column validations.precision_m is 'Précision annoncée par le téléphone, en mètres';
comment on column validations.photo_cle is 'Clé de la photo sur le stockage (effacée avec la photo)';
comment on column validations.statut is 'validee, a_verifier, refusee (photo refusée par l''organisateur : points retirés)';
comment on column validations.points is 'Points gagnés';
drop trigger if exists validations_modifie_le on validations;
create trigger validations_modifie_le before update on validations for each row execute function maj_modifie_le();

create table if not exists indices_utilises (
  id uuid primary key default gen_random_uuid(),
  equipe_id uuid not null references equipes(id) on delete cascade,
  indice_id uuid not null references indices(id) on delete cascade,
  cout_points integer not null default 0 check (cout_points >= 0),
  cree_le timestamptz not null default now(),
  unique (equipe_id, indice_id)
);
create index if not exists indices_utilises_indice_id_idx on indices_utilises (indice_id);
comment on table indices_utilises is 'Indices achetés par les équipes';
comment on column indices_utilises.cout_points is 'Coût payé au moment de l''achat';

-- ========== Parcours publics : notes et signalements ==========
create table if not exists notes (
  id uuid primary key default gen_random_uuid(),
  parcours_id uuid not null references parcours(id) on delete cascade,
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  etoiles integer not null check (etoiles between 1 and 5),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (parcours_id, compte_id)
);
create index if not exists notes_compte_id_idx on notes (compte_id);
comment on table notes is 'Étoiles données aux parcours publics (une note par compte, sans commentaire)';
drop trigger if exists notes_modifie_le on notes;
create trigger notes_modifie_le before update on notes for each row execute function maj_modifie_le();

create table if not exists signalements (
  id uuid primary key default gen_random_uuid(),
  parcours_id uuid not null references parcours(id) on delete cascade,
  auteur_id uuid references utilisateurs(id) on delete set null,
  motif text not null check (motif in ('dangereux', 'inapproprie', 'prive', 'droits', 'autre')),
  detail text check (length(detail) <= 500),
  statut text not null default 'ouvert' check (statut in ('ouvert', 'retenu', 'rejete')),
  decision text check (length(decision) <= 500),
  traite_par uuid references utilisateurs(id) on delete set null,
  traite_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists signalements_parcours_auteur_uidx on signalements (parcours_id, auteur_id);
create index if not exists signalements_auteur_id_idx on signalements (auteur_id);
create index if not exists signalements_traite_par_idx on signalements (traite_par);
create index if not exists signalements_statut_idx on signalements (statut);
comment on table signalements is 'Signalements de parcours publics (DSA) : traités par un modérateur';
comment on column signalements.parcours_id is 'Parcours signalé (ta colonne « cible »)';
comment on column signalements.motif is 'dangereux (lieu ou consigne), inapproprie, prive (propriété privée), droits (droits d''auteur), autre';
comment on column signalements.statut is 'ouvert, retenu (parcours retiré), rejete';
comment on column signalements.decision is 'Motif de la décision, montré à l''auteur du parcours';
comment on column signalements.traite_par is 'Modérateur qui a décidé';
drop trigger if exists signalements_modifie_le on signalements;
create trigger signalements_modifie_le before update on signalements for each row execute function maj_modifie_le();

-- ========== Descriptions complémentaires ==========
comment on column etapes.longitude is 'Longitude du lieu de l''étape (degrés, WGS84)';
comment on column indices.ordre is 'Rang de l''indice dans l''étape (1 à 3), du plus léger au plus fort';
comment on column indices.texte is 'Texte de l''indice, montré à l''équipe qui l''achète';
comment on column notes.etoiles is 'Note de 1 à 5 étoiles donnée au parcours public';
comment on column signalements.detail is 'Précision libre de l''auteur du signalement (effacée avec son compte)';
comment on column signalements.traite_le is 'Date de la décision de modération';
