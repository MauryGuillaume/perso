-- 0002_trottine.sql — Ressena devient Trottine (version 1.2.0).
-- Le nom enregistré dans les réglages (assistant d'installation ou Atelier › Réglages) prime sur celui du code :
-- s'il vaut encore « Ressena », il passe à « Trottine ». Les textes réglables qui citent l'ancien nom suivent.
-- Rien d'autre n'est touché : comptes, plans, profils et séances restent tels quels.
update reglages set valeur = '"Trottine"'::jsonb
 where cle = 'app_nom' and valeur = '"Ressena"'::jsonb;

update reglages set valeur = to_jsonb(replace(valeur #>> '{}', 'Ressena', 'Trottine'))
 where cle in ('avertissement_sante', 'conseils_echauffement')
   and jsonb_typeof(valeur) = 'string' and valeur #>> '{}' like '%Ressena%';
