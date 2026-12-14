import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface RequestPayload {
  action:
    | "get-accounts"
    | "get-locations"
    | "save-connection"
    | "refresh-location"
    | "disconnect"
    | "sync-search-keywords"
    | "sync-reviews"
    | "post-review-reply";
  accountName?: string;
  locationName?: string;
  businessId?: string;
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  googleAccountId?: string;
  googleAccountEmail?: string;
  // post-review-reply
  reviewId?: string;
  externalReviewId?: string;
  replyComment?: string;
}

const STAR_RATING_MAP: Record<string, number> = {
  ONE: 1,
  TWO: 2,
  THREE: 3,
  FOUR: 4,
  FIVE: 5,
};

async function logGoogleError(
  supabaseAdmin: any,
  params: {
    businessId?: string | null;
    userId?: string | null;
    severity?: "WARNING" | "ERROR" | "CRITICAL";
    errorCode?: string;
    message: string;
    stackTrace?: string;
    contextPayload?: Record<string, unknown>;
  }
) {
  try {
    await supabaseAdmin.from("system_error_logs").insert({
      business_id: params.businessId || null,
      user_id: params.userId || null,
      source: "EDGE_GOOGLE_SYNC",
      severity: params.severity || "ERROR",
      error_code: params.errorCode || "GOOGLE_API_ERROR",
      message: params.message.slice(0, 2000),
      stack_trace: params.stackTrace ? params.stackTrace.slice(0, 4000) : null,
      context_payload: params.contextPayload || {},
      status: "OPEN",
    });
  } catch (err) {
    console.error("Failed to write google-business error log:", err);
  }
}

function buildReviewResourceParent(accountName: string, locationName: string): string {
  // Google Business Profile v4 Reviews API expects: accounts/{accountId}/locations/{locationId}
  const cleanAccount = accountName.replace(/^\/+|\/+$/g, "");
  const cleanLocation = locationName.replace(/^\/+|\/+$/g, "");
  if (cleanLocation.startsWith("accounts/")) {
    return cleanLocation;
  }
  const locationSegment = cleanLocation.startsWith("locations/")
    ? cleanLocation
    : `locations/${cleanLocation}`;
  const accountSegment = cleanAccount.startsWith("accounts/")
    ? cleanAccount
    : `accounts/${cleanAccount}`;
  return `${accountSegment}/${locationSegment}`;
}

function extractLocationOnlyResource(locationName: string): string {
  // Performance API v1 expects: locations/{locationId}
  const match = locationName.match(/(locations\/[^/]+)/);
  if (match) return match[1];
  const clean = locationName.replace(/^\/+|\/+$/g, "");
  return clean.startsWith("locations/") ? clean : `locations/${clean}`;
}

function buildAutoReplyText(
  businessName: string,
  reviewerName: string,
  starRating: number,
  targetKeywords: string[],
  customSignature?: string | null,
  managerPhone?: string | null,
  includeSeoKeywords = true
): string {
  const firstName = (reviewerName || "Guest").split(" ")[0];
  const signature = customSignature ? ` — ${customSignature}` : ` — The ${businessName} Team`;

  if (starRating <= 3) {
    // Diplomatic de-escalation for 1-3 star reviews (NO SEO keyword stuffing)
    const contactSnippet = managerPhone
      ? ` Please reach out to our manager directly at ${managerPhone} so we can make this right for you.`
      : " Please contact our management team directly so we can look into this and make things right.";
    return `Hi ${firstName}, thank you for sharing your honest feedback. We sincerely apologize that your experience at ${businessName} fell short of expectations. Your concern is important to us and has been shared with our team for immediate follow-up.${contactSnippet}${signature}`;
  }

  // Positive 4-5 star review with subtle SEO keyword weaving
  const kwSnippet =
    includeSeoKeywords && targetKeywords.length > 0
      ? ` We love being your go-to spot for ${targetKeywords.slice(0, 2).join(" and ")}.`
      : "";
  return `Thank you so much, ${firstName}, for the wonderful ${starRating}-star review of ${businessName}! We're thrilled you had a great experience.${kwSnippet} We look forward to welcoming you back soon!${signature}`;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

  if (!supabaseUrl || !supabaseServiceKey) {
    return new Response(JSON.stringify({ error: "Supabase environment configuration missing on server." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  let businessIdForLog: string | null = null;
  let userIdForLog: string | null = null;
  let actionForLog = "unknown";

  try {
    // 1. Verify User or Internal Service Caller
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    const cronSecret = Deno.env.get("CRON_SECRET") ?? "";

    const isInternal =
      (supabaseServiceKey && token === supabaseServiceKey) ||
      (cronSecret && req.headers.get("x-cron-secret") === cronSecret);

    let callerUser: any = null;
    let isStaff = isInternal;

    if (!isInternal) {
      if (!token) {
        throw new Error("Authorization header missing. Authentication required.");
      }

      const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
      if (userError || !user) {
        throw new Error("Invalid or expired session. Please sign in again.");
      }
      callerUser = user;
      userIdForLog = user.id;

      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("role, is_suspended")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profile?.is_suspended) {
        throw new Error("Account is suspended. Please contact support.");
      }
      isStaff = profile?.role === "SUPER_ADMIN" || profile?.role === "SUPPORT_AGENT";
    }

    const payload: RequestPayload = await req.json();
    const { action } = payload;
    actionForLog = action || "unknown";
    businessIdForLog = payload.businessId || null;

    // Helper: Retrieve Google OAuth Access Token for a specific ownerId
    const getGoogleAccessTokenForOwner = async (ownerId: string): Promise<string> => {
      if (payload.accessToken) {
        return payload.accessToken;
      }

      const { data: conn, error: connError } = await supabaseAdmin
        .from("google_oauth_connections")
        .select("*")
        .eq("owner_id", ownerId)
        .maybeSingle();

      if (connError || !conn || !conn.encrypted_access_token) {
        throw new Error(
          "No active Google Business Profile connection found for this account. Please connect your Google account."
        );
      }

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

            await supabaseAdmin
              .from("google_oauth_connections")
              .update({
                encrypted_access_token: tokenData.access_token,
                token_expires_at: newExpiry,
                connection_status: "ACTIVE",
                updated_at: new Date().toISOString(),
              })
              .eq("id", conn.id);

            return tokenData.access_token;
          } else {
            await supabaseAdmin
              .from("google_oauth_connections")
              .update({ connection_status: "EXPIRED", updated_at: new Date().toISOString() })
              .eq("id", conn.id);

            await logGoogleError(supabaseAdmin, {
              businessId: businessIdForLog,
              userId: ownerId,
              severity: "CRITICAL",
              errorCode: "GOOGLE_TOKEN_REFRESH_FAILED",
              message: "Google OAuth token refresh failed. Customer must reconnect Google Business Profile.",
            });
          }
        }
      }

      return conn.encrypted_access_token;
    };

    const markTokenExpired = async (ownerId: string, contextMsg: string) => {
      await supabaseAdmin
        .from("google_oauth_connections")
        .update({ connection_status: "EXPIRED", updated_at: new Date().toISOString() })
        .eq("owner_id", ownerId);

      await logGoogleError(supabaseAdmin, {
        businessId: businessIdForLog,
        userId: ownerId,
        severity: "CRITICAL",
        errorCode: "GOOGLE_TOKEN_EXPIRED",
        message: contextMsg,
        contextPayload: { action: actionForLog },
      });
    };

    const loadAuthorizedBusiness = async (businessId: string) => {
      const { data: biz, error: bizErr } = await supabaseAdmin
        .from("businesses")
        .select("*")
        .eq("id", businessId)
        .single();

      if (bizErr || !biz) {
        throw new Error("Business not found.");
      }
      if (!isStaff && callerUser && biz.owner_id !== callerUser.id) {
        throw new Error("Access denied: you do not own this business.");
      }
      return biz;
    };

    // -------------------------------------------------------------------------
    // ACTION: save-connection
    // -------------------------------------------------------------------------
    if (action === "save-connection") {
      if (!callerUser) throw new Error("Authenticated user required for save-connection.");
      const { accessToken, refreshToken, expiresIn, googleAccountId, googleAccountEmail } = payload;
      if (!accessToken) {
        throw new Error("Missing access token in save-connection payload.");
      }

      const expiryDate = expiresIn
        ? new Date(Date.now() + expiresIn * 1000).toISOString()
        : new Date(Date.now() + 3600 * 1000).toISOString();

      await supabaseAdmin.from("google_oauth_connections").upsert(
        {
          owner_id: callerUser.id,
          google_account_id: googleAccountId || null,
          google_account_email: googleAccountEmail || callerUser.email || null,
          encrypted_access_token: accessToken,
          encrypted_refresh_token: refreshToken || null,
          token_expires_at: expiryDate,
          connection_status: "ACTIVE",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "owner_id" }
      );

      return new Response(JSON.stringify({ success: true, message: "Google connection saved securely." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ACTION: get-accounts
    // -------------------------------------------------------------------------
    if (action === "get-accounts") {
      if (!callerUser) throw new Error("Authenticated user required for get-accounts.");
      const gToken = await getGoogleAccessTokenForOwner(callerUser.id);
      const googleRes = await fetch("https://mybusinessaccountmanagement.googleapis.com/v1/accounts", {
        headers: {
          Authorization: `Bearer ${gToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!googleRes.ok) {
        const errText = await googleRes.text();
        if (googleRes.status === 401) {
          await markTokenExpired(callerUser.id, "Google authorization expired during get-accounts.");
          throw new Error("Google authorization expired. Please reconnect your Google Business Profile.");
        }
        if (googleRes.status === 403) {
          throw new Error(
            "Google Business Profile access is not enabled or approved for this account. Ensure you have manager access to a Google Business Profile."
          );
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
    // ACTION: get-locations
    // -------------------------------------------------------------------------
    if (action === "get-locations") {
      if (!callerUser) throw new Error("Authenticated user required for get-locations.");
      const gToken = await getGoogleAccessTokenForOwner(callerUser.id);
      const accountName = payload.accountName;

      if (!accountName) {
        throw new Error("Missing required accountName (e.g. accounts/{accountId})");
      }

      const readMask = "name,title,storeCode,storefrontAddress,websiteUri,phoneNumbers,categories,metadata,openInfo";
      let allLocations: any[] = [];
      let pageToken: string | undefined = undefined;

      do {
        const url = `https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations?readMask=${encodeURIComponent(
          readMask
        )}${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ""}&pageSize=100`;

        const locRes = await fetch(url, {
          headers: {
            Authorization: `Bearer ${gToken}`,
            "Content-Type": "application/json",
          },
        });

        if (!locRes.ok) {
          const errText = await locRes.text();
          if (locRes.status === 401) {
            await markTokenExpired(callerUser.id, "Google authorization expired during get-locations.");
            throw new Error("Google authorization expired. Please reconnect your Google Business Profile.");
          }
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
    // ACTION: sync-search-keywords (Google Business Profile Performance API)
    // -------------------------------------------------------------------------
    if (action === "sync-search-keywords") {
      if (!payload.businessId) {
        throw new Error("businessId is required for sync-search-keywords.");
      }

      const biz = await loadAuthorizedBusiness(payload.businessId);
      if (!biz.google_location_resource_name) {
        throw new Error("Business is not linked to a Google Business Profile location yet.");
      }

      const gToken = await getGoogleAccessTokenForOwner(biz.owner_id);
      const locResource = extractLocationOnlyResource(biz.google_location_resource_name);

      const now = new Date();
      const endYear = now.getUTCFullYear();
      const endMonth = now.getUTCMonth() + 1;
      const startDate = new Date(Date.UTC(endYear, now.getUTCMonth() - 2, 1));
      const startYear = startDate.getUTCFullYear();
      const startMonth = startDate.getUTCMonth() + 1;

      const perfUrl =
        `https://businessprofileperformance.googleapis.com/v1/${locResource}/searchkeywords/impressions/monthly` +
        `?monthlyRange.start_month.year=${startYear}&monthlyRange.start_month.month=${startMonth}` +
        `&monthlyRange.end_month.year=${endYear}&monthlyRange.end_month.month=${endMonth}&pageSize=100`;

      const perfRes = await fetch(perfUrl, {
        headers: {
          Authorization: `Bearer ${gToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!perfRes.ok) {
        const errText = await perfRes.text();
        if (perfRes.status === 401) {
          await markTokenExpired(biz.owner_id, "Google OAuth token expired while syncing Maps search keywords.");
          throw new Error("Google authorization expired. Please reconnect your Google Business Profile.");
        }
        throw new Error(`Google Performance API error (${perfRes.status}): ${errText}`);
      }

      const perfJson = await perfRes.json();
      const rawKeywords = Array.isArray(perfJson.searchKeywordsCounts) ? perfJson.searchKeywordsCounts : [];
      const nowIso = new Date().toISOString();
      const syncedKeywords: Array<{ keyword: string; monthlyImpressions: number; trendDelta: number }> = [];

      // Fetch existing impressions to compute trend_delta
      const { data: existingRows } = await supabaseAdmin
        .from("search_keywords")
        .select("keyword, monthly_impressions")
        .eq("business_id", biz.id);

      const existingMap = new Map<string, number>();
      for (const row of existingRows || []) {
        existingMap.set(String(row.keyword).toLowerCase(), Number(row.monthly_impressions) || 0);
      }

      for (const item of rawKeywords) {
        const rawKw = String(item?.searchKeyword || "").trim().toLowerCase();
        if (!rawKw || rawKw.length < 2) continue;

        const insightsVal = item?.insightsValue || {};
        const impressions = Number(insightsVal.value ?? insightsVal.threshold ?? 0);
        const prevImpressions = existingMap.get(rawKw) ?? 0;
        const trendDelta = prevImpressions > 0 ? impressions - prevImpressions : 0;

        await supabaseAdmin.from("search_keywords").upsert(
          {
            business_id: biz.id,
            keyword: rawKw.slice(0, 255),
            source: "GOOGLE_MAPS_INSIGHTS",
            monthly_impressions: impressions,
            google_maps_synced: true,
            trend_delta: trendDelta,
            is_target_ranking: true,
            last_seen_at: nowIso,
          },
          { onConflict: "business_id,keyword" }
        );

        syncedKeywords.push({ keyword: rawKw, monthlyImpressions: impressions, trendDelta });
      }

      await supabaseAdmin
        .from("businesses")
        .update({ google_last_synced_at: nowIso, updated_at: nowIso })
        .eq("id", biz.id);

      return new Response(
        JSON.stringify({
          success: true,
          syncedCount: syncedKeywords.length,
          keywords: syncedKeywords,
          syncedAt: nowIso,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // -------------------------------------------------------------------------
    // ACTION: sync-reviews (Google Business Profile Reviews API + Auto-Reply)
    // -------------------------------------------------------------------------
    if (action === "sync-reviews") {
      if (!payload.businessId) {
        throw new Error("businessId is required for sync-reviews.");
      }

      const biz = await loadAuthorizedBusiness(payload.businessId);
      if (!biz.google_account_resource_name || !biz.google_location_resource_name) {
        throw new Error("Business must have both Google account and location linked to sync reviews.");
      }

      const gToken = await getGoogleAccessTokenForOwner(biz.owner_id);
      const parentResource = buildReviewResourceParent(
        biz.google_account_resource_name,
        biz.google_location_resource_name
      );

      const reviewsRes = await fetch(
        `https://mybusiness.googleapis.com/v4/${parentResource}/reviews?pageSize=50`,
        {
          headers: {
            Authorization: `Bearer ${gToken}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (!reviewsRes.ok) {
        const errText = await reviewsRes.text();
        if (reviewsRes.status === 401) {
          await markTokenExpired(biz.owner_id, "Google OAuth token expired while syncing live reviews.");
          throw new Error("Google authorization expired. Please reconnect your Google Business Profile.");
        }
        throw new Error(`Google Reviews API error (${reviewsRes.status}): ${errText}`);
      }

      const reviewsJson = await reviewsRes.json();
      const reviews = Array.isArray(reviewsJson.reviews) ? reviewsJson.reviews : [];
      const nowIso = new Date().toISOString();

      // Load settings & global config for auto-reply evaluation
      const [{ data: bizSettings }, { data: platformConfig }, { data: targetKwRows }] = await Promise.all([
        supabaseAdmin.from("business_settings").select("*").eq("business_id", biz.id).maybeSingle(),
        supabaseAdmin.from("platform_config").select("*").eq("id", "global").maybeSingle(),
        supabaseAdmin
          .from("search_keywords")
          .select("keyword")
          .eq("business_id", biz.id)
          .eq("is_target_ranking", true)
          .order("monthly_impressions", { ascending: false })
          .limit(5),
      ]);

      const globalAutoReplyOn = platformConfig ? platformConfig.global_autoreply_enabled !== false : true;
      const autoReplyEnabled = globalAutoReplyOn && Boolean(bizSettings?.enable_auto_reply);
      const autoReplyMode = bizSettings?.auto_reply_mode || "APPROVE_FIRST";
      const badReviewMode = bizSettings?.bad_review_auto_reply_mode || "APPROVE_FIRST";
      const targetKeywords = (targetKwRows || []).map((k: any) => k.keyword);

      let syncedCount = 0;
      let autoRepliedCount = 0;

      for (const rev of reviews) {
        const externalId = rev.reviewId || rev.name;
        if (!externalId) continue;

        const starRating = STAR_RATING_MAP[String(rev.starRating || "").toUpperCase()] || 5;
        const sentiment = starRating >= 4 ? "positive" : starRating === 3 ? "neutral" : "critical";
        const reviewerName = rev.reviewer?.displayName || "Google User";
        const reviewerAvatar = rev.reviewer?.profilePhotoUrl || null;
        const existingReply = rev.reviewReply?.comment || null;
        const existingReplyDate = rev.reviewReply?.updateTime || null;

        let replyComment = existingReply;
        let replyDate = existingReplyDate;
        let replyStatus = existingReply ? "REPLIED" : "PENDING_REPLY";

        // Evaluate automatic reply rules when review has no Google reply yet
        if (!existingReply && autoReplyEnabled) {
          const isPositive = starRating >= 4;
          const shouldAutoPublish = isPositive
            ? autoReplyMode === "AUTO_PUBLISH"
            : badReviewMode === "AUTO_PUBLISH";

          if (shouldAutoPublish) {
            const generatedReply = buildAutoReplyText(
              biz.name,
              reviewerName,
              starRating,
              targetKeywords,
              bizSettings?.auto_reply_custom_signature,
              bizSettings?.manager_alert_phone || biz.phone,
              bizSettings?.include_seo_keywords_in_reply !== false
            );

            const putRes = await fetch(
              `https://mybusiness.googleapis.com/v4/${parentResource}/reviews/${encodeURIComponent(externalId)}/reply`,
              {
                method: "PUT",
                headers: {
                  Authorization: `Bearer ${gToken}`,
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({ comment: generatedReply }),
              }
            );

            if (putRes.ok) {
              replyComment = generatedReply;
              replyDate = nowIso;
              replyStatus = "REPLIED";
              autoRepliedCount++;
            } else {
              const errText = await putRes.text();
              await logGoogleError(supabaseAdmin, {
                businessId: biz.id,
                userId: biz.owner_id,
                severity: "WARNING",
                errorCode: "GOOGLE_AUTO_REPLY_FAILED",
                message: `Failed auto-reply on review ${externalId}: ${errText}`,
              });
            }
          }
        }

        await supabaseAdmin.from("synced_reviews").upsert(
          {
            business_id: biz.id,
            platform: "GOOGLE",
            external_review_id: externalId,
            reviewer_name: reviewerName,
            reviewer_avatar_url: reviewerAvatar,
            star_rating: starRating,
            comment: rev.comment || "",
            review_date: rev.createTime || rev.updateTime || nowIso,
            reply_comment: replyComment,
            reply_date: replyDate,
            reply_status: replyStatus,
            sentiment,
            updated_at: nowIso,
          },
          { onConflict: "business_id,platform,external_review_id" }
        );
        syncedCount++;
      }

      await supabaseAdmin
        .from("businesses")
        .update({ google_last_synced_at: nowIso, updated_at: nowIso })
        .eq("id", biz.id);

      return new Response(
        JSON.stringify({
          success: true,
          syncedCount,
          autoRepliedCount,
          syncedAt: nowIso,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // -------------------------------------------------------------------------
    // ACTION: post-review-reply (Publish owner/AI reply directly to Google Maps)
    // -------------------------------------------------------------------------
    if (action === "post-review-reply") {
      if (!payload.businessId || !payload.replyComment || !payload.replyComment.trim()) {
        throw new Error("businessId and replyComment are required for post-review-reply.");
      }

      const biz = await loadAuthorizedBusiness(payload.businessId);
      if (!biz.google_account_resource_name || !biz.google_location_resource_name) {
        throw new Error("Business is not linked to a Google Business Profile location.");
      }

      let externalReviewId = payload.externalReviewId || "";
      if (!externalReviewId && payload.reviewId) {
        const { data: revRow } = await supabaseAdmin
          .from("synced_reviews")
          .select("external_review_id")
          .eq("id", payload.reviewId)
          .eq("business_id", biz.id)
          .maybeSingle();
        externalReviewId = revRow?.external_review_id || "";
      }

      if (!externalReviewId) {
        throw new Error("externalReviewId or valid reviewId is required.");
      }

      const gToken = await getGoogleAccessTokenForOwner(biz.owner_id);
      const parentResource = buildReviewResourceParent(
        biz.google_account_resource_name,
        biz.google_location_resource_name
      );

      const replyRes = await fetch(
        `https://mybusiness.googleapis.com/v4/${parentResource}/reviews/${encodeURIComponent(externalReviewId)}/reply`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${gToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ comment: payload.replyComment.trim() }),
        }
      );

      if (!replyRes.ok) {
        const errText = await replyRes.text();
        if (replyRes.status === 401) {
          await markTokenExpired(biz.owner_id, "Google OAuth token expired while posting review reply.");
          throw new Error("Google authorization expired. Please reconnect your Google Business Profile.");
        }
        throw new Error(`Failed to publish reply to Google Maps (${replyRes.status}): ${errText}`);
      }

      const nowIso = new Date().toISOString();
      let updateQuery = supabaseAdmin
        .from("synced_reviews")
        .update({
          reply_comment: payload.replyComment.trim(),
          reply_date: nowIso,
          reply_status: "REPLIED",
          updated_at: nowIso,
        })
        .eq("business_id", biz.id);

      if (payload.reviewId) {
        updateQuery = updateQuery.eq("id", payload.reviewId);
      } else {
        updateQuery = updateQuery.eq("external_review_id", externalReviewId);
      }
      await updateQuery;

      return new Response(
        JSON.stringify({
          success: true,
          externalReviewId,
          repliedAt: nowIso,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // -------------------------------------------------------------------------
    // ACTION: disconnect
    // -------------------------------------------------------------------------
    if (action === "disconnect") {
      if (!callerUser) throw new Error("Authenticated user required for disconnect.");
      const { businessId } = payload;

      if (businessId) {
        await supabaseAdmin
          .from("businesses")
          .update({
            google_connection_status: "DISCONNECTED",
            updated_at: new Date().toISOString(),
          })
          .eq("id", businessId)
          .eq("owner_id", callerUser.id);
      }

      await supabaseAdmin
        .from("google_oauth_connections")
        .update({
          connection_status: "DISCONNECTED",
          encrypted_access_token: null,
          encrypted_refresh_token: null,
          revoked_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("owner_id", callerUser.id);

      return new Response(JSON.stringify({ success: true, message: "Google Business Profile disconnected." }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unsupported action: ${action}`);
  } catch (err: any) {
    const errMessage = err?.message || "Google Business API operation failed";
    await logGoogleError(supabaseAdmin, {
      businessId: businessIdForLog,
      userId: userIdForLog,
      severity: errMessage.toLowerCase().includes("expired") ? "CRITICAL" : "ERROR",
      errorCode: `GOOGLE_${actionForLog.toUpperCase().replace(/-/g, "_")}_ERROR`,
      message: errMessage,
      stackTrace: err?.stack,
      contextPayload: { action: actionForLog },
    });

    return new Response(JSON.stringify({ error: errMessage }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
