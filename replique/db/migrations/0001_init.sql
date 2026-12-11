-- 0001_init.sql — tables de Réplique (cadrage du 27/11/2026, kit « App complète » 1.6.0).
-- Conventions : KIT.md § 9. Pas de BEGIN/COMMIT : noyau/base.js met chaque fichier dans une transaction.
-- maj_modifie_le() est fournie par le socle (noyau/migrations/0001_socle.sql).
-- Tout ce qui appartient à un compte part avec lui (on delete cascade) : la suppression du compte depuis l'app marche.

/* ---------- profils ---------- */
create table if not exists profils (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null unique references utilisateurs(id) on delete cascade,
  langue text not null default 'en' check (langue in ('en')),
  niveau text not null default 'A2' check (niveau in ('A1', 'A2', 'B1', 'B2', 'C1')),
  vitesse_voix integer not null default 90 check (vitesse_voix between 50 and 150),
  lecture_auto boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
comment on table profils is 'Réglages d''apprentissage d''un compte : langue travaillée, niveau, voix';
comment on column profils.compte_id is 'Compte (un profil par compte, créé à la première ouverture)';
comment on column profils.langue is 'Langue travaillée (en = anglais ; d''autres viendront par une nouvelle migration)';
comment on column profils.niveau is 'Niveau du cadre européen, de A1 à C1 : règle la longueur et le vocabulaire des réponses';
comment on column profils.vitesse_voix is 'Vitesse de lecture à voix haute, en % (100 = normale)';
comment on column profils.lecture_auto is 'Lire chaque réponse à voix haute dès qu''elle arrive';
drop trigger if exists profils_modifie_le on profils;
create trigger profils_modifie_le before update on profils for each row execute function maj_modifie_le();

/* ---------- situations ---------- */
create table if not exists situations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z-]{1,40}$'),
  titre text not null check (length(titre) between 1 and 60),
  description text not null check (length(description) between 1 and 200),
  objectif text not null check (length(objectif) between 1 and 200),
  role_ia text not null check (length(role_ia) between 1 and 200),
  ouverture text not null check (length(ouverture) between 1 and 300),
  icone text not null default 'libre' check (icone in ('hotel', 'repas', 'travail', 'avion', 'carte', 'libre')),
  ordre integer not null default 0,
  actif boolean not null default true,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create index if not exists situations_actif_ordre_idx on situations (actif, ordre);
comment on table situations is 'Situations prêtes proposées à l''accueil (gérées depuis l''Atelier)';
comment on column situations.code is 'Code technique stable (hotel, restaurant…)';
comment on column situations.description is 'Ce qu''on va vivre, en français';
comment on column situations.objectif is 'But à atteindre pendant la conversation, en français';
comment on column situations.role_ia is 'Rôle joué par l''IA, en anglais (consigne du modèle)';
comment on column situations.ouverture is 'Première réplique de l''IA, écrite à l''avance : ouvrir une conversation ne coûte rien';
comment on column situations.icone is 'Pictogramme de la carte';
comment on column situations.ordre is 'Ordre d''affichage (croissant)';
comment on column situations.actif is 'Faux : situation masquée sans être effacée';
drop trigger if exists situations_modifie_le on situations;
create trigger situations_modifie_le before update on situations for each row execute function maj_modifie_le();

insert into situations (code, titre, description, objectif, role_ia, ouverture, icone, ordre) values
  ('hotel', 'À l''hôtel', 'Tu arrives à l''hôtel avec ta réservation. La réceptionniste t''accueille.',
   'Faire ton arrivée et obtenir une chambre plus calme.', 'a friendly hotel receptionist',
   'Good evening and welcome to the Harbour View Hotel! Do you have a reservation with us?', 'hotel', 1),
  ('restaurant', 'Au restaurant', 'Tu dînes dans un petit restaurant. Le serveur vient prendre ta commande.',
   'Commander un plat, signaler une allergie et demander l''addition.', 'a relaxed waiter in a small restaurant',
   'Hi there! Here is the menu. Can I get you something to drink while you decide?', 'repas', 2),
  ('entretien', 'Entretien d''embauche', 'Tu passes un entretien pour un poste qui te plaît.',
   'Te présenter, parler de ton expérience et poser une question sur le poste.', 'a kind but curious recruiter',
   'Thank you for coming in today. To start, could you tell me a little about yourself?', 'travail', 3),
  ('aeroport', 'À l''aéroport', 'Tu enregistres ton bagage pour un vol international.',
   'Enregistrer ta valise, choisir ta place et demander la porte d''embarquement.', 'a check-in agent at an airport',
   'Good morning! Where are you flying to today? May I see your passport, please?', 'avion', 4),
  ('chemin', 'Demander son chemin', 'Tu es perdu dans une ville que tu ne connais pas.',
   'Trouver le chemin de la gare et savoir combien de temps il faut.', 'a helpful local passer-by',
   'Hi! You look a little lost. Can I help you find something?', 'carte', 5)
on conflict (code) do nothing;

/* ---------- conversations ---------- */
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  situation_id uuid references situations(id) on delete restrict,
  situation_libre text check (length(situation_libre) between 10 and 300),
  langue text not null default 'en' check (langue in ('en')),
  niveau text not null check (niveau in ('A1', 'A2', 'B1', 'B2', 'C1')),
  humeur text check (humeur in ('serein', 'timide', 'presse')),
  messages jsonb not null default '[]'::jsonb check (jsonb_typeof(messages) = 'array'),
  echanges integer not null default 0 check (echanges >= 0),
  termine_le timestamptz,
  archive_le timestamptz,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint conversations_situation_ck check ((situation_id is null) <> (situation_libre is null))
);
create index if not exists conversations_compte_id_cree_idx on conversations (compte_id, cree_le desc);
create index if not exists conversations_situation_id_idx on conversations (situation_id);
comment on table conversations is 'Conversations d''entraînement : texte seulement, aucun son enregistré';
comment on column conversations.compte_id is 'Compte qui s''entraîne';
comment on column conversations.situation_id is 'Situation prête (ou vide si situation libre)';
comment on column conversations.situation_libre is 'Situation décrite par l''utilisateur (Premium)';
comment on column conversations.langue is 'Langue travaillée, copiée du profil';
comment on column conversations.niveau is 'Niveau au moment de la conversation';
comment on column conversations.humeur is 'Réponse à la question de l''accueil : serein, timide (phrases simples) ou presse (5 échanges)';
comment on column conversations.messages is 'Répliques dans l''ordre : [{ de: moi | ia, texte, le, simule, vocabulaire }]';
comment on column conversations.echanges is 'Nombre de répliques de l''utilisateur';
comment on column conversations.termine_le is 'Fin de la conversation (bouton Terminer ou nombre maximum d''échanges)';
comment on column conversations.archive_le is 'Retirée de l''historique par l''utilisateur';
drop trigger if exists conversations_modifie_le on conversations;
create trigger conversations_modifie_le before update on conversations for each row execute function maj_modifie_le();

/* ---------- corrections ---------- */
create table if not exists corrections (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references conversations(id) on delete cascade,
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  echange integer not null check (echange >= 1),
  original text not null check (length(original) between 1 and 500),
  corrige text not null check (length(corrige) between 1 and 500),
  explication text not null check (length(explication) between 1 and 300),
  categorie text not null check (categorie in ('grammaire', 'vocabulaire', 'tournure', 'naturel')),
  simulee boolean not null default false,
  cree_le timestamptz not null default now()
);
create index if not exists corrections_conversation_id_echange_idx on corrections (conversation_id, echange);
create index if not exists corrections_compte_id_cree_idx on corrections (compte_id, cree_le desc);
comment on table corrections is 'Les 3 corrections données après chaque échange (ne se modifient pas)';
comment on column corrections.compte_id is 'Compte corrigé (écran Corrections sur toutes ses conversations)';
comment on column corrections.echange is 'Numéro de la réplique corrigée dans la conversation';
comment on column corrections.original is 'Ce que l''utilisateur a dit';
comment on column corrections.corrige is 'La bonne façon (ou la plus naturelle) de le dire';
comment on column corrections.explication is 'Explication courte, en français';
comment on column corrections.categorie is 'grammaire, vocabulaire, tournure, ou naturel (juste, mais plus naturel ainsi)';
comment on column corrections.simulee is 'Vrai : correction produite par le simulateur du prototype, pas par une IA';

/* ---------- vocabulaire ---------- */
create table if not exists vocabulaire (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  langue text not null default 'en' check (langue in ('en')),
  mot text not null check (length(mot) between 1 and 80),
  traduction text not null check (length(traduction) between 1 and 160),
  exemple text check (length(exemple) <= 300),
  conversation_id uuid references conversations(id) on delete set null,
  appris boolean not null default false,
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now()
);
create unique index if not exists vocabulaire_compte_mot_uidx on vocabulaire (compte_id, langue, lower(mot));
create index if not exists vocabulaire_compte_id_cree_idx on vocabulaire (compte_id, cree_le desc);
create index if not exists vocabulaire_conversation_id_idx on vocabulaire (conversation_id);
comment on table vocabulaire is 'Carnet de vocabulaire de chaque compte';
comment on column vocabulaire.langue is 'Langue du mot';
comment on column vocabulaire.mot is 'Mot ou expression dans la langue travaillée';
comment on column vocabulaire.traduction is 'Traduction en français';
comment on column vocabulaire.exemple is 'Phrase d''exemple, souvent tirée de la conversation';
comment on column vocabulaire.conversation_id is 'Conversation d''où vient le mot (vide si ajouté à la main)';
comment on column vocabulaire.appris is 'Coché « appris » par l''utilisateur';
drop trigger if exists vocabulaire_modifie_le on vocabulaire;
create trigger vocabulaire_modifie_le before update on vocabulaire for each row execute function maj_modifie_le();

/* ---------- usage ---------- */
create table if not exists usage (
  id uuid primary key default gen_random_uuid(),
  compte_id uuid not null references utilisateurs(id) on delete cascade,
  jour date not null,
  echanges integer not null default 0 check (echanges >= 0),
  ia_entree integer not null default 0 check (ia_entree >= 0),
  ia_sortie integer not null default 0 check (ia_sortie >= 0),
  cree_le timestamptz not null default now(),
  modifie_le timestamptz not null default now(),
  constraint usage_compte_jour_uq unique (compte_id, jour)
);
create index if not exists usage_jour_idx on usage (jour);
comment on table usage is 'Échanges et consommation de l''IA par compte et par jour (quota quotidien, suivi du coût)';
comment on column usage.compte_id is 'Compte concerné';
comment on column usage.jour is 'Jour à l''heure de FUSEAU (Europe/Paris par défaut)';
comment on column usage.echanges is 'Échanges faits ce jour-là (quota de l''offre)';
comment on column usage.ia_entree is 'Jetons envoyés au modèle d''IA ce jour-là (0 tant que l''IA est simulée)';
comment on column usage.ia_sortie is 'Jetons reçus du modèle d''IA ce jour-là (0 tant que l''IA est simulée)';
drop trigger if exists usage_modifie_le on usage;
create trigger usage_modifie_le before update on usage for each row execute function maj_modifie_le();
