-- 0001_init.sql — tables d'Escouade : défis entre proches (pas, distance, minutes actives, régularité).
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).
-- Supprimer un compte efface en cascade son profil, ses participations, activités, réactions, trophées, signalements et appareils ;
-- ses défis restent pour les autres participants (createur_id passe à null).

/* ------------------------------------------------------------------ profils */
create table if not exists profils (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  pseudo text not null check (length(pseudo) between 2 and 24),
  avatar text not null default '🏃' check (length(avatar) between 1 and 16),
  objectif_jour integer not null default 8000 check (objectif_jour between 1000 and 50000),
  source_sante text not null default 'manuel' check (source_sante in ('manuel', 'sante', 'health_connect')),
  sante_autorise_le timestamptz,
  notifications boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists profils_compte_id_uidx on profils (compte_id);
create unique index if not exists profils_pseudo_uidx on profils (lower(pseudo));
comment on table profils is 'Pseudo, avatar et préférences d''un compte (un profil par compte)';
comment on column profils.compte_id is 'Compte du socle';
comment on column profils.pseudo is 'Nom montré aux autres participants (unique, sans tenir compte des majuscules)';
comment on column profils.avatar is 'Emoji choisi dans la liste de l''app (pas de photo : minimisation des données)';
comment on column profils.objectif_jour is 'Objectif de pas personnel par jour : accueil et série';
comment on column profils.source_sante is 'D''où viennent les activités : manuel, sante (Santé, iPhone) ou health_connect (Android)';
comment on column profils.sante_autorise_le is 'Date de l''autorisation de lecture des données de santé ; null = aucune';
comment on column profils.notifications is 'Accepte les notifications (réactions, nouveaux participants, trophées, fin de défi)';
drop trigger if exists profils_modifie_le on profils;
create trigger profils_modifie_le before update on profils for each row execute function maj_modifie_le();

/* ------------------------------------------------------------------ défis */
create table if not exists defis (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(titre) between 2 and 60),
  type text not null default 'pas' check (type in ('pas', 'distance', 'minutes', 'regularite')),
  regle text not null default 'cumul' check (regle in ('cumul', 'objectif')),
  objectif integer not null check (objectif > 0),
  objectif_jour integer check (objectif_jour > 0),
  debut date not null,
  fin date not null,
  jeton_invitation text not null check (length(jeton_invitation) = 32),
  equipes text[] not null default '{}' check (cardinality(equipes) <= 8),
  public boolean not null default false,
  saison text check (length(saison) between 2 and 40),
  createur_id uuid references utilisateurs(id) on delete set null,
  clos_le timestamptz,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check (fin >= debut and fin <= debut + 92),
  check (type <> 'regularite' or objectif_jour is not null)
);
create unique index if not exists defis_jeton_invitation_uidx on defis (jeton_invitation);
create index if not exists defis_createur_id_idx on defis (createur_id);
create index if not exists defis_periode_idx on defis (debut, fin);
create index if not exists defis_publics_idx on defis (fin desc) where public and archive_le is null;
comment on table defis is 'Défis entre proches : ce qui est compté, objectif, durée, règle de classement';
comment on column defis.type is 'pas, distance (mètres), minutes (minutes actives) ou regularite (jours où objectif_jour est atteint)';
comment on column defis.regle is 'cumul : le plus haut total gagne ; objectif : tous ceux qui atteignent l''objectif, classés par date d''arrivée';
comment on column defis.objectif is 'Objectif de la période, en pas, mètres, minutes ou jours selon le type';
comment on column defis.objectif_jour is 'Seuil quotidien de pas (type regularite)';
comment on column defis.debut is 'Premier jour compté';
comment on column defis.fin is 'Dernier jour compté (92 jours au plus après le début)';
comment on column defis.jeton_invitation is 'Lien d''invitation (#/rejoindre/<jeton>), régénérable par l''organisateur ; masqué dans l''Atelier';
comment on column defis.equipes is 'Noms des équipes (vide = pas d''équipes, 8 au plus)';
comment on column defis.public is 'Défi public saisonnier, ouvert à tous, créé par l''admin';
comment on column defis.saison is 'Saison du défi public (ex. « Hiver 2027 »)';
comment on column defis.createur_id is 'Compte qui a créé le défi';
comment on column defis.clos_le is 'Défi clôturé : trophées de fin donnés et participants prévenus';
comment on column defis.archive_le is 'Défi retiré (on n''efface pas un défi)';
drop trigger if exists defis_modifie_le on defis;
create trigger defis_modifie_le before update on defis for each row execute function maj_modifie_le();

/* ------------------------------------------------------------------ participants */
create table if not exists participants (
  id uuid primary key default gen_random_uuid(),
  defi_id uuid not null references defis(id) on delete cascade,
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  equipe text check (length(equipe) between 1 and 30),
  role text not null default 'participant' check (role in ('organisateur', 'participant')),
  quitte_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists participants_defi_compte_uidx on participants (defi_id, compte_id);
create index if not exists participants_compte_id_idx on participants (compte_id);
comment on table participants is 'Comptes inscrits à un défi';
comment on column participants.equipe is 'Équipe choisie, parmi defis.equipes';
comment on column participants.role is 'organisateur (modifie, invite, retire) ou participant';
comment on column participants.quitte_le is 'A quitté le défi ou en a été retiré : sorti du classement';
drop trigger if exists participants_modifie_le on participants;
create trigger participants_modifie_le before update on participants for each row execute function maj_modifie_le();

/* ------------------------------------------------------------------ activités */
create table if not exists activites (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  jour date not null,
  pas integer not null default 0 check (pas >= 0),
  distance_m integer not null default 0 check (distance_m >= 0),
  minutes integer not null default 0 check (minutes between 0 and 1440),
  source text not null default 'manuel' check (source in ('manuel', 'sante', 'health_connect')),
  plafonne boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists activites_compte_jour_uidx on activites (compte_id, jour);
create index if not exists activites_jour_idx on activites (jour);
comment on table activites is 'Totaux d''activité par compte et par jour (aucun détail horaire, ni position, ni fréquence cardiaque)';
comment on column activites.jour is 'Jour local de l''appareil';
comment on column activites.pas is 'Pas du jour, ramenés au plafond du réglage plafond_pas';
comment on column activites.distance_m is 'Distance du jour en mètres, plafonnée (plafond_distance_m)';
comment on column activites.minutes is 'Minutes actives du jour, plafonnées (plafond_minutes)';
comment on column activites.source is 'manuel, sante (Santé, iPhone) ou health_connect (Android)';
comment on column activites.plafonne is 'Une valeur dépassait le plafond et a été ramenée (anti-triche)';
drop trigger if exists activites_modifie_le on activites;
create trigger activites_modifie_le before update on activites for each row execute function maj_modifie_le();

/* ------------------------------------------------------------------ réactions */
create table if not exists reactions (
  id uuid primary key default gen_random_uuid(),
  defi_id uuid not null references defis(id) on delete cascade,
  auteur_id uuid not null references utilisateurs(id) on delete cascade,
  cible_id uuid not null references utilisateurs(id) on delete cascade,
  emoji text not null check (emoji in ('👏', '🔥', '💪', '🏆', '😂', '🚀')),
  cree_le timestamptz not null default now()
);
create index if not exists reactions_defi_id_idx on reactions (defi_id, cree_le desc);
create index if not exists reactions_auteur_id_idx on reactions (auteur_id);
create index if not exists reactions_cible_id_idx on reactions (cible_id);
comment on table reactions is 'Fil d''encouragements : un emoji envoyé à un participant (pas de texte libre)';
comment on column reactions.auteur_id is 'Compte qui encourage';
comment on column reactions.cible_id is 'Participant encouragé';

/* ------------------------------------------------------------------ trophées */
create table if not exists trophees (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  code text not null check (code in ('premier_defi', 'podium', 'victoire', 'serie_7', 'serie_30', '10k', 'marathon', 'equipe_gagnante', 'supporter')),
  defi_id uuid references defis(id) on delete set null,
  obtenu_le timestamptz not null default now(),
  cree_le timestamptz not null default now()
);
create unique index if not exists trophees_compte_code_defi_uidx on trophees (compte_id, code, defi_id) where defi_id is not null;
create unique index if not exists trophees_compte_code_uidx on trophees (compte_id, code) where defi_id is null;
create index if not exists trophees_compte_id_idx on trophees (compte_id, obtenu_le desc);
create index if not exists trophees_defi_id_idx on trophees (defi_id);
comment on table trophees is 'Badges obtenus';
comment on column trophees.code is 'premier_defi, podium, victoire, serie_7, serie_30, 10k, marathon, equipe_gagnante ou supporter';
comment on column trophees.defi_id is 'Défi qui l''a donné (null pour un badge personnel)';
comment on column trophees.obtenu_le is 'Date d''obtention';

/* ------------------------------------------------------------------ signalements */
create table if not exists signalements (
  id uuid primary key default gen_random_uuid(),
  defi_id uuid not null references defis(id) on delete cascade,
  auteur_id uuid not null references utilisateurs(id) on delete cascade,
  cible_id uuid not null references utilisateurs(id) on delete cascade,
  jour date not null,
  statut text not null default 'ouvert' check (statut in ('ouvert', 'retenu', 'rejete')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists signalements_unique_uidx on signalements (defi_id, auteur_id, cible_id, jour);
create index if not exists signalements_auteur_id_idx on signalements (auteur_id);
create index if not exists signalements_cible_id_idx on signalements (cible_id);
create index if not exists signalements_statut_idx on signalements (statut);
comment on table signalements is 'Anti-triche : un participant conteste le jour d''un autre ; l''admin tranche depuis l''Atelier';
comment on column signalements.auteur_id is 'Compte qui signale';
comment on column signalements.cible_id is 'Participant signalé';
comment on column signalements.jour is 'Jour contesté';
comment on column signalements.statut is 'ouvert, retenu (jour exclu du classement de ce défi) ou rejete';
drop trigger if exists signalements_modifie_le on signalements;
create trigger signalements_modifie_le before update on signalements for each row execute function maj_modifie_le();

/* ------------------------------------------------------------------ appareils (notifications) */
create table if not exists appareils (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  jeton_push text not null check (length(jeton_push) between 20 and 4096),
  plateforme text not null check (plateforme in ('android', 'ios')),
  vu_le timestamptz not null default now(),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists appareils_jeton_push_uidx on appareils (jeton_push);
create index if not exists appareils_compte_id_idx on appareils (compte_id);
comment on table appareils is 'Téléphones qui reçoivent les notifications (Firebase Cloud Messaging) ; masqué en partie dans l''Atelier';
comment on column appareils.jeton_push is 'Jeton d''envoi donné par Firebase à l''app mobile';
comment on column appareils.plateforme is 'android ou ios';
comment on column appareils.vu_le is 'Dernière fois que l''app a confirmé ce jeton (retiré après 90 jours sans nouvelle)';
drop trigger if exists appareils_modifie_le on appareils;
create trigger appareils_modifie_le before update on appareils for each row execute function maj_modifie_le();
