-- 0001_init.sql — tables de Relevo : logements, compteurs, relevés, imports, tarifs, météo, alertes.
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).

/* ---------- logements ---------- */
create table if not exists logements (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references utilisateurs(id) on delete cascade,
  nom text not null default 'Mon logement' check (length(nom) between 1 and 60),
  surface integer check (surface between 5 and 2000),
  chauffage text not null default 'electrique' check (chauffage in ('electrique', 'pac', 'gaz', 'fioul', 'bois', 'reseau', 'autre')),
  vehicule_electrique boolean not null default false,
  panneaux_solaires boolean not null default false,
  code_postal text check (code_postal ~ '^[0-9]{5}$'),
  latitude numeric(8,5) check (latitude between -90 and 90),
  longitude numeric(8,5) check (longitude between -180 and 180),
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists logements_utilisateur_id_idx on logements (utilisateur_id);
create index if not exists logements_code_postal_idx on logements (code_postal) where code_postal is not null;
comment on table logements is 'Logements des foyers : surface, chauffage et équipements, code postal pour la météo';
comment on column logements.utilisateur_id is 'Compte propriétaire du logement';
comment on column logements.surface is 'Surface habitable en m²';
comment on column logements.chauffage is 'Chauffage principal : electrique, pac (pompe à chaleur), gaz, fioul, bois, reseau (chaleur urbaine) ou autre';
comment on column logements.vehicule_electrique is 'Voiture électrique rechargée au logement';
comment on column logements.panneaux_solaires is 'Production solaire au logement';
comment on column logements.code_postal is 'Code postal (5 chiffres) : sert à récupérer la température du jour';
comment on column logements.latitude is 'Latitude du centre de la commune, déduite du code postal';
comment on column logements.longitude is 'Longitude du centre de la commune, déduite du code postal';
comment on column logements.archive_le is 'Date d''archivage ; null = actif (pas d''effacement)';
drop trigger if exists logements_modifie_le on logements;
create trigger logements_modifie_le before update on logements for each row execute function maj_modifie_le();

/* ---------- compteurs ---------- */
create table if not exists compteurs (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references utilisateurs(id) on delete cascade,
  logement_id uuid not null references logements(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 60),
  type text not null default 'electricite' check (type in ('electricite', 'gaz', 'eau', 'solaire')),
  unite text not null default 'kWh' check (unite in ('kWh', 'm3')),
  option_tarifaire text default 'base' check (option_tarifaire in ('base', 'hc', 'tempo')),
  puissance_kva integer default 6 check (puissance_kva in (3, 6, 9, 12, 15, 18, 24, 30, 36)),
  plages_hc text default '22:00-06:00' check (plages_hc ~ '^([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9](,([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9])*$'),
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check (type = 'electricite' or option_tarifaire is null)
);
create index if not exists compteurs_utilisateur_id_idx on compteurs (utilisateur_id);
create index if not exists compteurs_logement_id_idx on compteurs (logement_id);
comment on table compteurs is 'Compteurs d''un logement : électricité, gaz, eau ou production solaire';
comment on column compteurs.utilisateur_id is 'Compte propriétaire du compteur';
comment on column compteurs.logement_id is 'Logement où se trouve le compteur';
comment on column compteurs.type is 'electricite, gaz, eau ou solaire (production)';
comment on column compteurs.unite is 'Unité des relevés : kWh ou m3';
comment on column compteurs.option_tarifaire is 'Option actuelle du contrat d''électricité : base, hc (heures creuses) ou tempo ; vide pour gaz, eau, solaire';
comment on column compteurs.puissance_kva is 'Puissance souscrite en kVA (électricité)';
comment on column compteurs.plages_hc is 'Heures creuses du contrat, ex. 22:00-06:00 ou 01:00-07:00,12:30-14:30';
comment on column compteurs.archive_le is 'Date d''archivage ; null = actif (pas d''effacement)';
drop trigger if exists compteurs_modifie_le on compteurs;
create trigger compteurs_modifie_le before update on compteurs for each row execute function maj_modifie_le();

/* ---------- imports ---------- */
create table if not exists imports (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references utilisateurs(id) on delete cascade,
  compteur_id uuid not null references compteurs(id) on delete cascade,
  nom_fichier text not null check (length(nom_fichier) between 1 and 200),
  format text not null check (format in ('journalier', 'courbe', 'index')),
  lignes_ajoutees integer not null default 0 check (lignes_ajoutees >= 0),
  lignes_ignorees integer not null default 0 check (lignes_ignorees >= 0),
  du timestamptz,
  au timestamptz,
  cree_le timestamptz not null default now()
);
create index if not exists imports_utilisateur_id_idx on imports (utilisateur_id);
create index if not exists imports_compteur_id_idx on imports (compteur_id, cree_le desc);
comment on table imports is 'Fichiers de consommation importés (CSV) ; supprimer un import efface ses relevés';
comment on column imports.utilisateur_id is 'Compte qui a importé le fichier';
comment on column imports.compteur_id is 'Compteur concerné';
comment on column imports.format is 'Format reconnu : journalier (conso par jour), courbe (courbe de charge) ou index (liste d''index)';
comment on column imports.lignes_ajoutees is 'Relevés créés';
comment on column imports.lignes_ignorees is 'Lignes en double ou illisibles';
comment on column imports.du is 'Début de la période couverte';
comment on column imports.au is 'Fin de la période couverte';

/* ---------- releves ---------- */
create table if not exists releves (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references utilisateurs(id) on delete cascade,
  compteur_id uuid not null references compteurs(id) on delete cascade,
  horodatage timestamptz not null default now(),
  valeur numeric(14,3) not null check (valeur >= 0),
  nature text not null default 'index' check (nature in ('index', 'conso')),
  registre text not null default 'total' check (registre in ('total', 'hp', 'hc')),
  duree_min integer check (duree_min > 0),
  source text not null default 'saisie' check (source in ('saisie', 'import')),
  import_id uuid references imports(id) on delete cascade,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check (nature = 'index' or duree_min is not null)
);
create unique index if not exists releves_compteur_horodatage_uidx on releves (compteur_id, nature, registre, horodatage);
create index if not exists releves_compteur_id_horodatage_idx on releves (compteur_id, horodatage desc);
create index if not exists releves_utilisateur_id_idx on releves (utilisateur_id);
create index if not exists releves_import_id_idx on releves (import_id) where import_id is not null;
comment on table releves is 'Relevés : index lus sur le compteur, ou consommations d''une période importées d''un fichier';
comment on column releves.utilisateur_id is 'Compte propriétaire du relevé';
comment on column releves.compteur_id is 'Compteur relevé';
comment on column releves.horodatage is 'Date et heure du relevé ; pour une consommation, fin de la période';
comment on column releves.valeur is 'Index lu (nature index) ou quantité consommée sur la période (nature conso), dans l''unité du compteur';
comment on column releves.nature is 'index (valeur cumulée du compteur) ou conso (consommation d''une période)';
comment on column releves.registre is 'Cadran : total, hp (heures pleines) ou hc (heures creuses)';
comment on column releves.duree_min is 'Durée de la période en minutes (30 pour la courbe de charge, 1440 pour un jour) ; obligatoire pour une conso';
comment on column releves.source is 'saisie (manuelle) ou import (fichier)';
comment on column releves.import_id is 'Import d''origine ; supprimer l''import efface ces relevés';
drop trigger if exists releves_modifie_le on releves;
create trigger releves_modifie_le before update on releves for each row execute function maj_modifie_le();

/* ---------- tarifs ---------- */
create table if not exists tarifs (
  id uuid primary key default gen_random_uuid(),
  fournisseur text not null check (length(fournisseur) between 1 and 80),
  option text not null check (option in ('base', 'hc', 'tempo')),
  plages jsonb not null default '{}'::jsonb,
  prix jsonb not null,
  valide_du date not null,
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (fournisseur, option, valide_du)
);
create index if not exists tarifs_option_valide_du_idx on tarifs (option, valide_du desc);
comment on table tarifs is 'Grilles de prix d''électricité utilisées par le simulateur (prix TTC, à tenir à jour depuis l''Atelier)';
comment on column tarifs.fournisseur is 'Nom de l''offre ou du fournisseur, ex. Tarif réglementé';
comment on column tarifs.option is 'Option tarifaire : base, hc (heures creuses) ou tempo';
comment on column tarifs.plages is 'Plages horaires, ex. {"hc": ["22:00-06:00"]}';
comment on column tarifs.prix is 'Prix TTC en euros : {"abonnement_mois": {"6": 15.47, …}, "kwh": {"base": 0.1952}} ; Tempo : kwh bleu_hp, bleu_hc, blanc_hp, blanc_hc, rouge_hp, rouge_hc et jours bleu, blanc, rouge';
comment on column tarifs.valide_du is 'Date d''entrée en vigueur ; le simulateur prend la plus récente déjà en vigueur';
comment on column tarifs.actif is 'Proposé dans le simulateur';
drop trigger if exists tarifs_modifie_le on tarifs;
create trigger tarifs_modifie_le before update on tarifs for each row execute function maj_modifie_le();

-- Tarifs de départ : tarif réglementé de l'électricité, prix TTC indicatifs À VÉRIFIER et à corriger depuis l'Atelier.
insert into tarifs (fournisseur, option, plages, prix, valide_du) values
  ('Tarif réglementé', 'base', '{}'::jsonb,
   '{"abonnement_mois": {"3": 11.73, "6": 15.47, "9": 19.39, "12": 23.32, "15": 27.06, "18": 30.76, "24": 38.79, "30": 46.44, "36": 54.29}, "kwh": {"base": 0.1952}}'::jsonb, '2025-08-01'),
  ('Tarif réglementé', 'hc', '{"hc": ["22:00-06:00"]}'::jsonb,
   '{"abonnement_mois": {"6": 15.74, "9": 19.81, "12": 23.76, "15": 27.49, "18": 31.34, "24": 39.47, "30": 47.02, "36": 54.61}, "kwh": {"hp": 0.2081, "hc": 0.1635}}'::jsonb, '2025-08-01'),
  ('Tarif réglementé', 'tempo', '{"hc": ["22:00-06:00"]}'::jsonb,
   '{"abonnement_mois": {"6": 15.50, "9": 19.49, "12": 23.38, "15": 27.01, "18": 30.79, "30": 46.31, "36": 54.43}, "kwh": {"bleu_hp": 0.1552, "bleu_hc": 0.1288, "blanc_hp": 0.1792, "blanc_hc": 0.1447, "rouge_hp": 0.6586, "rouge_hc": 0.1518}, "jours": {"bleu": 300, "blanc": 43, "rouge": 22}}'::jsonb, '2025-08-01')
on conflict do nothing;

/* ---------- meteo ---------- */
create table if not exists meteo (
  id uuid primary key default gen_random_uuid(),
  code_postal text not null check (code_postal ~ '^[0-9]{5}$'),
  jour date not null,
  temperature_moy numeric(4,1) not null check (temperature_moy between -50 and 50),
  dju numeric(4,1) generated always as (greatest(0, 18 - temperature_moy)) stored,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (code_postal, jour)
);
comment on table meteo is 'Température moyenne du jour par code postal (Open-Meteo), pour corriger les comparaisons d''une année sur l''autre';
comment on column meteo.code_postal is 'Code postal de la zone';
comment on column meteo.jour is 'Jour mesuré';
comment on column meteo.temperature_moy is 'Température moyenne du jour en °C';
comment on column meteo.dju is 'Degrés-jours de chauffage, base 18 °C : max(0 ; 18 − température), calculé';
drop trigger if exists meteo_modifie_le on meteo;
create trigger meteo_modifie_le before update on meteo for each row execute function maj_modifie_le();

/* ---------- alertes ---------- */
create table if not exists alertes (
  id uuid primary key default gen_random_uuid(),
  utilisateur_id uuid not null references utilisateurs(id) on delete cascade,
  compteur_id uuid not null references compteurs(id) on delete cascade,
  type text not null check (type in ('surconsommation', 'fuite_nuit', 'releve_oublie')),
  jour date not null,
  message text not null check (length(message) between 1 and 300),
  valeur numeric(14,3),
  seuil numeric(14,3),
  lue_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (compteur_id, type, jour)
);
create index if not exists alertes_utilisateur_id_idx on alertes (utilisateur_id, cree_le desc);
create index if not exists alertes_compteur_id_idx on alertes (compteur_id);
comment on table alertes is 'Alertes : surconsommation, fuite d''eau suspectée la nuit, relevé oublié';
comment on column alertes.utilisateur_id is 'Compte prévenu';
comment on column alertes.compteur_id is 'Compteur concerné';
comment on column alertes.type is 'surconsommation, fuite_nuit ou releve_oublie';
comment on column alertes.jour is 'Jour concerné (une alerte par compteur, type et jour)';
comment on column alertes.valeur is 'Mesure constatée, dans l''unité du compteur (ou en jours pour un relevé oublié)';
comment on column alertes.seuil is 'Seuil dépassé';
comment on column alertes.lue_le is 'Date de lecture ; null = non lue';
drop trigger if exists alertes_modifie_le on alertes;
create trigger alertes_modifie_le before update on alertes for each row execute function maj_modifie_le();
