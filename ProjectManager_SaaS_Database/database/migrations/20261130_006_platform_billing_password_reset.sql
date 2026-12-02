-- Console editeur, abonnements, reinitialisation de mot de passe, preferences.
-- A appliquer apres 005.
BEGIN;

-- ---------------------------------------------------------------- organisations
ALTER TABLE organizations
    ADD COLUMN plan VARCHAR(20) NOT NULL DEFAULT 'pro',
    ADD COLUMN requested_plan VARCHAR(20),
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'active',
    ADD COLUMN seats INTEGER NOT NULL DEFAULT 25,
    ADD COLUMN country VARCHAR(100),
    ADD COLUMN contact_email VARCHAR(255),
    ADD COLUMN website VARCHAR(255),
    ADD COLUMN renewal_date DATE,
    ADD COLUMN is_platform BOOLEAN NOT NULL DEFAULT FALSE,
    ADD CONSTRAINT organizations_plan_valid CHECK (plan IN ('starter', 'pro', 'enterprise')),
    ADD CONSTRAINT organizations_requested_plan_valid
        CHECK (requested_plan IS NULL OR requested_plan IN ('starter', 'pro', 'enterprise')),
    ADD CONSTRAINT organizations_status_valid CHECK (status IN ('active', 'trial', 'suspended')),
    ADD CONSTRAINT organizations_seats_positive CHECK (seats > 0);

-- Les organisations existantes ne doivent pas depasser leur nombre de sieges.
UPDATE organizations o
SET seats = GREATEST(25, (SELECT COUNT(*) FROM users u WHERE u.organization_id = o.id AND u.is_active));

-- Une seule organisation editeur.
CREATE UNIQUE INDEX organizations_single_platform ON organizations (is_platform) WHERE is_platform;

-- ---------------------------------------------------------------- utilisateurs
ALTER TABLE users
    ADD COLUMN platform_role VARCHAR(20),
    ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN disabled_notifications VARCHAR(255) NOT NULL DEFAULT '',
    ADD CONSTRAINT users_platform_role_valid
        CHECK (platform_role IS NULL OR platform_role IN ('super_admin', 'support', 'finance')),
    ADD CONSTRAINT users_platform_role_consistent
        CHECK ((role = 'super_admin') = (platform_role IS NOT NULL));

-- ---------------------------------------------------------------- activites
ALTER TABLE activities ADD COLUMN completed_at TIMESTAMPTZ;
UPDATE activities SET completed_at = updated_at WHERE status = 'done';

-- ---------------------------------------------------------------- reinitialisation
-- Lue avant authentification (organisation inconnue) : pas de RLS.
-- Seul le hachage SHA-256 du jeton est stocke.
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    user_id UUID NOT NULL,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT password_reset_user_same_org_fk
        FOREIGN KEY (organization_id, user_id)
        REFERENCES users (organization_id, id) ON DELETE CASCADE
);
CREATE INDEX idx_password_reset_user ON password_reset_tokens (user_id);

-- ---------------------------------------------------------------- deconnexion
-- JWT annules (hachage SHA-256), conserves jusqu'a leur expiration. Lue avant authentification.
CREATE TABLE revoked_tokens (
    token_hash VARCHAR(64) PRIMARY KEY,
    expires_at TIMESTAMPTZ NOT NULL
);

-- ---------------------------------------------------------------- factures
-- Montants en euros (reference des tarifs). Lues par la console editeur toutes organisations
-- confondues : pas de RLS, le backend filtre explicitement par organisation pour les clients.
CREATE SEQUENCE invoice_number_seq START 1;
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    number VARCHAR(30) NOT NULL UNIQUE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    plan VARCHAR(20) NOT NULL,
    amount INTEGER NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'pending',
    period DATE NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    due_at TIMESTAMPTZ NOT NULL,
    paid_at TIMESTAMPTZ,
    CONSTRAINT invoices_one_per_period UNIQUE (organization_id, period),
    CONSTRAINT invoices_plan_valid CHECK (plan IN ('starter', 'pro', 'enterprise')),
    CONSTRAINT invoices_status_valid CHECK (status IN ('pending', 'paid', 'failed')),
    CONSTRAINT invoices_amount_nonnegative CHECK (amount >= 0)
);
CREATE INDEX idx_invoices_issued ON invoices (issued_at DESC);

-- ---------------------------------------------------------------- parametres (une ligne)
CREATE TABLE platform_settings (
    id INTEGER PRIMARY KEY DEFAULT 1,
    name VARCHAR(100) NOT NULL DEFAULT 'ALTIORA-PREST',
    domain VARCHAR(255) NOT NULL DEFAULT 'altiora-prest.com',
    support_email VARCHAR(255) NOT NULL DEFAULT 'support@altiora-prest.com',
    trial_days INTEGER NOT NULL DEFAULT 14,
    currency VARCHAR(3) NOT NULL DEFAULT 'MGA',
    self_signup BOOLEAN NOT NULL DEFAULT TRUE,
    ai_assistant BOOLEAN NOT NULL DEFAULT TRUE,
    maintenance BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT platform_settings_single CHECK (id = 1),
    CONSTRAINT platform_settings_trial CHECK (trial_days BETWEEN 0 AND 365),
    CONSTRAINT platform_settings_currency CHECK (currency IN ('MGA', 'EUR', 'USD'))
);
INSERT INTO platform_settings (id) VALUES (1);

-- ---------------------------------------------------------------- audit
-- Avant : supprimer un utilisateur vidait aussi organization_id et rendait ses traces
-- invisibles (RLS). Seul user_id doit etre vide (PostgreSQL 15+).
ALTER TABLE audit_logs DROP CONSTRAINT audit_logs_user_same_org_fk;
ALTER TABLE audit_logs ADD CONSTRAINT audit_logs_user_same_org_fk
    FOREIGN KEY (organization_id, user_id)
    REFERENCES users (organization_id, id) ON DELETE SET NULL (user_id);

COMMIT;
