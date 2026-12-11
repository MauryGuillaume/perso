-- noyau/migrations/0004_question_rappel.sql — mot de passe oublié sans email (kit 1.6.1). NE PAS MODIFIER.
-- Chaque compte choisit une question et sa réponse ; seule l'empreinte scrypt de la réponse (normalisée : minuscules,
-- sans accents, sans espaces ni ponctuation) est gardée. La colonne *_hash est masquée dans l'Atelier.
alter table utilisateurs add column if not exists question_rappel text check (question_rappel is null or length(question_rappel) between 5 and 120);
alter table utilisateurs add column if not exists reponse_hash text;
comment on column utilisateurs.question_rappel is 'Question secrète choisie par la personne (mot de passe oublié sans email)';
comment on column utilisateurs.reponse_hash is 'Empreinte scrypt de la réponse à la question secrète (jamais en clair)';
