import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface CheckoutPayload {
  planTier: "STARTER" | "PRO" | "ENTERPRISE";
  successUrl?: string;
  cancelUrl?: string;
}

const PLAN_PRICE_ENV: Record<string, string> = {
  STARTER: "STRIPE_PRICE_STARTER",
  PRO: "STRIPE_PRICE_PRO",
  ENTERPRISE: "STRIPE_PRICE_ENTERPRISE",
};

async function logStripeError(
  supabaseAdmin: any,
  userId: string | null,
  errorCode: string,
  message: string,
  contextPayload?: Record<string, unknown>
) {
  try {
    await supabaseAdmin.from("system_error_logs").insert({
      user_id: userId,
      source: "EDGE_STRIPE",
      severity: "ERROR",
      error_code: errorCode,
      message: message.slice(0, 2000),
      context_payload: contextPayload || {},
      status: "OPEN",
    });
  } catch (err) {
    console.error("Failed to log stripe-checkout error:", err);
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
  let userId: string | null = null;

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return new Response(JSON.stringify({ error: "Authentication required." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: { user }, error: userErr } = await supabaseAdmin.auth.getUser(token);
    if (userErr || !user) {
      return new Response(JSON.stringify({ error: "Invalid or expired session." }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    userId = user.id;

    const payload: CheckoutPayload = await req.json();
    const tier = String(payload.planTier || "").toUpperCase();

    if (!PLAN_PRICE_ENV[tier]) {
      throw new Error("Invalid planTier. Must be STARTER, PRO, or ENTERPRISE.");
    }

    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const priceId = Deno.env.get(PLAN_PRICE_ENV[tier]);
    if (!stripeSecretKey || !priceId) {
      throw new Error(
        `Stripe billing is not fully configured on server (missing STRIPE_SECRET_KEY or ${PLAN_PRICE_ENV[tier]}).`
      );
    }

    const appBaseUrl = Deno.env.get("APP_BASE_URL") || req.headers.get("origin") || "http://localhost:5173";
    const successUrl = payload.successUrl || `${appBaseUrl}/billing?checkout=success&tier=${tier}`;
    const cancelUrl = payload.cancelUrl || `${appBaseUrl}/billing?checkout=cancelled`;

    // Reuse existing Stripe customer if present
    const { data: existingSub } = await supabaseAdmin
      .from("subscriptions")
      .select("stripe_customer_id")
      .eq("owner_id", user.id)
      .maybeSingle();

    const params = new URLSearchParams({
      mode: "subscription",
      "line_items[0][price]": priceId,
      "line_items[0][quantity]": "1",
      success_url: successUrl,
      cancel_url: cancelUrl,
      "metadata[owner_id]": user.id,
      "metadata[plan_tier]": tier,
      "subscription_data[metadata][owner_id]": user.id,
      "subscription_data[metadata][plan_tier]": tier,
    });

    if (existingSub?.stripe_customer_id) {
      params.set("customer", existingSub.stripe_customer_id);
    } else if (user.email) {
      params.set("customer_email", user.email);
    }

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeSecretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const stripeJson = await stripeRes.json();
    if (!stripeRes.ok || !stripeJson.url) {
      throw new Error(stripeJson?.error?.message || `Stripe checkout failed (HTTP ${stripeRes.status})`);
    }

    return new Response(
      JSON.stringify({
        success: true,
        sessionId: stripeJson.id,
        url: stripeJson.url,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    const errMessage = err?.message || "Failed to create Stripe checkout session.";
    await logStripeError(supabaseAdmin, userId, "STRIPE_CHECKOUT_ERROR", errMessage);
    return new Response(JSON.stringify({ error: errMessage }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
