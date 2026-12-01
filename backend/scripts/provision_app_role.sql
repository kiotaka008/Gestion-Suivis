\set ON_ERROR_STOP on
\prompt 'Role propriétaire des tables et des migrations : ' migration_owner

SET password_encryption = 'scram-sha-256';

CREATE ROLE projectmanager_app
    LOGIN
    NOSUPERUSER
    NOCREATEDB
    NOCREATEROLE
    NOINHERIT
    NOREPLICATION
    NOBYPASSRLS;

\password projectmanager_app

GRANT CONNECT ON DATABASE projectmanager TO projectmanager_app;
GRANT USAGE ON SCHEMA public TO projectmanager_app;
GRANT SELECT, INSERT, UPDATE, DELETE
    ON ALL TABLES IN SCHEMA public TO projectmanager_app;
GRANT USAGE, SELECT, UPDATE
    ON ALL SEQUENCES IN SCHEMA public TO projectmanager_app;

ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_owner" IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO projectmanager_app;
ALTER DEFAULT PRIVILEGES FOR ROLE :"migration_owner" IN SCHEMA public
    GRANT USAGE, SELECT, UPDATE ON SEQUENCES TO projectmanager_app;
