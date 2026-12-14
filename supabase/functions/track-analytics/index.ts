import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Server Supabase configuration missing.");
    }

    const supabaseClient = createClient(supabaseUrl, supabaseServiceKey);

    const { businessId, campaignCode, eventType, staffId, metadata } = await req.json();

    if (!businessId || !eventType) {
      throw new Error("Missing businessId or eventType");
    }

    const resolvedStaffId: string | null =
      typeof staffId === "string" && UUID_REGEX.test(staffId)
        ? staffId
        : typeof metadata?.staffId === "string" && UUID_REGEX.test(metadata.staffId)
        ? metadata.staffId
        : null;

    const mergedMetadata = {
      ...(metadata && typeof metadata === "object" ? metadata : {}),
      ...(resolvedStaffId ? { staffId: resolvedStaffId } : {}),
    };

    // 1. Record raw analytics event
    await supabaseClient.from("analytics_events").insert({
      business_id: businessId,
      event_type: eventType,
      metadata: mergedMetadata,
    });

    // 2. If it's a QR scan, also insert to qr_scans table
    if (eventType === "QR_SCANNED") {
      await supabaseClient.from("qr_scans").insert({
        business_id: businessId,
        user_agent: req.headers.get("user-agent") || "unknown",
        ip_hash: mergedMetadata?.ipHash || "anonymized",
      });
    }

    // 3. Increment counters on campaign if code provided
    if (campaignCode && campaignCode !== "DIRECT") {
      let incrementColumn = "";
      if (eventType === "QR_SCANNED") incrementColumn = "scans_count";
      else if (eventType === "SESSION_STARTED") incrementColumn = "sessions_started";
      else if (eventType === "QUESTIONS_COMPLETED") incrementColumn = "questions_completed";
      else if (eventType === "FACTS_CONFIRMED") incrementColumn = "facts_confirmed";
      else if (eventType === "REVIEW_GENERATED") incrementColumn = "reviews_generated";
      else if (eventType === "REVIEW_COPIED") incrementColumn = "reviews_copied";
      else if (eventType === "GOOGLE_CLICKED") incrementColumn = "google_clicks";

      if (incrementColumn) {
        await supabaseClient.rpc("increment_campaign_metric", {
          p_business_id: businessId,
          p_code: campaignCode,
          p_column: incrementColumn,
        });
      }
    }

    // 4. Attribute staff performance atomically via SECURITY DEFINER RPC
    if (
      resolvedStaffId &&
      (eventType === "REVIEW_GENERATED" ||
        eventType === "PRIVATE_FEEDBACK_SUBMITTED" ||
        mergedMetadata?.creditStaff === true)
    ) {
      const isPositive =
        eventType !== "PRIVATE_FEEDBACK_SUBMITTED" &&
        mergedMetadata?.sentiment !== "critical" &&
        mergedMetadata?.isPositive !== false;

      await supabaseClient.rpc("increment_staff_review", {
        p_business_id: businessId,
        p_staff_id: resolvedStaffId,
        p_is_positive: isPositive,
      });
    }

    return new Response(
      JSON.stringify({ success: true, staffAttributed: Boolean(resolvedStaffId) }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err?.message || "Analytics tracking failed" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
