-- ================================================================
-- ReviewFlow SaaS Expansion: Search Keywords & SEO Booster Migration
-- Migration: 20261010000005_search_keywords.sql
-- ================================================================

CREATE TABLE IF NOT EXISTS public.search_keywords (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
    keyword VARCHAR(255) NOT NULL,
    source VARCHAR(50) NOT NULL DEFAULT 'MANUAL', -- 'AUTO_EXTRACTED', 'MANUAL', 'SUGGESTED'
    occurrences INT NOT NULL DEFAULT 1,
    is_target_ranking BOOLEAN NOT NULL DEFAULT TRUE,
    last_seen_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_business_keyword UNIQUE (business_id, keyword)
);

CREATE INDEX IF NOT EXISTS idx_search_keywords_biz ON public.search_keywords(business_id, is_target_ranking);
CREATE INDEX IF NOT EXISTS idx_search_keywords_kw ON public.search_keywords(business_id, keyword);

-- Enable Row Level Security
ALTER TABLE public.search_keywords ENABLE ROW LEVEL SECURITY;

-- 1. Business owners can read, insert, update, and delete their own keywords
CREATE POLICY "Owners manage search keywords"
    ON public.search_keywords FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.businesses b
            WHERE b.id = search_keywords.business_id AND b.owner_id = auth.uid()
        )
    );

-- 2. Public can insert auto-extracted keywords from customer review funnel
CREATE POLICY "Public insert extracted keywords"
    ON public.search_keywords FOR INSERT
    WITH CHECK (true);

-- 3. Public can increment occurrences on existing keywords
CREATE POLICY "Public update keyword occurrences"
    ON public.search_keywords FOR UPDATE
    USING (true)
    WITH CHECK (true);
