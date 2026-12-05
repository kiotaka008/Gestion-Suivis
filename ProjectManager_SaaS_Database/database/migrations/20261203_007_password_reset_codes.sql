-- Codes de récupération à usage unique et preuve de vérification ; aucune donnée secrète en clair.
BEGIN;

CREATE TABLE password_reset_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL,
    user_id UUID NOT NULL,
    email_hash VARCHAR(64) NOT NULL,
    code_hash VARCHAR(64),
    reset_token_hash VARCHAR(64),
    expires_at TIMESTAMPTZ NOT NULL,
    attempts INTEGER NOT NULL DEFAULT 0,
    verified_at TIMESTAMPTZ,
    used_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    invalidated_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT password_reset_codes_attempts_valid CHECK (attempts BETWEEN 0 AND 5),
    CONSTRAINT password_reset_codes_user_same_org_fk
        FOREIGN KEY (organization_id, user_id)
        REFERENCES users (organization_id, id) ON DELETE CASCADE
);

CREATE INDEX idx_password_reset_codes_email_active
    ON password_reset_codes (email_hash, expires_at DESC)
    WHERE code_hash IS NOT NULL AND used_at IS NULL AND invalidated_at IS NULL;
CREATE INDEX idx_password_reset_codes_user ON password_reset_codes (user_id);
CREATE UNIQUE INDEX idx_password_reset_codes_reset_token
    ON password_reset_codes (reset_token_hash) WHERE reset_token_hash IS NOT NULL;

COMMIT;
