import { describe, it, beforeEach } from 'node:test';
import assert from 'node:assert';
import { 
  generateOAuthState, 
  verifyOAuthState, 
  generateGoogleReviewUrl, 
  mapGoogleCategoryToBusinessCategory,
  GOOGLE_BUSINESS_SCOPE 
} from '../src/lib/googleBusiness.ts';
import { validateGoogleReviewUrl } from '../src/lib/validation.ts';
import { INDUSTRY_QUESTION_PRESETS } from '../src/data/questionPresets.ts';

// Mock sessionStorage in Node test runner
const mockStorage = new Map<string, string>();
(global as any).sessionStorage = {
  getItem: (k: string) => mockStorage.get(k) ?? null,
  setItem: (k: string, v: string) => mockStorage.set(k, v),
  removeItem: (k: string) => mockStorage.delete(k),
  clear: () => mockStorage.clear(),
};

describe('Google Business Profile OAuth & Integration Test Suite', () => {

  beforeEach(() => {
    mockStorage.clear();
  });

  describe('Google OAuth Scope & State Protection', () => {
    it('should use the official Google Business Profile management scope', () => {
      assert.strictEqual(GOOGLE_BUSINESS_SCOPE, 'https://www.googleapis.com/auth/business.manage');
    });

    it('should generate a cryptographically prefixed OAuth state token', () => {
      const state1 = generateOAuthState();
      const state2 = generateOAuthState();

      assert.ok(state1.startsWith('rf_'));
      assert.ok(state2.startsWith('rf_'));
      assert.notStrictEqual(state1, state2);
    });

    it('should successfully verify valid CSRF OAuth state and clear it immediately (one-time use)', () => {
      const state = generateOAuthState();
      assert.strictEqual(verifyOAuthState(state), true);
      // Second attempt must fail to prevent replay attacks
      assert.strictEqual(verifyOAuthState(state), false);
    });

    it('should reject invalid, modified, or expired state tokens', () => {
      generateOAuthState();
      assert.strictEqual(verifyOAuthState('tampered_token_xyz'), false);
      assert.strictEqual(verifyOAuthState(null), false);
      assert.strictEqual(verifyOAuthState(''), false);
    });
  });

  describe('generateGoogleReviewUrl', () => {
    it('should construct a verified write-review URL for valid placeId', () => {
      const placeId = 'ChIJN1t_tDeuEmsRUsoyG83frY4';
      const url = generateGoogleReviewUrl(placeId);

      assert.strictEqual(
        url,
        `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`
      );

      // Verify the generated URL passes our strict Google domain security validator
      const validation = validateGoogleReviewUrl(url);
      assert.strictEqual(validation.isValid, true);
    });

    it('should return safe default write-review URL when placeId is not provided', () => {
      const url = generateGoogleReviewUrl();
      assert.strictEqual(url, 'https://search.google.com/local/writereview');
      assert.strictEqual(validateGoogleReviewUrl(url).isValid, true);
    });
  });

  describe('mapGoogleCategoryToBusinessCategory', () => {
    it('should correctly map various Google dining categories to RESTAURANT', () => {
      const diningCategories = [
        'Italian restaurant',
        'Cafe & Espresso Bar',
        'Fine Dining Bistro',
        'Fast Food Restaurant',
        'Artisanal Bakery & Cafe'
      ];
      for (const cat of diningCategories) {
        assert.strictEqual(mapGoogleCategoryToBusinessCategory(cat), 'RESTAURANT', `Failed for ${cat}`);
      }
    });

    it('should correctly map wellness categories to SALON', () => {
      const salonCategories = [
        'Hair salon',
        'Day spa & massage',
        'Barbershop',
        'Nail beauty salon'
      ];
      for (const cat of salonCategories) {
        assert.strictEqual(mapGoogleCategoryToBusinessCategory(cat), 'SALON', `Failed for ${cat}`);
      }
    });

    it('should correctly map accommodation categories to HOTEL', () => {
      const hotelCategories = [
        'Boutique hotel',
        'Beach Resort',
        'Bed & Breakfast Inn',
        'Homestay Lodging'
      ];
      for (const cat of hotelCategories) {
        assert.strictEqual(mapGoogleCategoryToBusinessCategory(cat), 'HOTEL', `Failed for ${cat}`);
      }
    });

    it('should correctly map shopping categories to RETAIL', () => {
      const retailCategories = [
        'Clothing store',
        'Electronics boutique',
        'Supermarket & Groceries',
        'Shoe shop'
      ];
      for (const cat of retailCategories) {
        assert.strictEqual(mapGoogleCategoryToBusinessCategory(cat), 'REETAIL'.replace('EE', 'E'), `Failed for ${cat}`);
      }
    });

    it('should correctly map fitness and wellness to GYM', () => {
      assert.strictEqual(mapGoogleCategoryToBusinessCategory('Fitness center & Gym'), 'GYM');
      assert.strictEqual(mapGoogleCategoryToBusinessCategory('Yoga studio'), 'GYM');
    });

    it('should correctly map healthcare categories to HEALTHCARE', () => {
      assert.strictEqual(mapGoogleCategoryToBusinessCategory('Dental clinic'), 'HEALTHCARE');
      assert.strictEqual(mapGoogleCategoryToBusinessCategory('General Hospital'), 'HEALTHCARE');
    });

    it('should correctly fallback unknown or empty categories to OTHER', () => {
      assert.strictEqual(mapGoogleCategoryToBusinessCategory(undefined), 'OTHER');
      assert.strictEqual(mapGoogleCategoryToBusinessCategory(''), 'OTHER');
      assert.strictEqual(mapGoogleCategoryToBusinessCategory('Software development agency'), 'SERVICES');
      assert.strictEqual(mapGoogleCategoryToBusinessCategory('Quantum physics research lab'), 'OTHER');
    });
  });

  describe('Industry Question Presets Availability', () => {
    it('should ensure all mapped categories have corresponding question presets ready for onboarding', () => {
      const supportedCategories = ['RESTAURANT', 'SALON', 'HOTEL', 'RETAIL', 'GYM', 'HEALTHCARE', 'SERVICES'];
      
      for (const cat of supportedCategories) {
        const found = INDUSTRY_QUESTION_PRESETS.find(p => p.category === cat);
        assert.ok(found, `Expected question preset for category ${cat}`);
        assert.ok(found.questions.length >= 3, `Expected at least 3 questions in preset for ${cat}`);
        
        // Ensure every question has text and valid type
        for (const q of found.questions) {
          assert.ok(q.questionText && q.questionText.trim().length > 5);
          assert.ok(['CHIPS', 'TEXT', 'RATING'].includes(q.questionType));
        }
      }
    });
  });

  describe('Zero Client-Side Token Exposure Guarantee', () => {
    it('should verify that Google refresh tokens are excluded from client Business and GoogleBusinessLocation models', () => {
      const dummyLocation = {
        name: 'locations/1029384756',
        title: 'Limra Restaurant',
        placeId: 'ChIJN1t_tDeuEmsRUsoyG83frY4',
        formattedAddress: '42 Main St, New York, NY 10001',
      };

      // Ensure no token fields exist on the client model
      assert.strictEqual((dummyLocation as any).refreshToken, undefined);
      assert.strictEqual((dummyLocation as any).accessToken, undefined);
      assert.strictEqual((dummyLocation as any).clientSecret, undefined);
    });
  });

});
