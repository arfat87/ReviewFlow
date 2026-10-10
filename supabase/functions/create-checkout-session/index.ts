import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface CreateCheckoutRequest {
  tier: "PRO" | "AGENCY";
  ownerId?: string;
  customerEmail?: string;
  returnUrl?: string;
  cancelUrl?: string;
}

const TIER_PRICING = {
  PRO: {
    amount: 2900, // $29.00 USD
    name: "ReviewFlow Growth Pro Subscription",
    description: "500 AI review drafts/month, unlimited QR standees, reputation shield & staff leaderboards",
  },
  AGENCY: {
    amount: 9900, // $99.00 USD
    name: "ReviewFlow Agency Enterprise Subscription",
    description: "2,000 AI review drafts/month, 10 locations, custom POS & webhooks, full API access",
  },
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const payload: CreateCheckoutRequest = await req.json();
    const { tier = "PRO", ownerId, customerEmail, returnUrl, cancelUrl } = payload;

    if (!tier || !TIER_PRICING[tier]) {
      return new Response(
        JSON.stringify({ error: "Invalid plan tier selected" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");
    const appBaseUrl = Deno.env.get("APP_BASE_URL") || "https://reviewflow.app";
    const successUrl = returnUrl || `${appBaseUrl}/billing?payment=success&tier=${tier}`;
    const abortUrl = cancelUrl || `${appBaseUrl}/billing?payment=cancelled`;

    if (!stripeSecretKey) {
      // In dev environment or without Stripe keys, inform caller to fallback to direct link / sandbox
      return new Response(
        JSON.stringify({
          fallbackMode: true,
          message: "STRIPE_SECRET_KEY not configured in Supabase secrets.",
          testCheckoutUrl: `${successUrl}&simulated=true`,
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Call official Stripe API to create standard Checkout Session
    const selectedPlan = TIER_PRICING[tier];
    const params = new URLSearchParams();
    params.append("mode", "subscription");
    params.append("success_url", successUrl);
    params.append("cancel_url", abortUrl);
    params.append("payment_method_types[0]", "card");
    if (ownerId) params.append("client_reference_id", ownerId);
    if (customerEmail) params.append("customer_email", customerEmail);

    params.append("line_items[0][price_data][currency]", "usd");
    params.append("line_items[0][price_data][product_data][name]", selectedPlan.name);
    params.append("line_items[0][price_data][product_data][description]", selectedPlan.description);
    params.append("line_items[0][price_data][unit_amount]", selectedPlan.amount.toString());
    params.append("line_items[0][price_data][recurring][interval]", "month");
    params.append("line_items[0][quantity]", "1");

    params.append("metadata[owner_id]", ownerId || "");
    params.append("metadata[plan_tier]", tier);

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${stripeSecretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
    });

    const sessionData = await stripeRes.json();
    if (!stripeRes.ok) {
      throw new Error(sessionData.error?.message || "Failed to create Stripe Checkout session");
    }

    return new Response(
      JSON.stringify({
        sessionId: sessionData.id,
        sessionUrl: sessionData.url,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
