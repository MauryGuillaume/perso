-- 0001_init.sql — tables d'Invento : logements, pièces, objets, fichiers (photos, factures), exports, préférences.
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).
-- Les identifiants peuvent être créés par l'appareil (mode hors ligne) : uuid fourni par l'écran, sinon tiré par la base.

create table if not exists logements (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 80),
  adresse text check (length(adresse) <= 2000),
  statut text not null default 'locataire' check (statut in ('locataire', 'proprietaire', 'autre')),
  assureur text check (length(assureur) <= 120),
  numero_contrat text check (length(numero_contrat) <= 400),
  relance_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists logements_compte_id_idx on logements (compte_id);
comment on table logements is 'Logements inventoriés (un compte peut en avoir plusieurs en Premium)';
comment on column logements.compte_id is 'Compte propriétaire de l''inventaire';
comment on column logements.adresse is 'Adresse du logement, chiffrée (préfixe v1:) quand CHIFFREMENT_CLE est définie, sinon en clair';
comment on column logements.statut is 'locataire, proprietaire ou autre (repris sur le PDF)';
comment on column logements.assureur is 'Nom de l''assureur habitation (repris sur le PDF)';
comment on column logements.numero_contrat is 'Numéro du contrat d''assurance, chiffré comme l''adresse';
comment on column logements.relance_le is 'Date de la dernière relance annuelle envoyée par e-mail';
drop trigger if exists logements_modifie_le on logements;
create trigger logements_modifie_le before update on logements for each row execute function maj_modifie_le();

create table if not exists pieces (
  id uuid primary key default gen_random_uuid(),
  logement_id uuid not null references logements(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 60),
  ordre integer not null default 0 check (ordre >= 0),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists pieces_logement_id_ordre_idx on pieces (logement_id, ordre);
comment on table pieces is 'Pièces d''un logement (salon, cuisine, cave…)';
comment on column pieces.ordre is 'Ordre d''affichage des pièces dans le logement';
drop trigger if exists pieces_modifie_le on pieces;
create trigger pieces_modifie_le before update on pieces for each row execute function maj_modifie_le();

create table if not exists objets (
  id uuid primary key default gen_random_uuid(),
  piece_id uuid not null references pieces(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 120),
  categorie text not null default 'autre' check (categorie in ('high_tech', 'electromenager', 'mobilier', 'cuisine', 'linge', 'vetements',
    'sport_loisirs', 'outillage', 'instruments', 'bijoux', 'art', 'autre')),
  valeur_cts integer check (valeur_cts between 0 and 1000000000),
  quantite integer not null default 1 check (quantite between 1 and 999),
  date_achat date,
  numero_serie text check (length(numero_serie) <= 80),
  description text check (length(description) <= 500),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists objets_piece_id_idx on objets (piece_id);
comment on table objets is 'Biens inventoriés dans une pièce';
comment on column objets.categorie is 'Catégorie du bien ; fixe le taux de vétusté indicatif';
comment on column objets.valeur_cts is 'Prix d''achat ou valeur à neuf, en centimes d''euro (pour une unité)';
comment on column objets.quantite is 'Nombre d''unités identiques (6 chaises) : total = valeur × quantité';
comment on column objets.date_achat is 'Date d''achat, pour la vétusté';
comment on column objets.numero_serie is 'Numéro de série ou IMEI';
comment on column objets.description is 'Marque, modèle, état';
drop trigger if exists objets_modifie_le on objets;
create trigger objets_modifie_le before update on objets for each row execute function maj_modifie_le();

create table if not exists fichiers (
  id uuid primary key default gen_random_uuid(),
  objet_id uuid not null references objets(id) on delete cascade,
  type text not null check (type in ('photo', 'facture')),
  chemin text check (length(chemin) <= 300),
  chemin_miniature text check (length(chemin_miniature) <= 300),
  taille integer not null check (taille between 1 and 52428800),
  mime text not null check (mime in ('image/jpeg', 'image/png', 'application/pdf')),
  nom_fichier text check (length(nom_fichier) <= 160),
  ordre integer not null default 0 check (ordre >= 0),
  contenu bytea,
  miniature bytea,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check (chemin is not null or contenu is not null)
);
create index if not exists fichiers_objet_id_type_ordre_idx on fichiers (objet_id, type, ordre);
create unique index if not exists fichiers_chemin_uidx on fichiers (chemin) where chemin is not null;
comment on table fichiers is 'Photos et factures des objets (chiffrées quand CHIFFREMENT_CLE est définie)';
comment on column fichiers.type is 'photo ou facture';
comment on column fichiers.chemin is 'Clé du fichier sur le stockage S3 ; vide = fichier gardé en base (colonne contenu)';
comment on column fichiers.chemin_miniature is 'Clé de la miniature (400 px) sur S3, pour les photos';
comment on column fichiers.taille is 'Taille du fichier d''origine, en octets';
comment on column fichiers.nom_fichier is 'Nom d''origine (factures)';
comment on column fichiers.ordre is 'Ordre des photos ; la première est la photo de l''objet';
comment on column fichiers.contenu is 'Fichier en base quand aucun stockage S3 n''est configuré (masqué dans l''Atelier)';
comment on column fichiers.miniature is 'Miniature en base quand aucun stockage S3 n''est configuré (masquée dans l''Atelier)';
drop trigger if exists fichiers_modifie_le on fichiers;
create trigger fichiers_modifie_le before update on fichiers for each row execute function maj_modifie_le();

create table if not exists fichiers_a_purger (
  id uuid primary key default gen_random_uuid(),
  chemin text not null check (length(chemin) <= 300),
  cree_le timestamptz not null default now()
);
comment on table fichiers_a_purger is 'Clés S3 des fichiers supprimés, effacées du stockage par la tâche quotidienne (aucune donnée personnelle)';
comment on column fichiers_a_purger.chemin is 'Clé de l''objet à effacer sur S3';

create or replace function invento_fichier_a_purger() returns trigger language plpgsql as $$
begin
  if old.chemin is not null then insert into fichiers_a_purger (chemin) values (old.chemin); end if;
  if old.chemin_miniature is not null then insert into fichiers_a_purger (chemin) values (old.chemin_miniature); end if;
  return old;
end $$;
drop trigger if exists fichiers_purge on fichiers;
create trigger fichiers_purge after delete on fichiers for each row execute function invento_fichier_a_purger();

create table if not exists exports (
  id uuid primary key default gen_random_uuid(),
  logement_id uuid not null references logements(id) on delete cascade,
  type text not null check (type in ('pdf', 'zip')),
  empreinte text not null check (empreinte ~ '^[0-9a-f]{64}$'),
  nb_objets integer not null check (nb_objets >= 0),
  total_cts bigint not null check (total_cts >= 0),
  cree_le timestamptz not null default now()
);
create index if not exists exports_logement_id_cree_le_idx on exports (logement_id, cree_le desc);
create index if not exists exports_empreinte_idx on exports (empreinte);
comment on table exports is 'PDF et ZIP d''inventaire produits : date et empreinte SHA-256, pour prouver plus tard qu''un fichier vient de l''app';
comment on column exports.empreinte is 'SHA-256 (hexadécimal) du fichier remis';
comment on column exports.nb_objets is 'Nombre d''objets dans l''inventaire à cette date';
comment on column exports.total_cts is 'Valeur totale à neuf du logement à cette date, en centimes';

create table if not exists preferences (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null unique references utilisateurs(id) on delete cascade,
  relance_email boolean not null default true,
  jeton_arret text not null default encode(gen_random_bytes(24), 'hex'),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
comment on table preferences is 'Préférences du compte (relance annuelle par e-mail)';
comment on column preferences.relance_email is 'Relance annuelle « mets à jour ton inventaire » par e-mail';
comment on column preferences.jeton_arret is 'Clé du lien « ne plus recevoir » des e-mails (masquée dans l''Atelier)';
drop trigger if exists preferences_modifie_le on preferences;
create trigger preferences_modifie_le before update on preferences for each row execute function maj_modifie_le();
