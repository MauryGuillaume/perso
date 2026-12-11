-- noyau/migrations/0005_periodes.sql — périodes d'abonnement semaine, trimestre, semestre (kit 1.7.0). NE PAS MODIFIER.
-- Les prix et périodes de chaque palier se changent depuis l'Atelier (reglages, clé offre_tarifs) : rien à créer ici.
alter table abonnements drop constraint if exists abonnements_periode_check;
alter table abonnements add constraint abonnements_periode_check check (periode in ('semaine', 'mois', 'trimestre', 'semestre', 'an'));
comment on column abonnements.periode is 'semaine, mois, trimestre, semestre ou an (vide pour un abonnement offert)';
