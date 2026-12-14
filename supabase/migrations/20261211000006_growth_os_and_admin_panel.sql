-- ====================================================================
-- REVIEWFLOW MIGRATION 20261211000006: GROWTH OS & COMPANY ADMIN PANEL
-- RBAC, RLS Hardening, Social Auto-Post (IG/FB), Google Maps Keyword
-- Insights, Support Ticketing, System Error Logs, Automation Jobs &
-- Platform Global Config
-- ====================================================================

-- ====================================================================
-- 1. RBAC ON PROFILES & COMPANY STAFF HELPERS
-- ====================================================================
ALTER TABLE public.profiles
    ADD COLUMN IF NOT EXISTS role VARCHAR(30) NOT NULL DEFAULT 'CUSTOMER',
    ADD COLUMN IF NOT EXISTS is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS email TEXT;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_profiles_role'
          AND conrelid = 'public.profiles'::regclass
    ) THEN
        ALTER TABLE public.profiles
            ADD CONSTRAINT chk_profiles_role
            CHECK (role IN ('CUSTOMER', 'SUPPORT_AGENT', 'SUPER_ADMIN'));
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_suspended ON public.profiles(is_suspended) WHERE is_suspended = TRUE;

-- Ensure new signups always receive CUSTOMER role (never trust client metadata for role)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, full_name, avatar_url, email, role, is_suspended)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.raw_user_meta_data->>'avatar_url',
        NEW.email,
        'CUSTOMER',
        FALSE
    )
    ON CONFLICT (user_id) DO UPDATE SET
        email = COALESCE(public.profiles.email, EXCLUDED.email),
        updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Security-definer RBAC helpers (prevent recursive RLS checks on public.profiles)
CREATE OR REPLACE FUNCTION public.is_company_staff()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE user_id = auth.uid()
          AND role IN ('SUPPORT_AGENT', 'SUPER_ADMIN')
          AND COALESCE(is_suspended, FALSE) = FALSE
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE user_id = auth.uid()
          AND role = 'SUPER_ADMIN'
          AND COALESCE(is_suspended, FALSE) = FALSE
    );
$$ LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public;

GRANT EXECUTE ON FUNCTION public.is_company_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_super_admin() TO authenticated;

-- Prevent self-escalation on profiles.role / is_suspended / user_id.
-- NOTE: a column-level REVOKE is a no-op while the table-level UPDATE grant exists,
-- so enforce with a trigger. Client roles (anon/authenticated via PostgREST) may never
-- change these columns unless the caller is a SUPER_ADMIN; service_role, the SQL editor
-- and migrations (current_user is not anon/authenticated) are unaffected.
-- This function is intentionally NOT SECURITY DEFINER so current_user reflects the caller.
CREATE OR REPLACE FUNCTION public.guard_profile_privileged_columns()
RETURNS TRIGGER AS $$
BEGIN
    IF current_user IN ('anon', 'authenticated') AND NOT public.is_super_admin() THEN
        IF TG_OP = 'INSERT' THEN
            IF NEW.role IS DISTINCT FROM 'CUSTOMER' OR COALESCE(NEW.is_suspended, FALSE) THEN
                RAISE EXCEPTION 'Not allowed to set privileged profile columns' USING ERRCODE = '42501';
            END IF;
        ELSE
            IF NEW.role IS DISTINCT FROM OLD.role
               OR NEW.is_suspended IS DISTINCT FROM OLD.is_suspended
               OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
                RAISE EXCEPTION 'Not allowed to modify role, is_suspended or user_id' USING ERRCODE = '42501';
            END IF;
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_guard_profile_privileged_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_privileged_columns
    BEFORE INSERT OR UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.guard_profile_privileged_columns();

DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Company staff read all profiles" ON public.profiles;
CREATE POLICY "Company staff read all profiles"
    ON public.profiles FOR SELECT
    USING (public.is_company_staff());

DROP POLICY IF EXISTS "Super admin manage profiles" ON public.profiles;
CREATE POLICY "Super admin manage profiles"
    ON public.profiles FOR UPDATE
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- ====================================================================
-- 2. RLS & SECURITY HARDENING ON EXISTING TABLES
-- ====================================================================

-- 2A. Google OAuth Connections: Strictly revoke raw token column reads from browser clients
REVOKE SELECT ON public.google_oauth_connections FROM anon, authenticated;
REVOKE SELECT (encrypted_access_token, encrypted_refresh_token) ON public.google_oauth_connections FROM anon, authenticated;
GRANT SELECT (
    id,
    owner_id,
    google_account_id,
    google_account_email,
    token_expires_at,
    scopes,
    connection_status,
    created_at,
    updated_at,
    revoked_at
) ON public.google_oauth_connections TO authenticated;

DROP POLICY IF EXISTS "Company staff view google oauth metadata" ON public.google_oauth_connections;
CREATE POLICY "Company staff view google oauth metadata"
    ON public.google_oauth_connections FOR SELECT
    USING (public.is_company_staff());

-- 2B. Subscriptions: Drop client self-upgrade UPDATE policy (only service_role / SUPER_ADMIN can mutate)
DROP POLICY IF EXISTS "Owners update own subscription" ON public.subscriptions;

DROP POLICY IF EXISTS "Company staff read all subscriptions" ON public.subscriptions;
CREATE POLICY "Company staff read all subscriptions"
    ON public.subscriptions FOR SELECT
    USING (public.is_company_staff());

DROP POLICY IF EXISTS "Super admin manage subscriptions" ON public.subscriptions;
CREATE POLICY "Super admin manage subscriptions"
    ON public.subscriptions FOR ALL
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());

-- 2C. Private Feedbacks: Tighten public INSERT check & allow company staff read access
DROP POLICY IF EXISTS "Public insert private feedback" ON public.private_feedbacks;
CREATE POLICY "Public insert private feedback"
    ON public.private_feedbacks FOR INSERT
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = private_feedbacks.business_id
        )
        AND length(trim(COALESCE(feedback_text, ''))) > 0
        AND length(feedback_text) <= 5000
    );

DROP POLICY IF EXISTS "Company staff read private feedbacks" ON public.private_feedbacks;
CREATE POLICY "Company staff read private feedbacks"
    ON public.private_feedbacks FOR SELECT
    USING (public.is_company_staff());

-- 2D. Search Keywords: Remove open public INSERT/UPDATE policies; use atomic SECURITY DEFINER RPC
DROP POLICY IF EXISTS "Public insert extracted keywords" ON public.search_keywords;
DROP POLICY IF EXISTS "Public update keyword occurrences" ON public.search_keywords;

DROP POLICY IF EXISTS "Public read target search keywords" ON public.search_keywords;
CREATE POLICY "Public read target search keywords"
    ON public.search_keywords FOR SELECT
    USING (is_target_ranking = TRUE);

DROP POLICY IF EXISTS "Company staff read search keywords" ON public.search_keywords;
CREATE POLICY "Company staff read search keywords"
    ON public.search_keywords FOR SELECT
    USING (public.is_company_staff());

CREATE OR REPLACE FUNCTION public.record_extracted_keyword(
    p_business_id UUID,
    p_keyword TEXT
)
RETURNS VOID AS $$
DECLARE
    v_clean_keyword VARCHAR(255);
BEGIN
    IF p_business_id IS NULL OR p_keyword IS NULL THEN
        RETURN;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM public.businesses WHERE id = p_business_id) THEN
        RETURN;
    END IF;

    v_clean_keyword := left(lower(trim(regexp_replace(p_keyword, '\s+', ' ', 'g'))), 255);
    IF length(v_clean_keyword) < 2 THEN
        RETURN;
    END IF;

    INSERT INTO public.search_keywords (
        business_id,
        keyword,
        source,
        occurrences,
        is_target_ranking,
        last_seen_at
    )
    VALUES (
        p_business_id,
        v_clean_keyword,
        'AUTO_EXTRACTED',
        1,
        FALSE,
        TIMEZONE('utc'::text, NOW())
    )
    ON CONFLICT (business_id, keyword)
    DO UPDATE SET
        occurrences = public.search_keywords.occurrences + 1,
        last_seen_at = TIMEZONE('utc'::text, NOW());
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.record_extracted_keyword(UUID, TEXT) TO anon, authenticated, service_role;

-- 2E. Company staff visibility on core multi-tenant tables
DROP POLICY IF EXISTS "Company staff manage businesses" ON public.businesses;
CREATE POLICY "Company staff manage businesses"
    ON public.businesses FOR ALL
    USING (public.is_company_staff())
    WITH CHECK (public.is_company_staff());

DROP POLICY IF EXISTS "Company staff read synced reviews" ON public.synced_reviews;
CREATE POLICY "Company staff read synced reviews"
    ON public.synced_reviews FOR SELECT
    USING (public.is_company_staff());

DROP POLICY IF EXISTS "Company staff read review sessions" ON public.review_sessions;
CREATE POLICY "Company staff read review sessions"
    ON public.review_sessions FOR SELECT
    USING (public.is_company_staff());

-- ====================================================================
-- 3. MISSING BUSINESS_SETTINGS COLUMNS & GOOGLE MAPS KEYWORD INSIGHTS
-- ====================================================================
ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS enable_auto_reply BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS auto_reply_mode VARCHAR(40) NOT NULL DEFAULT 'APPROVE_FIRST',
    ADD COLUMN IF NOT EXISTS auto_reply_tone VARCHAR(40) NOT NULL DEFAULT 'FRIENDLY',
    ADD COLUMN IF NOT EXISTS auto_reply_custom_signature TEXT,
    ADD COLUMN IF NOT EXISTS include_seo_keywords_in_reply BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS enable_instant_customer_reply BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS bad_review_auto_reply_mode VARCHAR(40) NOT NULL DEFAULT 'APPROVE_FIRST',
    ADD COLUMN IF NOT EXISTS target_search_keywords JSONB NOT NULL DEFAULT '[]'::jsonb;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'chk_business_settings_bad_review_mode'
          AND conrelid = 'public.business_settings'::regclass
    ) THEN
        ALTER TABLE public.business_settings
            ADD CONSTRAINT chk_business_settings_bad_review_mode
            CHECK (bad_review_auto_reply_mode IN ('APPROVE_FIRST', 'AUTO_PUBLISH', 'ALERT_ONLY'));
    END IF;
END $$;

-- Google Maps Performance Insights columns on search_keywords
ALTER TABLE public.search_keywords
    ADD COLUMN IF NOT EXISTS monthly_impressions INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS google_maps_synced BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS trend_delta INT NOT NULL DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_search_keywords_impressions
    ON public.search_keywords(business_id, monthly_impressions DESC);

-- ====================================================================
-- 4. STAFF ATTRIBUTION ON REVIEW SESSIONS + ATOMIC RPC
-- ====================================================================
ALTER TABLE public.review_sessions
    ADD COLUMN IF NOT EXISTS staff_id UUID REFERENCES public.business_staff(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_review_sessions_staff
    ON public.review_sessions(staff_id)
    WHERE staff_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.increment_staff_review(
    p_business_id UUID,
    p_staff_id UUID,
    p_is_positive BOOLEAN DEFAULT TRUE
)
RETURNS VOID AS $$
BEGIN
    IF p_business_id IS NULL OR p_staff_id IS NULL THEN
        RETURN;
    END IF;

    UPDATE public.business_staff
    SET
        reviews_count = reviews_count + 1,
        positive_reviews_count = positive_reviews_count + CASE WHEN COALESCE(p_is_positive, TRUE) THEN 1 ELSE 0 END,
        updated_at = TIMEZONE('utc'::text, NOW())
    WHERE id = p_staff_id
      AND business_id = p_business_id
      AND is_active = TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.increment_staff_review(UUID, UUID, BOOLEAN) TO anon, authenticated, service_role;

-- Align default plans table with 4-tier Growth OS pricing
INSERT INTO public.plans (id, name, monthly_price_cents, monthly_review_limit, features)
VALUES
    ('free', 'Free', 0, 30, '["1 Business", "30 AI reviews/month", "Counter QR Standee", "Basic Analytics"]'::jsonb),
    ('starter', 'Starter', 2900, 200, '["1 Business", "200 AI reviews/month", "Daily IG/FB Social Auto-Post", "Google Maps SEO Keywords", "In-App Support"]'::jsonb),
    ('pro', 'Pro', 7900, 1000, '["Up to 5 Businesses", "1,000 AI reviews/month", "AI Image + Caption Social Auto-Pilot", "Auto-Reply & Bad Review Shield", "Priority Support"]'::jsonb),
    ('enterprise', 'Enterprise', 19900, 999999, '["Unlimited Businesses", "Unlimited AI reviews", "Multi-Location Social & SEO Automation", "Dedicated SLA Support", "API Access"]'::jsonb)
ON CONFLICT (id) DO UPDATE SET
    name = EXCLUDED.name,
    monthly_price_cents = EXCLUDED.monthly_price_cents,
    monthly_review_limit = EXCLUDED.monthly_review_limit,
    features = EXCLUDED.features;

-- ====================================================================
-- 5. SOCIAL AUTO-POSTING TABLES (INSTAGRAM & FACEBOOK)
-- ====================================================================

-- 5A. Social OAuth Connections (Server-Side Token Storage)
CREATE TABLE IF NOT EXISTS public.social_oauth_connections (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    platform VARCHAR(30) NOT NULL CHECK (platform IN ('INSTAGRAM', 'FACEBOOK')),
    page_id TEXT,
    page_name TEXT,
    ig_business_account_id TEXT,
    ig_username TEXT,
    encrypted_access_token TEXT,
    token_expires_at TIMESTAMP WITH TIME ZONE,
    connection_status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE'
        CHECK (connection_status IN ('ACTIVE', 'EXPIRED', 'DISCONNECTED', 'ERROR')),
    last_synced_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_social_oauth_biz_platform UNIQUE (business_id, platform)
);

CREATE INDEX IF NOT EXISTS idx_social_oauth_biz ON public.social_oauth_connections(business_id);
CREATE INDEX IF NOT EXISTS idx_social_oauth_status ON public.social_oauth_connections(connection_status);

ALTER TABLE public.social_oauth_connections ENABLE ROW LEVEL SECURITY;

-- Strictly revoke raw token column from client roles; grant safe metadata columns only
REVOKE SELECT ON public.social_oauth_connections FROM anon, authenticated;
REVOKE SELECT (encrypted_access_token) ON public.social_oauth_connections FROM anon, authenticated;
GRANT SELECT (
    id,
    business_id,
    platform,
    page_id,
    page_name,
    ig_business_account_id,
    ig_username,
    token_expires_at,
    connection_status,
    last_synced_at,
    created_at,
    updated_at
) ON public.social_oauth_connections TO authenticated;

DROP POLICY IF EXISTS "Owners view own social connections" ON public.social_oauth_connections;
CREATE POLICY "Owners view own social connections"
    ON public.social_oauth_connections FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = social_oauth_connections.business_id AND b.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Owners delete own social connections" ON public.social_oauth_connections;
CREATE POLICY "Owners delete own social connections"
    ON public.social_oauth_connections FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = social_oauth_connections.business_id AND b.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Company staff view social connections" ON public.social_oauth_connections;
CREATE POLICY "Company staff view social connections"
    ON public.social_oauth_connections FOR SELECT
    USING (public.is_company_staff());

-- 5B. Social Auto-Post Settings
CREATE TABLE IF NOT EXISTS public.social_autopost_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    enabled BOOLEAN NOT NULL DEFAULT FALSE,
    post_frequency VARCHAR(30) NOT NULL DEFAULT 'DAILY'
        CHECK (post_frequency IN ('DAILY', 'ALTERNATE_DAYS', 'WEEKDAYS')),
    preferred_post_time VARCHAR(10) NOT NULL DEFAULT '11:00',
    timezone VARCHAR(60) NOT NULL DEFAULT 'Asia/Kolkata',
    image_source VARCHAR(30) NOT NULL DEFAULT 'AI_GENERATED'
        CHECK (image_source IN ('AI_GENERATED', 'BUSINESS_LIBRARY', 'MIXED')),
    caption_language VARCHAR(20) NOT NULL DEFAULT 'en'
        CHECK (caption_language IN ('en', 'hi', 'hinglish')),
    brand_voice VARCHAR(40) NOT NULL DEFAULT 'WARM_LOCAL',
    include_seo_keywords BOOLEAN NOT NULL DEFAULT TRUE,
    include_5star_reviews BOOLEAN NOT NULL DEFAULT TRUE,
    custom_hashtags JSONB NOT NULL DEFAULT '[]'::jsonb,
    menu_or_service_highlights JSONB NOT NULL DEFAULT '[]'::jsonb,
    last_auto_posted_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_social_autopost_settings_biz UNIQUE (business_id)
);

CREATE INDEX IF NOT EXISTS idx_social_autopost_enabled
    ON public.social_autopost_settings(enabled)
    WHERE enabled = TRUE;

ALTER TABLE public.social_autopost_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners manage social autopost settings" ON public.social_autopost_settings;
CREATE POLICY "Owners manage social autopost settings"
    ON public.social_autopost_settings FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = social_autopost_settings.business_id AND b.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = social_autopost_settings.business_id AND b.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Company staff manage social autopost settings" ON public.social_autopost_settings;
CREATE POLICY "Company staff manage social autopost settings"
    ON public.social_autopost_settings FOR ALL
    USING (public.is_company_staff())
    WITH CHECK (public.is_company_staff());

-- 5C. Business Media Assets Library (Real Dish/Shop Photos + AI Generated Assets)
CREATE TABLE IF NOT EXISTS public.business_media_assets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    storage_path TEXT NOT NULL,
    public_url TEXT NOT NULL,
    title VARCHAR(180),
    category_tag VARCHAR(60),
    usage_count INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_business_media_biz
    ON public.business_media_assets(business_id, is_active, usage_count);

ALTER TABLE public.business_media_assets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners manage business media assets" ON public.business_media_assets;
CREATE POLICY "Owners manage business media assets"
    ON public.business_media_assets FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = business_media_assets.business_id AND b.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = business_media_assets.business_id AND b.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Company staff read business media assets" ON public.business_media_assets;
CREATE POLICY "Company staff read business media assets"
    ON public.business_media_assets FOR SELECT
    USING (public.is_company_staff());

-- Ensure Supabase Storage bucket `business-media` exists when storage schema is available
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'storage' AND table_name = 'buckets') THEN
        INSERT INTO storage.buckets (id, name, public)
        VALUES ('business-media', 'business-media', TRUE)
        ON CONFLICT (id) DO NOTHING;
    END IF;
END $$;

-- 5D. Social Posts Queue & History
CREATE TABLE IF NOT EXISTS public.social_posts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    platform VARCHAR(30) NOT NULL CHECK (platform IN ('INSTAGRAM', 'FACEBOOK', 'BOTH')),
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'SCHEDULED', 'PUBLISHING', 'PUBLISHED', 'FAILED')),
    caption TEXT NOT NULL,
    hashtags JSONB NOT NULL DEFAULT '[]'::jsonb,
    image_url TEXT,
    image_prompt TEXT,
    media_asset_id UUID REFERENCES public.business_media_assets(id) ON DELETE SET NULL,
    scheduled_for TIMESTAMP WITH TIME ZONE,
    published_at TIMESTAMP WITH TIME ZONE,
    external_post_id TEXT,
    external_permalink TEXT,
    error_message TEXT,
    retry_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_social_posts_biz_status ON public.social_posts(business_id, status);
CREATE INDEX IF NOT EXISTS idx_social_posts_scheduled ON public.social_posts(status, scheduled_for)
    WHERE status = 'SCHEDULED';
CREATE INDEX IF NOT EXISTS idx_social_posts_created ON public.social_posts(created_at DESC);

ALTER TABLE public.social_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners manage own social posts" ON public.social_posts;
CREATE POLICY "Owners manage own social posts"
    ON public.social_posts FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = social_posts.business_id AND b.owner_id = auth.uid()
        )
    )
    WITH CHECK (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = social_posts.business_id AND b.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Company staff manage social posts" ON public.social_posts;
CREATE POLICY "Company staff manage social posts"
    ON public.social_posts FOR ALL
    USING (public.is_company_staff())
    WITH CHECK (public.is_company_staff());

-- ====================================================================
-- 6. SYSTEM ERROR LOGS & AUTOMATION JOB QUEUE
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.system_error_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES public.businesses(id) ON DELETE SET NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    source VARCHAR(50) NOT NULL
        CHECK (source IN (
            'WEB_FRONTEND',
            'ANDROID_APP',
            'EDGE_GENERATE_REVIEW',
            'EDGE_GOOGLE_SYNC',
            'EDGE_SOCIAL_AUTOPOST',
            'EDGE_META_OAUTH',
            'EDGE_STRIPE',
            'EDGE_ADMIN_OPS',
            'EDGE_MANAGER_ALERT'
        )),
    severity VARCHAR(20) NOT NULL DEFAULT 'ERROR'
        CHECK (severity IN ('WARNING', 'ERROR', 'CRITICAL')),
    error_code VARCHAR(80),
    message TEXT NOT NULL,
    stack_trace TEXT,
    context_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN'
        CHECK (status IN ('OPEN', 'INVESTIGATING', 'RESOLVED', 'IGNORED')),
    resolved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    resolution_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_system_error_logs_status_sev
    ON public.system_error_logs(status, severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_error_logs_source
    ON public.system_error_logs(source, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_system_error_logs_biz
    ON public.system_error_logs(business_id, created_at DESC);

ALTER TABLE public.system_error_logs ENABLE ROW LEVEL SECURITY;

-- Clients (Web / Android) can report frontend crashes only with bounded message size
DROP POLICY IF EXISTS "Clients report frontend errors" ON public.system_error_logs;
CREATE POLICY "Clients report frontend errors"
    ON public.system_error_logs FOR INSERT
    WITH CHECK (
        source IN ('WEB_FRONTEND', 'ANDROID_APP')
        AND length(trim(COALESCE(message, ''))) > 0
        AND length(message) <= 4000
        AND status = 'OPEN'
        AND (user_id IS NULL OR user_id = auth.uid())
    );

DROP POLICY IF EXISTS "Owners read own business error logs" ON public.system_error_logs;
CREATE POLICY "Owners read own business error logs"
    ON public.system_error_logs FOR SELECT
    USING (
        user_id = auth.uid()
        OR EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = system_error_logs.business_id AND b.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Company staff manage system error logs" ON public.system_error_logs;
CREATE POLICY "Company staff manage system error logs"
    ON public.system_error_logs FOR ALL
    USING (public.is_company_staff())
    WITH CHECK (public.is_company_staff());

-- Automation Jobs Queue
CREATE TABLE IF NOT EXISTS public.automation_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    job_type VARCHAR(50) NOT NULL
        CHECK (job_type IN (
            'DAILY_SOCIAL_POST',
            'SYNC_GOOGLE_REVIEWS',
            'SYNC_GOOGLE_KEYWORDS',
            'AUTO_REPLY_REVIEWS'
        )),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED')),
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    result JSONB NOT NULL DEFAULT '{}'::jsonb,
    error_message TEXT,
    attempts INT NOT NULL DEFAULT 0,
    scheduled_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_automation_jobs_biz_status
    ON public.automation_jobs(business_id, status, scheduled_at DESC);
CREATE INDEX IF NOT EXISTS idx_automation_jobs_type_status
    ON public.automation_jobs(job_type, status, scheduled_at DESC);

ALTER TABLE public.automation_jobs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners read own automation jobs" ON public.automation_jobs;
CREATE POLICY "Owners read own automation jobs"
    ON public.automation_jobs FOR SELECT
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = automation_jobs.business_id AND b.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Company staff manage automation jobs" ON public.automation_jobs;
CREATE POLICY "Company staff manage automation jobs"
    ON public.automation_jobs FOR ALL
    USING (public.is_company_staff())
    WITH CHECK (public.is_company_staff());

-- ====================================================================
-- 7. SUPPORT TICKETING SYSTEM (CUSTOMER + COMPANY HELPDESK)
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    assigned_agent_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    subject VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL DEFAULT 'OTHER'
        CHECK (category IN (
            'GOOGLE_MAPS',
            'SOCIAL_AUTOPOST',
            'BILLING',
            'QR_STANDEE',
            'MOBILE_APP',
            'BUG_REPORT',
            'OTHER'
        )),
    priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM'
        CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    status VARCHAR(30) NOT NULL DEFAULT 'OPEN'
        CHECK (status IN ('OPEN', 'IN_PROGRESS', 'WAITING_ON_CUSTOMER', 'RESOLVED', 'CLOSED')),
    error_log_id UUID REFERENCES public.system_error_logs(id) ON DELETE SET NULL,
    diagnostics_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    resolved_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_owner ON public.support_tickets(owner_id, status);
CREATE INDEX IF NOT EXISTS idx_support_tickets_biz ON public.support_tickets(business_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_queue ON public.support_tickets(status, priority, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned ON public.support_tickets(assigned_agent_id)
    WHERE assigned_agent_id IS NOT NULL;

ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners read own support tickets" ON public.support_tickets;
CREATE POLICY "Owners read own support tickets"
    ON public.support_tickets FOR SELECT
    USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owners create own support tickets" ON public.support_tickets;
CREATE POLICY "Owners create own support tickets"
    ON public.support_tickets FOR INSERT
    WITH CHECK (
        auth.uid() = owner_id
        AND (
            business_id IS NULL
            OR EXISTS (
                SELECT 1 FROM public.businesses b
                WHERE b.id = support_tickets.business_id AND b.owner_id = auth.uid()
            )
        )
    );

DROP POLICY IF EXISTS "Owners update own support tickets" ON public.support_tickets;
CREATE POLICY "Owners update own support tickets"
    ON public.support_tickets FOR UPDATE
    USING (auth.uid() = owner_id)
    WITH CHECK (auth.uid() = owner_id);

-- Owners may only close/reopen their own ticket; routing/priority/ownership fields are staff-only.
CREATE OR REPLACE FUNCTION public.guard_support_ticket_owner_updates()
RETURNS TRIGGER AS $$
BEGIN
    IF current_user IN ('anon', 'authenticated') AND NOT public.is_company_staff() THEN
        IF NEW.owner_id IS DISTINCT FROM OLD.owner_id
           OR NEW.business_id IS DISTINCT FROM OLD.business_id
           OR NEW.assigned_agent_id IS DISTINCT FROM OLD.assigned_agent_id
           OR NEW.priority IS DISTINCT FROM OLD.priority
           OR NEW.category IS DISTINCT FROM OLD.category
           OR NEW.error_log_id IS DISTINCT FROM OLD.error_log_id
           OR NEW.resolved_at IS DISTINCT FROM OLD.resolved_at THEN
            RAISE EXCEPTION 'Customers cannot modify ticket routing, priority or ownership' USING ERRCODE = '42501';
        END IF;
        IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status NOT IN ('OPEN', 'CLOSED') THEN
            RAISE EXCEPTION 'Customers may only close or reopen their own ticket' USING ERRCODE = '42501';
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

DROP TRIGGER IF EXISTS trg_guard_support_ticket_owner_updates ON public.support_tickets;
CREATE TRIGGER trg_guard_support_ticket_owner_updates
    BEFORE UPDATE ON public.support_tickets
    FOR EACH ROW EXECUTE FUNCTION public.guard_support_ticket_owner_updates();

DROP POLICY IF EXISTS "Company staff manage all support tickets" ON public.support_tickets;
CREATE POLICY "Company staff manage all support tickets"
    ON public.support_tickets FOR ALL
    USING (public.is_company_staff())
    WITH CHECK (public.is_company_staff());

-- Support Ticket Messages
CREATE TABLE IF NOT EXISTS public.support_ticket_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    ticket_id UUID NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    sender_role VARCHAR(30) NOT NULL DEFAULT 'CUSTOMER'
        CHECK (sender_role IN ('CUSTOMER', 'SUPPORT_AGENT', 'SUPER_ADMIN')),
    message TEXT NOT NULL,
    is_internal_note BOOLEAN NOT NULL DEFAULT FALSE,
    attachment_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_support_ticket_messages_ticket
    ON public.support_ticket_messages(ticket_id, created_at ASC);

ALTER TABLE public.support_ticket_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners read non-internal ticket messages" ON public.support_ticket_messages;
CREATE POLICY "Owners read non-internal ticket messages"
    ON public.support_ticket_messages FOR SELECT
    USING (
        is_internal_note = FALSE
        AND EXISTS (
            SELECT 1 FROM public.support_tickets t
            WHERE t.id = support_ticket_messages.ticket_id AND t.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Owners reply to own tickets" ON public.support_ticket_messages;
CREATE POLICY "Owners reply to own tickets"
    ON public.support_ticket_messages FOR INSERT
    WITH CHECK (
        sender_id = auth.uid()
        AND sender_role = 'CUSTOMER'
        AND is_internal_note = FALSE
        AND EXISTS (
            SELECT 1 FROM public.support_tickets t
            WHERE t.id = support_ticket_messages.ticket_id AND t.owner_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Company staff manage all ticket messages" ON public.support_ticket_messages;
CREATE POLICY "Company staff manage all ticket messages"
    ON public.support_ticket_messages FOR ALL
    USING (public.is_company_staff())
    WITH CHECK (public.is_company_staff());

-- ====================================================================
-- 8. PLATFORM GLOBAL CONFIGURATION (KILL-SWITCHES & AI DEFAULTS)
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.platform_config (
    id VARCHAR(50) PRIMARY KEY DEFAULT 'global',
    maintenance_mode BOOLEAN NOT NULL DEFAULT FALSE,
    global_autopost_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    global_autoreply_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    default_gemini_model VARCHAR(80) NOT NULL DEFAULT 'gemini-2.0-flash',
    max_daily_ai_images_per_biz INT NOT NULL DEFAULT 3,
    updated_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

INSERT INTO public.platform_config (
    id,
    maintenance_mode,
    global_autopost_enabled,
    global_autoreply_enabled,
    default_gemini_model,
    max_daily_ai_images_per_biz
)
VALUES ('global', FALSE, TRUE, TRUE, 'gemini-2.0-flash', 3)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.platform_config ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users read platform config" ON public.platform_config;
CREATE POLICY "Authenticated users read platform config"
    ON public.platform_config FOR SELECT
    USING (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Super admin manage platform config" ON public.platform_config;
CREATE POLICY "Super admin manage platform config"
    ON public.platform_config FOR ALL
    USING (public.is_super_admin())
    WITH CHECK (public.is_super_admin());
