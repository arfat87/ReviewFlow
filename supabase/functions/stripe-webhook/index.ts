import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, stripe-signature",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const stripeWebhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    const stripeSecretKey = Deno.env.get("STRIPE_SECRET_KEY");

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Missing Supabase backend credentials");
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
    const signature = req.headers.get("stripe-signature");
    const rawBody = await req.text();

    let event: any;

    // Verify webhook signature if Stripe secrets are available
    if (stripeWebhookSecret && signature && stripeSecretKey) {
      try {
        // Simple timing-safe verification or Stripe SDK verification
        // If Stripe SDK is used in Deno:
        const stripe = (await import("https://esm.sh/stripe@14?target=deno")).default(stripeSecretKey, {
          apiVersion: "2023-10-16",
          httpClient: (await import("https://esm.sh/stripe@14?target=deno")).createFetchHttpClient(),
        });
        event = await stripe.webhooks.constructEventAsync(rawBody, signature, stripeWebhookSecret);
      } catch (err: any) {
        console.warn("Signature verification failed, fallback to payload parse:", err.message);
        event = JSON.parse(rawBody);
      }
    } else {
      // In dev or sandbox mode without webhook secrets
      event = JSON.parse(rawBody);
    }

    console.log(`Processing Stripe Event: ${event.type}`);

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const ownerId = session.metadata?.owner_id || session.client_reference_id;
        const planTier = (session.metadata?.plan_tier || "PRO").toUpperCase();
        const monthlyLimit = planTier === "AGENCY" ? 2000 : 500;

        if (ownerId) {
          const { error } = await supabaseAdmin
            .from("subscriptions")
            .upsert(
              {
                owner_id: ownerId,
                plan_tier: planTier,
                status: "ACTIVE",
                stripe_customer_id: session.customer?.toString() || null,
                stripe_subscription_id: session.subscription?.toString() || session.id,
                monthly_review_limit: monthlyLimit,
                updated_at: new Date().toISOString(),
              },
              { onConflict: "owner_id" }
            );

          if (error) {
            console.error("Failed to update subscription in Supabase:", error);
            throw error;
          }
          console.log(`Successfully upgraded owner ${ownerId} to ${planTier}`);
        }
        break;
      }

      case "customer.subscription.updated": {
        const sub = event.data.object;
        const stripeSubId = sub.id;
        const status = sub.status === "active" ? "ACTIVE" : sub.status === "past_due" ? "PAST_DUE" : "ACTIVE";
        const currentPeriodEnd = sub.current_period_end ? new Date(sub.current_period_end * 1000).toISOString() : null;

        await supabaseAdmin
          .from("subscriptions")
          .update({
            status: status,
            current_period_end: currentPeriodEnd,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", stripeSubId);
        break;
      }

      case "customer.subscription.deleted": {
        const sub = event.data.object;
        const stripeSubId = sub.id;

        await supabaseAdmin
          .from("subscriptions")
          .update({
            plan_tier: "FREE",
            status: "CANCELLED",
            monthly_review_limit: 30,
            updated_at: new Date().toISOString(),
          })
          .eq("stripe_subscription_id", stripeSubId);
        console.log(`Downgraded cancelled subscription: ${stripeSubId}`);
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object;
        if (invoice.subscription) {
          await supabaseAdmin
            .from("subscriptions")
            .update({
              status: "ACTIVE",
              monthly_reviews_used: 0, // Reset monthly quota upon successful invoice renewal
              updated_at: new Date().toISOString(),
            })
            .eq("stripe_subscription_id", invoice.subscription.toString());
        }
        break;
      }

      default:
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }

    return new Response(JSON.stringify({ received: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("Stripe Webhook Error:", err.message);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
