import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, stripe-signature",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const TIER_LIMITS: Record<string, number> = {
  FREE: 30,
  STARTER: 200,
  PRO: 1000,
  ENTERPRISE: 999999,
};

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

async function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string
): Promise<boolean> {
  const parts = sigHeader.split(",").map((p) => p.trim());
  let timestamp = "";
  const signatures: string[] = [];

  for (const part of parts) {
    const [key, val] = part.split("=");
    if (key === "t") timestamp = val;
    if (key === "v1" && val) signatures.push(val);
  }

  if (!timestamp || signatures.length === 0) return false;

  // Reject replay timestamps older than 5 minutes
  const ageSeconds = Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSeconds) || ageSeconds > 300) {
    return false;
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signedPayload = `${timestamp}.${payload}`;
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(signedPayload));
  const expectedHex = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");

  return signatures.some((sig) => timingSafeEqual(sig, expectedHex));
}

async function logStripeWebhookError(
  supabaseAdmin: any,
  severity: "WARNING" | "ERROR" | "CRITICAL",
  errorCode: string,
  message: string,
  contextPayload?: Record<string, unknown>
) {
  try {
    await supabaseAdmin.from("system_error_logs").insert({
      source: "EDGE_STRIPE",
      severity,
      error_code: errorCode,
      message: message.slice(0, 2000),
      context_payload: contextPayload || {},
      status: "OPEN",
    });
  } catch (err) {
    console.error("Failed to write stripe-webhook error log:", err);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET") ?? "";

  if (!supabaseUrl || !supabaseServiceKey) {
    return new Response(JSON.stringify({ error: "Server Supabase configuration missing." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  try {
    if (!webhookSecret) {
      throw new Error("STRIPE_WEBHOOK_SECRET is not configured on server.");
    }

    const sigHeader = req.headers.get("stripe-signature") || "";
    const rawBody = await req.text();

    const isValid = await verifyStripeSignature(rawBody, sigHeader, webhookSecret);
    if (!isValid) {
      await logStripeWebhookError(
        supabaseAdmin,
        "WARNING",
        "STRIPE_INVALID_SIGNATURE",
        "Rejected Stripe webhook with invalid HMAC signature."
      );
      return new Response(JSON.stringify({ error: "Invalid Stripe signature." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const event = JSON.parse(rawBody);
    const eventType: string = event.type || "";
    const obj = event?.data?.object || {};
    const nowIso = new Date().toISOString();

    if (eventType === "checkout.session.completed") {
      const ownerId = obj?.metadata?.owner_id;
      const tier = String(obj?.metadata?.plan_tier || "STARTER").toUpperCase();
      const limit = TIER_LIMITS[tier] ?? 200;

      if (ownerId) {
        const { error } = await supabaseAdmin.from("subscriptions").upsert(
          {
            owner_id: ownerId,
            plan_tier: tier,
            status: "ACTIVE",
            stripe_customer_id: obj.customer || null,
            stripe_subscription_id: obj.subscription || null,
            monthly_review_limit: limit,
            monthly_reviews_used: 0,
            current_period_end: new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
            updated_at: nowIso,
          },
          { onConflict: "owner_id" }
        );
        if (error) throw new Error(`Failed to activate subscription: ${error.message}`);
      }
    } else if (eventType === "customer.subscription.updated") {
      const stripeSubId = obj.id;
      const ownerId = obj?.metadata?.owner_id;
      const tier = obj?.metadata?.plan_tier ? String(obj.metadata.plan_tier).toUpperCase() : undefined;
      const mappedStatus =
        obj.status === "active" || obj.status === "trialing"
          ? "ACTIVE"
          : obj.status === "past_due" || obj.status === "unpaid"
          ? "PAST_DUE"
          : "CANCELLED";

      const patch: Record<string, unknown> = {
        status: mappedStatus,
        updated_at: nowIso,
      };
      if (obj.current_period_end) {
        patch.current_period_end = new Date(obj.current_period_end * 1000).toISOString();
      }
      if (tier && TIER_LIMITS[tier]) {
        patch.plan_tier = tier;
        patch.monthly_review_limit = TIER_LIMITS[tier];
      }

      if (ownerId) {
        await supabaseAdmin.from("subscriptions").update(patch).eq("owner_id", ownerId);
      } else if (stripeSubId) {
        await supabaseAdmin
          .from("subscriptions")
          .update(patch)
          .eq("stripe_subscription_id", stripeSubId);
      }
    } else if (eventType === "customer.subscription.deleted") {
      const stripeSubId = obj.id;
      const ownerId = obj?.metadata?.owner_id;
      const patch = {
        plan_tier: "FREE",
        status: "CANCELLED",
        monthly_review_limit: TIER_LIMITS.FREE,
        updated_at: nowIso,
      };

      if (ownerId) {
        await supabaseAdmin.from("subscriptions").update(patch).eq("owner_id", ownerId);
      } else if (stripeSubId) {
        await supabaseAdmin
          .from("subscriptions")
          .update(patch)
          .eq("stripe_subscription_id", stripeSubId);
      }
    } else if (eventType === "invoice.payment_failed") {
      const stripeCustomerId = obj.customer;
      if (stripeCustomerId) {
        await supabaseAdmin
          .from("subscriptions")
          .update({ status: "PAST_DUE", updated_at: nowIso })
          .eq("stripe_customer_id", stripeCustomerId);
      }
      await logStripeWebhookError(
        supabaseAdmin,
        "WARNING",
        "STRIPE_PAYMENT_FAILED",
        `Subscription invoice payment failed for customer ${stripeCustomerId || "unknown"}.`,
        { invoiceId: obj.id, customerId: stripeCustomerId }
      );
    }

    return new Response(JSON.stringify({ received: true, eventType }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    const errMessage = err?.message || "Stripe webhook processing failed.";
    await logStripeWebhookError(supabaseAdmin, "ERROR", "STRIPE_WEBHOOK_ERROR", errMessage);
    return new Response(JSON.stringify({ error: errMessage }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
