import { supabase, isSupabaseConfigured, safeStorage } from './supabase.ts';
import type {
  SystemErrorLog,
  SystemErrorSeverity,
  SystemErrorSource,
} from '../types/index.ts';

export const SYSTEM_ERRORS_STORAGE_KEY = 'air_system_error_logs';

export interface ReportErrorParams {
  source?: SystemErrorSource;
  severity?: SystemErrorSeverity;
  errorCode?: string;
  message: string;
  stackTrace?: string;
  businessId?: string;
  businessName?: string;
  userId?: string;
  contextPayload?: Record<string, any>;
}

/**
 * Normalizes raw error input into a clean, consistent SystemErrorLog record.
 */
export function normalizeErrorInput(params: ReportErrorParams): SystemErrorLog {
  const now = new Date().toISOString();
  const safeMessage = (params.message || 'Unknown system error').toString().slice(0, 1000);
  const safeStack = params.stackTrace ? String(params.stackTrace).slice(0, 4000) : undefined;

  return {
    id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    businessId: params.businessId,
    businessName: params.businessName,
    userId: params.userId,
    source: params.source || 'WEB_FRONTEND',
    severity: params.severity || 'ERROR',
    errorCode: params.errorCode || 'UNHANDLED_EXCEPTION',
    message: safeMessage,
    stackTrace: safeStack,
    contextPayload: {
      url: typeof window !== 'undefined' ? window.location.href : 'server-or-test',
      userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'node',
      ...(params.contextPayload || {}),
    },
    status: 'OPEN',
    createdAt: now,
  };
}

/**
 * Reads locally cached error logs (used in local dev & offline fallback).
 */
export function getLocalErrorLogs(): SystemErrorLog[] {
  const raw = safeStorage.getItem(SYSTEM_ERRORS_STORAGE_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persists an error log to Supabase `system_error_logs` (if configured) and local store.
 * Never throws so calling it inside ErrorBoundary or catch blocks is always safe.
 */
export async function reportSystemError(params: ReportErrorParams): Promise<SystemErrorLog> {
  const entry = normalizeErrorInput(params);

  // Save locally so the Admin Error Monitor sees it immediately in dev / fallback mode
  try {
    const existing = getLocalErrorLogs();
    const next = [entry, ...existing].slice(0, 200);
    safeStorage.setItem(SYSTEM_ERRORS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage errors
  }

  // Persist to Supabase if configured
  if (isSupabaseConfigured && supabase) {
    try {
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const validBizId = entry.businessId && uuidRegex.test(entry.businessId) ? entry.businessId : null;
      const validUserId = entry.userId && uuidRegex.test(entry.userId) ? entry.userId : null;

      await supabase.from('system_error_logs').insert([
        {
          business_id: validBizId,
          user_id: validUserId,
          source: entry.source,
          severity: entry.severity,
          error_code: entry.errorCode,
          message: entry.message,
          stack_trace: entry.stackTrace || null,
          context_payload: entry.contextPayload || {},
          status: 'OPEN',
        },
      ]);
    } catch {
      // Never cascade failures from error reporting itself
    }
  }

  return entry;
}

/**
 * Installs global window `error` and `unhandledrejection` listeners to capture
 * uncaught web frontend crashes into `system_error_logs`.
 */
export function installGlobalErrorListeners(
  getContext?: () => { businessId?: string; businessName?: string; userId?: string }
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handleError = (event: ErrorEvent) => {
    const ctx = getContext ? getContext() : {};
    void reportSystemError({
      source: 'WEB_FRONTEND',
      severity: 'ERROR',
      errorCode: 'WINDOW_ONERROR',
      message: event.message || 'Unhandled window error',
      stackTrace: event.error?.stack,
      businessId: ctx.businessId,
      businessName: ctx.businessName,
      userId: ctx.userId,
      contextPayload: {
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
      },
    });
  };

  const handleRejection = (event: PromiseRejectionEvent) => {
    const ctx = getContext ? getContext() : {};
    const reason = event.reason;
    const message =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
        ? reason
        : 'Unhandled promise rejection';

    void reportSystemError({
      source: 'WEB_FRONTEND',
      severity: 'ERROR',
      errorCode: 'UNHANDLED_REJECTION',
      message,
      stackTrace: reason instanceof Error ? reason.stack : undefined,
      businessId: ctx.businessId,
      businessName: ctx.businessName,
      userId: ctx.userId,
    });
  };

  window.addEventListener('error', handleError);
  window.addEventListener('unhandledrejection', handleRejection);

  return () => {
    window.removeEventListener('error', handleError);
    window.removeEventListener('unhandledrejection', handleRejection);
  };
}
