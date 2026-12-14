import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  generateCategorySocialDraft,
  buildMetaOAuthUrl,
} from '../src/lib/socialAutopost.ts';
import {
  detectComplaintTopic,
  generateAutoReplyForReview,
  generateInstantCustomerReply,
} from '../src/lib/seoKeywords.ts';
import { isValidUuid, generateSecureUuid } from '../src/lib/validation.ts';
import { normalizeErrorInput } from '../src/lib/errorReporter.ts';
import {
  canAccessAdminPanel,
  canManageSystemSettings,
  createSupportTicket,
  addSupportTicketMessage,
  getSupportTicketMessages,
  updateSupportTicket,
} from '../src/lib/adminStore.ts';
import type { BusinessCategory, BusinessMediaAsset, SyncedReview } from '../src/types/index.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

describe('ReviewFlow Growth OS & Company Admin Test Suite', () => {
  describe('Daily AI Social Auto-Post Category Generation', () => {
    const categories: Array<{ category: BusinessCategory; name: string; expectedWord: RegExp }> = [
      { category: 'RESTAURANT', name: 'Limra Kitchen', expectedWord: /food|dish|biryani|dining|table/i },
      { category: 'SALON', name: 'Velvet Glow Salon', expectedWord: /salon|hair|spa|appointment|beauty/i },
      { category: 'HOTEL', name: 'Palm Grand Hotel', expectedWord: /hotel|suite|stay|book/i },
      { category: 'HEALTHCARE', name: 'Apex Dental Clinic', expectedWord: /health|clinic|specialist|dental|consultation/i },
      { category: 'RETAIL', name: 'Urban Craft Boutique', expectedWord: /store|collection|shop|arrivals/i },
    ];

    it('should generate tailored captions, hashtags, and image prompts for every business category', () => {
      for (const item of categories) {
        const draft = generateCategorySocialDraft({
          business: { id: `biz_${item.category}`, name: item.name, category: item.category },
          keywords: ['Top Rated Local Choice'],
          seedIndex: 0,
        });

        assert.ok(draft.caption.includes(item.name), `Caption should mention ${item.name}`);
        assert.match(draft.imagePrompt, item.expectedWord, `Image prompt should match ${item.category}`);
        assert.ok(draft.hashtags.length >= 4, 'Should generate at least 4 hashtags');
        assert.ok(draft.imageUrl.startsWith('https://'), 'Should provide valid visual URL');
        assert.equal(draft.imageSourceUsed, 'AI_GENERATED');
      }
    });

    it('should pick least-used real photo when imageSource is BUSINESS_LIBRARY', () => {
      const assets: BusinessMediaAsset[] = [
        {
          id: 'm1',
          businessId: 'biz_1',
          publicUrl: 'https://cdn.example.com/used-many-times.jpg',
          title: 'Old Photo',
          usageCount: 9,
          isActive: true,
          createdAt: new Date().toISOString(),
        },
        {
          id: 'm2',
          businessId: 'biz_1',
          publicUrl: 'https://cdn.example.com/fresh-dish.jpg',
          title: 'Fresh Dish Photo',
          usageCount: 1,
          isActive: true,
          createdAt: new Date().toISOString(),
        },
      ];

      const draft = generateCategorySocialDraft({
        business: { id: 'biz_1', name: 'Limra Cafe', category: 'RESTAURANT' },
        settings: { imageSource: 'BUSINESS_LIBRARY', captionLanguage: 'hinglish' },
        mediaAssets: assets,
        seedIndex: 0,
      });

      assert.equal(draft.imageSourceUsed, 'BUSINESS_LIBRARY');
      assert.equal(draft.imageUrl, 'https://cdn.example.com/fresh-dish.jpg');
      assert.ok(draft.caption.includes('aaj ka spotlight'), 'Hinglish caption should be generated');
    });

    it('should construct a valid Meta Graph OAuth authorization URL', () => {
      const url = buildMetaOAuthUrl('biz_limra_001', 'https://reviewflow.app/social-autopost');
      assert.ok(url.startsWith('https://www.facebook.com/'));
      assert.ok(url.includes('instagram_content_publish'));
      assert.ok(url.includes('pages_manage_posts'));
      assert.ok(url.includes('biz_limra_001'));
    });
  });

  describe('Bad-Review De-Escalation vs Positive SEO Keyword Weaving', () => {
    it('should detect specific complaint topics accurately', () => {
      assert.equal(detectComplaintTopic('We waited 45 minutes for our table')?.topic, 'wait_time');
      assert.equal(detectComplaintTopic('The biryani was cold and tasteless')?.topic, 'food_quality_or_order');
      assert.equal(detectComplaintTopic('The restroom was dirty and smelled bad')?.topic, 'cleanliness');
      assert.equal(detectComplaintTopic('Waiter was very rude and ignored us')?.topic, 'staff_hospitality');
    });

    it('should generate empathetic bad-review de-escalation with manager contact and ZERO SEO keyword stuffing', () => {
      const badReview: SyncedReview = {
        id: 'sr_bad_1',
        businessId: 'biz_1',
        platform: 'GOOGLE',
        externalReviewId: 'g_bad_1',
        reviewerName: 'Vikram Rao',
        starRating: 1,
        comment: 'We waited 40 minutes even with a reservation and nobody checked on us.',
        reviewDate: new Date().toISOString(),
        replyStatus: 'PENDING_REPLY',
        sentiment: 'critical',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const res = generateAutoReplyForReview({
        review: badReview,
        businessName: 'Limra Restaurant',
        targetKeywords: ['Best Dum Biryani Near Me', 'Crispy Garlic Naan'],
        priorityGoogleMapsKeywords: ['Best Dum Biryani Near Me'],
        managerContact: '+91 98765 00001',
        signature: 'General Manager',
        includeKeywords: true,
      });

      assert.equal(res.strategy, 'BAD_REVIEW_DEESCALATION');
      assert.equal(res.detectedIssue, 'wait_time');
      assert.equal(res.keywordsUsed.length, 0);
      assert.ok(res.replyText.includes('Vikram'));
      assert.ok(res.replyText.includes('sincerely apologize'));
      assert.ok(res.replyText.includes('wait'));
      assert.ok(res.replyText.includes('+91 98765 00001'));
      assert.ok(!res.replyText.includes('Best Dum Biryani Near Me'), 'Must NEVER stuff promotional SEO keywords into bad-review apologies');
    });

    it('should prioritize Google Maps Insights keywords on 5-star positive reviews', () => {
      const positiveReview: SyncedReview = {
        id: 'sr_pos_1',
        businessId: 'biz_1',
        platform: 'GOOGLE',
        externalReviewId: 'g_pos_1',
        reviewerName: 'Neha Singh',
        starRating: 5,
        comment: 'Amazing hospitality and unforgettable dinner with my family!',
        reviewDate: new Date().toISOString(),
        replyStatus: 'PENDING_REPLY',
        sentiment: 'positive',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      const res = generateAutoReplyForReview({
        review: positiveReview,
        businessName: 'Limra Restaurant',
        targetKeywords: ['Garlic Naan'],
        priorityGoogleMapsKeywords: ['Best Dum Biryani Near Me'],
        signature: 'Limra Team',
        includeKeywords: true,
      });

      assert.equal(res.strategy, 'POSITIVE_SEO');
      assert.ok(res.keywordsUsed.includes('Best Dum Biryani Near Me'));
      assert.ok(res.replyText.includes('Best Dum Biryani Near Me'));
      assert.ok(res.replyText.includes('Neha'));
    });
  });

  describe('Public Funnel UUID Safety & Unauthenticated Instant Auto-Reply', () => {
    it('should safely validate campaign UUIDs and reject human-readable campaign tags', () => {
      assert.equal(isValidUuid('COUNTER-01'), false);
      assert.equal(isValidUuid('TABLE-ALL'), false);
      assert.equal(isValidUuid(''), false);

      const generated = generateSecureUuid();
      assert.equal(isValidUuid(generated), true);
    });

    it('should generate unauthenticated instant customer replies without requiring logged-in owner context', () => {
      const reply = generateInstantCustomerReply({
        businessName: 'Velvet Glow Salon',
        itemsMentioned: ['Keratin Hair Spa'],
        sentiment: 'positive',
        signature: 'Velvet Glow Team',
        language: 'en',
      });
      assert.ok(reply.includes('Velvet Glow Salon'));
      assert.ok(reply.includes('Keratin Hair Spa'));
    });
  });

  describe('Support Ticket Lifecycle & Internal Notes Isolation', () => {
    it('should create tickets, isolate internal notes from customers, and transition status to RESOLVED', async () => {
      const { ticket } = await createSupportTicket({
        businessId: 'biz_test_support',
        businessName: 'Test Bistro',
        ownerId: 'owner_test_99',
        ownerName: 'Test Owner',
        ownerEmail: 'owner@testbistro.com',
        subject: 'Instagram auto-post scheduling question',
        category: 'SOCIAL_AUTOPOST',
        priority: 'HIGH',
        message: 'How do I switch posting time to 7 PM?',
      });

      assert.equal(ticket.status, 'OPEN');

      // Agent posts a public reply AND a private internal note
      await addSupportTicketMessage({
        ticketId: ticket.id,
        senderId: 'agent_99',
        senderName: 'Support Agent',
        senderRole: 'SUPPORT_AGENT',
        message: 'You can change the time in Social Auto-Post settings.',
        isInternalNote: false,
      });

      await addSupportTicketMessage({
        ticketId: ticket.id,
        senderId: 'agent_99',
        senderName: 'Support Agent',
        senderRole: 'SUPPORT_AGENT',
        message: 'Internal diagnostic: Token valid until next month.',
        isInternalNote: true,
      });

      const customerVisible = await getSupportTicketMessages(ticket.id, false);
      const staffVisible = await getSupportTicketMessages(ticket.id, true);

      assert.equal(customerVisible.length, 2, 'Customer should only see non-internal messages');
      assert.equal(staffVisible.length, 3, 'Staff should see internal notes too');
      assert.ok(customerVisible.every(m => !m.isInternalNote));

      const resolved = await updateSupportTicket(ticket.id, { status: 'RESOLVED' });
      assert.equal(resolved.status, 'RESOLVED');
      assert.ok(resolved.resolvedAt);
    });
  });

  describe('RBAC Permission Guards & Error Normalization', () => {
    it('should enforce strict RBAC across CUSTOMER, SUPPORT_AGENT, and SUPER_ADMIN', () => {
      assert.equal(canAccessAdminPanel('CUSTOMER'), false);
      assert.equal(canAccessAdminPanel(undefined), false);
      assert.equal(canAccessAdminPanel('SUPPORT_AGENT'), true);
      assert.equal(canAccessAdminPanel('SUPER_ADMIN'), true);

      assert.equal(canManageSystemSettings('CUSTOMER'), false);
      assert.equal(canManageSystemSettings('SUPPORT_AGENT'), false);
      assert.equal(canManageSystemSettings('SUPER_ADMIN'), true);
    });

    it('should normalize system error payloads safely', () => {
      const normalized = normalizeErrorInput({
        source: 'ANDROID_APP',
        severity: 'CRITICAL',
        errorCode: 'SYNC_FAIL',
        message: 'Failed to reach Supabase',
        businessId: 'biz_1',
      });

      assert.equal(normalized.source, 'ANDROID_APP');
      assert.equal(normalized.severity, 'CRITICAL');
      assert.equal(normalized.status, 'OPEN');
      assert.ok(normalized.id.startsWith('err_'));
      assert.ok(normalized.createdAt);
    });
  });

  describe('SQL Migration Integrity & Security Hardening Verification', () => {
    const migrationsDir = path.resolve(__dirname, '../../supabase/migrations');

    it('should contain Growth OS migration with token column revokes, RBAC helpers, and required tables', () => {
      const migration6Path = path.join(migrationsDir, '20261211000006_growth_os_and_admin_panel.sql');
      assert.ok(fs.existsSync(migration6Path), 'Migration 000006 must exist');

      const sql = fs.readFileSync(migration6Path, 'utf-8');

      // RBAC helper
      assert.match(sql, /is_company_staff\s*\(/i, 'Must define is_company_staff() helper');

      // OAuth token column-level security revokes
      assert.match(sql, /REVOKE\s+SELECT\s*\([^)]*encrypted_access_token[^)]*\)\s*ON\s+public\.google_oauth_connections/i);
      assert.match(sql, /REVOKE\s+SELECT\s*\([^)]*encrypted_access_token[^)]*\)\s*ON\s+public\.social_oauth_connections/i);

      // Atomic public keyword extraction RPC
      assert.match(sql, /record_extracted_keyword\s*\(/i, 'Must define record_extracted_keyword RPC');

      // Core Growth OS & Admin tables
      const requiredTables = [
        'social_oauth_connections',
        'social_autopost_settings',
        'business_media_assets',
        'social_posts',
        'support_tickets',
        'support_ticket_messages',
        'system_error_logs',
        'automation_jobs',
        'platform_config',
      ];
      for (const table of requiredTables) {
        assert.match(sql, new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+public\\.${table}`, 'i'), `Missing table ${table}`);
      }
    });
  });
});
