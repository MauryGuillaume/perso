-- 0001_init.sql — tables de Meno (cadrage validé le 11/12/2026). Conventions : KIT.md § 9.
-- Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction. maj_modifie_le() vient du socle.
-- Le catalogue des 66 rôles est dans le code (public/roles.js) : rien en base.
-- L'état d'une partie en cours (rôles, actions de nuit, votes, récit) est un seul document JSON (parties.etat),
-- écrit d'un bloc à chaque changement : une partie survit à un redémarrage et ne peut pas être à moitié enregistrée.

create table if not exists compositions (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null references utilisateurs(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 60),
  nb_joueurs integer not null check (nb_joueurs between 5 and 30),
  roles jsonb not null default '{}'::jsonb check (jsonb_typeof(roles) = 'object'),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists compositions_auteur_idx on compositions (auteur_id, modifie_le desc);
comment on table compositions is 'Compositions de partie enregistrées par un hôte (« Colo 15 joueurs ») ; 1 en Gratuit';
comment on column compositions.roles is 'Nombre de chaque rôle : { "loup": 3, "voyante": 1 } (identifiants de public/roles.js ou maison_<id>)';
comment on column compositions.nb_joueurs is 'Nombre de joueurs prévu';
drop trigger if exists compositions_modifie_le on compositions;
create trigger compositions_modifie_le before update on compositions for each row execute function maj_modifie_le();

create table if not exists roles_maison (
  id uuid primary key default gen_random_uuid(),
  auteur_id uuid not null references utilisateurs(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 30),
  emoji text not null default '✨' check (length(emoji) between 1 and 16),
  camp text not null default 'village' check (camp in ('village', 'loups', 'solitaire')),
  meute boolean not null default false,
  pouvoir text not null default 'aucun' check (pouvoir in ('aucun', 'voir_role', 'voir_camp', 'proteger', 'tuer', 'corbeau')),
  texte text not null check (length(texte) between 1 and 600),
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists roles_maison_auteur_idx on roles_maison (auteur_id) where archive_le is null;
comment on table roles_maison is 'Rôles inventés par un hôte (Premium) : nom, camp, texte et un pouvoir pris dans la liste';
comment on column roles_maison.meute is 'Pour un rôle du camp des loups : dévore avec la meute la nuit';
comment on column roles_maison.pouvoir is 'aucun, voir_role, voir_camp, proteger, tuer (une fois) ou corbeau (+2 voix contre un suspect)';
comment on column roles_maison.archive_le is 'Rôle retiré (gardé pour les parties qui l''utilisent)';
drop trigger if exists roles_maison_modifie_le on roles_maison;
create trigger roles_maison_modifie_le before update on roles_maison for each row execute function maj_modifie_le();

create table if not exists parties (
  id uuid primary key default gen_random_uuid(),
  hote_id uuid not null references utilisateurs(id) on delete cascade,
  code text not null check (code ~ '^[0-9]{4}$'),
  statut text not null default 'salon' check (statut in ('salon', 'en_cours', 'finie', 'abandonnee')),
  composition jsonb not null default '{}'::jsonb,
  options jsonb not null default '{}'::jsonb,
  joueurs_max integer not null default 8 check (joueurs_max between 1 and 30),
  etat jsonb,
  nb_joueurs integer not null default 0 check (nb_joueurs >= 0),
  tours integer not null default 0 check (tours >= 0),
  camp_gagnant text,
  duree_s integer check (duree_s >= 0),
  commencee_le timestamptz,
  finie_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists parties_code_ouvert_uidx on parties (code) where statut in ('salon', 'en_cours');
create index if not exists parties_hote_idx on parties (hote_id, cree_le desc);
create index if not exists parties_statut_idx on parties (statut, modifie_le);
comment on table parties is 'Parties lancées par un hôte : salon (code à 4 chiffres), partie en cours (etat) puis résumé sans prénom';
comment on column parties.code is 'Code à 4 chiffres pour rejoindre, unique parmi les parties ouvertes';
comment on column parties.composition is 'Rôles choisis dans le salon { "loup": 2, … } ; rôles maison copiés dans options.defs';
comment on column parties.options is 'Durées (nuit, chaque rôle, débat, vote), révélation à la mort, capitaine, vote public, égalité';
comment on column parties.joueurs_max is 'Joueurs au plus, selon l''offre de l''hôte (8 en Gratuit)';
comment on column parties.etat is 'État complet de la partie (moteur app/moteur.js) ; effacé avec les prénoms JOUEURS_JOURS après la fin';
comment on column parties.camp_gagnant is 'village, loups, amoureux, un solitaire, personne';
drop trigger if exists parties_modifie_le on parties;
create trigger parties_modifie_le before update on parties for each row execute function maj_modifie_le();

create table if not exists joueurs_partie (
  id uuid primary key default gen_random_uuid(),
  partie_id uuid not null references parties(id) on delete cascade,
  compte_id uuid references utilisateurs(id) on delete set null,
  prenom text not null check (length(prenom) between 1 and 20),
  emoji text not null default '🙂' check (length(emoji) between 1 and 16),
  place integer not null default 0 check (place >= 0),
  jeton_empreinte text not null,
  exclu boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists joueurs_partie_partie_idx on joueurs_partie (partie_id, place);
create index if not exists joueurs_partie_compte_idx on joueurs_partie (compte_id) where compte_id is not null;
create unique index if not exists joueurs_partie_jeton_uidx on joueurs_partie (partie_id, jeton_empreinte);
comment on table joueurs_partie is 'Joueurs d''une partie, sans compte (prénom + emoji) ; effacés JOUEURS_JOURS après la fin';
comment on column joueurs_partie.compte_id is 'Rempli seulement pour l''hôte quand il joue';
comment on column joueurs_partie.place is 'Ordre autour de la table (voisins : Maître-chien, Chevalier, Renard, Empathe)';
comment on column joueurs_partie.jeton_empreinte is 'Empreinte SHA-256 du jeton du téléphone (le jeton reste dans un cookie HttpOnly)';
drop trigger if exists joueurs_partie_modifie_le on joueurs_partie;
create trigger joueurs_partie_modifie_le before update on joueurs_partie for each row execute function maj_modifie_le();
