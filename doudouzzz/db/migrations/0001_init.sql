-- 0001_init.sql — tables de Doudouzzz (cadrage validé le 10/12/2026). Conventions : KIT.md § 9.
-- Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- Principe : AUCUN prénom d'enfant ni texte d'histoire lié à un compte. Les héros, la bibliothèque et les réglages
-- restent sur le téléphone (IndexedDB). L'IA écrit avec les repères {HEROS} et {DOUDOU}, remplacés sur le téléphone.

-- ---------------------------------------------------------------- histoires_secours
create table if not exists histoires_secours (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(titre) between 2 and 120),
  texte text not null check (length(texte) between 50 and 20000),
  souci text check (souci ~ '^[a-z_]{2,40}$'),
  duree_min integer not null default 5 check (duree_min in (3, 5, 10, 15)),
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists histoires_secours_titre_uidx on histoires_secours (titre);
create index if not exists histoires_secours_souci_idx on histoires_secours (souci) where actif;
comment on table histoires_secours is 'Contes écrits à la main, servis quand l''IA ne répond pas (repères {HEROS} et {DOUDOU})';
comment on column histoires_secours.titre is 'Titre, avec les repères {HEROS} et {DOUDOU}';
comment on column histoires_secours.texte is 'Texte du conte, avec les repères {HEROS} (le héros) et {DOUDOU} (son doudou)';
comment on column histoires_secours.souci is 'Code du petit souci traité (peur_noir, dispute…) ; vide = conte sans souci';
comment on column histoires_secours.duree_min is 'Durée de lecture à voix haute, en minutes (3, 5, 10 ou 15)';
comment on column histoires_secours.actif is 'Décoché : n''est plus servi';
drop trigger if exists histoires_secours_modifie_le on histoires_secours;
create trigger histoires_secours_modifie_le before update on histoires_secours for each row execute function maj_modifie_le();

-- ---------------------------------------------------------------- cache_histoires
create table if not exists cache_histoires (
  id uuid primary key default gen_random_uuid(),
  cle text not null check (cle ~ '^[0-9a-f]{64}$'),
  titre text not null check (length(titre) between 2 and 120),
  texte text not null check (length(texte) between 50 and 20000),
  nb_mots integer not null check (nb_mots > 0),
  fournisseur text not null check (fournisseur in ('gemini', 'claude')),
  modele text not null check (length(modele) between 1 and 60),
  nb_lectures integer not null default 0 check (nb_lectures >= 0),
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists cache_histoires_cle_idx on cache_histoires (cle, cree_le desc) where actif;
comment on table cache_histoires is 'Histoires écrites par l''IA, sans aucun prénom (repères {HEROS} et {DOUDOU}) : réutilisées pour économiser l''IA et en repli';
comment on column cache_histoires.cle is 'Empreinte SHA-256 de la demande : sorte, thème ou souci, émotion, durée, tranche d''âge, genre, type de doudou';
comment on column cache_histoires.titre is 'Titre, avec les repères';
comment on column cache_histoires.texte is 'Texte, avec les repères {HEROS} et {DOUDOU}';
comment on column cache_histoires.nb_mots is 'Nombre de mots du texte';
comment on column cache_histoires.fournisseur is 'IA qui l''a écrite : gemini ou claude';
comment on column cache_histoires.modele is 'Modèle exact (ex. gemini-3.1-flash-lite)';
comment on column cache_histoires.nb_lectures is 'Nombre de fois où elle a été servie';
comment on column cache_histoires.actif is 'Décoché depuis l''Atelier : n''est plus jamais servie';
drop trigger if exists cache_histoires_modifie_le on cache_histoires;
create trigger cache_histoires_modifie_le before update on cache_histoires for each row execute function maj_modifie_le();

-- ---------------------------------------------------------------- generations
create table if not exists generations (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  sorte text not null default 'personnalisee' check (sorte in ('personnalisee', 'souci')),
  theme text check (theme ~ '^[a-z_]{2,40}$'),
  souci text check (souci ~ '^[a-z_]{2,40}$'),
  duree_min integer not null default 5 check (duree_min in (3, 5, 10, 15)),
  source text not null check (source in ('gemini', 'claude', 'cache', 'secours')),
  modele text check (length(modele) <= 60),
  histoire_id uuid references cache_histoires(id) on delete set null,
  secours_id uuid references histoires_secours(id) on delete set null,
  statut text not null default 'ok' check (statut in ('ok', 'refus', 'erreur')),
  duree_ms integer check (duree_ms >= 0),
  cree_le timestamptz not null default now()
);
create index if not exists generations_compte_id_cree_le_idx on generations (compte_id, cree_le desc);
create index if not exists generations_source_cree_le_idx on generations (source, cree_le);
create index if not exists generations_histoire_id_idx on generations (histoire_id);
create index if not exists generations_secours_id_idx on generations (secours_id);
comment on table generations is 'Une ligne par histoire demandée : quota de l''offre et statistiques. Ni prénom ni texte';
comment on column generations.compte_id is 'Parent qui a demandé l''histoire';
comment on column generations.sorte is 'personnalisee (écran Histoire) ou souci (écran Petits soucis du jour)';
comment on column generations.theme is 'Code du thème (foret, espace…)';
comment on column generations.souci is 'Code du souci (peur_noir, dispute…, autre) ; le texte libre n''est jamais gardé';
comment on column generations.duree_min is 'Durée demandée, en minutes';
comment on column generations.source is 'Qui a fourni l''histoire : gemini, claude, cache ou secours';
comment on column generations.modele is 'Modèle d''IA utilisé';
comment on column generations.histoire_id is 'Histoire du cache servie (ou écrite à cette occasion)';
comment on column generations.secours_id is 'Histoire de secours servie';
comment on column generations.statut is 'ok, refus (sécurité) ou erreur (aucune histoire servie)';
comment on column generations.duree_ms is 'Temps de réponse de l''IA, en millisecondes';
