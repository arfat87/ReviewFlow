-- ====================================================================
-- REVIEWFLOW MIGRATION 20260928000002: FUNNEL TELEMETRY & LIFECYCLE
-- ====================================================================

-- 1. Add tracking columns to review_sessions for the full customer journey:
-- SCAN -> ANSWER -> CONFIRM -> WRITE -> EDIT -> COPY -> GOOGLE
ALTER TABLE public.review_sessions
    ADD COLUMN IF NOT EXISTS facts_confirmed BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS facts_confirmed_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS draft_generated_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS copied_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS google_clicked_at TIMESTAMP WITH TIME ZONE,
    ADD COLUMN IF NOT EXISTS regeneration_count INT NOT NULL DEFAULT 0;

-- 2. Add funnel stage counters to qr_campaigns
ALTER TABLE public.qr_campaigns
    ADD COLUMN IF NOT EXISTS questions_completed INT NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS facts_confirmed INT NOT NULL DEFAULT 0;

-- 3. Update Stored Procedure to handle all 7 funnel metric increments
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
    ELSIF p_column = 'questions_completed' THEN
        UPDATE public.qr_campaigns
        SET questions_completed = questions_completed + 1
        WHERE business_id = p_business_id AND (code = p_code OR id::text = p_code);
    ELSIF p_column = 'facts_confirmed' THEN
        UPDATE public.qr_campaigns
        SET facts_confirmed = facts_confirmed + 1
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

-- 4. Update RLS policy on review_sessions to allow progressive status updates across all lifecycle stages
DROP POLICY IF EXISTS "Public update active review session" ON public.review_sessions;

CREATE POLICY "Public update active review session"
    ON public.review_sessions FOR UPDATE 
    USING (status IN ('STARTED', 'QUESTIONS_COMPLETED', 'FACTS_CONFIRMED', 'GENERATED', 'COPIED'))
    WITH CHECK (status IN ('STARTED', 'QUESTIONS_COMPLETED', 'FACTS_CONFIRMED', 'GENERATED', 'COPIED', 'COMPLETED'));

-- 5. Additional performance index for session status queries
CREATE INDEX IF NOT EXISTS idx_review_sessions_status ON public.review_sessions(business_id, status);
