import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationPayload {
  businessId: string;
  businessName?: string;
  campaignTag?: string; // e.g. "Table 4" or "Main Counter"
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  feedbackText: string;
  sentiment?: string; // "critical" | "mixed"
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const payload: NotificationPayload = await req.json();
    const {
      businessId,
      businessName = "Your Business",
      campaignTag = "Dining Area",
      customerName = "A Guest",
      customerPhone,
      feedbackText,
      sentiment = "critical",
    } = payload;

    if (!businessId || !feedbackText) {
      return new Response(
        JSON.stringify({ error: "Missing businessId or feedbackText" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Build the 1-Tap direct WhatsApp resolution link if customer provided a phone number
    let oneTapWhatsAppLink = "";
    if (customerPhone) {
      const cleanPhone = customerPhone.replace(/[^0-9+]/g, "");
      const managerGreeting = `Hello ${customerName}, I am the manager at ${businessName}. I received your feedback regarding your experience at ${campaignTag} and would like to personally address your concern and make things right.`;
      oneTapWhatsAppLink = `https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(managerGreeting)}`;
    }

    // Construct the formatted instant alert text
    const alertMessage = `🚨 *ReviewFlow Alert: Private Grievance Intercepted!*\n\n` +
      `📍 *Location:* ${campaignTag} (${businessName})\n` +
      `👤 *Customer:* ${customerName} ${customerPhone ? `(${customerPhone})` : ""}\n` +
      `💬 *Feedback:* "${feedbackText.slice(0, 150)}..."\n\n` +
      (oneTapWhatsAppLink
        ? `👉 *1-Tap WhatsApp Resolution Link:* ${oneTapWhatsAppLink}`
        : `ℹ️ Customer did not leave a phone number. Check /inbox to review details.`);

    console.log(`[ReviewFlow Shield] Dispatched alert for ${businessName}:`, alertMessage);

    // Optional Twilio WhatsApp integration if environment secrets are present
    const twilioAccountSid = Deno.env.get("TWILIO_ACCOUNT_SID");
    const twilioAuthToken = Deno.env.get("TWILIO_AUTH_TOKEN");
    const twilioWhatsAppFrom = Deno.env.get("TWILIO_WHATSAPP_FROM") || "whatsapp:+14155238886";
    const managerAlertPhone = Deno.env.get("MANAGER_ALERT_WHATSAPP");

    let twilioStatus = "not_configured";
    if (twilioAccountSid && twilioAuthToken && managerAlertPhone) {
      try {
        const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${twilioAccountSid}/Messages.json`;
        const bodyParams = new URLSearchParams();
        bodyParams.append("From", twilioWhatsAppFrom);
        bodyParams.append("To", `whatsapp:${managerAlertPhone}`);
        bodyParams.append("Body", alertMessage);

        const twilioRes = await fetch(twilioUrl, {
          method: "POST",
          headers: {
            "Authorization": "Basic " + btoa(`${twilioAccountSid}:${twilioAuthToken}`),
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: bodyParams.toString(),
        });
        const twilioData = await twilioRes.json();
        twilioStatus = twilioRes.ok ? "sent" : `failed: ${twilioData.message}`;
      } catch (e: any) {
        twilioStatus = `error: ${e.message}`;
      }
    }

    // Optional Resend Email integration if configured
    const resendApiKey = Deno.env.get("RESEND_API_KEY");
    const managerAlertEmail = Deno.env.get("MANAGER_ALERT_EMAIL");
    let emailStatus = "not_configured";

    if (resendApiKey && managerAlertEmail) {
      try {
        const resendRes = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: "ReviewFlow Alerts <alerts@reviewflow.app>",
            to: [managerAlertEmail],
            subject: `🚨 Urgent: New Private Customer Feedback at ${businessName}`,
            text: alertMessage,
          }),
        });
        emailStatus = resendRes.ok ? "sent" : "failed";
      } catch (e: any) {
        emailStatus = `error: ${e.message}`;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        alertDispatched: true,
        oneTapWhatsAppLink,
        channels: {
          twilioWhatsApp: twilioStatus,
          resendEmail: emailStatus,
        },
        alertPreview: alertMessage,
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
