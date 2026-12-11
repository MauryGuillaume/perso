-- 0001_init.sql — tables d'FlashEvent : événements, photos et vidéos des invités, livre d'or, signalements, exports ZIP.
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).

create table if not exists evenements (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  titre text not null check (length(titre) between 1 and 120),
  date_le date not null,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,60}$'),
  code text not null check (code ~ '^[A-Z2-9]{6}$'),
  expire_le timestamptz not null,
  offre text not null default 'gratuit' check (offre in ('gratuit', 'premium')),
  accueil text check (length(accueil) <= 500),
  moderation text not null default 'apres' check (moderation in ('apres', 'avant')),
  galerie_invites boolean not null default true,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists evenements_compte_id_idx on evenements (compte_id, date_le desc);
create index if not exists evenements_expire_le_idx on evenements (expire_le);
comment on table evenements is 'Événements (mariage, anniversaire, voyage…) : un album partagé par QR code';
comment on column evenements.compte_id is 'Organisateur (compte propriétaire)';
comment on column evenements.date_le is 'Jour de l''événement';
comment on column evenements.slug is 'Adresse de la page invité : /invite.html?e=<slug>';
comment on column evenements.code is 'Code d''accès des invités (6 caractères, imprimé avec le QR)';
comment on column evenements.expire_le is 'Fin de l''album : fichiers et lignes effacés automatiquement ensuite';
comment on column evenements.offre is 'Palier figé de l''événement (gratuit ou premium) : il garde ses droits jusqu''à expiration';
comment on column evenements.accueil is 'Mot d''accueil affiché aux invités';
comment on column evenements.moderation is 'apres : visible tout de suite ; avant : visible après validation de l''organisateur';
comment on column evenements.galerie_invites is 'false = album privé : seuls l''organisateur voit la galerie';
comment on column evenements.archive_le is 'Événement clos : plus aucun envoi ; null = ouvert';
drop trigger if exists evenements_modifie_le on evenements;
create trigger evenements_modifie_le before update on evenements for each row execute function maj_modifie_le();

create table if not exists medias (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references evenements(id) on delete cascade,
  invite_nom text check (length(invite_nom) <= 60),
  chemin text not null unique,
  vignette text,
  type text not null check (type in ('photo', 'video')),
  mime text not null check (length(mime) between 3 and 100),
  taille bigint not null check (taille > 0),
  largeur integer check (largeur > 0),
  hauteur integer check (hauteur > 0),
  duree_s integer check (duree_s >= 0),
  masque boolean not null default false,
  modere_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists medias_evenement_id_idx on medias (evenement_id, cree_le desc);
create index if not exists medias_visibles_idx on medias (evenement_id, cree_le) where not masque;
comment on table medias is 'Photos et vidéos envoyées par les invités, en qualité originale (fichiers sur le stockage S3)';
comment on column medias.invite_nom is 'Prénom donné par l''invité (facultatif)';
comment on column medias.chemin is 'Clé du fichier original sur le stockage S3';
comment on column medias.vignette is 'Clé de la vignette JPEG (faite dans le navigateur) sur le stockage S3';
comment on column medias.mime is 'Type du fichier (image/jpeg, video/mp4…)';
comment on column medias.taille is 'Taille en octets';
comment on column medias.largeur is 'Largeur en pixels';
comment on column medias.hauteur is 'Hauteur en pixels';
comment on column medias.duree_s is 'Durée des vidéos, en secondes';
comment on column medias.masque is 'Masqué par l''organisateur, par les signalements, ou en attente de validation';
comment on column medias.modere_le is 'Validé ou masqué par l''organisateur ; null et masqué = en attente';
drop trigger if exists medias_modifie_le on medias;
create trigger medias_modifie_le before update on medias for each row execute function maj_modifie_le();

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references evenements(id) on delete cascade,
  auteur text not null check (length(auteur) between 1 and 60),
  texte text not null check (length(texte) between 1 and 1000),
  masque boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists messages_evenement_id_idx on messages (evenement_id, cree_le desc);
comment on table messages is 'Livre d''or : messages laissés par les invités';
comment on column messages.auteur is 'Nom donné par l''invité';
comment on column messages.masque is 'Masqué par l''organisateur ou par les signalements';
drop trigger if exists messages_modifie_le on messages;
create trigger messages_modifie_le before update on messages for each row execute function maj_modifie_le();

create table if not exists signalements (
  id uuid primary key default gen_random_uuid(),
  media_id uuid references medias(id) on delete cascade,
  message_id uuid references messages(id) on delete cascade,
  motif text not null default 'autre' check (motif in ('choquant', 'prive', 'hors_sujet', 'autre')),
  traite_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check ((media_id is null) <> (message_id is null))
);
create index if not exists signalements_media_id_idx on signalements (media_id);
create index if not exists signalements_message_id_idx on signalements (message_id);
comment on table signalements is 'Contenus signalés par les invités (au-delà du seuil réglé, le contenu est masqué)';
comment on column signalements.motif is 'choquant, prive (vie privée), hors_sujet ou autre';
comment on column signalements.traite_le is 'Vu par l''organisateur ; null = à traiter';
drop trigger if exists signalements_modifie_le on signalements;
create trigger signalements_modifie_le before update on signalements for each row execute function maj_modifie_le();

create table if not exists exports (
  id uuid primary key default gen_random_uuid(),
  evenement_id uuid not null references evenements(id) on delete cascade,
  demande_par uuid references utilisateurs(id) on delete set null,
  statut text not null default 'attente' check (statut in ('attente', 'en_cours', 'pret', 'erreur')),
  chemin text,
  taille bigint check (taille >= 0),
  nb_fichiers integer check (nb_fichiers >= 0),
  erreur text,
  fini_le timestamptz,
  expire_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists exports_evenement_id_idx on exports (evenement_id, cree_le desc);
create index if not exists exports_demande_par_idx on exports (demande_par);
create index if not exists exports_a_faire_idx on exports (cree_le) where statut in ('attente', 'en_cours');
comment on table exports is 'Albums complets en ZIP, préparés en tâche de fond et déposés sur le stockage S3';
comment on column exports.demande_par is 'Compte qui a demandé le ZIP';
comment on column exports.statut is 'attente, en_cours, pret ou erreur';
comment on column exports.chemin is 'Clé du ZIP sur le stockage S3';
comment on column exports.taille is 'Taille du ZIP en octets';
comment on column exports.nb_fichiers is 'Nombre de photos et vidéos dans le ZIP';
comment on column exports.erreur is 'Message d''erreur si la préparation a échoué';
comment on column exports.fini_le is 'Fin de la préparation';
comment on column exports.expire_le is 'Fin du lien de téléchargement (le ZIP est ensuite effacé)';
drop trigger if exists exports_modifie_le on exports;
create trigger exports_modifie_le before update on exports for each row execute function maj_modifie_le();
