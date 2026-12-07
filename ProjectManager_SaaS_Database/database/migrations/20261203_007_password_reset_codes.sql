-- Migration: create password_reset_codes
-- Purpose: store secure password reset codes per user and organization.

BEGIN;

CREATE TABLE IF NOT EXISTS public.password_reset_codes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    organization_id UUID NOT NULL,
    user_id UUID NOT NULL,

    code_hash VARCHAR(255) NOT NULL,

    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT password_reset_codes_user_fk
        FOREIGN KEY (organization_id, user_id)
        REFERENCES public.users (organization_id, id)
        ON DELETE CASCADE
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_password_reset_codes_org_user
    ON public.password_reset_codes (organization_id, user_id);

CREATE INDEX IF NOT EXISTS idx_password_reset_codes_expires
    ON public.password_reset_codes (expires_at)
    WHERE used_at IS NULL;

-- Tenant security
ALTER TABLE public.password_reset_codes
    ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS password_reset_codes_tenant_policy
    ON public.password_reset_codes;

CREATE POLICY password_reset_codes_tenant_policy
    ON public.password_reset_codes
    USING (
        organization_id =
        NULLIF(current_setting('app.current_organization_id', true), '')::UUID
    )
    WITH CHECK (
        organization_id =
        NULLIF(current_setting('app.current_organization_id', true), '')::UUID
    );

COMMENT ON TABLE public.password_reset_codes IS
    'Stores hashed password reset codes for users';

COMMENT ON COLUMN public.password_reset_codes.code_hash IS
    'Hashed reset code; never store the raw code';

COMMIT;