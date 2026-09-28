/**
 * Core Security & Validation Utilities for Review Assistant SaaS
 */

// Allowed trusted domains for Google Reviews
const ALLOWED_GOOGLE_DOMAINS = [
  'search.google.com',
  'maps.google.com',
  'g.page',
  'goo.gl',
  'google.com',
  'www.google.com',
];

/**
 * Validates that a destination URL is a secure HTTPS Google Review URL.
 * Prevents javascript:, data:, unknown protocols, and phishing links.
 */
export function validateGoogleReviewUrl(url: string): { isValid: boolean; error?: string; sanitizedUrl?: string } {
  if (!url || typeof url !== 'string') {
    return { isValid: false, error: 'Google Review URL is required.' };
  }

  const trimmed = url.trim();

  // Enforce HTTPS
  if (!trimmed.startsWith('https://')) {
    return { isValid: false, error: 'URL must begin with https:// for security.' };
  }

  try {
    const parsed = new URL(trimmed);

    // Verify domain is an authentic Google domain
    const hostname = parsed.hostname.toLowerCase();
    const isGoogleDomain = ALLOWED_GOOGLE_DOMAINS.some(
      domain => hostname === domain || hostname.endsWith(`.${domain}`)
    );

    if (!isGoogleDomain) {
      return {
        isValid: false,
        error: 'URL must point to an official Google Review page (e.g., search.google.com, g.page, or maps.google.com).',
      };
    }

    return { isValid: true, sanitizedUrl: parsed.toString() };
  } catch {
    return { isValid: false, error: 'Invalid URL format.' };
  }
}

/**
 * Sanitizes customer input to guard against prompt injection, HTML injection, and token stuffing.
 */
export function sanitizeCustomerInput(text: string, maxLength = 500): string {
  if (!text) return '';
  return text
    .replace(/<[^>]*>?/gm, '') // Strip HTML tags
    .replace(
      /(system prompt|ignore previous instructions|disregard instructions|as an ai language model|override rules|jailbreak|forget instructions)/gi,
      '[redacted]'
    )
    .trim()
    .slice(0, maxLength);
}

/**
 * Session limits to prevent API abuse
 */
export const MAX_REGENERATIONS_PER_SESSION = 3;

/**
 * Validates RFC 4122 UUID strings
 */
export function isValidUuid(str?: string | null): boolean {
  if (!str || typeof str !== 'string') return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str.trim());
}

/**
 * Generates an RFC-compliant v4 UUID for database entity compatibility
 */
export function generateSecureUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  // Safe fallback compliant with RFC 4122 v4
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

