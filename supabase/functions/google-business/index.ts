import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface RequestPayload {
  action: "get-accounts" | "get-locations" | "save-connection" | "refresh-location" | "disconnect";
  accountName?: string;
  locationName?: string;
  businessId?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  googleAccountId?: string;
  googleAccountEmail?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error("Supabase environment configuration missing on server.");
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // 1. Verify User from Authorization Header
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Authorization header missing. Authentication required.");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);

    if (userError || !user) {
      throw new Error("Invalid or expired session. Please sign in again.");
    }

    const payload: RequestPayload = await req.json();
    const { action } = payload;

    // Helper: Retrieve Google OAuth Access Token for user
    const getGoogleAccessToken = async (): Promise<string> => {
      // If client supplied valid active token in payload
      if (payload.accessToken) {
        return payload.accessToken;
      }

      // Query secure server-side storage
      const { data: conn, error: connError } = await supabaseAdmin
        .from("google_oauth_connections")
        .select("*")
        .eq("owner_id", user.id)
        .maybeSingle();

      if (connError || !conn || !conn.encrypted_access_token) {
        throw new Error("No active Google Business Profile connection found for this account. Please connect your Google account.");
      }

      // Check if access token is expired and refresh token is available
      const isExpired = conn.token_expires_at && new Date(conn.token_expires_at) <= new Date();
      if (isExpired && conn.encrypted_refresh_token) {
        const clientId = Deno.env.get("GOOGLE_CLIENT_ID");
        const clientSecret = Deno.env.get("GOOGLE_CLIENT_SECRET");

        if (clientId && clientSecret) {
          const refreshRes = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
              client_id: clientId,
              client_secret: clientSecret,
              refresh_token: conn.encrypted_refresh_token,
              grant_type: "refresh_token",
            }),
          });

          if (refreshRes.ok) {
            const tokenData = await refreshRes.json();
            const newExpiry = new Date(Date.now() + (tokenData.expires_in || 3600) * 1000).toISOString();
            
            await supabaseAdmin.from("google_oauth_connections").update({
              encrypted_access_token: tokenData.access_token,
              token_expires_at: newExpiry,
              updated_at: new Date().toISOString(),
            }).eq("id", conn.id);

            return tokenData.access_token;
          }
        }
      }

      return conn.encrypted_access_token;
    };

    // -------------------------------------------------------------------------
    // ACTION: save-connection (Store tokens securely server-side)
    // -------------------------------------------------------------------------
    if (action === "save-connection") {
      const { accessToken, refreshToken, expiresIn, googleAccountId, googleAccountEmail } = payload;
      if (!accessToken) {
        throw new Error("Missing access token in save-connection payload.");
      }

      const expiryDate = expiresIn 
        ? new Date(Date.now() + expiresIn * 1000).toISOString()
        : new Date(Date.now() + 3600 * 1000).toISOString();

      await supabaseAdmin.from("google_oauth_connections").upsert({
        owner_id: user.id,
        google_account_id: googleAccountId || null,
        google_account_email: googleAccountEmail || user.email || null,
        encrypted_access_token: accessToken,
        encrypted_refresh_token: refreshToken || null,
        token_expires_at: expiryDate,
        connection_status: "ACTIVE",
        updated_at: new Date().toISOString(),
      }, { onConflict: "owner_id" });

      return new Response(JSON.stringify({ success: true, message: "Google connection saved securely." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ACTION: get-accounts (Google My Business Account Management API)
    // -------------------------------------------------------------------------
    if (action === "get-accounts") {
      const gToken = await getGoogleAccessToken();
      const googleRes = await fetch("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", {
        headers: {
          Authorization: `Bearer ${gToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!googleRes.ok) {
        const errText = await googleRes.text();
        if (googleRes.status === 401) {
          throw new Error("Google authorization expired. Please reconnect your Google Business Profile.");
        }
        if (googleRes.status === 403) {
          throw new Error("Google Business Profile access is not enabled or approved for this account. Ensure you have manager access to a Google Business Profile.");
        }
        throw new Error(`Google API returned status ${googleRes.status}: ${errText}`);
      }

      const accountData = await googleRes.json();
      const accounts = Array.isArray(accountData.accounts) ? accountData.accounts : [];

      return new Response(JSON.stringify({ accounts }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ACTION: get-locations (Google My Business Business Information API)
    // -------------------------------------------------------------------------
    if (action === "get-locations") {
      const gToken = await getGoogleAccessToken();
      const accountName = payload.accountName;

      if (!accountName) {
        throw new Error("Missing required accountName (e.g. accounts/{accountId})");
      }

      // Read Mask per Google Business Information API v1
      const readMask = "name,title,storeCode,storefrontAddress,websiteUri,phoneNumbers,categories,metadata,openInfo";
      let allLocations: any[] = [];
      let pageToken: string | undefined = undefined;

      // Handle pagination
      do {
        const url: string = `https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations?readMask=${encodeURIComponent(readMask)}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}&pageSize=100`;

        const locRes = await fetch(url, {
          headers: {
            Authorization: `Bearer ${gToken}`,
            "Content-Type": "application/json",
          },
        });

        if (!locRes.ok) {
          const errText = await locRes.text();
          if (locRes.status === 403) {
            throw new Error("Permission denied querying Google Business locations. Please verify account permissions.");
          }
          throw new Error(`Failed to fetch Google locations: ${errText}`);
        }

        const data = await locRes.json();
        if (Array.isArray(data.locations)) {
          allLocations = allLocations.concat(data.locations);
        }
        pageToken = data.nextPageToken;
      } while (pageToken);

      // Normalize and deduplicate locations by stable resource name
      const seenNames = new Set<string>();
      const normalizedLocations = allLocations
        .filter((loc) => {
          if (!loc.name || seenNames.has(loc.name)) return false;
          seenNames.add(loc.name);
          return true;
        })
        .map((loc) => {
          const addr = loc.storefrontAddress || {};
          const lines = Array.isArray(addr.addressLines) ? addr.addressLines : [];
          const formattedParts = [
            lines.join(", "),
            addr.locality,
            addr.administrativeArea,
            addr.postalCode,
            addr.regionCode,
          ].filter(Boolean);

          const placeId = loc.metadata?.placeId;
          const reviewUrl = placeId 
            ? `https://search.google.com/local/writereview?placeid=${placeId}`
            : undefined;

          return {
            name: loc.name,
            title: loc.title || "Unnamed Location",
            storeCode: loc.storeCode,
            primaryCategory: loc.categories?.primaryCategory?.displayName || "General Business",
            addressLines: lines,
            locality: addr.locality || "",
            administrativeArea: addr.administrativeArea || "",
            postalCode: addr.postalCode || "",
            country: addr.regionCode || "",
            formattedAddress: formattedParts.join(", "),
            primaryPhone: loc.phoneNumbers?.primaryPhone || "",
            websiteUri: loc.websiteUri || "",
            placeId,
            openStatus: loc.openInfo?.status || "OPEN",
            googleReviewUrl: reviewUrl,
          };
        });

      return new Response(JSON.stringify({ locations: normalizedLocations }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ACTION: disconnect (Deliberately unlink Google, preserve ReviewFlow data)
    // -------------------------------------------------------------------------
    if (action === "disconnect") {
      const { businessId } = payload;

      if (businessId) {
        await supabaseAdmin.from("businesses").update({
          google_connection_status: "DISCONNECTED",
          updated_at: new Date().toISOString(),
        }).eq("id", businessId).eq("owner_id", user.id);
      }

      await supabaseAdmin.from("google_oauth_connections").update({
        connection_status: "DISCONNECTED",
        revoked_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }).eq("owner_id", user.id);

      return new Response(JSON.stringify({ success: true, message: "Google Business Profile disconnected." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unsupported action: ${action}`);
  } catch (err: any) {
    return new Response(JSON.stringify({ error: err.message || "Google Business API operation failed" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
