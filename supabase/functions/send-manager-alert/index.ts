import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const MAX_FEEDBACK_AGE_MS = 10 * 60 * 1000; // 10 minutes

interface ManagerAlertPayload {
  businessId: string;
  feedbackId: string;
  starRating?: number;
}

async function logAlertError(
  supabaseAdmin: any,
  businessId: string | null,
  errorCode: string,
  message: string,
  contextPayload?: Record<string, unknown>
) {
  try {
    await supabaseAdmin.from("system_error_logs").insert({
      business_id: businessId,
      source: "EDGE_MANAGER_ALERT",
      severity: "WARNING",
      error_code: errorCode,
      message: message.slice(0, 2000),
      context_payload: contextPayload || {},
      status: "OPEN",
    });
  } catch (err) {
    console.error("Failed to log send-manager-alert error:", err);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !supabaseServiceKey) {
    return new Response(JSON.stringify({ error: "Server Supabase configuration missing." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  let businessIdForLog: string | null = null;

  try {
    const payload: ManagerAlertPayload = await req.json();
    const { businessId, feedbackId } = payload;
    businessIdForLog = businessId || null;

    if (!businessId || !UUID_REGEX.test(businessId)) {
      throw new Error("Valid UUID businessId is required.");
    }
    if (!feedbackId || !UUID_REGEX.test(feedbackId)) {
      throw new Error("Valid UUID feedbackId is required.");
    }

    // 1. Verify feedbackId exists in public.private_feedbacks for this business and was created recently
    const { data: feedbackRow, error: fbErr } = await supabaseAdmin
      .from("private_feedbacks")
      .select("id, business_id, customer_name, customer_phone, customer_email, feedback_text, sentiment, created_at")
      .eq("id", feedbackId)
      .eq("business_id", businessId)
      .maybeSingle();

    if (fbErr || !feedbackRow) {
      return new Response(JSON.stringify({ error: "Feedback record not found for this business." }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const createdMs = new Date(feedbackRow.created_at).getTime();
    if (!Number.isFinite(createdMs) || Date.now() - createdMs > MAX_FEEDBACK_AGE_MS) {
      return new Response(
        JSON.stringify({ error: "Alert window expired for this feedback record." }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // 2. Deduplicate: prevent repeated spam alerts for the same feedbackId
    const { data: priorAlert } = await supabaseAdmin
      .from("analytics_events")
      .select("id")
      .eq("business_id", businessId)
      .in("event_type", ["MANAGER_ALERT_SENT", "MANAGER_ALERT_LOGGED"])
      .contains("metadata", { feedbackId })
      .limit(1)
      .maybeSingle();

    if (priorAlert) {
      return new Response(
        JSON.stringify({ success: true, deduplicated: true, channelsDelivered: [] }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Load business & settings, honoring enable_negative_feedback_shield
    const [{ data: business, error: bizErr }, { data: settings }] = await Promise.all([
      supabaseAdmin.from("businesses").select("id, name, phone").eq("id", businessId).single(),
      supabaseAdmin
        .from("business_settings")
        .select("enable_negative_feedback_shield, manager_alert_email, manager_alert_phone")
        .eq("business_id", businessId)
        .maybeSingle(),
    ]);

    if (bizErr || !business) {
      throw new Error("Business not found.");
    }

    if (settings && settings.enable_negative_feedback_shield === false) {
      return new Response(
        JSON.stringify({
          success: true,
          skipped: true,
          reason: "Negative feedback shield alerts are disabled for this business.",
          channelsDelivered: [],
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const alertEmail = settings?.manager_alert_email || null;
    const alertPhone = settings?.manager_alert_phone || business.phone || null;

    // Strictly use DB-verified feedback content (never untrusted caller text)
    const ratingLabel =
      typeof payload.starRating === "number" && payload.starRating >= 1 && payload.starRating <= 5
        ? `${payload.starRating}★`
        : "Low Rating";
    const customerLabel = feedbackRow.customer_name || "Anonymous Customer";
    const contactLine =
      [feedbackRow.customer_phone, feedbackRow.customer_email].filter(Boolean).join(" / ") ||
      "Not provided";
    const cleanText = String(feedbackRow.feedback_text || "").trim().slice(0, 1200);

    const channelsDelivered: string[] = [];
    const warnings: string[] = [];

    // 4. Send Email Alert via Resend if configured
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const alertFromEmail = Deno.env.get("ALERT_FROM_EMAIL") || "ReviewFlow Alerts <alerts@reviewflow.app>";

    if (resendApiKey && alertEmail) {
      try {
        const emailRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: alertFromEmail,
            to: [alertEmail],
            subject: `[Urgent Reputation Shield] ${ratingLabel} Feedback for ${business.name}`,
            html: `
              <div style="font-family: sans-serif; max-width: 560px; margin: 0 auto;">
                <h2 style="color: #dc2626;">Urgent Private Customer Feedback (${ratingLabel})</h2>
                <p><strong>Business:</strong> ${business.name}</p>
                <p><strong>Customer:</strong> ${customerLabel}</p>
                <p><strong>Contact:</strong> ${contactLine}</p>
                <blockquote style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 12px 16px; margin: 16px 0;">
                  ${cleanText.replace(/</g, "&lt;").replace(/>/g, "&gt;")}
                </blockquote>
                <p style="color: #475569; font-size: 13px;">
                  Reach out quickly via your ReviewFlow Reputation Shield Inbox to resolve this before it becomes a public 1-star review.
                </p>
              </div>
            `,
          }),
        });

        if (emailRes.ok) {
          channelsDelivered.push("email");
        } else {
          const errText = await emailRes.text();
          warnings.push(`Email delivery failed (${emailRes.status})`);
          await logAlertError(supabaseAdmin, businessId, "RESEND_EMAIL_FAILED", errText);
        }
      } catch (emailErr: any) {
        warnings.push(`Email exception: ${emailErr?.message}`);
        await logAlertError(supabaseAdmin, businessId, "RESEND_EXCEPTION", emailErr?.message || "Email failed");
      }
    }

    // 5. Send WhatsApp Alert via Twilio if configured
    const twilioSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioToken = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioFrom = Deno.env.get("TWILIO_WHATSAPP_FROM");

    if (twilioSid && twilioToken && twilioFrom && alertPhone) {
      try {
        const normalizedTo = alertPhone.startsWith("whatsapp:")
          ? alertPhone
          : `whatsapp:${alertPhone.startsWith("+") ? alertPhone : `+${alertPhone.replace(/[^\d]/g, "")}`}`;
        const normalizedFrom = twilioFrom.startsWith("whatsapp:") ? twilioFrom : `whatsapp:${twilioFrom}`;

        const waBody = new URLSearchParams({
          From: normalizedFrom,
          To: normalizedTo,
          Body: `🚨 ReviewFlow Alert (${business.name})\nRating: ${ratingLabel}\nCustomer: ${customerLabel} (${contactLine})\nFeedback: "${cleanText.slice(0, 400)}"\nOpen your Reputation Shield Inbox to resolve immediately.`,
        });

        const basicAuth = btoa(`${twilioSid}:${twilioToken}`);
        const waRes = await fetch(
          `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(twilioSid)}/Messages.json`,
          {
            method: "POST",
            headers: {
              Authorization: `Basic ${basicAuth}`,
              "Content-Type": "application/x-www-form-urlencoded",
            },
            body: waBody.toString(),
          }
        );

        if (waRes.ok) {
          channelsDelivered.push("whatsapp");
        } else {
          const errText = await waRes.text();
          warnings.push(`WhatsApp delivery failed (${waRes.status})`);
          await logAlertError(supabaseAdmin, businessId, "TWILIO_WHATSAPP_FAILED", errText);
        }
      } catch (waErr: any) {
        warnings.push(`WhatsApp exception: ${waErr?.message}`);
        await logAlertError(supabaseAdmin, businessId, "TWILIO_EXCEPTION", waErr?.message || "WhatsApp failed");
      }
    }

    // 6. Always record alert telemetry event (serves both audit + deduplication + clean fallback)
    await supabaseAdmin.from("analytics_events").insert({
      business_id: businessId,
      event_type: channelsDelivered.length > 0 ? "MANAGER_ALERT_SENT" : "MANAGER_ALERT_LOGGED",
      metadata: {
        feedbackId,
        channelsDelivered,
        warnings,
        hasAlertEmail: Boolean(alertEmail),
        hasAlertPhone: Boolean(alertPhone),
        starRating: payload.starRating || null,
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        channelsDelivered,
        mode: channelsDelivered.length > 0 ? "live_delivered" : "logged_fallback",
        warnings,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    const errMessage = err?.message || "Failed to send manager alert.";
    await logAlertError(supabaseAdmin, businessIdForLog, "MANAGER_ALERT_ERROR", errMessage);
    return new Response(JSON.stringify({ error: errMessage }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
