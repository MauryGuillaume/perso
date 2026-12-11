-- 0001_init.sql — tables de Dozo : catalogue des défis et des cures, doses du jour, cures suivies, tribus, réactions,
-- préférences, appareils de notification et notifications envoyées.
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).
-- Tout ce qui appartient à un compte pointe vers utilisateurs en « on delete cascade » : supprimer un compte efface tout.
-- Le catalogue (défis et cures) est rempli par 0002_catalogue.sql.

/* ---------- cures : programmes de 7 ou 21 jours sur un thème (Premium) ---------- */
create table if not exists cures (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]{3,40}$'),
  titre text not null check (length(titre) between 1 and 80),
  description text not null check (length(description) between 1 and 400),
  emoji text not null default '💊' check (length(emoji) <= 8),
  jours integer not null check (jours between 3 and 31),
  ordre integer not null default 0,
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
comment on table cures is 'Cures : programmes de 7 ou 21 jours sur un thème ; pendant une cure, la dose du jour vient de la cure (Premium)';
comment on column cures.code is 'Identifiant stable de la cure (anti-ecrans, confiance…)';
comment on column cures.jours is 'Durée de la cure en jours : un défi par jour (defis.cure_jour de 1 à jours)';
comment on column cures.ordre is 'Ordre d’affichage dans la liste des cures';
comment on column cures.actif is 'false = cure retirée du catalogue (les cures en cours vont au bout)';
drop trigger if exists cures_modifie_le on cures;
create trigger cures_modifie_le before update on cures for each row execute function maj_modifie_le();

/* ---------- defis : le catalogue des doses ---------- */
create table if not exists defis (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z0-9-]{3,40}$'),
  univers text not null check (univers in ('lien', 'calme', 'corps', 'curiosite', 'maison', 'planete', 'audace', 'gratitude')),
  niveau integer not null default 1 check (niveau between 1 and 3),
  texte text not null check (length(texte) between 5 and 220),
  astuce text check (length(astuce) <= 260),
  moment text not null default 'tous' check (moment in ('tous', 'semaine', 'weekend')),
  cure_id uuid references cures(id) on delete cascade,
  cure_jour integer check (cure_jour between 1 and 31),
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check ((cure_id is null) = (cure_jour is null))
);
create index if not exists defis_tirage_idx on defis (univers, niveau) where actif and cure_id is null;
create unique index if not exists defis_cure_jour_idx on defis (cure_id, cure_jour) where cure_id is not null;
comment on table defis is 'Catalogue des défis (une « dose » = un défi de 2 à 15 minutes), rédigés et relus à la main';
comment on column defis.code is 'Identifiant stable du défi (lien-001…), pour les mises à jour du catalogue';
comment on column defis.univers is 'lien, calme, corps, curiosite, maison, planete, audace ou gratitude';
comment on column defis.niveau is '1 = dose légère (2 min), 2 = normale (10 min), 3 = forte (un peu de courage)';
comment on column defis.astuce is 'Coup de pouce affiché sous le défi';
comment on column defis.moment is 'tous les jours, seulement en semaine (lundi-vendredi) ou seulement le week-end';
comment on column defis.cure_id is 'Défi d’une cure (hors tirage ordinaire) ; null = défi du tirage quotidien';
comment on column defis.cure_jour is 'Jour de la cure (1 = premier jour)';
comment on column defis.actif is 'false = retiré du tirage (gardé pour l’historique des doses)';
drop trigger if exists defis_modifie_le on defis;
create trigger defis_modifie_le before update on defis for each row execute function maj_modifie_le();

/* ---------- tribus : amis, famille, collègues qui reçoivent la même dose ---------- */
create table if not exists tribus (
  id uuid primary key default gen_random_uuid(),
  nom text not null check (length(nom) between 1 and 40),
  code text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  cree_par uuid references utilisateurs(id) on delete set null,
  max_membres integer not null default 2 check (max_membres between 2 and 50),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists tribus_cree_par_idx on tribus (cree_par);
comment on table tribus is 'Tribus : un groupe (duo, famille, amis, collègues) qui reçoit la même dose le même jour';
comment on column tribus.code is 'Code d’invitation de 8 caractères (lettres et chiffres sans ambiguïté)';
comment on column tribus.cree_par is 'Compte qui a créé la tribu (null s’il a été supprimé)';
comment on column tribus.max_membres is 'Taille maximale, fixée par l’offre du créateur : 2 (duo, Gratuit) ou 10 (Premium)';
drop trigger if exists tribus_modifie_le on tribus;
create trigger tribus_modifie_le before update on tribus for each row execute function maj_modifie_le();

create table if not exists membres_tribu (
  id uuid primary key default gen_random_uuid(),
  tribu_id uuid not null references tribus(id) on delete cascade,
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  pseudo text not null check (length(pseudo) between 1 and 30),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (tribu_id, compte_id)
);
create index if not exists membres_tribu_compte_id_idx on membres_tribu (compte_id);
comment on table membres_tribu is 'Membres des tribus';
comment on column membres_tribu.pseudo is 'Prénom ou surnom affiché aux autres membres de la tribu';
drop trigger if exists membres_tribu_modifie_le on membres_tribu;
create trigger membres_tribu_modifie_le before update on membres_tribu for each row execute function maj_modifie_le();

create table if not exists tribus_jours (
  id uuid primary key default gen_random_uuid(),
  tribu_id uuid not null references tribus(id) on delete cascade,
  jour date not null,
  defi_id uuid not null references defis(id) on delete restrict,
  cree_le timestamptz not null default now(),
  unique (tribu_id, jour)
);
create index if not exists tribus_jours_defi_id_idx on tribus_jours (defi_id);
comment on table tribus_jours is 'Dose commune de chaque tribu, tirée par le premier membre qui ouvre sa gélule du jour (ajout seul)';
comment on column tribus_jours.jour is 'Jour (heure de Paris)';

/* ---------- cures_suivies : la cure en cours ou passée d'un compte ---------- */
create table if not exists cures_suivies (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  cure_id uuid not null references cures(id) on delete cascade,
  debut_le date not null,
  terminee_le timestamptz,
  abandonnee_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists cures_suivies_compte_id_idx on cures_suivies (compte_id, debut_le desc);
create index if not exists cures_suivies_cure_id_idx on cures_suivies (cure_id);
create unique index if not exists cures_suivies_en_cours_idx on cures_suivies (compte_id) where terminee_le is null and abandonnee_le is null;
comment on table cures_suivies is 'Cures commencées : une seule en cours par compte';
comment on column cures_suivies.debut_le is 'Premier jour de la cure (jour 1)';
comment on column cures_suivies.terminee_le is 'Cure allée au bout';
comment on column cures_suivies.abandonnee_le is 'Cure arrêtée avant la fin';
drop trigger if exists cures_suivies_modifie_le on cures_suivies;
create trigger cures_suivies_modifie_le before update on cures_suivies for each row execute function maj_modifie_le();

/* ---------- doses : la dose du jour de chaque compte ---------- */
create table if not exists doses (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  jour date not null,
  defi_id uuid not null references defis(id) on delete restrict,
  statut text not null default 'tiree' check (statut in ('tiree', 'acceptee', 'faite', 'passee')),
  jokers integer not null default 0 check (jokers between 0 and 20),
  tribu_id uuid references tribus(id) on delete set null,
  cure_suivie_id uuid references cures_suivies(id) on delete set null,
  secours boolean not null default false,
  ressenti integer check (ressenti between 1 and 4),
  retour text check (retour in ('facile', 'juste', 'difficile')),
  note text check (length(note) <= 500),
  partage boolean not null default true,
  photo bytea,
  photo_mime text check (photo_mime in ('image/jpeg', 'image/png', 'image/webp')),
  photo_taille integer check (photo_taille between 1 and 2000000),
  fait_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (compte_id, jour),
  check ((photo is null) = (photo_mime is null))
);
create index if not exists doses_defi_id_idx on doses (defi_id);
create index if not exists doses_tribu_id_jour_idx on doses (tribu_id, jour) where tribu_id is not null;
create index if not exists doses_cure_suivie_id_idx on doses (cure_suivie_id) where cure_suivie_id is not null;
create index if not exists doses_photos_idx on doses (compte_id) where photo is not null;
comment on table doses is 'Doses : un défi par compte et par jour, et ce qu’il en est advenu';
comment on column doses.jour is 'Jour de la dose (heure de Paris)';
comment on column doses.statut is 'tiree (gélule ouverte), acceptee (« je le fais »), faite, passee (« pas aujourd’hui »)';
comment on column doses.jokers is 'Nombre de fois où « une autre » a été demandé ce jour-là';
comment on column doses.tribu_id is 'Tribu dont vient la dose (même défi pour tous ses membres) ; null = dose personnelle';
comment on column doses.cure_suivie_id is 'Cure dont vient la dose ; null = tirage ordinaire';
comment on column doses.secours is 'Jour rattrapé avec une gélule de secours (compte comme fait pour la série)';
comment on column doses.ressenti is 'Ressenti une fois fait : 1 bof, 2 bien, 3 très bien, 4 génial';
comment on column doses.retour is 'Difficulté ressentie : facile, juste, difficile (ajuste le niveau proposé)';
comment on column doses.note is 'Note souvenir';
comment on column doses.partage is 'Note et photo visibles par la tribu';
comment on column doses.photo is 'Photo souvenir (1,5 Mo maximum, réduite par l’app), masquée dans l’Atelier';
comment on column doses.fait_le is 'Moment où la dose a été faite';
drop trigger if exists doses_modifie_le on doses;
create trigger doses_modifie_le before update on doses for each row execute function maj_modifie_le();

/* ---------- reactions : ❤️ 😂 👏 sur la dose d'un membre de la tribu ---------- */
create table if not exists reactions (
  id uuid primary key default gen_random_uuid(),
  dose_id uuid not null references doses(id) on delete cascade,
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  emoji text not null check (emoji in ('coeur', 'rire', 'bravo')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (dose_id, compte_id)
);
create index if not exists reactions_compte_id_idx on reactions (compte_id);
comment on table reactions is 'Réactions des membres d’une tribu aux doses des autres (une par personne et par dose)';
comment on column reactions.emoji is 'coeur, rire ou bravo';
drop trigger if exists reactions_modifie_le on reactions;
create trigger reactions_modifie_le before update on reactions for each row execute function maj_modifie_le();

/* ---------- preferences : réglages de chaque compte ---------- */
create table if not exists preferences (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null unique references utilisateurs(id) on delete cascade,
  heure_matin integer not null default 8 check (heure_matin between 5 and 12),
  heure_soir integer not null default 20 check (heure_soir between 16 and 23),
  niveau integer not null default 1 check (niveau between 1 and 3),
  univers_exclus text[] not null default '{}' check (univers_exclus <@ array['lien', 'calme', 'corps', 'curiosite', 'maison', 'planete', 'audace', 'gratitude']),
  tribu_id uuid references tribus(id) on delete set null,
  rappels_push boolean not null default true,
  bienvenue_vue boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists preferences_tribu_id_idx on preferences (tribu_id);
comment on table preferences is 'Réglages de chaque compte : heures des notifications, niveau, univers évités, tribu du jour';
comment on column preferences.heure_matin is 'Heure (Paris) de la notification « ta dose est prête »';
comment on column preferences.heure_soir is 'Heure (Paris) du rappel doux si la dose n’est pas encore faite';
comment on column preferences.niveau is 'Niveau des doses : 1 légère, 2 normale, 3 forte (2 et 3 : Premium)';
comment on column preferences.univers_exclus is 'Univers à ne jamais tirer';
comment on column preferences.tribu_id is 'Tribu dont la dose commune devient la dose du jour ; null = dose personnelle';
comment on column preferences.bienvenue_vue is 'Écran de bienvenue (3 questions) déjà passé';
drop trigger if exists preferences_modifie_le on preferences;
create trigger preferences_modifie_le before update on preferences for each row execute function maj_modifie_le();

/* ---------- appareils_push : navigateurs et téléphones abonnés aux notifications ---------- */
create table if not exists appareils_push (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) <= 1000),
  cle_p256dh text not null,
  cle_auth text not null,
  libelle text check (length(libelle) <= 80),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists appareils_push_compte_id_idx on appareils_push (compte_id);
comment on table appareils_push is 'Appareils abonnés aux notifications web push (supprimés quand le service répond qu’ils n’existent plus)';
comment on column appareils_push.endpoint is 'Adresse du service de notification de l’appareil';
comment on column appareils_push.cle_p256dh is 'Clé publique de chiffrement de l’appareil';
comment on column appareils_push.cle_auth is 'Secret d’authentification de l’appareil';
comment on column appareils_push.libelle is 'Nom lisible de l’appareil (navigateur et système)';
drop trigger if exists appareils_push_modifie_le on appareils_push;
create trigger appareils_push_modifie_le before update on appareils_push for each row execute function maj_modifie_le();

/* ---------- notifications_envoyees : jamais deux fois la même notification (ajout seul) ---------- */
create table if not exists notifications_envoyees (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  jour date not null,
  moment text not null check (moment in ('matin', 'soir')),
  statut text not null default 'envoyee' check (statut in ('envoyee', 'echec')),
  cree_le timestamptz not null default now(),
  unique (compte_id, jour, moment)
);
comment on table notifications_envoyees is 'Notifications du matin et du soir envoyées, une seule par compte, jour et moment ; effacées après 60 jours';
comment on column notifications_envoyees.moment is 'matin (dose prête) ou soir (rappel doux)';
