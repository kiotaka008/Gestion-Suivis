-- Role applicatif du backend : ni superutilisateur, ni proprietaire des tables, ni BYPASSRLS.
-- A executer par le proprietaire de la base APRES les migrations (et a relancer apres chacune) :
--   psql -U postgres -d projectmanager -v app_password=MOT_DE_PASSE -f create_app_role.sql
\set ON_ERROR_STOP on
SELECT 'CREATE ROLE projectmanager_app LOGIN' WHERE NOT EXISTS
    (SELECT 1 FROM pg_roles WHERE rolname = 'projectmanager_app') \gexec
ALTER ROLE projectmanager_app NOSUPERUSER NOBYPASSRLS NOCREATEDB NOCREATEROLE PASSWORD :'app_password';
GRANT USAGE ON SCHEMA public TO projectmanager_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO projectmanager_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO projectmanager_app;
-- Le journal d'audit ne se modifie ni ne s'efface depuis l'application.
REVOKE UPDATE, DELETE ON audit_logs FROM projectmanager_app;
