import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface AdminOpsPayload {
  action:
    | "retry-job"
    | "resolve-error"
    | "override-subscription"
    | "toggle-suspension"
    | "force-sync"
    | "update-platform-config";
  // retry-job
  jobId?: string;
  postId?: string;
  // resolve-error
  errorLogId?: string;
  errorId?: string;
  status?: "OPEN" | "INVESTIGATING" | "RESOLVED" | "IGNORED";
  resolutionNote?: string;
  // override-subscription & toggle-suspension
  ownerId?: string;
  planTier?: "FREE" | "STARTER" | "PRO" | "ENTERPRISE";
  monthlyReviewLimit?: number;
  monthlyReviewsUsed?: number;
  resetUsage?: boolean;
  subscriptionStatus?: "ACTIVE" | "PAST_DUE" | "CANCELLED";
  isSuspended?: boolean;
  // force-sync
  businessId?: string;
  syncType?: "GOOGLE_REVIEWS" | "GOOGLE_KEYWORDS" | "SOCIAL_POST";
  jobType?: "DAILY_SOCIAL_POST" | "SYNC_GOOGLE_REVIEWS" | "SYNC_GOOGLE_KEYWORDS" | "AUTO_REPLY_REVIEWS";
  // update-platform-config
  maintenanceMode?: boolean;
  globalAutopostEnabled?: boolean;
  globalAutoreplyEnabled?: boolean;
  defaultGeminiModel?: string;
  maxDailyAiImagesPerBiz?: number;
}

const TIER_LIMITS: Record<string, number> = {
  FREE: 30,
  STARTER: 200,
  PRO: 1000,
  ENTERPRISE: 999999,
};

async function logAdminError(
  supabaseAdmin: any,
  params: {
    businessId?: string | null;
    userId?: string | null;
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
      source: "EDGE_ADMIN_OPS",
      severity: "ERROR",
      error_code: params.errorCode || "ADMIN_OPS_ERROR",
      message: params.message.slice(0, 2000),
      stack_trace: params.stackTrace ? params.stackTrace.slice(0, 4000) : null,
      context_payload: params.contextPayload || {},
      status: "OPEN",
    });
  } catch (err) {
    console.error("Failed to write admin-ops error log:", err);
  }
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!supabaseUrl || !supabaseServiceKey) {
    return new Response(JSON.stringify({ error: "Supabase server configuration missing." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);
  let callerUserId: string | null = null;
  let targetBusinessId: string | null = null;

  try {
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (!token) {
      return new Response(JSON.stringify({ error: "Authorization header missing." }), {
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
    callerUserId = user.id;

    // Verify SUPER_ADMIN or SUPPORT_AGENT role in public.profiles
    const { data: profile, error: profileErr } = await supabaseAdmin
      .from("profiles")
      .select("role, is_suspended")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileErr || !profile || profile.is_suspended) {
      return new Response(JSON.stringify({ error: "Access denied: unauthorized account." }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const role = profile.role as string;
    if (role !== "SUPER_ADMIN" && role !== "SUPPORT_AGENT") {
      return new Response(
        JSON.stringify({ error: "Forbidden: SUPER_ADMIN or SUPPORT_AGENT role required." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const payload: AdminOpsPayload = await req.json();
    const { action } = payload;
    targetBusinessId = payload.businessId || null;

    if (!action) {
      throw new Error("Missing required field: action.");
    }

    const nowIso = new Date().toISOString();

    // -------------------------------------------------------------------------
    // ACTION: resolve-error (SUPER_ADMIN & SUPPORT_AGENT)
    // -------------------------------------------------------------------------
    if (action === "resolve-error") {
      const targetErrorId = payload.errorLogId || payload.errorId;
      if (!targetErrorId) {
        throw new Error("errorLogId (or errorId) is required for resolve-error.");
      }

      const nextStatus = payload.status || "RESOLVED";
      const { data: updated, error: updateErr } = await supabaseAdmin
        .from("system_error_logs")
        .update({
          status: nextStatus,
          resolved_by: user.id,
          resolution_note: payload.resolutionNote || null,
          resolved_at: nextStatus === "RESOLVED" || nextStatus === "IGNORED" ? nowIso : null,
        })
        .eq("id", targetErrorId)
        .select("*")
        .single();

      if (updateErr) {
        throw new Error(`Failed to update error log: ${updateErr.message}`);
      }

      return new Response(JSON.stringify({ success: true, errorLog: updated }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ACTION: retry-job (SUPER_ADMIN & SUPPORT_AGENT)
    // -------------------------------------------------------------------------
    if (action === "retry-job") {
      if (!payload.jobId && !payload.postId) {
        throw new Error("Either jobId or postId is required for retry-job.");
      }

      // Retry a failed social post directly
      if (payload.postId) {
        const { data: post, error: postErr } = await supabaseAdmin
          .from("social_posts")
          .select("*")
          .eq("id", payload.postId)
          .single();

        if (postErr || !post) {
          throw new Error("Social post not found.");
        }
        targetBusinessId = post.business_id;

        const retryRes = await fetch(`${supabaseUrl}/functions/v1/meta-social`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${supabaseServiceKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            action: "publish-post",
            businessId: post.business_id,
            postId: post.id,
            platform: post.platform,
            caption: post.caption,
            hashtags: post.hashtags,
            imageUrl: post.image_url,
          }),
        });

        const retryJson = await retryRes.json();
        return new Response(
          JSON.stringify({
            success: retryRes.ok && Boolean(retryJson.success),
            retriedPostId: post.id,
            result: retryJson,
          }),
          {
            status: retryRes.ok ? 200 : 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Retry an automation_jobs entry
      const { data: job, error: jobErr } = await supabaseAdmin
        .from("automation_jobs")
        .select("*")
        .eq("id", payload.jobId)
        .single();

      if (jobErr || !job) {
        throw new Error("Automation job not found.");
      }
      targetBusinessId = job.business_id;

      await supabaseAdmin
        .from("automation_jobs")
        .update({
          status: "RUNNING",
          attempts: (job.attempts || 0) + 1,
          error_message: null,
          updated_at: nowIso,
        })
        .eq("id", job.id);

      let endpoint = "";
      let body: Record<string, unknown> = {};

      if (job.job_type === "DAILY_SOCIAL_POST") {
        endpoint = `${supabaseUrl}/functions/v1/social-autopost`;
        body = { action: "run-daily-scheduler", businessId: job.business_id, force: true };
      } else if (job.job_type === "SYNC_GOOGLE_REVIEWS" || job.job_type === "AUTO_REPLY_REVIEWS") {
        endpoint = `${supabaseUrl}/functions/v1/google-business`;
        body = { action: "sync-reviews", businessId: job.business_id };
      } else if (job.job_type === "SYNC_GOOGLE_KEYWORDS") {
        endpoint = `${supabaseUrl}/functions/v1/google-business`;
        body = { action: "sync-search-keywords", businessId: job.business_id };
      } else {
        throw new Error(`Unsupported automation job type: ${job.job_type}`);
      }

      const fnRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabaseServiceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const fnJson = await fnRes.json();

      const succeeded = fnRes.ok && !fnJson.error;
      await supabaseAdmin
        .from("automation_jobs")
        .update({
          status: succeeded ? "COMPLETED" : "FAILED",
          result: fnJson,
          error_message: succeeded ? null : fnJson.error || `HTTP ${fnRes.status}`,
          completed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq("id", job.id);

      return new Response(
        JSON.stringify({
          success: succeeded,
          jobId: job.id,
          result: fnJson,
        }),
        {
          status: succeeded ? 200 : 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -------------------------------------------------------------------------
    // ACTION: force-sync (SUPER_ADMIN & SUPPORT_AGENT)
    // -------------------------------------------------------------------------
    if (action === "force-sync") {
      const resolvedSync =
        payload.syncType ||
        (payload.jobType === "DAILY_SOCIAL_POST"
          ? "SOCIAL_POST"
          : payload.jobType === "SYNC_GOOGLE_KEYWORDS"
          ? "GOOGLE_KEYWORDS"
          : payload.jobType === "SYNC_GOOGLE_REVIEWS" || payload.jobType === "AUTO_REPLY_REVIEWS"
          ? "GOOGLE_REVIEWS"
          : undefined);

      if (!payload.businessId || !resolvedSync) {
        throw new Error("businessId and syncType (or jobType) are required for force-sync.");
      }

      const syncType = resolvedSync;
      let endpoint = "";
      let body: Record<string, unknown> = {};
      let jobType = "SYNC_GOOGLE_REVIEWS";

      if (syncType === "GOOGLE_REVIEWS") {
        endpoint = `${supabaseUrl}/functions/v1/google-business`;
        body = { action: "sync-reviews", businessId: payload.businessId };
        jobType = "SYNC_GOOGLE_REVIEWS";
      } else if (syncType === "GOOGLE_KEYWORDS") {
        endpoint = `${supabaseUrl}/functions/v1/google-business`;
        body = { action: "sync-search-keywords", businessId: payload.businessId };
        jobType = "SYNC_GOOGLE_KEYWORDS";
      } else if (syncType === "SOCIAL_POST") {
        endpoint = `${supabaseUrl}/functions/v1/social-autopost`;
        body = { action: "run-daily-scheduler", businessId: payload.businessId, force: true };
        jobType = "DAILY_SOCIAL_POST";
      } else {
        throw new Error(`Unsupported syncType: ${syncType}`);
      }

      const { data: job } = await supabaseAdmin
        .from("automation_jobs")
        .insert({
          business_id: payload.businessId,
          job_type: jobType,
          status: "RUNNING",
          payload: { triggeredBy: user.id, syncType },
          attempts: 1,
        })
        .select("id")
        .single();

      const fnRes = await fetch(endpoint, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${supabaseServiceKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });
      const fnJson = await fnRes.json();
      const succeeded = fnRes.ok && !fnJson.error;

      if (job?.id) {
        await supabaseAdmin
          .from("automation_jobs")
          .update({
            status: succeeded ? "COMPLETED" : "FAILED",
            result: fnJson,
            error_message: succeeded ? null : fnJson.error || `HTTP ${fnRes.status}`,
            completed_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("id", job.id);
      }

      return new Response(
        JSON.stringify({
          success: succeeded,
          jobId: job?.id || null,
          syncType,
          result: fnJson,
        }),
        {
          status: succeeded ? 200 : 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // -------------------------------------------------------------------------
    // ACTION: override-subscription (SUPER_ADMIN ONLY)
    // -------------------------------------------------------------------------
    if (action === "override-subscription") {
      if (role !== "SUPER_ADMIN") {
        return new Response(
          JSON.stringify({ error: "Forbidden: SUPER_ADMIN role required to override subscriptions." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!payload.ownerId) {
        throw new Error("ownerId is required for override-subscription.");
      }

      const updateFields: Record<string, unknown> = {
        owner_id: payload.ownerId,
        updated_at: nowIso,
      };

      if (payload.planTier) {
        const normalizedTier = payload.planTier.toUpperCase();
        const limit =
          typeof payload.monthlyReviewLimit === "number"
            ? payload.monthlyReviewLimit
            : TIER_LIMITS[normalizedTier] ?? 30;
        updateFields.plan_tier = normalizedTier;
        updateFields.monthly_review_limit = limit;
      } else if (typeof payload.monthlyReviewLimit === "number") {
        updateFields.monthly_review_limit = payload.monthlyReviewLimit;
      }

      if (payload.subscriptionStatus) {
        updateFields.status = payload.subscriptionStatus;
      }
      if (payload.resetUsage || payload.monthlyReviewsUsed === 0) {
        updateFields.monthly_reviews_used = 0;
      } else if (typeof payload.monthlyReviewsUsed === "number") {
        updateFields.monthly_reviews_used = Math.max(0, Math.floor(payload.monthlyReviewsUsed));
      }

      const { data: sub, error: subErr } = await supabaseAdmin
        .from("subscriptions")
        .upsert(updateFields, { onConflict: "owner_id" })
        .select("*")
        .single();

      if (subErr) {
        throw new Error(`Failed to override subscription: ${subErr.message}`);
      }

      await supabaseAdmin.from("audit_logs").insert({
        business_id: payload.businessId || null,
        actor_id: user.id,
        action: "ADMIN_OVERRIDE_SUBSCRIPTION",
        details: updateFields,
      });

      return new Response(JSON.stringify({ success: true, subscription: sub }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ACTION: toggle-suspension (SUPER_ADMIN ONLY)
    // -------------------------------------------------------------------------
    if (action === "toggle-suspension") {
      if (role !== "SUPER_ADMIN") {
        return new Response(
          JSON.stringify({ error: "Forbidden: SUPER_ADMIN role required to suspend/reactivate accounts." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      if (!payload.ownerId || typeof payload.isSuspended !== "boolean") {
        throw new Error("ownerId and boolean isSuspended are required for toggle-suspension.");
      }

      const { data: updatedProfile, error: suspErr } = await supabaseAdmin
        .from("profiles")
        .update({ is_suspended: payload.isSuspended, updated_at: nowIso })
        .eq("user_id", payload.ownerId)
        .select("user_id, role, is_suspended")
        .maybeSingle();

      if (suspErr) {
        throw new Error(`Failed to update account suspension status: ${suspErr.message}`);
      }

      await supabaseAdmin.from("audit_logs").insert({
        business_id: payload.businessId || null,
        actor_id: user.id,
        action: payload.isSuspended ? "ADMIN_SUSPEND_ACCOUNT" : "ADMIN_REACTIVATE_ACCOUNT",
        details: { ownerId: payload.ownerId, isSuspended: payload.isSuspended },
      });

      return new Response(JSON.stringify({ success: true, profile: updatedProfile }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // -------------------------------------------------------------------------
    // ACTION: update-platform-config (SUPER_ADMIN ONLY)
    // -------------------------------------------------------------------------
    if (action === "update-platform-config") {
      if (role !== "SUPER_ADMIN") {
        return new Response(
          JSON.stringify({ error: "Forbidden: SUPER_ADMIN role required to update platform config." }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const patch: Record<string, unknown> = {
        id: "global",
        updated_by: user.id,
        updated_at: nowIso,
      };
      if (typeof payload.maintenanceMode === "boolean") {
        patch.maintenance_mode = payload.maintenanceMode;
      }
      if (typeof payload.globalAutopostEnabled === "boolean") {
        patch.global_autopost_enabled = payload.globalAutopostEnabled;
      }
      if (typeof payload.globalAutoreplyEnabled === "boolean") {
        patch.global_autoreply_enabled = payload.globalAutoreplyEnabled;
      }
      if (typeof payload.defaultGeminiModel === "string" && payload.defaultGeminiModel.trim()) {
        patch.default_gemini_model = payload.defaultGeminiModel.trim();
      }
      if (typeof payload.maxDailyAiImagesPerBiz === "number" && payload.maxDailyAiImagesPerBiz >= 0) {
        patch.max_daily_ai_images_per_biz = Math.floor(payload.maxDailyAiImagesPerBiz);
      }

      const { data: config, error: cfgErr } = await supabaseAdmin
        .from("platform_config")
        .upsert(patch, { onConflict: "id" })
        .select("*")
        .single();

      if (cfgErr) {
        throw new Error(`Failed to update platform config: ${cfgErr.message}`);
      }

      await supabaseAdmin.from("audit_logs").insert({
        actor_id: user.id,
        action: "ADMIN_UPDATE_PLATFORM_CONFIG",
        details: patch,
      });

      return new Response(JSON.stringify({ success: true, config }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    throw new Error(`Unsupported admin-ops action: ${action}`);
  } catch (err: any) {
    const errMessage = err?.message || "Admin operation failed";
    await logAdminError(supabaseAdmin, {
      businessId: targetBusinessId,
      userId: callerUserId,
      message: errMessage,
      stackTrace: err?.stack,
    });

    return new Response(JSON.stringify({ error: errMessage }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
