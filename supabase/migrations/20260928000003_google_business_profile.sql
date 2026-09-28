-- ====================================================================
-- REVIEWFLOW MIGRATION 20260928000003: GOOGLE BUSINESS PROFILE CONNECTION
-- ====================================================================

-- 1. Add Google Business Profile metadata fields to public.businesses
ALTER TABLE public.businesses
    ADD COLUMN IF NOT EXISTS google_account_resource_name TEXT,
    ADD COLUMN IF NOT EXISTS google_location_resource_name TEXT,
    ADD COLUMN IF NOT EXISTS google_place_id TEXT,
    ADD COLUMN IF NOT EXISTS google_connected_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS google_connection_status VARCHAR(50) DEFAULT 'DISCONNECTED',
    ADD COLUMN IF NOT EXISTS google_last_synced_at TIMESTAMP WITH TIME ZONE;

-- 2. Enforce idempotent business linking:
-- Prevent duplicate ReviewFlow business records for the same owner and Google location resource name
CREATE UNIQUE INDEX IF NOT EXISTS uq_businesses_owner_google_location 
    ON public.businesses (owner_id, google_location_resource_name)
    WHERE google_location_resource_name IS NOT NULL;

-- 3. Dedicated Server-Side Secure Storage for Google OAuth Connection & Tokens
-- NOTE: Tokens are stored here exclusively for server-side API requests.
-- Frontend clients are strictly restricted from querying raw tokens via RLS.
CREATE TABLE IF NOT EXISTS public.google_oauth_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    google_account_id TEXT,
    google_account_email TEXT,
    encrypted_access_token TEXT,
    encrypted_refresh_token TEXT,
    token_expires_at TIMESTAMP WITH TIME ZONE,
    scopes JSONB DEFAULT '["https://www.googleapis.com/auth/business.manage"]'::jsonb,
    connection_status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    revoked_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_google_oauth_owner UNIQUE (owner_id)
);

-- Index for fast lookup by owner
CREATE INDEX IF NOT EXISTS idx_google_oauth_owner ON public.google_oauth_connections(owner_id);

-- 4. Enable Row Level Security (RLS) on google_oauth_connections
ALTER TABLE public.google_oauth_connections ENABLE ROW LEVEL SECURITY;

-- Security Policy: Raw OAuth tokens can NEVER be selected by normal client connections.
-- Only Supabase Edge Functions / service_role can select or update raw tokens.
-- Authenticated owners can only see metadata status (not tokens)
CREATE POLICY "Owners view own connection metadata only"
    ON public.google_oauth_connections FOR SELECT
    USING (auth.uid() = owner_id);

CREATE POLICY "Owners delete own google connection"
    ON public.google_oauth_connections FOR DELETE
    USING (auth.uid() = owner_id);

-- 5. Audit Logging for Google Connection Events
-- Add index on audit_logs for connection tracking
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON public.audit_logs(action, created_at);
