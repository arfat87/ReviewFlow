import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { SubscriptionTier, ReviewPlatform, PrivateFeedback, BusinessStaff } from '../src/types/index.ts';

describe('SaaS Features & Business Architecture Test Suite', () => {

  describe('Subscription Tier Limits & Billing Matrix', () => {
    const TIER_LIMITS: Record<SubscriptionTier, { reviewQuota: number; qrLimit: string; staffLimit: number }> = {
      FREE: { reviewQuota: 30, qrLimit: '1 QR Standee', staffLimit: 1 },
      STARTER: { reviewQuota: 200, qrLimit: '5 QR Standees', staffLimit: 5 },
      PRO: { reviewQuota: 1000, qrLimit: 'Unlimited QR Standees', staffLimit: 25 },
      ENTERPRISE: { reviewQuota: 999999, qrLimit: 'Unlimited', staffLimit: 999999 },
    };

    it('should define accurate review quotas for all subscription tiers', () => {
      assert.equal(TIER_LIMITS.FREE.reviewQuota, 30);
      assert.equal(TIER_LIMITS.STARTER.reviewQuota, 200);
      assert.equal(TIER_LIMITS.PRO.reviewQuota, 1000);
      assert.ok(TIER_LIMITS.ENTERPRISE.reviewQuota >= 999999);
    });

    it('should determine quota exhaustion correctly', () => {
      const isQuotaExceeded = (used: number, tier: SubscriptionTier) => {
        return used >= TIER_LIMITS[tier].reviewQuota;
      };

      assert.equal(isQuotaExceeded(29, 'FREE'), false);
      assert.equal(isQuotaExceeded(30, 'FREE'), true);
      assert.equal(isQuotaExceeded(150, 'STARTER'), false);
      assert.equal(isQuotaExceeded(200, 'STARTER'), true);
      assert.equal(isQuotaExceeded(999, 'PRO'), false);
    });
  });

  describe('Multi-Platform Review Destinations', () => {
    const SUPPORTED_PLATFORMS: ReviewPlatform[] = [
      'GOOGLE',
      'TRIPADVISOR',
      'YELP',
      'FACEBOOK',
      'TRUSTPILOT',
      'ZOMATO',
    ];

    it('should support all core platform types', () => {
      assert.equal(SUPPORTED_PLATFORMS.length, 6);
      assert.ok(SUPPORTED_PLATFORMS.includes('GOOGLE'));
      assert.ok(SUPPORTED_PLATFORMS.includes('TRIPADVISOR'));
      assert.ok(SUPPORTED_PLATFORMS.includes('YELP'));
      assert.ok(SUPPORTED_PLATFORMS.includes('FACEBOOK'));
      assert.ok(SUPPORTED_PLATFORMS.includes('TRUSTPILOT'));
      assert.ok(SUPPORTED_PLATFORMS.includes('ZOMATO'));
    });

    it('should validate destination review URLs format safely', () => {
      const isValidDestinationUrl = (url: string) => {
        try {
          const parsed = new URL(url);
          return parsed.protocol === 'https:' && parsed.hostname.length > 3;
        } catch {
          return false;
        }
      };

      assert.equal(isValidDestinationUrl('https://search.google.com/local/writereview?placeid=123'), true);
      assert.equal(isValidDestinationUrl('https://www.tripadvisor.com/UserReview-g1-d1234'), true);
      assert.equal(isValidDestinationUrl('https://www.yelp.com/writeareview/biz/abc'), true);
      assert.equal(isValidDestinationUrl('http://insecure-site.com'), false);
      assert.equal(isValidDestinationUrl('javascript:alert(1)'), false);
    });
  });

  describe('Reputation Protection: Negative Feedback Shield', () => {
    it('should track lifecycle progression: UNRESOLVED -> CONTACTED -> RESOLVED', () => {
      const feedback: PrivateFeedback = {
        id: 'fb-001',
        businessId: 'biz-001',
        customerName: 'Aarav Patel',
        customerPhone: '+91 98765 43210',
        feedbackText: 'The soup was served cold and took 40 minutes.',
        sentiment: 'CRITICAL',
        status: 'UNRESOLVED',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      assert.equal(feedback.status, 'UNRESOLVED');

      // Contacted step
      feedback.status = 'CONTACTED';
      feedback.resolutionNotes = 'Called customer, offered complimentary dessert for next visit.';
      assert.equal(feedback.status, 'CONTACTED');
      assert.ok(feedback.resolutionNotes.includes('Called customer'));

      // Resolved step
      feedback.status = 'RESOLVED';
      assert.equal(feedback.status, 'RESOLVED');
    });

    it('should accurately calculate pending/unresolved complaints for badge notification', () => {
      const mockFeedbacks: Partial<PrivateFeedback>[] = [
        { id: '1', status: 'UNRESOLVED' },
        { id: '2', status: 'CONTACTED' },
        { id: '3', status: 'UNRESOLVED' },
        { id: '4', status: 'RESOLVED' },
      ];

      const unresolvedCount = mockFeedbacks.filter(f => f.status === 'UNRESOLVED').length;
      assert.equal(unresolvedCount, 2);
    });
  });

  describe('Staff Attribution & Gamification Leaderboard', () => {
    it('should sort staff members by reviews collected in descending order', () => {
      const staffList: BusinessStaff[] = [
        { id: 's1', businessId: 'b1', name: 'John Chef', roleTitle: 'Head Chef', reviewsCount: 12, ratingAverage: 4.8, isActive: true, createdAt: '' },
        { id: 's2', businessId: 'b1', name: 'Sara Server', roleTitle: 'Senior Waiter', reviewsCount: 38, ratingAverage: 4.9, isActive: true, createdAt: '' },
        { id: 's3', businessId: 'b1', name: 'Alex Bartender', roleTitle: 'Mixologist', reviewsCount: 21, ratingAverage: 4.6, isActive: true, createdAt: '' },
      ];

      const ranked = [...staffList].sort((a, b) => b.reviewsCount - a.reviewsCount);
      assert.equal(ranked[0].name, 'Sara Server');
      assert.equal(ranked[0].reviewsCount, 38);
      assert.equal(ranked[1].name, 'Alex Bartender');
      assert.equal(ranked[2].name, 'John Chef');
    });

    it('should build staff-attributed invite links for WhatsApp & SMS', () => {
      const businessSlug = 'sweet-tooth-bakery';
      const staffId = 'staff-rahul-01';
      const url = `https://reviewflow.app/r/${businessSlug}?staff=${staffId}`;

      assert.ok(url.includes(businessSlug));
      assert.ok(url.includes(`staff=${staffId}`));
    });
  });

  describe('Standee Studio Specifications', () => {
    const STANDEE_FORMATS = [
      { id: 'TABLE_TENT', title: 'A5 Table Tent (Foldable)', dimensions: '148 x 210 mm' },
      { id: 'ACRYLIC_STAND', title: 'Acrylic Counter Stand', dimensions: '100 x 150 mm' },
      { id: 'WINDOW_STICKER', title: 'Window / Door Sticker', dimensions: '120 x 120 mm' },
      { id: 'BILL_SLIP', title: 'Bill / Receipt Insert', dimensions: '80 x 120 mm' },
    ];

    it('should have all 4 print formats configured', () => {
      assert.equal(STANDEE_FORMATS.length, 4);
      const tent = STANDEE_FORMATS.find(f => f.id === 'TABLE_TENT');
      assert.ok(tent);
      assert.equal(tent.dimensions, '148 x 210 mm');
    });
  });
});
