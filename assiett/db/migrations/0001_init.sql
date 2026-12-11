-- 0001_init.sql — tables d'Assiett' : foyers, recettes, planning, liste de courses, frigo, suggestions de l'IA.
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).

-- ---------------------------------------------------------------- foyers
create table if not exists foyers (
  id uuid primary key default gen_random_uuid(),
  nom text not null default 'Mon foyer' check (length(nom) between 1 and 60),
  code_invitation text not null default upper(substr(translate(md5(random()::text || clock_timestamp()::text), '01', 'XY'), 1, 6))
    check (code_invitation ~ '^[A-Z2-9]{6}$'),
  budget_semaine numeric(12,2) check (budget_semaine >= 0),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists foyers_code_invitation_uidx on foyers (code_invitation);
comment on table foyers is 'Foyers : famille, couple ou colocation qui partage recettes, planning et liste de courses';
comment on column foyers.nom is 'Nom affiché du foyer (« Famille Martin »)';
comment on column foyers.code_invitation is 'Code à 6 caractères à donner pour rejoindre le foyer ; régénérable par le propriétaire';
comment on column foyers.budget_semaine is 'Budget courses visé pour une semaine, en euros TTC (repris par les suggestions)';
drop trigger if exists foyers_modifie_le on foyers;
create trigger foyers_modifie_le before update on foyers for each row execute function maj_modifie_le();

-- ---------------------------------------------------------------- membres
create table if not exists membres (
  id uuid primary key default gen_random_uuid(),
  foyer_id uuid not null references foyers(id) on delete cascade,
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  role text not null default 'membre' check (role in ('proprietaire', 'membre')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists membres_foyer_id_idx on membres (foyer_id);
create unique index if not exists membres_compte_id_uidx on membres (compte_id);
comment on table membres is 'Comptes membres d''un foyer (un seul foyer par compte)';
comment on column membres.foyer_id is 'Foyer du compte';
comment on column membres.compte_id is 'Compte de la personne';
comment on column membres.role is 'proprietaire (renomme, invite, retire) ou membre';
drop trigger if exists membres_modifie_le on membres;
create trigger membres_modifie_le before update on membres for each row execute function maj_modifie_le();

-- ---------------------------------------------------------------- recettes
create table if not exists recettes (
  id uuid primary key default gen_random_uuid(),
  foyer_id uuid not null references foyers(id) on delete cascade,
  titre text not null check (length(titre) between 1 and 120),
  portions integer not null default 4 check (portions between 1 and 50),
  temps_min integer check (temps_min between 0 and 1440),
  etapes text[] not null default '{}' check (coalesce(array_length(etapes, 1), 0) <= 60),
  source_url text check (length(source_url) <= 500 and source_url ~* '^https?://'),
  photo bytea check (octet_length(photo) <= 2097152),
  photo_type text check (photo_type in ('image/jpeg', 'image/png', 'image/webp')),
  origine text not null default 'saisie' check (origine in ('saisie', 'import', 'ia')),
  cout_estime numeric(12,2) check (cout_estime >= 0),
  favori boolean not null default false,
  cree_par uuid references utilisateurs(id) on delete set null,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists recettes_foyer_id_titre_idx on recettes (foyer_id, lower(titre)) where archive_le is null;
create index if not exists recettes_foyer_id_idx on recettes (foyer_id);
create index if not exists recettes_cree_par_idx on recettes (cree_par);
comment on table recettes is 'Recettes du foyer : saisies, importées d''un site ou proposées par l''IA';
comment on column recettes.portions is 'Nombre de portions de la recette d''origine (base du recalcul des quantités)';
comment on column recettes.temps_min is 'Temps total (préparation et cuisson), en minutes';
comment on column recettes.etapes is 'Étapes de la recette, dans l''ordre';
comment on column recettes.source_url is 'Adresse de la page d''origine (import)';
comment on column recettes.photo is 'Photo du plat (2 Mo maximum)';
comment on column recettes.photo_type is 'Format de la photo';
comment on column recettes.origine is 'saisie, import (adresse web) ou ia (suggestion enregistrée)';
comment on column recettes.cout_estime is 'Coût TTC estimé pour le nombre de portions de la recette, en euros';
comment on column recettes.favori is 'Recette favorite du foyer';
comment on column recettes.cree_par is 'Compte qui a ajouté la recette';
comment on column recettes.archive_le is 'Date de retrait ; null = recette visible (on n''efface pas une recette planifiée)';
drop trigger if exists recettes_modifie_le on recettes;
create trigger recettes_modifie_le before update on recettes for each row execute function maj_modifie_le();

-- ---------------------------------------------------------------- ingredients
create table if not exists ingredients (
  id uuid primary key default gen_random_uuid(),
  recette_id uuid not null references recettes(id) on delete cascade,
  position integer not null default 0,
  nom text not null check (length(nom) between 1 and 120),
  quantite numeric(12,2) check (quantite > 0),
  unite text check (unite in ('g', 'kg', 'ml', 'cl', 'l', 'piece', 'cac', 'cas', 'pincee', 'botte', 'sachet', 'boite', 'tranche', 'gousse')),
  rayon text not null default 'autre' check (rayon in ('fruits-legumes', 'boucherie-poisson', 'cremerie', 'boulangerie', 'epicerie-salee',
    'epicerie-sucree', 'surgeles', 'boissons', 'hygiene-maison', 'autre')),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists ingredients_recette_id_position_idx on ingredients (recette_id, position);
comment on table ingredients is 'Ingrédients d''une recette, pour le nombre de portions de la recette';
comment on column ingredients.position is 'Ordre d''affichage';
comment on column ingredients.quantite is 'Quantité ; vide = selon le goût';
comment on column ingredients.unite is 'Unité : g, kg, ml, cl, l, piece, cac (cuillère à café), cas (cuillère à soupe), pincee, botte, sachet, boite, tranche, gousse';
comment on column ingredients.rayon is 'Rayon du magasin (deviné à la saisie, modifiable)';
drop trigger if exists ingredients_modifie_le on ingredients;
create trigger ingredients_modifie_le before update on ingredients for each row execute function maj_modifie_le();

-- ---------------------------------------------------------------- planning
create table if not exists planning (
  id uuid primary key default gen_random_uuid(),
  foyer_id uuid not null references foyers(id) on delete cascade,
  date_le date not null,
  moment text not null check (moment in ('midi', 'soir')),
  recette_id uuid not null references recettes(id) on delete cascade,
  portions integer not null default 4 check (portions between 1 and 50),
  position integer not null default 0,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists planning_foyer_id_date_idx on planning (foyer_id, date_le);
create index if not exists planning_recette_id_idx on planning (recette_id);
comment on table planning is 'Plats posés sur les repas de la semaine (plusieurs plats par repas possibles)';
comment on column planning.date_le is 'Jour du repas';
comment on column planning.moment is 'midi ou soir';
comment on column planning.portions is 'Portions à cuisiner : les quantités de la recette sont recalculées';
comment on column planning.position is 'Ordre des plats dans le repas';
drop trigger if exists planning_modifie_le on planning;
create trigger planning_modifie_le before update on planning for each row execute function maj_modifie_le();

-- ---------------------------------------------------------------- courses
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  foyer_id uuid not null references foyers(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 120),
  quantite numeric(12,2) check (quantite > 0),
  unite text check (unite in ('g', 'kg', 'ml', 'cl', 'l', 'piece', 'cac', 'cas', 'pincee', 'botte', 'sachet', 'boite', 'tranche', 'gousse')),
  rayon text not null default 'autre' check (rayon in ('fruits-legumes', 'boucherie-poisson', 'cremerie', 'boulangerie', 'epicerie-salee',
    'epicerie-sucree', 'surgeles', 'boissons', 'hygiene-maison', 'autre')),
  coche boolean not null default false,
  ajoute_par uuid references utilisateurs(id) on delete set null,
  semaine date check (extract(isodow from semaine) = 1),
  coche_par uuid references utilisateurs(id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists courses_foyer_id_rayon_idx on courses (foyer_id, rayon, coche);
create index if not exists courses_ajoute_par_idx on courses (ajoute_par);
create index if not exists courses_coche_par_idx on courses (coche_par);
comment on table courses is 'Liste de courses partagée du foyer, cochée en direct en magasin';
comment on column courses.quantite is 'Quantité totale (somme consolidée du planning)';
comment on column courses.unite is 'Unité (g et kg, ml, cl et l additionnés ensemble)';
comment on column courses.rayon is 'Rayon du magasin';
comment on column courses.coche is 'Article pris (dans le chariot)';
comment on column courses.ajoute_par is 'Compte qui a ajouté l''article à la main ; vide = généré depuis le planning';
comment on column courses.semaine is 'Lundi de la semaine qui a généré l''article ; vide = ajout à la main';
comment on column courses.coche_par is 'Compte qui a coché l''article';
drop trigger if exists courses_modifie_le on courses;
create trigger courses_modifie_le before update on courses for each row execute function maj_modifie_le();

-- ---------------------------------------------------------------- frigo
create table if not exists frigo (
  id uuid primary key default gen_random_uuid(),
  foyer_id uuid not null references foyers(id) on delete cascade,
  nom text not null check (length(nom) between 1 and 120),
  cree_le timestamptz not null default now()
);
create index if not exists frigo_foyer_id_idx on frigo (foyer_id);
comment on table frigo is 'Ce qu''il reste dans le frigo et les placards (« 3 courgettes », « reste de riz »), pour les suggestions';
comment on column frigo.nom is 'Ce qu''il reste, en texte libre';

-- ---------------------------------------------------------------- suggestions
create table if not exists suggestions (
  id uuid primary key default gen_random_uuid(),
  foyer_id uuid not null references foyers(id) on delete cascade,
  compte_id uuid references utilisateurs(id) on delete set null,
  budget numeric(12,2) check (budget >= 0),
  reponse jsonb not null default '[]',
  consommation integer not null default 0 check (consommation >= 0),
  cree_le timestamptz not null default now()
);
create index if not exists suggestions_foyer_id_date_idx on suggestions (foyer_id, cree_le desc);
create index if not exists suggestions_compte_id_date_idx on suggestions (compte_id, cree_le);
comment on table suggestions is 'Journal des suggestions de l''IA (limite du mois et suivi du coût)';
comment on column suggestions.compte_id is 'Compte qui a demandé la suggestion';
comment on column suggestions.budget is 'Budget donné pour le repas, en euros TTC';
comment on column suggestions.reponse is 'Idées renvoyées par l''IA : titre, ingrédients, étapes, coût';
comment on column suggestions.consommation is 'Jetons consommés par l''appel (entrée + sortie)';

-- ---------------------------------------------------------------- départ d'un membre
-- Quand un compte quitte un foyer (ou est supprimé) : le plus ancien membre devient propriétaire,
-- et un foyer sans plus aucun membre est supprimé avec tout son contenu (suppression du compte depuis l'app).
create or replace function membres_apres_depart() returns trigger language plpgsql as $$
begin
  if not exists (select 1 from membres where foyer_id = old.foyer_id) then
    delete from foyers where id = old.foyer_id;
  elsif old.role = 'proprietaire' and not exists (select 1 from membres where foyer_id = old.foyer_id and role = 'proprietaire') then
    update membres set role = 'proprietaire'
      where id = (select id from membres where foyer_id = old.foyer_id order by cree_le limit 1);
  end if;
  return null;
end $$;
comment on function membres_apres_depart() is 'Transmet le foyer au plus ancien membre, ou supprime un foyer vide';
drop trigger if exists membres_depart on membres;
create trigger membres_depart after delete on membres for each row execute function membres_apres_depart();
