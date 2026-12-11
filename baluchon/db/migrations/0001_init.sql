-- 0001_init.sql — tables de Baluchon V1 : voyages, membres, sondage de dates, propositions et votes, dépenses.
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).
-- Plus tard (une migration chacune) : etapes (itinéraire), documents (chiffrés), messages (discussion).

-- Voyages
create table if not exists voyages (
  id uuid primary key default gen_random_uuid(),
  titre text not null check (length(titre) between 1 and 80),
  destination text not null check (length(destination) between 1 and 120),
  description text check (length(description) <= 500),
  debut date,
  fin date,
  jeton_invitation text not null default replace(gen_random_uuid()::text, '-', '') check (length(jeton_invitation) between 24 and 64),
  invitation_active boolean not null default true,
  cree_par uuid references utilisateurs(id) on delete set null,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  check (fin is null or debut is null or fin >= debut)
);
create unique index if not exists voyages_jeton_invitation_uidx on voyages (jeton_invitation);
create index if not exists voyages_cree_par_idx on voyages (cree_par);
create index if not exists voyages_debut_idx on voyages (debut);
comment on table voyages is 'Voyages préparés à plusieurs (week-end, EVJF, vacances en famille)';
comment on column voyages.destination is 'Lieu du voyage, en texte libre (« Lisbonne », « Gîte du Morvan »)';
comment on column voyages.description is 'Le mot de l''organisateur pour le groupe';
comment on column voyages.debut is 'Premier jour ; vide tant que le sondage de dates n''est pas clos';
comment on column voyages.fin is 'Dernier jour';
comment on column voyages.jeton_invitation is 'Clé secrète du lien d''invitation (?invitation=…) ; renouvelée pour couper l''ancien lien';
comment on column voyages.invitation_active is 'Faux : le lien d''invitation ne permet plus de rejoindre';
comment on column voyages.cree_par is 'Compte qui a créé le voyage';
comment on column voyages.archive_le is 'Voyage retiré par un organisateur ; null = visible (rien n''est effacé)';
drop trigger if exists voyages_modifie_le on voyages;
create trigger voyages_modifie_le before update on voyages for each row execute function maj_modifie_le();

-- Membres d’un voyage
create table if not exists membres (
  id uuid primary key default gen_random_uuid(),
  voyage_id uuid not null references voyages(id) on delete cascade,
  compte_id uuid references utilisateurs(id) on delete set null,
  nom text not null check (length(nom) between 1 and 60),
  role text not null default 'participant' check (role in ('organisateur', 'participant')),
  parti_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists membres_voyage_id_idx on membres (voyage_id);
create index if not exists membres_compte_id_idx on membres (compte_id);
create unique index if not exists membres_voyage_compte_uidx on membres (voyage_id, compte_id) where compte_id is not null;
comment on table membres is 'Personnes d''un voyage, avec ou sans compte ; un membre ne s''efface pas (ses dépenses restent justes)';
comment on column membres.compte_id is 'Compte de la personne ; vide = membre ajouté par son seul nom (ou compte supprimé)';
comment on column membres.nom is 'Nom affiché dans ce voyage';
comment on column membres.role is 'organisateur ou participant, propre à ce voyage';
comment on column membres.parti_le is 'A quitté le voyage ou en a été retiré ; null = membre actif';
drop trigger if exists membres_modifie_le on membres;
create trigger membres_modifie_le before update on membres for each row execute function maj_modifie_le();

-- Sondage de dates
create table if not exists sondages (
  id uuid primary key default gen_random_uuid(),
  voyage_id uuid not null references voyages(id) on delete cascade,
  question text not null default 'Quelles dates vous arrangent ?' check (length(question) between 1 and 120),
  options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 12),
  cree_par uuid references membres(id) on delete set null,
  clos_le timestamptz,
  option_retenue text,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists sondages_voyage_id_idx on sondages (voyage_id);
create index if not exists sondages_cree_par_idx on sondages (cree_par);
comment on table sondages is 'Sondages de dates d''un voyage';
comment on column sondages.question is 'Question posée au groupe';
comment on column sondages.options is 'Dates proposées : [{ "id": "o1", "debut": "2027-05-14", "fin": "2027-05-17" }]';
comment on column sondages.cree_par is 'Membre organisateur qui a lancé le sondage';
comment on column sondages.clos_le is 'Sondage fermé ; null = ouvert aux réponses';
comment on column sondages.option_retenue is 'id de l''option choisie, recopiée dans voyages.debut et voyages.fin';
drop trigger if exists sondages_modifie_le on sondages;
create trigger sondages_modifie_le before update on sondages for each row execute function maj_modifie_le();

create table if not exists reponses (
  id uuid primary key default gen_random_uuid(),
  sondage_id uuid not null references sondages(id) on delete cascade,
  membre_id uuid not null references membres(id) on delete cascade,
  choix jsonb not null default '{}' check (jsonb_typeof(choix) = 'object'),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists reponses_sondage_membre_uidx on reponses (sondage_id, membre_id);
create index if not exists reponses_membre_id_idx on reponses (membre_id);
comment on table reponses is 'Réponse d''un membre au sondage de dates (une par membre)';
comment on column reponses.choix is 'Avis par option : { "o1": "oui", "o2": "si_besoin", "o3": "non" }';
drop trigger if exists reponses_modifie_le on reponses;
create trigger reponses_modifie_le before update on reponses for each row execute function maj_modifie_le();

-- Propositions et votes
create table if not exists propositions (
  id uuid primary key default gen_random_uuid(),
  voyage_id uuid not null references voyages(id) on delete cascade,
  type text not null default 'activite' check (type in ('logement', 'activite', 'restaurant', 'transport', 'autre')),
  titre text not null check (length(titre) between 1 and 120),
  lien text check (lien ~ '^https?://' and length(lien) <= 1000),
  prix numeric(12,2) check (prix >= 0),
  unite_prix text not null default 'total' check (unite_prix in ('total', 'personne', 'nuit')),
  description text check (length(description) <= 500),
  votes integer not null default 0 check (votes >= 0),
  statut text not null default 'ouverte' check (statut in ('ouverte', 'retenue', 'ecartee')),
  membre_id uuid references membres(id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists propositions_voyage_votes_idx on propositions (voyage_id, votes desc);
create index if not exists propositions_membre_id_idx on propositions (membre_id);
comment on table propositions is 'Logements, activités, restaurants… proposés au vote du groupe';
comment on column propositions.type is 'logement, activite, restaurant, transport ou autre (deviné d''après le lien)';
comment on column propositions.lien is 'Annonce sur un autre site ou une autre app (Airbnb, Booking…), ouverte par le membre, jamais chargée par Baluchon';
comment on column propositions.prix is 'Prix TTC en euros (facultatif)';
comment on column propositions.unite_prix is 'Le prix vaut pour : total, personne ou nuit';
comment on column propositions.votes is 'Nombre de votes, tenu à jour avec la table votes';
comment on column propositions.statut is 'ouverte, retenue ou ecartee (décidé par un organisateur)';
comment on column propositions.membre_id is 'Membre qui a fait la proposition';
drop trigger if exists propositions_modifie_le on propositions;
create trigger propositions_modifie_le before update on propositions for each row execute function maj_modifie_le();

create table if not exists votes (
  id uuid primary key default gen_random_uuid(),
  proposition_id uuid not null references propositions(id) on delete cascade,
  membre_id uuid not null references membres(id) on delete cascade,
  cree_le timestamptz not null default now()
);
create unique index if not exists votes_proposition_membre_uidx on votes (proposition_id, membre_id);
create index if not exists votes_membre_id_idx on votes (membre_id);
comment on table votes is 'Qui a voté pour quelle proposition (un vote par membre et par proposition)';

-- Dépenses
create table if not exists depenses (
  id uuid primary key default gen_random_uuid(),
  voyage_id uuid not null references voyages(id) on delete cascade,
  payeur_id uuid not null references membres(id) on delete no action,
  titre text not null check (length(titre) between 1 and 120),
  montant numeric(12,2) not null check (montant > 0 and montant < 1000000),
  date_le date not null default current_date,
  categorie text not null default 'autre' check (categorie in ('logement', 'transport', 'repas', 'courses', 'activite', 'autre')),
  parts jsonb not null check (jsonb_typeof(parts) = 'array' and jsonb_array_length(parts) >= 1),
  type text not null default 'depense' check (type in ('depense', 'remboursement')),
  cree_par uuid references membres(id) on delete set null,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists depenses_voyage_date_idx on depenses (voyage_id, date_le desc);
create index if not exists depenses_payeur_id_idx on depenses (payeur_id);
create index if not exists depenses_cree_par_idx on depenses (cree_par);
comment on table depenses is 'Dépenses partagées d''un voyage et remboursements entre membres';
comment on column depenses.payeur_id is 'Membre qui a payé ; un membre qui a payé ne peut pas être effacé seul (no action : seul l''effacement du voyage entier passe)';
comment on column depenses.montant is 'Montant TTC en euros';
comment on column depenses.categorie is 'logement, transport, repas, courses, activite ou autre';
comment on column depenses.date_le is 'Jour de la dépense';
comment on column depenses.parts is 'Répartition : [{ "membre_id": "…", "montant": 21.34 }], somme égale au montant';
comment on column depenses.type is 'depense, ou remboursement (le payeur rembourse le seul membre des parts)';
comment on column depenses.cree_par is 'Membre qui a saisi la dépense';
drop trigger if exists depenses_modifie_le on depenses;
create trigger depenses_modifie_le before update on depenses for each row execute function maj_modifie_le();
