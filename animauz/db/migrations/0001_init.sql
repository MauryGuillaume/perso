-- 0001_init.sql — tables d'Animauz : animaux, soins, pesées, documents, partages, rappels envoyés, appareils push, préférences.
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).
-- Toutes les tables pointent (directement ou par animaux) vers utilisateurs en « on delete cascade » : supprimer un compte efface tout.

/* ---------- animaux ---------- */
create table if not exists animaux (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 60),
  espece text not null check (espece in ('chien', 'chat', 'lapin', 'rongeur', 'furet', 'oiseau', 'reptile', 'autre')),
  race text check (length(race) <= 80),
  sexe text not null default 'inconnu' check (sexe in ('male', 'femelle', 'inconnu')),
  sterilise boolean,
  naissance date,
  puce text check (length(puce) <= 30),
  veterinaire text check (length(veterinaire) <= 160),
  notes text check (length(notes) <= 1000),
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists animaux_compte_id_idx on animaux (compte_id);
create index if not exists animaux_actifs_idx on animaux (compte_id, lower(nom)) where archive_le is null;
comment on table animaux is 'Animaux du foyer : une fiche par animal';
comment on column animaux.compte_id is 'Compte du propriétaire';
comment on column animaux.espece is 'chien, chat, lapin, rongeur, furet, oiseau, reptile ou autre';
comment on column animaux.sexe is 'male, femelle ou inconnu';
comment on column animaux.sterilise is 'Stérilisé ou castré (vide = non renseigné)';
comment on column animaux.naissance is 'Date de naissance (éventuellement approximative)';
comment on column animaux.puce is 'Numéro de puce électronique ou de tatouage (identification I-CAD)';
comment on column animaux.veterinaire is 'Vétérinaire habituel (nom, téléphone), repris sur la fiche partagée';
comment on column animaux.notes is 'Habitudes, alimentation, consignes pour le gardien';
comment on column animaux.archive_le is 'Animal décédé ou donné : masqué des listes, historique gardé ; null = actif';
drop trigger if exists animaux_modifie_le on animaux;
create trigger animaux_modifie_le before update on animaux for each row execute function maj_modifie_le();

/* ---------- soins ---------- */
create table if not exists soins (
  id uuid primary key default gen_random_uuid(),
  animal_id uuid not null references animaux(id) on delete cascade,
  type text not null check (type in ('vaccin', 'vermifuge', 'antiparasitaire', 'traitement', 'visite', 'autre')),
  produit text not null check (length(produit) between 1 and 120),
  date_le date not null default current_date,
  periodicite_jours integer check (periodicite_jours between 1 and 3650),
  prochain_le date,
  rappel_jours integer not null default 3 check (rappel_jours between 0 and 30),
  note text check (length(note) <= 500),
  fait_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists soins_animal_id_date_idx on soins (animal_id, date_le desc);
create index if not exists soins_prochain_le_idx on soins (prochain_le) where prochain_le is not null and fait_le is null;
comment on table soins is 'Vaccins, vermifuges, antiparasitaires, traitements et visites, tels que prescrits par le vétérinaire';
comment on column soins.type is 'vaccin, vermifuge, antiparasitaire, traitement, visite ou autre';
comment on column soins.produit is 'Nom du vaccin, du produit ou de la visite, tel que prescrit';
comment on column soins.date_le is 'Date à laquelle le soin a été fait';
comment on column soins.periodicite_jours is 'Périodicité en jours (365 = annuel) ; sert à calculer prochain_le';
comment on column soins.prochain_le is 'Date du prochain soin : c''est elle qui est rappelée ; null = pas de rappel';
comment on column soins.rappel_jours is 'Nombre de jours avant prochain_le où le rappel part';
comment on column soins.fait_le is 'Rappel traité (soin suivant saisi ou marqué fait) : plus de rappel ; null = en attente';
drop trigger if exists soins_modifie_le on soins;
create trigger soins_modifie_le before update on soins for each row execute function maj_modifie_le();

/* ---------- pesees ---------- */
create table if not exists pesees (
  id uuid primary key default gen_random_uuid(),
  animal_id uuid not null references animaux(id) on delete cascade,
  date_le date not null default current_date,
  poids_g integer not null check (poids_g between 1 and 2000000),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  unique (animal_id, date_le)
);
create index if not exists pesees_animal_id_date_idx on pesees (animal_id, date_le desc);
comment on table pesees is 'Pesées : une par animal et par jour (courbe de poids)';
comment on column pesees.date_le is 'Jour de la pesée';
comment on column pesees.poids_g is 'Poids en grammes (affiché en kg)';
drop trigger if exists pesees_modifie_le on pesees;
create trigger pesees_modifie_le before update on pesees for each row execute function maj_modifie_le();

/* ---------- documents ---------- */
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  animal_id uuid not null references animaux(id) on delete cascade,
  type text not null default 'autre' check (type in ('ordonnance', 'facture', 'analyse', 'certificat', 'autre')),
  titre text not null check (length(titre) between 1 and 120),
  date_le date not null default current_date,
  nom_fichier text not null check (length(nom_fichier) between 1 and 160),
  mime text not null check (mime in ('application/pdf', 'image/jpeg', 'image/png', 'image/webp')),
  taille integer not null check (taille between 1 and 52428800),
  contenu bytea not null,
  partage boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists documents_animal_id_date_idx on documents (animal_id, date_le desc);
comment on table documents is 'Ordonnances, factures, analyses et certificats d''un animal (fichier gardé dans la base)';
comment on column documents.type is 'ordonnance, facture, analyse, certificat ou autre';
comment on column documents.date_le is 'Date du document';
comment on column documents.nom_fichier is 'Nom du fichier envoyé';
comment on column documents.mime is 'Format : PDF, JPEG, PNG ou WebP';
comment on column documents.taille is 'Taille du fichier en octets';
comment on column documents.contenu is 'Le fichier lui-même (masqué dans l''Atelier et la sauvegarde)';
comment on column documents.partage is 'Visible sur la fiche partagée au gardien';
drop trigger if exists documents_modifie_le on documents;
create trigger documents_modifie_le before update on documents for each row execute function maj_modifie_le();

/* ---------- partages ---------- */
create table if not exists partages (
  id uuid primary key default gen_random_uuid(),
  animal_id uuid not null references animaux(id) on delete cascade,
  jeton text not null unique check (length(jeton) between 32 and 64),
  destinataire text check (length(destinataire) <= 80),
  expire_le timestamptz not null,
  revoque_le timestamptz,
  vues integer not null default 0 check (vues >= 0),
  vu_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists partages_animal_id_idx on partages (animal_id);
create index if not exists partages_expire_le_idx on partages (expire_le);
comment on table partages is 'Liens temporaires vers la fiche d''un animal, pour la pension ou le pet-sitter (sans compte)';
comment on column partages.jeton is 'Jeton aléatoire (256 bits) du lien /#/a/<jeton>';
comment on column partages.destinataire is 'À qui le lien est donné (pension, pet-sitter)';
comment on column partages.expire_le is 'Le lien ne marche plus après cette date';
comment on column partages.revoque_le is 'Lien coupé à la main avant son expiration ; null = actif';
comment on column partages.vues is 'Nombre d''ouvertures de la fiche partagée';
comment on column partages.vu_le is 'Dernière ouverture';
drop trigger if exists partages_modifie_le on partages;
create trigger partages_modifie_le before update on partages for each row execute function maj_modifie_le();

/* ---------- rappels_envoyes (ajout seul) ---------- */
create table if not exists rappels_envoyes (
  id uuid primary key default gen_random_uuid(),
  soin_id uuid not null references soins(id) on delete cascade,
  echeance date not null,
  canal text not null check (canal in ('email', 'push')),
  statut text not null default 'envoye' check (statut in ('envoye', 'echec')),
  cree_le timestamptz not null default now(),
  unique (soin_id, echeance, canal)
);
create index if not exists rappels_envoyes_soin_id_idx on rappels_envoyes (soin_id);
comment on table rappels_envoyes is 'Rappels envoyés : un seul par soin, échéance et canal';
comment on column rappels_envoyes.echeance is 'Date du soin rappelé (prochain_le au moment de l''envoi)';
comment on column rappels_envoyes.canal is 'email (Brevo) ou push (notification web)';
comment on column rappels_envoyes.statut is 'envoye ou echec';

/* ---------- appareils_push ---------- */
create table if not exists appareils_push (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%'),
  cle_p256dh text not null,
  cle_auth text not null,
  libelle text check (length(libelle) <= 80),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists appareils_push_compte_id_idx on appareils_push (compte_id);
comment on table appareils_push is 'Navigateurs et téléphones abonnés aux notifications de rappel';
comment on column appareils_push.endpoint is 'Adresse du service de notification du navigateur';
comment on column appareils_push.cle_p256dh is 'Clé publique de chiffrement de l''appareil';
comment on column appareils_push.cle_auth is 'Secret d''authentification de l''appareil';
comment on column appareils_push.libelle is 'Appareil (« Chrome · Android »)';
drop trigger if exists appareils_push_modifie_le on appareils_push;
create trigger appareils_push_modifie_le before update on appareils_push for each row execute function maj_modifie_le();

/* ---------- preferences ---------- */
create table if not exists preferences (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null unique references utilisateurs(id) on delete cascade,
  rappels_email boolean not null default true,
  rappels_push boolean not null default true,
  jeton_arret text not null unique default (replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
comment on table preferences is 'Choix de rappels de chaque compte (absent = tout activé)';
comment on column preferences.rappels_email is 'Recevoir les rappels par e-mail';
comment on column preferences.rappels_push is 'Recevoir les rappels en notification';
comment on column preferences.jeton_arret is 'Jeton aléatoire du lien « ne plus recevoir ces e-mails »';
drop trigger if exists preferences_modifie_le on preferences;
create trigger preferences_modifie_le before update on preferences for each row execute function maj_modifie_le();
