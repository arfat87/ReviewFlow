import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { businessId, campaignCode, eventType, metadata } = await req.json();

    if (!businessId || !eventType) {
      throw new Error("Missing businessId or eventType");
    }

    // 1. Record raw analytics event
    await supabaseClient.from("analytics_events").insert({
      business_id: businessId,
      event_type: eventType,
      metadata: metadata || {},
    });

    // 2. If it's a QR scan, also insert to qr_scans table
    if (eventType === "QR_SCANNED") {
      await supabaseClient.from("qr_scans").insert({
        business_id: businessId,
        user_agent: req.headers.get("user-agent") || "unknown",
        ip_hash: metadata?.ipHash || "anonymized",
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

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
