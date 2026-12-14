-- ====================================================================
-- REVIEWFLOW MIGRATION 20261006000004: PRO SAAS ARCHITECTURE EXPANSION
-- Subscriptions, Negative Feedback Deflection, Staff Attribution,
-- Multi-Platform Destinations & Live Review Reputation Management
-- ====================================================================

-- 1. SUBSCRIPTIONS & USAGE QUOTAS
-- Reconcile cleanly with public.subscriptions created in 20260928000001_init.sql
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    plan_tier VARCHAR(50) NOT NULL DEFAULT 'FREE', -- FREE, STARTER, PRO, ENTERPRISE
    status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',  -- ACTIVE, PAST_DUE, CANCELLED
    stripe_customer_id TEXT,
    stripe_subscription_id TEXT,
    current_period_end TIMESTAMP WITH TIME ZONE,
    monthly_review_limit INT NOT NULL DEFAULT 30,
    monthly_reviews_used INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Add missing owner-scoped billing columns when upgrading from 20260928000001_init.sql
ALTER TABLE public.subscriptions
    ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS plan_tier VARCHAR(50) NOT NULL DEFAULT 'FREE',
    ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT,
    ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT,
    ADD COLUMN IF NOT EXISTS monthly_review_limit INT NOT NULL DEFAULT 30,
    ADD COLUMN IF NOT EXISTS monthly_reviews_used INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL;

-- Relax legacy NOT NULL constraints from 20260928000001_init.sql and backfill owner_id safely
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'business_id'
    ) THEN
        ALTER TABLE public.subscriptions ALTER COLUMN business_id DROP NOT NULL;

        UPDATE public.subscriptions s
        SET owner_id = b.owner_id
        FROM public.businesses b
        WHERE s.owner_id IS NULL AND s.business_id = b.id;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name = 'subscriptions' AND column_name = 'plan_id'
    ) THEN
        ALTER TABLE public.subscriptions ALTER COLUMN plan_id DROP NOT NULL;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint
        WHERE conname = 'uq_subscriptions_owner'
          AND conrelid = 'public.subscriptions'::regclass
    ) THEN
        ALTER TABLE public.subscriptions
            ADD CONSTRAINT uq_subscriptions_owner UNIQUE (owner_id);
    END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_subscriptions_owner ON public.subscriptions(owner_id);

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners view own subscription" ON public.subscriptions;
CREATE POLICY "Owners view own subscription"
    ON public.subscriptions FOR SELECT
    USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owners update own subscription" ON public.subscriptions;
CREATE POLICY "Owners update own subscription"
    ON public.subscriptions FOR UPDATE
    USING (auth.uid() = owner_id);

-- 2. PRIVATE NEGATIVE FEEDBACK SHIELD (DEFLECTION & CUSTOMER RECOVERY)
CREATE TABLE IF NOT EXISTS public.private_feedbacks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.qr_campaigns(id) ON DELETE SET NULL,
    customer_name TEXT,
    customer_phone TEXT,
    customer_email TEXT,
    feedback_text TEXT NOT NULL,
    sentiment VARCHAR(30) DEFAULT 'critical',
    status VARCHAR(50) NOT NULL DEFAULT 'UNRESOLVED', -- UNRESOLVED, CONTACTED, RESOLVED
    resolution_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_private_feedbacks_biz ON public.private_feedbacks(business_id, status);

ALTER TABLE public.private_feedbacks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public insert private feedback"
    ON public.private_feedbacks FOR INSERT
    WITH CHECK (true);

CREATE POLICY "Owners manage private feedback"
    ON public.private_feedbacks FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = private_feedbacks.business_id AND b.owner_id = auth.uid()
        )
    );

-- 3. STAFF & EMPLOYEE ATTRIBUTION (LEADERBOARD & BONUSES)
CREATE TABLE IF NOT EXISTS public.business_staff (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    role_title VARCHAR(100) DEFAULT 'Staff Member',
    email VARCHAR(255),
    phone VARCHAR(50),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    reviews_count INT NOT NULL DEFAULT 0,
    positive_reviews_count INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_business_staff_biz ON public.business_staff(business_id);

ALTER TABLE public.business_staff ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage business staff"
    ON public.business_staff FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = business_staff.business_id AND b.owner_id = auth.uid()
        )
    );

-- Add staff_id reference to qr_campaigns for direct attribution
ALTER TABLE public.qr_campaigns
    ADD COLUMN IF NOT EXISTS staff_id UUID REFERENCES public.business_staff(id) ON DELETE SET NULL;

-- 4. MULTI-PLATFORM REVIEW DESTINATIONS (TripAdvisor, Yelp, Facebook, etc.)
CREATE TABLE IF NOT EXISTS public.business_review_destinations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    platform VARCHAR(50) NOT NULL, -- GOOGLE, TRIPADVISOR, YELP, FACEBOOK, TRUSTPILOT, ZOMATO
    platform_name VARCHAR(100) NOT NULL,
    review_url TEXT NOT NULL,
    icon_name VARCHAR(50) DEFAULT 'Globe',
    is_primary BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    display_order INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_review_destinations_biz ON public.business_review_destinations(business_id);

ALTER TABLE public.business_review_destinations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public read active review destinations"
    ON public.business_review_destinations FOR SELECT
    USING (is_active = TRUE);

CREATE POLICY "Owners manage review destinations"
    ON public.business_review_destinations FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = business_review_destinations.business_id AND b.owner_id = auth.uid()
        )
    );

-- 5. LIVE SYNCED REVIEWS & AI AUTO-REPLY ASSISTANT
CREATE TABLE IF NOT EXISTS public.synced_reviews (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    platform VARCHAR(50) NOT NULL DEFAULT 'GOOGLE',
    external_review_id TEXT NOT NULL,
    reviewer_name TEXT NOT NULL,
    reviewer_avatar_url TEXT,
    star_rating INT NOT NULL CHECK (star_rating BETWEEN 1 AND 5),
    comment TEXT,
    review_date TIMESTAMP WITH TIME ZONE NOT NULL,
    reply_comment TEXT,
    reply_date TIMESTAMP WITH TIME ZONE,
    reply_status VARCHAR(50) NOT NULL DEFAULT 'PENDING_REPLY', -- PENDING_REPLY, REPLIED, DISMISSED
    sentiment VARCHAR(30) DEFAULT 'positive',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_synced_reviews_external UNIQUE (business_id, platform, external_review_id)
);

CREATE INDEX IF NOT EXISTS idx_synced_reviews_biz ON public.synced_reviews(business_id, reply_status);

ALTER TABLE public.synced_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage synced reviews"
    ON public.synced_reviews FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = synced_reviews.business_id AND b.owner_id = auth.uid()
        )
    );

-- 6. ENHANCE BUSINESS SETTINGS FOR NEGATIVE REVIEW SHIELD & CUSTOM BRANDING
ALTER TABLE public.business_settings
    ADD COLUMN IF NOT EXISTS enable_negative_feedback_shield BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS manager_alert_email TEXT,
    ADD COLUMN IF NOT EXISTS manager_alert_phone TEXT,
    ADD COLUMN IF NOT EXISTS custom_standee_title TEXT,
    ADD COLUMN IF NOT EXISTS custom_standee_subtitle TEXT,
    ADD COLUMN IF NOT EXISTS allow_multi_platform_choice BOOLEAN NOT NULL DEFAULT FALSE;
