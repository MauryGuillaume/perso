-- 0002 — Quizio 1.0.1 : une partie peut mélanger plusieurs thèmes (packs).

alter table parties add column if not exists themes uuid[] not null default '{}';
comment on column parties.themes is 'Thèmes (packs) mélangés dans la partie ; vide = un seul quiz, celui de quiz_id';
