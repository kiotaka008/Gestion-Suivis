-- Role de l'equipe editeur (console plateforme).
-- Fichier separe et sans transaction : PostgreSQL interdit d'utiliser une nouvelle valeur
-- d'enumeration dans la transaction qui l'ajoute (elle est utilisee par la migration 006).
ALTER TYPE user_role ADD VALUE IF NOT EXISTS 'super_admin';
