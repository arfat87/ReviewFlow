-- ================================================================
-- ReviewFlow SaaS Expansion: Business Search Keywords & SEO Booster Migration
-- Migration: 20261010000005_search_keywords.sql
-- ================================================================

CREATE TABLE IF NOT EXISTS public.business_search_keywords (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    keyword VARCHAR(150) NOT NULL,
    source VARCHAR(50) DEFAULT 'MANUAL',
    is_target BOOLEAN DEFAULT TRUE,
    occurrences INT DEFAULT 1,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    CONSTRAINT uq_business_search_keywords UNIQUE (business_id, keyword)
);

CREATE INDEX IF NOT EXISTS idx_biz_search_kw_biz ON public.business_search_keywords(business_id, is_target);
CREATE INDEX IF NOT EXISTS idx_biz_search_kw_word ON public.business_search_keywords(business_id, keyword);

-- Enable Row Level Security
ALTER TABLE public.business_search_keywords ENABLE ROW LEVEL SECURITY;

-- 1. Business owners can read, insert, update, and delete their own keywords
CREATE POLICY "Owners manage search keywords"
    ON public.business_search_keywords FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = business_search_keywords.business_id AND b.owner_id = auth.uid()
        )
    );

-- 2. Public can insert auto-extracted keywords from customer review funnel
CREATE POLICY "Public insert extracted keywords"
    ON public.business_search_keywords FOR INSERT
    WITH CHECK (true);

-- 3. Public can increment occurrences on existing keywords
CREATE POLICY "Public update keyword occurrences"
    ON public.business_search_keywords FOR UPDATE
    USING (true)
    WITH CHECK (true);

-- Compatibility alias table / view for existing queries
CREATE TABLE IF NOT EXISTS public.search_keywords (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    keyword VARCHAR(150) NOT NULL,
    source VARCHAR(50) DEFAULT 'MANUAL',
    occurrences INT DEFAULT 1,
    is_target_ranking BOOLEAN DEFAULT TRUE,
    last_seen_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.search_keywords ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public search_keywords access" ON public.search_keywords FOR ALL USING (true);
