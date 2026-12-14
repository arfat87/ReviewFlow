import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const META_GRAPH_BASE = "https://graph.facebook.com/v20.0";

interface MetaSocialPayload {
  action: "exchange-token" | "publish-post" | "disconnect";
  businessId: string;
  // exchange-token
  code?: string;
  redirectUri?: string;
  shortLivedToken?: string;
  // publish-post
  postId?: string;
  platform?: "INSTAGRAM" | "FACEBOOK" | "BOTH";
  caption?: string;
  hashtags?: string[];
  imageUrl?: string;
}

async function logSystemError(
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
      source: "EDGE_META_OAUTH",
      severity: params.severity || "ERROR",
      error_code: params.errorCode || "META_API_ERROR",
      message: params.message.slice(0, 2000),
      stack_trace: params.stackTrace ? params.stackTrace.slice(0, 4000) : null,
      context_payload: params.contextPayload || {},
      status: "OPEN",
    });
  } catch (logErr) {
    console.error("Failed to write meta-social error log:", logErr);
  }
}

async function authorizeCaller(
  req: Request,
  supabaseAdmin: any,
  businessId: string
): Promise<{ userId: string | null; isInternal: boolean }> {
  const authHeader = req.headers.get("Authorization") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const cronSecret = Deno.env.get("CRON_SECRET") ?? "";
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (
    (serviceKey && token === serviceKey) ||
    (cronSecret && req.headers.get("x-cron-secret") === cronSecret)
  ) {
    return { userId: null, isInternal: true };
  }

  if (!token) {
    throw new Error("Authorization header missing. Authentication required.");
  }

  const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(token);
  if (userError || !user) {
    throw new Error("Invalid or expired session. Please sign in again.");
  }

  // Verify caller owns the business or is company staff
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("role, is_suspended")
    .eq("user_id", user.id)
    .maybeSingle();

  if (profile?.is_suspended) {
    throw new Error("Account is suspended. Please contact support.");
  }

  const isStaff = profile?.role === "SUPER_ADMIN" || profile?.role === "SUPPORT_AGENT";
  if (!isStaff) {
    const { data: biz } = await supabaseAdmin
      .from("businesses")
      .select("id")
      .eq("id", businessId)
      .eq("owner_id", user.id)
      .maybeSingle();

    if (!biz) {
      throw new Error("Access denied: you do not own this business.");
    }
  }

  return { userId: user.id, isInternal: false };
}

function buildFullCaption(caption: string, hashtags?: string[]): string {
  const base = (caption || "").trim();
  if (!Array.isArray(hashtags) || hashtags.length === 0) return base;
  const formattedTags = hashtags
    .map((h) => h.trim())
    .filter(Boolean)
    .map((h) => (h.startsWith("#") ? h : `#${h.replace(/\s+/g, "")}`));
  if (formattedTags.length === 0) return base;
  return `${base}\n\n${formattedTags.join(" ")}`.trim();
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
  let userIdForLog: string | null = null;
  let actionForLog = "unknown";

  try {
    const payload: MetaSocialPayload = await req.json();
    const { action, businessId } = payload;
    actionForLog = action || "unknown";
    businessIdForLog = businessId || null;

    if (!action || !businessId) {
      throw new Error("Missing required fields: action and businessId.");
    }

    const caller = await authorizeCaller(req, supabaseAdmin, businessId);
    userIdForLog = caller.userId;

    // -------------------------------------------------------------------------
    // ACTION: exchange-token
    // -------------------------------------------------------------------------
    if (action === "exchange-token") {
      const metaAppId = Deno.env.get("META_APP_ID");
      const metaAppSecret = Deno.env.get("META_APP_SECRET");
      if (!metaAppId || !metaAppSecret) {
        throw new Error("META_APP_ID and META_APP_SECRET must be configured in Supabase Edge Function secrets.");
      }

      let shortToken = payload.shortLivedToken || "";

      if (!shortToken && payload.code) {
        const redirectUri = payload.redirectUri || Deno.env.get("META_REDIRECT_URI") || "";
        if (!redirectUri) {
          throw new Error("redirectUri is required when exchanging an OAuth code.");
        }
        const tokenParams = new URLSearchParams({
          client_id: metaAppId,
          client_secret: metaAppSecret,
          redirect_uri: redirectUri,
          code: payload.code,
        });

        const codeRes = await fetch(`${META_GRAPH_BASE}/oauth/access_token?${tokenParams.toString()}`);
        const codeJson = await codeRes.json();
        if (!codeRes.ok || !codeJson.access_token) {
          throw new Error(codeJson?.error?.message || "Failed to exchange Meta OAuth authorization code.");
        }
        shortToken = codeJson.access_token;
      }

      if (!shortToken) {
        throw new Error("Either code or shortLivedToken is required for exchange-token.");
      }

      // Exchange for 60-day long-lived user token
      const longParams = new URLSearchParams({
        grant_type: "fb_exchange_token",
        client_id: metaAppId,
        client_secret: metaAppSecret,
        fb_exchange_token: shortToken,
      });

      const longRes = await fetch(`${META_GRAPH_BASE}/oauth/access_token?${longParams.toString()}`);
      const longJson = await longRes.json();
      if (!longRes.ok || !longJson.access_token) {
        throw new Error(longJson?.error?.message || "Failed to obtain long-lived Meta access token.");
      }

      const longUserToken: string = longJson.access_token;
      const expiresInSeconds: number = Number(longJson.expires_in) || 60 * 24 * 3600;
      const tokenExpiresAt = new Date(Date.now() + expiresInSeconds * 1000).toISOString();

      // Discover Facebook Pages + linked Instagram Business Accounts
      const pagesUrl = `${META_GRAPH_BASE}/me/accounts?fields=id,name,access_token,instagram_business_account{id,username}&access_token=${encodeURIComponent(longUserToken)}`;
      const pagesRes = await fetch(pagesUrl);
      const pagesJson = await pagesRes.json();

      if (!pagesRes.ok) {
        throw new Error(pagesJson?.error?.message || "Failed to fetch Facebook Pages from Meta Graph API.");
      }

      const pages = Array.isArray(pagesJson.data) ? pagesJson.data : [];
      if (pages.length === 0) {
        throw new Error("No Facebook Pages found on this Meta account. Create or link a Facebook Page first.");
      }

      const primaryPage = pages[0];
      const pageAccessToken: string = primaryPage.access_token || longUserToken;
      const igAccount = primaryPage.instagram_business_account || null;
      const nowIso = new Date().toISOString();

      // Store Facebook connection securely server-side
      const { error: fbUpsertError } = await supabaseAdmin
        .from("social_oauth_connections")
        .upsert(
          {
            business_id: businessId,
            platform: "FACEBOOK",
            page_id: primaryPage.id,
            page_name: primaryPage.name || "Facebook Page",
            ig_business_account_id: igAccount?.id || null,
            ig_username: igAccount?.username || null,
            encrypted_access_token: pageAccessToken,
            token_expires_at: tokenExpiresAt,
            connection_status: "ACTIVE",
            last_synced_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: "business_id,platform" }
        );

      if (fbUpsertError) {
        throw new Error(`Failed to persist Facebook OAuth connection: ${fbUpsertError.message}`);
      }

      if (igAccount?.id) {
        const { error: igUpsertError } = await supabaseAdmin
          .from("social_oauth_connections")
          .upsert(
            {
              business_id: businessId,
              platform: "INSTAGRAM",
              page_id: primaryPage.id,
              page_name: primaryPage.name || "Facebook Page",
              ig_business_account_id: igAccount.id,
              ig_username: igAccount.username || null,
              encrypted_access_token: pageAccessToken,
              token_expires_at: tokenExpiresAt,
              connection_status: "ACTIVE",
              last_synced_at: nowIso,
              updated_at: nowIso,
            },
            { onConflict: "business_id,platform" }
          );

        if (igUpsertError) {
          throw new Error(`Failed to persist Instagram OAuth connection: ${igUpsertError.message}`);
        }
      }

      // Return strictly sanitized metadata (never tokens)
      return new Response(
        JSON.stringify({
          success: true,
          connectedPlatforms: igAccount?.id ? ["FACEBOOK", "INSTAGRAM"] : ["FACEBOOK"],
          pageId: primaryPage.id,
          pageName: primaryPage.name || "Facebook Page",
          igBusinessAccountId: igAccount?.id || null,
          igUsername: igAccount?.username || null,
          tokenExpiresAt,
          connectionStatus: "ACTIVE",
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // -------------------------------------------------------------------------
    // ACTION: publish-post (Facebook Page + Instagram Container API)
    // -------------------------------------------------------------------------
    if (action === "publish-post") {
      const targetPlatform = payload.platform || "BOTH";
      const fullCaption = buildFullCaption(payload.caption || "", payload.hashtags);
      const imageUrl = payload.imageUrl || "";

      if (!fullCaption) {
        throw new Error("Caption is required to publish a social post.");
      }

      if (payload.postId) {
        await supabaseAdmin
          .from("social_posts")
          .update({ status: "PUBLISHING", updated_at: new Date().toISOString() })
          .eq("id", payload.postId)
          .eq("business_id", businessId);
      }

      const { data: connections, error: connErr } = await supabaseAdmin
        .from("social_oauth_connections")
        .select("*")
        .eq("business_id", businessId)
        .eq("connection_status", "ACTIVE");

      if (connErr) {
        throw new Error(`Failed to query social connections: ${connErr.message}`);
      }

      const fbConn = (connections || []).find((c: any) => c.platform === "FACEBOOK");
      const igConn = (connections || []).find((c: any) => c.platform === "INSTAGRAM");

      const results: Record<string, { externalPostId: string; permalink: string }> = {};
      const errors: string[] = [];

      const handleMetaFailure = async (connId: string, platformLabel: string, metaErr: any) => {
        const errMsg = metaErr?.message || `${platformLabel} publish failed`;
        const isTokenExpired = metaErr?.code === 190 || metaErr?.error_subcode === 463 || metaErr?.error_subcode === 467;
        if (isTokenExpired) {
          await supabaseAdmin
            .from("social_oauth_connections")
            .update({ connection_status: "EXPIRED", updated_at: new Date().toISOString() })
            .eq("id", connId);
        }
        await logSystemError(supabaseAdmin, {
          businessId,
          userId: userIdForLog,
          severity: isTokenExpired ? "CRITICAL" : "ERROR",
          errorCode: isTokenExpired ? "META_TOKEN_EXPIRED" : `META_${platformLabel}_PUBLISH_FAILED`,
          message: `${platformLabel} publish error: ${errMsg}`,
          contextPayload: {
            platform: platformLabel,
            postId: payload.postId || null,
            metaCode: metaErr?.code || null,
            metaSubcode: metaErr?.error_subcode || null,
          },
        });
        errors.push(`${platformLabel}: ${errMsg}`);
      };

      // Publish to Facebook Page
      if (targetPlatform === "FACEBOOK" || targetPlatform === "BOTH") {
        if (!fbConn || !fbConn.page_id || !fbConn.encrypted_access_token) {
          errors.push("FACEBOOK: No active Facebook Page connection found.");
        } else {
          const fbEndpoint = imageUrl
            ? `${META_GRAPH_BASE}/${encodeURIComponent(fbConn.page_id)}/photos`
            : `${META_GRAPH_BASE}/${encodeURIComponent(fbConn.page_id)}/feed`;

          const fbBody = imageUrl
            ? { url: imageUrl, message: fullCaption, access_token: fbConn.encrypted_access_token }
            : { message: fullCaption, access_token: fbConn.encrypted_access_token };

          const fbRes = await fetch(fbEndpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(fbBody),
          });
          const fbJson = await fbRes.json();

          if (!fbRes.ok || fbJson.error) {
            await handleMetaFailure(fbConn.id, "FACEBOOK", fbJson.error || { message: `HTTP ${fbRes.status}` });
          } else {
            const externalId = fbJson.post_id || fbJson.id;
            results.facebook = {
              externalPostId: externalId,
              permalink: `https://www.facebook.com/${externalId}`,
            };
          }
        }
      }

      // Publish to Instagram Business via 2-step Container API
      if (targetPlatform === "INSTAGRAM" || targetPlatform === "BOTH") {
        if (!igConn || !igConn.ig_business_account_id || !igConn.encrypted_access_token) {
          errors.push("INSTAGRAM: No active Instagram Business connection found.");
        } else if (!imageUrl) {
          errors.push("INSTAGRAM: A publicly accessible imageUrl is required by the Instagram Graph API.");
        } else {
          // Step 1: Create media container
          const containerRes = await fetch(
            `${META_GRAPH_BASE}/${encodeURIComponent(igConn.ig_business_account_id)}/media`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                image_url: imageUrl,
                caption: fullCaption,
                access_token: igConn.encrypted_access_token,
              }),
            }
          );
          const containerJson = await containerRes.json();

          if (!containerRes.ok || !containerJson.id || containerJson.error) {
            await handleMetaFailure(
              igConn.id,
              "INSTAGRAM",
              containerJson.error || { message: `Container creation failed (HTTP ${containerRes.status})` }
            );
          } else {
            // Step 2: Publish container
            const publishRes = await fetch(
              `${META_GRAPH_BASE}/${encodeURIComponent(igConn.ig_business_account_id)}/media_publish`,
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  creation_id: containerJson.id,
                  access_token: igConn.encrypted_access_token,
                }),
              }
            );
            const publishJson = await publishRes.json();

            if (!publishRes.ok || !publishJson.id || publishJson.error) {
              await handleMetaFailure(
                igConn.id,
                "INSTAGRAM",
                publishJson.error || { message: `Media publish failed (HTTP ${publishRes.status})` }
              );
            } else {
              let permalink = `https://www.instagram.com/`;
              try {
                const permRes = await fetch(
                  `${META_GRAPH_BASE}/${encodeURIComponent(publishJson.id)}?fields=permalink&access_token=${encodeURIComponent(igConn.encrypted_access_token)}`
                );
                if (permRes.ok) {
                  const permJson = await permRes.json();
                  if (permJson?.permalink) permalink = permJson.permalink;
                }
              } catch {
                // Non-fatal permalink fetch error
              }
              results.instagram = {
                externalPostId: publishJson.id,
                permalink,
              };
            }
          }
        }
      }

      const publishedAny = Boolean(results.facebook || results.instagram);
      const primaryResult = results.instagram || results.facebook;
      const nowIso = new Date().toISOString();

      if (payload.postId) {
        if (publishedAny) {
          await supabaseAdmin
            .from("social_posts")
            .update({
              status: "PUBLISHED",
              published_at: nowIso,
              external_post_id: primaryResult?.externalPostId || null,
              external_permalink: primaryResult?.permalink || null,
              error_message: errors.length > 0 ? errors.join(" | ") : null,
              updated_at: nowIso,
            })
            .eq("id", payload.postId)
            .eq("business_id", businessId);
        } else {
          const { data: existingPost } = await supabaseAdmin
            .from("social_posts")
            .select("retry_count")
            .eq("id", payload.postId)
            .maybeSingle();

          await supabaseAdmin
            .from("social_posts")
            .update({
              status: "FAILED",
              error_message: errors.join(" | ") || "Publishing failed.",
              retry_count: (existingPost?.retry_count || 0) + 1,
              updated_at: nowIso,
            })
            .eq("id", payload.postId)
            .eq("business_id", businessId);
        }
      }

      if (!publishedAny) {
        return new Response(
          JSON.stringify({
            success: false,
            error: errors.join(" | ") || "No social platform could be published.",
            errors,
          }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({
          success: true,
          results,
          warnings: errors,
          publishedAt: nowIso,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // -------------------------------------------------------------------------
    // ACTION: disconnect
    // -------------------------------------------------------------------------
    if (action === "disconnect") {
      const targetPlatform = payload.platform || "BOTH";
      const nowIso = new Date().toISOString();

      let query = supabaseAdmin
        .from("social_oauth_connections")
        .update({
          connection_status: "DISCONNECTED",
          encrypted_access_token: null,
          updated_at: nowIso,
        })
        .eq("business_id", businessId);

      if (targetPlatform !== "BOTH") {
        query = query.eq("platform", targetPlatform);
      }

      const { error: disconnectErr } = await query;
      if (disconnectErr) {
        throw new Error(`Failed to disconnect social account: ${disconnectErr.message}`);
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: `Disconnected ${targetPlatform} successfully.`,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    throw new Error(`Unsupported meta-social action: ${action}`);
  } catch (err: any) {
    const errMessage = err?.message || "Meta social operation failed";
    await logSystemError(supabaseAdmin, {
      businessId: businessIdForLog,
      userId: userIdForLog,
      severity: "ERROR",
      errorCode: `META_${actionForLog.toUpperCase().replace(/-/g, "_")}_ERROR`,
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
