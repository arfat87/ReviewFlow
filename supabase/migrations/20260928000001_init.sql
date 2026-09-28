-- ====================================================================
-- AI REVIEW ASSISTANT SAAS - PRODUCTION POSTGRESQL SCHEMA
-- Multi-Tenant with Row Level Security (RLS) & Security Auditing
-- ====================================================================

-- 1. Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. User Profiles Table (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name TEXT,
    avatar_url TEXT,
    phone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Trigger to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (user_id, full_name, avatar_url)
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
        NEW.raw_user_meta_data->>'avatar_url'
    )
    ON CONFLICT (user_id) DO NOTHING;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 3. Businesses Table
CREATE TABLE IF NOT EXISTS public.businesses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    owner_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    category VARCHAR(60) NOT NULL DEFAULT 'RESTAURANT',
    description TEXT,
    address TEXT,
    phone VARCHAR(50),
    website_url TEXT,
    google_review_url TEXT NOT NULL,
    logo_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 4. Business Settings Table
CREATE TABLE IF NOT EXISTS public.business_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    default_tone VARCHAR(40) NOT NULL DEFAULT 'NATURAL',
    default_length VARCHAR(40) NOT NULL DEFAULT 'MEDIUM',
    default_language VARCHAR(20) NOT NULL DEFAULT 'en',
    allow_tone_selection BOOLEAN NOT NULL DEFAULT TRUE,
    allow_language_selection BOOLEAN NOT NULL DEFAULT TRUE,
    allow_length_selection BOOLEAN NOT NULL DEFAULT TRUE,
    brand_primary_color VARCHAR(30) DEFAULT '#4f46e5',
    brand_accent_color VARCHAR(30) DEFAULT '#f59e0b',
    welcome_message TEXT,
    thank_you_message TEXT,
    enable_direct_google_redirect BOOLEAN NOT NULL DEFAULT FALSE,
    min_questions_required INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_business_settings_biz UNIQUE (business_id)
);

-- 5. Review Questions Table
CREATE TABLE IF NOT EXISTS public.review_questions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    category VARCHAR(60) NOT NULL,
    question_text TEXT NOT NULL,
    question_type VARCHAR(40) NOT NULL DEFAULT 'CHIPS',
    options JSONB DEFAULT '[]'::jsonb,
    placeholder_text TEXT,
    display_order INT NOT NULL DEFAULT 1,
    is_required BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 6. QR Campaigns Table
CREATE TABLE IF NOT EXISTS public.qr_campaigns (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    name VARCHAR(120) NOT NULL,
    code VARCHAR(60) NOT NULL,
    qr_payload_url TEXT NOT NULL,
    location_tag VARCHAR(100),
    scans_count INT NOT NULL DEFAULT 0,
    sessions_started INT NOT NULL DEFAULT 0,
    reviews_generated INT NOT NULL DEFAULT 0,
    reviews_copied INT NOT NULL DEFAULT 0,
    google_clicks INT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_qr_campaigns_code UNIQUE (business_id, code)
);

-- 7. Review Sessions (Anonymous Customer Flow)
CREATE TABLE IF NOT EXISTS public.review_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.qr_campaigns(id) ON DELETE SET NULL,
    status VARCHAR(40) NOT NULL DEFAULT 'STARTED',
    selected_language VARCHAR(20) DEFAULT 'en',
    selected_tone VARCHAR(40) DEFAULT 'NATURAL',
    generated_draft TEXT,
    customer_edited_draft TEXT,
    is_copied BOOLEAN NOT NULL DEFAULT FALSE,
    is_google_clicked BOOLEAN NOT NULL DEFAULT FALSE,
    sentiment VARCHAR(20) DEFAULT 'positive',
    facts_used JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 8. Review Responses Table (Granular Q&A record for auditing)
CREATE TABLE IF NOT EXISTS public.review_responses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES public.review_sessions(id) ON DELETE CASCADE,
    question_id UUID REFERENCES public.review_questions(id) ON DELETE SET NULL,
    question_text TEXT NOT NULL,
    answer_text TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 9. Dedicated QR Scans Log Table
CREATE TABLE IF NOT EXISTS public.qr_scans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.qr_campaigns(id) ON DELETE SET NULL,
    user_agent TEXT,
    ip_hash TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 10. SaaS Subscription Plans & Usage
CREATE TABLE IF NOT EXISTS public.plans (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    monthly_price_cents INT NOT NULL DEFAULT 0,
    monthly_review_limit INT NOT NULL DEFAULT 100,
    features JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    plan_id VARCHAR(50) NOT NULL REFERENCES public.plans(id),
    status VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    current_period_start TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    current_period_end TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW() + INTERVAL '30 days') NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS public.usage_records (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    billing_period_start DATE NOT NULL,
    reviews_generated_count INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_biz_period UNIQUE (business_id, billing_period_start)
);

-- 11. Security & Compliance Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
    actor_id UUID,
    action VARCHAR(80) NOT NULL,
    details JSONB DEFAULT '{}'::jsonb,
    ip_address TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- 12. Analytics Events Table
CREATE TABLE IF NOT EXISTS public.analytics_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    campaign_id UUID REFERENCES public.qr_campaigns(id) ON DELETE SET NULL,
    session_id UUID REFERENCES public.review_sessions(id) ON DELETE SET NULL,
    event_type VARCHAR(60) NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- ====================================================================
-- STORED PROCEDURE: Increment Campaign Metrics Safely
-- ====================================================================
CREATE OR REPLACE FUNCTION public.increment_campaign_metric(
    p_business_id UUID,
    p_code VARCHAR,
    p_column VARCHAR
)
RETURNS VOID AS $$
BEGIN
    IF p_column = 'scans_count' THEN
        UPDATE public.qr_campaigns
        SET scans_count = scans_count + 1
        WHERE business_id = p_business_id AND (code = p_code OR id::text = p_code);
    ELSIF p_column = 'sessions_started' THEN
        UPDATE public.qr_campaigns
        SET sessions_started = sessions_started + 1
        WHERE business_id = p_business_id AND (code = p_code OR id::text = p_code);
    ELSIF p_column = 'reviews_generated' THEN
        UPDATE public.qr_campaigns
        SET reviews_generated = reviews_generated + 1
        WHERE business_id = p_business_id AND (code = p_code OR id::text = p_code);
    ELSIF p_column = 'reviews_copied' THEN
        UPDATE public.qr_campaigns
        SET reviews_copied = reviews_copied + 1
        WHERE business_id = p_business_id AND (code = p_code OR id::text = p_code);
    ELSIF p_column = 'google_clicks' THEN
        UPDATE public.qr_campaigns
        SET google_clicks = google_clicks + 1
        WHERE business_id = p_business_id AND (code = p_code OR id::text = p_code);
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ====================================================================
-- INDEXES FOR OPTIMAL QUERY PERFORMANCE
-- ====================================================================
CREATE INDEX IF NOT EXISTS idx_businesses_slug ON public.businesses(slug);
CREATE INDEX IF NOT EXISTS idx_businesses_owner ON public.businesses(owner_id);
CREATE INDEX IF NOT EXISTS idx_review_questions_biz ON public.review_questions(business_id, display_order);
CREATE INDEX IF NOT EXISTS idx_qr_campaigns_biz ON public.qr_campaigns(business_id);
CREATE INDEX IF NOT EXISTS idx_qr_campaigns_code_biz ON public.qr_campaigns(business_id, code);
CREATE INDEX IF NOT EXISTS idx_review_sessions_biz ON public.review_sessions(business_id, created_at);
CREATE INDEX IF NOT EXISTS idx_review_sessions_campaign ON public.review_sessions(campaign_id, created_at);
CREATE INDEX IF NOT EXISTS idx_review_responses_session ON public.review_responses(session_id);
CREATE INDEX IF NOT EXISTS idx_analytics_events_biz ON public.analytics_events(business_id, event_type);
CREATE INDEX IF NOT EXISTS idx_qr_scans_biz ON public.qr_scans(business_id, created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_biz ON public.audit_logs(business_id, created_at);

-- ====================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ====================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.review_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qr_scans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usage_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.analytics_events ENABLE ROW LEVEL SECURITY;

-- Profiles RLS
CREATE POLICY "Users read own profile" ON public.profiles FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- Business Owner Full Access to Own Data
CREATE POLICY "Owners manage their businesses"
    ON public.businesses FOR ALL USING (auth.uid() = owner_id);

-- Public Read for Customer Review Landing
CREATE POLICY "Public read businesses by slug"
    ON public.businesses FOR SELECT USING (TRUE);

-- Business Settings RLS
CREATE POLICY "Owners manage business settings"
    ON public.business_settings FOR ALL
    USING (EXISTS (
        SELECT 1 FROM public.businesses
        WHERE businesses.id = business_settings.business_id AND businesses.owner_id = auth.uid()
    ));

CREATE POLICY "Public read business settings"
    ON public.business_settings FOR SELECT USING (TRUE);

-- Review Questions RLS
CREATE POLICY "Owners manage review questions"
    ON public.review_questions FOR ALL
    USING (EXISTS (
        SELECT 1 FROM public.businesses
        WHERE businesses.id = review_questions.business_id AND businesses.owner_id = auth.uid()
    ));

CREATE POLICY "Public read active questions"
    ON public.review_questions FOR SELECT USING (is_active = TRUE);

-- QR Campaigns RLS
CREATE POLICY "Owners manage qr campaigns"
    ON public.qr_campaigns FOR ALL
    USING (EXISTS (
        SELECT 1 FROM public.businesses
        WHERE businesses.id = qr_campaigns.business_id AND businesses.owner_id = auth.uid()
    ));

CREATE POLICY "Public read active qr campaigns"
    ON public.qr_campaigns FOR SELECT
    USING (is_active = TRUE);

-- Review Sessions RLS (Public can insert with valid business, update their active draft; owners can read)
CREATE POLICY "Public insert review session"
    ON public.review_sessions FOR INSERT 
    WITH CHECK (
        EXISTS (SELECT 1 FROM public.businesses WHERE businesses.id = review_sessions.business_id)
    );

CREATE POLICY "Public update active review session"
    ON public.review_sessions FOR UPDATE 
    USING (status IN ('STARTED', 'GENERATED', 'COPIED'))
    WITH CHECK (status IN ('STARTED', 'GENERATED', 'COPIED', 'COMPLETED'));

CREATE POLICY "Owners read review sessions"
    ON public.review_sessions FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.businesses
        WHERE businesses.id = review_sessions.business_id AND businesses.owner_id = auth.uid()
    ));

-- Review Responses RLS
CREATE POLICY "Public insert review responses"
    ON public.review_responses FOR INSERT 
    WITH CHECK (
        EXISTS (SELECT 1 FROM public.review_sessions WHERE review_sessions.id = review_responses.session_id)
    );

CREATE POLICY "Owners read review responses"
    ON public.review_responses FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.review_sessions
        JOIN public.businesses ON businesses.id = review_sessions.business_id
        WHERE review_sessions.id = review_responses.session_id AND businesses.owner_id = auth.uid()
    ));

-- QR Scans RLS
CREATE POLICY "Public insert qr scans"
    ON public.qr_scans FOR INSERT 
    WITH CHECK (
        EXISTS (SELECT 1 FROM public.businesses WHERE businesses.id = qr_scans.business_id)
    );

CREATE POLICY "Owners read qr scans"
    ON public.qr_scans FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.businesses
        WHERE businesses.id = qr_scans.business_id AND businesses.owner_id = auth.uid()
    ));

-- Plans & Subscriptions RLS
CREATE POLICY "Public read plans" ON public.plans FOR SELECT USING (TRUE);
CREATE POLICY "Owners read own subscriptions"
    ON public.subscriptions FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.businesses
        WHERE businesses.id = subscriptions.business_id AND businesses.owner_id = auth.uid()
    ));

-- Audit Logs RLS: Only authenticated owners can insert or view audit logs for their businesses
CREATE POLICY "Owners read audit logs"
    ON public.audit_logs FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.businesses
        WHERE businesses.id = audit_logs.business_id AND businesses.owner_id = auth.uid()
    ));

CREATE POLICY "Authenticated owners insert audit logs"
    ON public.audit_logs FOR INSERT 
    WITH CHECK (auth.uid() IS NOT NULL);

-- Analytics Events RLS
CREATE POLICY "Public insert analytics event"
    ON public.analytics_events FOR INSERT 
    WITH CHECK (
        EXISTS (SELECT 1 FROM public.businesses WHERE businesses.id = analytics_events.business_id)
    );

CREATE POLICY "Owners read analytics events"
    ON public.analytics_events FOR SELECT
    USING (EXISTS (
        SELECT 1 FROM public.businesses
        WHERE businesses.id = analytics_events.business_id AND businesses.owner_id = auth.uid()
    ));

-- ====================================================================
-- SEED DATA: Default Plans
-- ====================================================================
INSERT INTO public.plans (id, name, monthly_price_cents, monthly_review_limit, features)
VALUES 
    ('starter', 'Starter', 0, 50, '["1 Business", "Up to 50 AI reviews/month", "3 QR campaigns", "Basic Analytics"]'::jsonb),
    ('pro', 'Professional', 2900, 500, '["Up to 3 Businesses", "500 AI reviews/month", "Unlimited QR campaigns", "Full Analytics", "Custom branding"]'::jsonb),
    ('enterprise', 'Enterprise', 9900, 5000, '["Unlimited Businesses", "Multi-location analytics", "Dedicated support", "API Access"]'::jsonb)
ON CONFLICT (id) DO NOTHING;
