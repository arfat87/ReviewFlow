import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-cron-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface SocialAutoPostPayload {
  action: "generate-preview" | "run-daily-scheduler";
  businessId?: string;
  platform?: "INSTAGRAM" | "FACEBOOK" | "BOTH";
  topicOverride?: string;
  keywords?: string[];
  saveDraft?: boolean;
  force?: boolean;
}

interface GeneratedSocialContent {
  caption: string;
  hashtags: string[];
  imagePrompt: string;
  highlightTopic: string;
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
      source: "EDGE_SOCIAL_AUTOPOST",
      severity: params.severity || "ERROR",
      error_code: params.errorCode || "SOCIAL_AUTOPOST_ERROR",
      message: params.message.slice(0, 2000),
      stack_trace: params.stackTrace ? params.stackTrace.slice(0, 4000) : null,
      context_payload: params.contextPayload || {},
      status: "OPEN",
    });
  } catch (logErr) {
    console.error("Failed to log social-autopost error:", logErr);
  }
}

function getCategoryVisualStyle(category: string): string {
  const styles: Record<string, string> = {
    RESTAURANT: "overhead editorial food photography on artisanal ceramic/brass plating, warm golden restaurant ambiance, crisp steam and fresh garnish, shallow depth of field",
    CAFE: "specialty coffee latte art and artisan pastry on warm oak table, soft morning sunlight, cozy boutique cafe interior",
    SALON: "luxury editorial hair styling and salon studio glow, warm natural lighting, polished aesthetic, modern upscale studio",
    HOTEL: "boutique luxury hospitality suite or serene courtyard ambiance at golden hour, architectural magazine photography",
    HEALTHCARE: "clean modern welcoming clinic reception and wellness aesthetic, soft calming daylight, trustworthy professional photography",
    RETAIL: "curated boutique storefront display with warm accent lighting, sharp product styling, lifestyle magazine look",
    GYM: "dynamic modern fitness studio lighting, clean equipment aesthetic, energetic motivating wellness vibe",
  };
  return styles[(category || "").toUpperCase()] || "clean modern local business storefront showcase, warm inviting lighting, editorial lifestyle photography";
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

async function generateTextWithGemini(
  apiKey: string,
  modelName: string,
  business: any,
  settings: any,
  keywords: string[],
  topReviewSnippet: string | null,
  topicOverride?: string
): Promise<GeneratedSocialContent> {
  const highlights: string[] = Array.isArray(settings?.menu_or_service_highlights)
    ? settings.menu_or_service_highlights
    : [];
  const customTags: string[] = Array.isArray(settings?.custom_hashtags)
    ? settings.custom_hashtags
    : [];
  const language = settings?.caption_language || "en";
  const voice = settings?.brand_voice || "WARM_LOCAL";
  const chosenHighlight =
    topicOverride ||
    (highlights.length > 0
      ? highlights[Math.floor(Math.random() * highlights.length)]
      : business.name);

  const visualHint = getCategoryVisualStyle(business.category);

  const prompt = `
You are an expert local social media growth marketer creating a daily Instagram & Facebook post for "${business.name}" (Category: ${business.category}).
Business Description: ${business.description || "Trusted local business"}
Location/Address: ${business.address || "Local neighborhood"}
Featured Highlight Today: ${chosenHighlight}
Brand Voice: ${voice}
Caption Language: ${language} (en = English, hi = Hindi Devanagari, hinglish = conversational Hindi-English mix)
${settings?.include_seo_keywords && keywords.length > 0 ? `Local Google Maps SEO Keywords to weave naturally: ${keywords.slice(0, 5).join(", ")}` : ""}
${settings?.include_5star_reviews && topReviewSnippet ? `Verified 5-star customer praise you may reference subtly: "${topReviewSnippet.slice(0, 220)}"` : ""}
${customTags.length > 0 ? `Preferred brand hashtags: ${customTags.join(", ")}` : ""}

Return ONLY valid JSON with:
{
  "caption": "Engaging 2-4 sentence social media caption with a natural warm CTA to visit or book today. Do not include raw hashtags inside caption.",
  "hashtags": ["6 to 10 relevant local + category hashtags without spaces, each starting with #"],
  "imagePrompt": "Photorealistic editorial visual prompt depicting ${chosenHighlight} for ${business.category}. Style: ${visualHint}. No overlaid text or watermarks.",
  "highlightTopic": "${chosenHighlight}"
}
`;

  const candidateModels = Array.from(new Set([modelName || "gemini-2.0-flash", "gemini-2.0-flash", "gemini-1.5-flash"]));
  let rawText = "";
  let lastErr: Error | null = null;

  for (const model of candidateModels) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.7,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!res.ok) {
        const errBody = await res.text();
        throw new Error(`Gemini ${model} failed (${res.status}): ${errBody}`);
      }

      const json = await res.json();
      rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      if (rawText) break;
    } catch (e: any) {
      lastErr = e;
    }
  }

  if (!rawText) {
    throw lastErr || new Error("Gemini failed to generate social post content.");
  }

  const parsed = JSON.parse(rawText.replace(/```json\n?|\n?```/g, "").trim());
  const normalizedTags = (Array.isArray(parsed.hashtags) ? parsed.hashtags : customTags)
    .map((t: string) => String(t).trim())
    .filter(Boolean)
    .map((t: string) => (t.startsWith("#") ? t : `#${t.replace(/\s+/g, "")}`));

  return {
    caption: String(parsed.caption || "").trim(),
    hashtags: normalizedTags.slice(0, 12),
    imagePrompt: String(parsed.imagePrompt || `Editorial photograph of ${chosenHighlight}, ${visualHint}`).trim(),
    highlightTopic: String(parsed.highlightTopic || chosenHighlight).trim(),
  };
}

async function resolvePostImage(
  supabaseAdmin: any,
  apiKey: string | undefined,
  business: any,
  settings: any,
  imagePrompt: string,
  userId: string | null
): Promise<{ imageUrl: string | null; mediaAssetId: string | null; imageSourceUsed: string }> {
  const imageSource = settings?.image_source || "AI_GENERATED";

  const pickFromLibrary = async () => {
    const { data: asset } = await supabaseAdmin
      .from("business_media_assets")
      .select("id, public_url, usage_count")
      .eq("business_id", business.id)
      .eq("is_active", true)
      .order("usage_count", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (asset?.public_url) {
      await supabaseAdmin
        .from("business_media_assets")
        .update({ usage_count: (asset.usage_count || 0) + 1 })
        .eq("id", asset.id);
      return {
        imageUrl: asset.public_url as string,
        mediaAssetId: asset.id as string,
        imageSourceUsed: "BUSINESS_LIBRARY",
      };
    }
    return null;
  };

  // Prefer business library when explicitly requested or alternating in MIXED mode
  if (imageSource === "BUSINESS_LIBRARY" || (imageSource === "MIXED" && new Date().getUTCDate() % 2 === 0)) {
    const libraryPick = await pickFromLibrary();
    if (libraryPick) return libraryPick;
  }

  // Generate AI visual with Google Imagen 3 and upload to Supabase Storage `business-media`
  if (apiKey) {
    try {
      const imagenRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            instances: [{ prompt: imagePrompt }],
            parameters: { sampleCount: 1, aspectRatio: "1:1" },
          }),
        }
      );

      if (imagenRes.ok) {
        const imagenJson = await imagenRes.json();
        const b64 = imagenJson?.predictions?.[0]?.bytesBase64Encoded;
        if (b64) {
          const bytes = decodeBase64ToBytes(b64);
          const storagePath = `ai-generated/${business.id}/${Date.now()}.png`;
          const { error: uploadErr } = await supabaseAdmin.storage
            .from("business-media")
            .upload(storagePath, bytes, {
              contentType: "image/png",
              upsert: false,
            });

          if (!uploadErr) {
            const { data: pub } = supabaseAdmin.storage
              .from("business-media")
              .getPublicUrl(storagePath);

            if (pub?.publicUrl) {
              return {
                imageUrl: pub.publicUrl,
                mediaAssetId: null,
                imageSourceUsed: "AI_GENERATED",
              };
            }
          }
        }
      } else {
        const errText = await imagenRes.text();
        await logSystemError(supabaseAdmin, {
          businessId: business.id,
          userId,
          severity: "WARNING",
          errorCode: "IMAGEN_FALLBACK",
          message: `Imagen generation returned HTTP ${imagenRes.status}; falling back to media library.`,
          contextPayload: { response: errText.slice(0, 500) },
        });
      }
    } catch (imgErr: any) {
      await logSystemError(supabaseAdmin, {
        businessId: business.id,
        userId,
        severity: "WARNING",
        errorCode: "IMAGEN_EXCEPTION",
        message: `Imagen generation error: ${imgErr?.message || "Unknown error"}`,
      });
    }
  }

  // Final fallback: business media library if any photo exists
  const fallbackAsset = await pickFromLibrary();
  if (fallbackAsset) return fallbackAsset;

  return {
    imageUrl: business.logo_url || null,
    mediaAssetId: null,
    imageSourceUsed: "FALLBACK_NONE",
  };
}

function isDueByFrequency(frequency: string, lastPostedAt: string | null, force?: boolean): boolean {
  if (force) return true;
  const now = new Date();
  const day = now.getUTCDay(); // 0 = Sun, 6 = Sat

  if (frequency === "WEEKDAYS" && (day === 0 || day === 6)) {
    return false;
  }

  if (!lastPostedAt) return true;
  const hoursSinceLast = (now.getTime() - new Date(lastPostedAt).getTime()) / (1000 * 60 * 60);

  if (frequency === "ALTERNATE_DAYS") {
    return hoursSinceLast >= 44;
  }
  return hoursSinceLast >= 20;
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

  try {
    const payload: SocialAutoPostPayload = await req.json();
    const { action } = payload;
    businessIdForLog = payload.businessId || null;

    // Authenticate caller (user JWT OR internal service_role / CRON_SECRET)
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    const cronSecret = Deno.env.get("CRON_SECRET") ?? "";
    const isInternal =
      (supabaseServiceKey && token === supabaseServiceKey) ||
      (cronSecret && req.headers.get("x-cron-secret") === cronSecret);

    let isStaff = isInternal;
    let userId: string | null = null;

    if (!isInternal) {
      if (!token) {
        throw new Error("Authorization header missing.");
      }
      const { data: { user }, error: userErr } = await supabaseAdmin.auth.getUser(token);
      if (userErr || !user) {
        throw new Error("Invalid or expired session.");
      }
      userId = user.id;
      userIdForLog = user.id;

      const { data: profile } = await supabaseAdmin
        .from("profiles")
        .select("role, is_suspended")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profile?.is_suspended) {
        throw new Error("Account is suspended.");
      }
      isStaff = profile?.role === "SUPER_ADMIN" || profile?.role === "SUPPORT_AGENT";
    }

    // Load global platform config
    const { data: platformConfig } = await supabaseAdmin
      .from("platform_config")
      .select("*")
      .eq("id", "global")
      .maybeSingle();

    const defaultGeminiModel = platformConfig?.default_gemini_model || "gemini-2.0-flash";
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");

    const buildPreviewForBusiness = async (
      businessId: string,
      platform: "INSTAGRAM" | "FACEBOOK" | "BOTH",
      topicOverride?: string,
      saveDraft = true
    ) => {
      const { data: business, error: bizErr } = await supabaseAdmin
        .from("businesses")
        .select("*")
        .eq("id", businessId)
        .single();

      if (bizErr || !business) {
        throw new Error("Business not found.");
      }

      if (!isStaff && business.owner_id !== userId) {
        throw new Error("Access denied: you do not own this business.");
      }

      const { data: settings } = await supabaseAdmin
        .from("social_autopost_settings")
        .select("*")
        .eq("business_id", businessId)
        .maybeSingle();

      const { data: kwRows } = await supabaseAdmin
        .from("search_keywords")
        .select("keyword")
        .eq("business_id", businessId)
        .order("monthly_impressions", { ascending: false })
        .order("occurrences", { ascending: false })
        .limit(6);

      const dbKeywords = (kwRows || []).map((k: any) => k.keyword);
      const keywords = Array.from(
        new Set([...(Array.isArray(payload.keywords) ? payload.keywords : []), ...dbKeywords])
      );

      const { data: topReview } = await supabaseAdmin
        .from("synced_reviews")
        .select("comment")
        .eq("business_id", businessId)
        .gte("star_rating", 5)
        .not("comment", "is", null)
        .order("review_date", { ascending: false })
        .limit(1)
        .maybeSingle();

      let generated: GeneratedSocialContent;
      if (geminiApiKey) {
        generated = await generateTextWithGemini(
          geminiApiKey,
          defaultGeminiModel,
          business,
          settings,
          keywords,
          topReview?.comment || null,
          topicOverride
        );
      } else {
        // Deterministic fallback if GEMINI_API_KEY is not configured yet
        const highlight =
          topicOverride ||
          (Array.isArray(settings?.menu_or_service_highlights) && settings.menu_or_service_highlights[0]) ||
          business.name;
        generated = {
          caption: `Experience ${highlight} at ${business.name} today! ${business.description || "Crafted with care for our local community."} Stop by and see why our guests keep coming back.`,
          hashtags: [
            `#${business.name.replace(/[^a-zA-Z0-9]/g, "")}`,
            `#${String(business.category || "LocalBusiness").replace(/[^a-zA-Z0-9]/g, "")}`,
            "#LocalFavorite",
            "#CustomerLove",
          ],
          imagePrompt: `Editorial photography of ${highlight} for ${business.category}, ${getCategoryVisualStyle(business.category)}`,
          highlightTopic: highlight,
        };
      }

      const imageResult = await resolvePostImage(
        supabaseAdmin,
        geminiApiKey,
        business,
        settings,
        generated.imagePrompt,
        userId
      );

      let postId: string | null = null;
      if (saveDraft) {
        const { data: insertedPost, error: postErr } = await supabaseAdmin
          .from("social_posts")
          .insert({
            business_id: businessId,
            platform,
            status: "DRAFT",
            caption: generated.caption,
            hashtags: generated.hashtags,
            image_url: imageResult.imageUrl,
            image_prompt: generated.imagePrompt,
            media_asset_id: imageResult.mediaAssetId,
            scheduled_for: new Date().toISOString(),
          })
          .select("id")
          .single();

        if (postErr) {
          throw new Error(`Failed to save generated post draft: ${postErr.message}`);
        }
        postId = insertedPost.id;
      }

      return {
        postId,
        businessId,
        platform,
        caption: generated.caption,
        hashtags: generated.hashtags,
        imageUrl: imageResult.imageUrl,
        imagePrompt: generated.imagePrompt,
        highlightTopic: generated.highlightTopic,
        mediaAssetId: imageResult.mediaAssetId,
        imageSourceUsed: imageResult.imageSourceUsed,
      };
    };

    // -------------------------------------------------------------------------
    // ACTION: generate-preview
    // -------------------------------------------------------------------------
    if (action === "generate-preview") {
      if (!payload.businessId) {
        throw new Error("businessId is required for generate-preview.");
      }

      const preview = await buildPreviewForBusiness(
        payload.businessId,
        payload.platform || "BOTH",
        payload.topicOverride,
        payload.saveDraft !== false
      );

      const nowIso = new Date().toISOString();
      const post = {
        id: preview.postId || crypto.randomUUID(),
        businessId: preview.businessId,
        platform: preview.platform,
        status: "DRAFT",
        caption: preview.caption,
        hashtags: preview.hashtags,
        imageUrl: preview.imageUrl,
        imagePrompt: preview.imagePrompt,
        scheduledFor: nowIso,
        retryCount: 0,
        createdAt: nowIso,
        updatedAt: nowIso,
      };

      return new Response(JSON.stringify({ success: true, preview, post }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ACTION: run-daily-scheduler
    // -------------------------------------------------------------------------
    if (action === "run-daily-scheduler") {
      if (!isStaff && !payload.businessId) {
        throw new Error("Only company staff or scheduled cron may run the global daily scheduler.");
      }

      if (platformConfig?.maintenance_mode && !payload.force) {
        return new Response(
          JSON.stringify({ success: true, skipped: true, reason: "Platform is in maintenance mode." }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (platformConfig && platformConfig.global_autopost_enabled === false && !payload.force) {
        return new Response(
          JSON.stringify({ success: true, skipped: true, reason: "Global social auto-post is paused by admin." }),
          { headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      let settingsQuery = supabaseAdmin.from("social_autopost_settings").select("*");
      if (payload.businessId) {
        settingsQuery = settingsQuery.eq("business_id", payload.businessId);
      } else {
        settingsQuery = settingsQuery.eq("enabled", true);
      }

      const { data: candidateSettings, error: settingsErr } = await settingsQuery;
      if (settingsErr) {
        throw new Error(`Failed to fetch autopost settings: ${settingsErr.message}`);
      }

      const summary: Array<{ businessId: string; status: string; postId?: string; error?: string }> = [];

      for (const cfg of candidateSettings || []) {
        if (!isDueByFrequency(cfg.post_frequency, cfg.last_auto_posted_at, payload.force)) {
          continue;
        }

        const { data: job } = await supabaseAdmin
          .from("automation_jobs")
          .insert({
            business_id: cfg.business_id,
            job_type: "DAILY_SOCIAL_POST",
            status: "RUNNING",
            payload: { forced: Boolean(payload.force) },
            attempts: 1,
          })
          .select("id")
          .single();

        try {
          const preview = await buildPreviewForBusiness(cfg.business_id, "BOTH", undefined, true);

          // Check active Meta connections for this business
          const { data: activeConns } = await supabaseAdmin
            .from("social_oauth_connections")
            .select("platform")
            .eq("business_id", cfg.business_id)
            .eq("connection_status", "ACTIVE");

          const hasFb = (activeConns || []).some((c: any) => c.platform === "FACEBOOK");
          const hasIg = (activeConns || []).some((c: any) => c.platform === "INSTAGRAM");

          if (!hasFb && !hasIg) {
            await supabaseAdmin
              .from("social_posts")
              .update({
                status: "SCHEDULED",
                error_message: "Awaiting active Instagram or Facebook OAuth connection.",
                updated_at: new Date().toISOString(),
              })
              .eq("id", preview.postId);

            if (job?.id) {
              await supabaseAdmin
                .from("automation_jobs")
                .update({
                  status: "COMPLETED",
                  result: { postId: preview.postId, published: false, reason: "No active social OAuth connection" },
                  completed_at: new Date().toISOString(),
                  updated_at: new Date().toISOString(),
                })
                .eq("id", job.id);
            }

            summary.push({ businessId: cfg.business_id, status: "SCHEDULED_NO_OAUTH", postId: preview.postId || undefined });
            continue;
          }

          const targetPlatform = hasFb && hasIg ? "BOTH" : hasIg ? "INSTAGRAM" : "FACEBOOK";

          // Call meta-social Edge Function internally using service role key
          const publishRes = await fetch(`${supabaseUrl}/functions/v1/meta-social`, {
            method: "POST",
            headers: {
              Authorization: `Bearer ${supabaseServiceKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              action: "publish-post",
              businessId: cfg.business_id,
              postId: preview.postId,
              platform: targetPlatform,
              caption: preview.caption,
              hashtags: preview.hashtags,
              imageUrl: preview.imageUrl,
            }),
          });

          const publishJson = await publishRes.json();
          if (!publishRes.ok || !publishJson.success) {
            throw new Error(publishJson?.error || `meta-social publish failed (HTTP ${publishRes.status})`);
          }

          const nowIso = new Date().toISOString();
          await supabaseAdmin
            .from("social_autopost_settings")
            .update({ last_auto_posted_at: nowIso, updated_at: nowIso })
            .eq("business_id", cfg.business_id);

          if (job?.id) {
            await supabaseAdmin
              .from("automation_jobs")
              .update({
                status: "COMPLETED",
                result: { postId: preview.postId, published: true, platforms: publishJson.results },
                completed_at: nowIso,
                updated_at: nowIso,
              })
              .eq("id", job.id);
          }

          summary.push({ businessId: cfg.business_id, status: "PUBLISHED", postId: preview.postId || undefined });
        } catch (bizErr: any) {
          const errMsg = bizErr?.message || "Daily social autopost failed";
          const nowIso = new Date().toISOString();

          if (job?.id) {
            await supabaseAdmin
              .from("automation_jobs")
              .update({
                status: "FAILED",
                error_message: errMsg,
                completed_at: nowIso,
                updated_at: nowIso,
              })
              .eq("id", job.id);
          }

          await logSystemError(supabaseAdmin, {
            businessId: cfg.business_id,
            userId,
            severity: "ERROR",
            errorCode: "DAILY_SOCIAL_POST_FAILED",
            message: errMsg,
            stackTrace: bizErr?.stack,
            contextPayload: { jobId: job?.id || null },
          });

          summary.push({ businessId: cfg.business_id, status: "FAILED", error: errMsg });
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          processed: summary.length,
          results: summary,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    throw new Error(`Unsupported social-autopost action: ${action}`);
  } catch (err: any) {
    const errMessage = err?.message || "Social autopost operation failed";
    await logSystemError(supabaseAdmin, {
      businessId: businessIdForLog,
      userId: userIdForLog,
      severity: "ERROR",
      errorCode: "SOCIAL_AUTOPOST_UNHANDLED",
      message: errMessage,
      stackTrace: err?.stack,
    });

    return new Response(JSON.stringify({ error: errMessage }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
