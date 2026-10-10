import { createClient } from '@supabase/supabase-js';
import type { 
  Business, 
  BusinessSettings, 
  ReviewQuestion, 
  QrCampaign, 
  ReviewSession, 
  PrivateFeedback, 
  BusinessStaff, 
  ReviewDestination, 
  SyncedReview, 
  UserSubscription,
  SearchKeyword,
  KeywordSource
} from '../types/index.ts';

const env = (typeof import.meta !== 'undefined' && (import.meta as any)?.env) ? (import.meta as any).env : {};
const supabaseUrl = env.VITE_SUPABASE_URL || '';
const supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY || '';

export const isProduction = Boolean(env.PROD);

export const isSupabaseConfigured = Boolean(
  supabaseUrl && 
  supabaseAnonKey && 
  !supabaseUrl.includes('placeholder')
);

// In Production, local fallback is NEVER permitted.
export const isLocalFallbackAllowed = !isProduction && (
  env.VITE_ENABLE_LOCAL_DEV_FALLBACK === 'true' ||
  !isSupabaseConfigured
);


export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Initial Seed Data for Instant Local Testing / Preview
const DEMO_BUSINESS: Business = {
  id: 'biz_limra_001',
  ownerId: 'owner_user_001',
  name: 'Limra Restaurant & Cafe',
  slug: 'limra-restaurant',
  category: 'RESTAURANT',
  description: 'Authentic dum biryani, fresh tandoor kebabs, and family dining.',
  address: '42 Main Boulevard, Central District',
  phone: '+1 (555) 234-5678',
  websiteUrl: 'https://limrarestaurant.example.com',
  googleReviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4',
  logoUrl: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=160&auto=format&fit=crop&q=80',
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

const DEMO_SETTINGS: BusinessSettings = {
  id: 'set_limra_001',
  businessId: 'biz_limra_001',
  defaultTone: 'NATURAL',
  defaultLength: 'MEDIUM',
  defaultLanguage: 'en',
  allowToneSelection: true,
  allowLanguageSelection: true,
  allowLengthSelection: true,
  brandPrimaryColor: '#4f46e5',
  brandAccentColor: '#f59e0b',
  welcomeMessage: 'Thank you for dining with us! Share what you enjoyed to help us craft a genuine review draft.',
  thankYouMessage: 'Your feedback means the world to our kitchen and service team!',
  enableDirectGoogleRedirect: false,
  minQuestionsRequired: 2,
  enableAutoReply: true,
  autoReplyMode: 'ALL',
  autoReplyTone: 'NATURAL',
  autoReplyCustomSignature: 'Warmly, Chef & Limra Team',
  includeSeoKeywordsInReply: true,
  enableInstantCustomerReply: true,
  targetSearchKeywords: [
    'Best Dum Biryani',
    'Authentic Butter Chicken',
    'Family Friendly Dining',
    'Crispy Garlic Naan',
    'Late Night Cafe'
  ],
};

const DEMO_QUESTIONS: ReviewQuestion[] = [
  {
    id: 'q1',
    businessId: 'biz_limra_001',
    category: 'RESTAURANT',
    questionText: 'What dishes or drinks did you order?',
    questionType: 'CHIPS',
    options: ['Chicken Dum Biryani', 'Mutton Kebab', 'Butter Naan', 'Paneer Tikka', 'Mango Lassi', 'Gulab Jamun'],
    placeholderText: 'e.g. Chicken Biryani, Garlic Naan',
    displayOrder: 1,
    isRequired: true,
    isActive: true,
  },
  {
    id: 'q2',
    businessId: 'biz_limra_001',
    category: 'RESTAURANT',
    questionText: 'How was the taste and food quality?',
    questionType: 'CHIPS',
    options: ['Delicious & flavorful', 'Fresh and hot', 'Nicely seasoned', 'Average taste', 'Too spicy', 'Slightly cold'],
    placeholderText: 'Share how the food tasted',
    displayOrder: 2,
    isRequired: true,
    isActive: true,
  },
  {
    id: 'q3',
    businessId: 'biz_limra_001',
    category: 'RESTAURANT',
    questionText: 'How was our staff hospitality & service?',
    questionType: 'CHIPS',
    options: ['Warm and attentive', 'Fast & courteous', 'Polite', 'Average pace', 'A bit slow during rush'],
    placeholderText: 'How was the service?',
    displayOrder: 3,
    isRequired: false,
    isActive: true,
  },
  {
    id: 'q4',
    businessId: 'biz_limra_001',
    category: 'RESTAURANT',
    questionText: 'How was the restaurant ambiance & seating?',
    questionType: 'CHIPS',
    options: ['Clean and comfortable', 'Great family vibe', 'Cozy lighting', 'Lively music', 'A bit crowded'],
    placeholderText: 'Describe the environment',
    displayOrder: 4,
    isRequired: false,
    isActive: true,
  },
  {
    id: 'q5',
    businessId: 'biz_limra_001',
    category: 'RESTAURANT',
    questionText: 'Any special highlights or suggestions for us?',
    questionType: 'TEXT',
    options: [],
    placeholderText: 'e.g. Special mention to waiter Rahul, loved the dessert!',
    displayOrder: 5,
    isRequired: false,
    isActive: true,
  }
];

const DEMO_CAMPAIGNS: QrCampaign[] = [
  {
    id: 'camp_001',
    businessId: 'biz_limra_001',
    name: 'Front Billing Counter QR',
    code: 'COUNTER-01',
    qrPayloadUrl: `${typeof window !== 'undefined' ? window.location.origin : 'https://reviewflow.app'}/review/limra-restaurant?campaign=COUNTER-01`,
    locationTag: 'Main Register Counter',
    scansCount: 142,
    sessionsStarted: 128,
    questionsCompleted: 112,
    factsConfirmed: 104,
    reviewsGenerated: 94,
    reviewsCopied: 81,
    googleClicks: 68,
    isActive: true,
    createdAt: new Date(Date.now() - 7 * 86400000).toISOString(),
  },
  {
    id: 'camp_002',
    businessId: 'biz_limra_001',
    name: 'Table Top Standees',
    code: 'TABLE-ALL',
    qrPayloadUrl: `${typeof window !== 'undefined' ? window.location.origin : 'https://reviewflow.app'}/review/limra-restaurant?campaign=TABLE-ALL`,
    locationTag: 'Dining Area Tables',
    scansCount: 215,
    sessionsStarted: 180,
    questionsCompleted: 165,
    factsConfirmed: 152,
    reviewsGenerated: 145,
    reviewsCopied: 120,
    googleClicks: 98,
    isActive: true,
    createdAt: new Date(Date.now() - 14 * 86400000).toISOString(),
  }
];

const DEMO_SESSIONS: ReviewSession[] = [
  {
    id: 'sess_001',
    businessId: 'biz_limra_001',
    campaignId: 'camp_001',
    status: 'COMPLETED',
    selectedLanguage: 'en',
    selectedTone: 'NATURAL',
    generatedDraft: 'I recently visited Limra Restaurant & Cafe. I had the Chicken Dum Biryani and Seekh Kebabs. The taste was rich in authentic spices and flavor. The staff hospitality was courteous and fast. The premises were clean and family-friendly. Overall, a great genuine visit.',
    customerEditedDraft: 'I recently visited Limra Restaurant & Cafe with family. We had the Chicken Dum Biryani and Seekh Kebabs. The taste was rich in authentic spices and flavor. The staff hospitality was courteous and fast. Definitely our new favorite spot!',
    isCopied: true,
    isGoogleClicked: true,
    sentiment: 'positive',
    createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
  },
  {
    id: 'sess_002',
    businessId: 'biz_limra_001',
    campaignId: 'camp_002',
    status: 'COMPLETED',
    selectedLanguage: 'en',
    selectedTone: 'CASUAL',
    generatedDraft: 'Checked out Limra Restaurant & Cafe recently. Got the Butter Chicken with Garlic Naan. Food was delicious and piping hot. The team was polite though it took a few minutes during the weekend dinner rush. Vibe was bustling. Solid experience overall.',
    isCopied: true,
    isGoogleClicked: true,
    sentiment: 'mixed',
    createdAt: new Date(Date.now() - 4 * 86400000).toISOString(),
  }
];

const DEMO_SEARCH_KEYWORDS: SearchKeyword[] = [
  {
    id: 'kw_001',
    businessId: 'biz_limra_001',
    keyword: 'Best Dum Biryani',
    source: 'MANUAL',
    occurrences: 48,
    isTargetRanking: true,
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
  },
  {
    id: 'kw_002',
    businessId: 'biz_limra_001',
    keyword: 'Authentic Butter Chicken',
    source: 'AUTO_EXTRACTED',
    occurrences: 35,
    isTargetRanking: true,
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 25 * 86400000).toISOString(),
  },
  {
    id: 'kw_003',
    businessId: 'biz_limra_001',
    keyword: 'Family Friendly Dining',
    source: 'MANUAL',
    occurrences: 29,
    isTargetRanking: true,
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
  },
  {
    id: 'kw_004',
    businessId: 'biz_limra_001',
    keyword: 'Crispy Garlic Naan',
    source: 'AUTO_EXTRACTED',
    occurrences: 22,
    isTargetRanking: true,
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 15 * 86400000).toISOString(),
  },
  {
    id: 'kw_005',
    businessId: 'biz_limra_001',
    keyword: 'Late Night Cafe',
    source: 'MANUAL',
    occurrences: 14,
    isTargetRanking: false,
    lastSeenAt: new Date().toISOString(),
    createdAt: new Date(Date.now() - 10 * 86400000).toISOString(),
  },
];

// Safe storage wrapper to prevent iframe sandboxing or SecurityError crashes
const memoryStore: Record<string, string> = {};

export const safeStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Storage access blocked or restricted in preview iframe
    }
    return memoryStore[key] || null;
  },
  setItem(key: string, value: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Storage access blocked or restricted in preview iframe
    }
    memoryStore[key] = value;
  },
  removeItem(key: string): void {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Storage access blocked or restricted in preview iframe
    }
    delete memoryStore[key];
  },
};

// Local State Storage helper to ensure interactive UI even without Supabase credentials
const STORAGE_KEYS = {
  BUSINESSES: 'air_businesses',
  SETTINGS: 'air_settings',
  QUESTIONS: 'air_questions',
  CAMPAIGNS: 'air_campaigns',
  SESSIONS: 'air_review_sessions',
  FEEDBACKS: 'air_private_feedbacks',
  STAFF: 'air_business_staff',
  DESTINATIONS: 'air_review_destinations',
  SYNCED_REVIEWS: 'air_synced_reviews',
  SUBSCRIPTIONS: 'air_subscriptions',
  KEYWORDS: 'air_search_keywords',
};

export const localStore = {
  getBusinesses(): Business[] {
    if (!isLocalFallbackAllowed) {
      return [];
    }
    const raw = safeStorage.getItem(STORAGE_KEYS.BUSINESSES);
    if (!raw) {
      safeStorage.setItem(STORAGE_KEYS.BUSINESSES, JSON.stringify([DEMO_BUSINESS]));
      return [DEMO_BUSINESS];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [DEMO_BUSINESS];
    }
  },
  saveBusinesses(list: Business[]) {
    safeStorage.setItem(STORAGE_KEYS.BUSINESSES, JSON.stringify(list));
  },
  getSettings(businessId: string): BusinessSettings {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.SETTINGS}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        safeStorage.setItem(`${STORAGE_KEYS.SETTINGS}_${businessId}`, JSON.stringify(DEMO_SETTINGS));
        return DEMO_SETTINGS;
      }
      return {
        id: `set_${businessId}`,
        businessId,
        defaultTone: 'NATURAL',
        defaultLength: 'MEDIUM',
        defaultLanguage: 'en',
        allowToneSelection: true,
        allowLanguageSelection: true,
        allowLengthSelection: true,
        enableDirectGoogleRedirect: false,
        minQuestionsRequired: 1,
      };
    }
    try {
      return JSON.parse(raw);
    } catch {
      return DEMO_SETTINGS;
    }
  },
  saveSettings(settings: BusinessSettings) {
    safeStorage.setItem(`${STORAGE_KEYS.SETTINGS}_${settings.businessId}`, JSON.stringify(settings));
  },
  getQuestions(businessId: string): ReviewQuestion[] {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.QUESTIONS}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        safeStorage.setItem(`${STORAGE_KEYS.QUESTIONS}_${businessId}`, JSON.stringify(DEMO_QUESTIONS));
        return DEMO_QUESTIONS;
      }
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  saveQuestions(businessId: string, questions: ReviewQuestion[]) {
    safeStorage.setItem(`${STORAGE_KEYS.QUESTIONS}_${businessId}`, JSON.stringify(questions));
  },
  getCampaigns(businessId: string): QrCampaign[] {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.CAMPAIGNS}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        safeStorage.setItem(`${STORAGE_KEYS.CAMPAIGNS}_${businessId}`, JSON.stringify(DEMO_CAMPAIGNS));
        return DEMO_CAMPAIGNS;
      }
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  saveCampaigns(businessId: string, campaigns: QrCampaign[]) {
    safeStorage.setItem(`${STORAGE_KEYS.CAMPAIGNS}_${businessId}`, JSON.stringify(campaigns));
  },
  getReviewSessions(businessId: string): ReviewSession[] {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.SESSIONS}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        safeStorage.setItem(`${STORAGE_KEYS.SESSIONS}_${businessId}`, JSON.stringify(DEMO_SESSIONS));
        return DEMO_SESSIONS;
      }
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  saveReviewSession(session: ReviewSession) {
    const list = this.getReviewSessions(session.businessId);
    const updated = [session, ...list.filter(s => s.id !== session.id)];
    safeStorage.setItem(`${STORAGE_KEYS.SESSIONS}_${session.businessId}`, JSON.stringify(updated));
  },
  recordCampaignMetric(
    businessId: string, 
    campaignIdOrSlug: string | undefined, 
    metric: 'scansCount' | 'sessionsStarted' | 'questionsCompleted' | 'factsConfirmed' | 'reviewsGenerated' | 'reviewsCopied' | 'googleClicks'
  ) {
    const list = this.getCampaigns(businessId);
    let target = list.find(c => c.id === campaignIdOrSlug || c.code === campaignIdOrSlug);
    if (!target && list.length > 0) {
      target = list[0];
    }
    if (target) {
      target[metric] = (target[metric] || 0) + 1;
      this.saveCampaigns(businessId, list);
    }
  },

  // --- Private Negative Feedback Shield ---
  getPrivateFeedbacks(businessId: string): PrivateFeedback[] {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.FEEDBACKS}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        const demo: PrivateFeedback[] = [
          {
            id: 'fb_001',
            businessId,
            customerName: 'Kunal Verma',
            customerPhone: '+91 98765 43210',
            customerEmail: 'kunal@example.com',
            feedbackText: 'The biryani took 45 minutes to arrive and table was not cleaned promptly.',
            sentiment: 'critical',
            status: 'UNRESOLVED',
            createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
          }
        ];
        safeStorage.setItem(`${STORAGE_KEYS.FEEDBACKS}_${businessId}`, JSON.stringify(demo));
        return demo;
      }
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  savePrivateFeedback(feedback: PrivateFeedback) {
    const list = this.getPrivateFeedbacks(feedback.businessId);
    const updated = [feedback, ...list.filter(f => f.id !== feedback.id)];
    safeStorage.setItem(`${STORAGE_KEYS.FEEDBACKS}_${feedback.businessId}`, JSON.stringify(updated));
  },
  updatePrivateFeedback(feedbackId: string, updates: Partial<PrivateFeedback>, businessId: string) {
    const list = this.getPrivateFeedbacks(businessId);
    const updated = list.map(f => f.id === feedbackId ? { ...f, ...updates, updatedAt: new Date().toISOString() } : f);
    safeStorage.setItem(`${STORAGE_KEYS.FEEDBACKS}_${businessId}`, JSON.stringify(updated));
  },

  // --- Staff & Employee Attribution ---
  getStaff(businessId: string): BusinessStaff[] {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.STAFF}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        const demoStaff: BusinessStaff[] = [
          {
            id: 'staff_001',
            businessId,
            name: 'Rahul Sharma',
            roleTitle: 'Senior Server / Captain',
            email: 'rahul@limra.example.com',
            phone: '+91 98111 22334',
            isActive: true,
            reviewsCount: 38,
            positiveReviewsCount: 36,
            createdAt: new Date(Date.now() - 30 * 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 30 * 86400000).toISOString(),
          },
          {
            id: 'staff_002',
            businessId,
            name: 'Priya Verma',
            roleTitle: 'Head Barista / Host',
            email: 'priya@limra.example.com',
            phone: '+91 98222 33445',
            isActive: true,
            reviewsCount: 24,
            positiveReviewsCount: 23,
            createdAt: new Date(Date.now() - 20 * 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 20 * 86400000).toISOString(),
          }
        ];
        safeStorage.setItem(`${STORAGE_KEYS.STAFF}_${businessId}`, JSON.stringify(demoStaff));
        return demoStaff;
      }
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  saveStaff(businessId: string, staffList: BusinessStaff[]) {
    safeStorage.setItem(`${STORAGE_KEYS.STAFF}_${businessId}`, JSON.stringify(staffList));
  },

  // --- Multi-Platform Review Destinations ---
  getReviewDestinations(businessId: string): ReviewDestination[] {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.DESTINATIONS}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        const demoDestinations: ReviewDestination[] = [
          {
            id: 'dest_001',
            businessId,
            platform: 'GOOGLE',
            platformName: 'Google Reviews',
            reviewUrl: 'https://search.google.com/local/writereview?placeid=ChIJN1t_tDeuEmsRUsoyG83frY4',
            isPrimary: true,
            isActive: true,
            displayOrder: 1,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'dest_002',
            businessId,
            platform: 'TRIPADVISOR',
            platformName: 'TripAdvisor',
            reviewUrl: 'https://www.tripadvisor.com/UserReview',
            isPrimary: false,
            isActive: true,
            displayOrder: 2,
            createdAt: new Date().toISOString(),
          },
          {
            id: 'dest_003',
            businessId,
            platform: 'ZOMATO',
            platformName: 'Zomato',
            reviewUrl: 'https://www.zomato.com',
            isPrimary: false,
            isActive: true,
            displayOrder: 3,
            createdAt: new Date().toISOString(),
          }
        ];
        safeStorage.setItem(`${STORAGE_KEYS.DESTINATIONS}_${businessId}`, JSON.stringify(demoDestinations));
        return demoDestinations;
      }
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  saveReviewDestinations(businessId: string, destinations: ReviewDestination[]) {
    safeStorage.setItem(`${STORAGE_KEYS.DESTINATIONS}_${businessId}`, JSON.stringify(destinations));
  },

  // --- Synced Reviews & AI Replies ---
  getSyncedReviews(businessId: string): SyncedReview[] {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.SYNCED_REVIEWS}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        const demoSynced: SyncedReview[] = [
          {
            id: 'sr_001',
            businessId,
            platform: 'GOOGLE',
            externalReviewId: 'g_rev_101',
            reviewerName: 'Aarav Mehta',
            reviewerAvatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=60&auto=format&fit=crop',
            starRating: 5,
            comment: 'Absolutely spectacular Dum Biryani! Staff service by Rahul was friendly and fast.',
            reviewDate: new Date(Date.now() - 86400000).toISOString(),
            replyComment: 'Thank you so much Aarav! We are delighted that you enjoyed the Dum Biryani. We will pass your compliments to Rahul!',
            replyDate: new Date(Date.now() - 40000000).toISOString(),
            replyStatus: 'REPLIED',
            sentiment: 'positive',
            createdAt: new Date(Date.now() - 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 40000000).toISOString(),
          },
          {
            id: 'sr_002',
            businessId,
            platform: 'GOOGLE',
            externalReviewId: 'g_rev_102',
            reviewerName: 'Sanya Malhotra',
            reviewerAvatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=60&auto=format&fit=crop',
            starRating: 2,
            comment: 'Food was decent but had to wait 30 minutes for a table even with prior confirmation.',
            reviewDate: new Date(Date.now() - 2 * 86400000).toISOString(),
            replyStatus: 'PENDING_REPLY',
            sentiment: 'critical',
            createdAt: new Date(Date.now() - 2 * 86400000).toISOString(),
            updatedAt: new Date(Date.now() - 2 * 86400000).toISOString(),
          }
        ];
        safeStorage.setItem(`${STORAGE_KEYS.SYNCED_REVIEWS}_${businessId}`, JSON.stringify(demoSynced));
        return demoSynced;
      }
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  saveSyncedReviews(businessId: string, reviews: SyncedReview[]) {
    safeStorage.setItem(`${STORAGE_KEYS.SYNCED_REVIEWS}_${businessId}`, JSON.stringify(reviews));
  },
  updateSyncedReviewReply(businessId: string, reviewId: string, replyComment: string) {
    const list = this.getSyncedReviews(businessId);
    const updated = list.map(r => r.id === reviewId ? {
      ...r,
      replyComment,
      replyDate: new Date().toISOString(),
      replyStatus: 'REPLIED' as const,
      updatedAt: new Date().toISOString()
    } : r);
    this.saveSyncedReviews(businessId, updated);
  },

  // --- Subscriptions ---
  getSubscription(ownerId: string): UserSubscription {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.SUBSCRIPTIONS}_${ownerId}`);
    if (!raw) {
      const demoSub: UserSubscription = {
        id: `sub_${ownerId}`,
        ownerId,
        planTier: 'PRO',
        status: 'ACTIVE',
        monthlyReviewLimit: 500,
        monthlyReviewsUsed: 42,
        currentPeriodEnd: new Date(Date.now() + 25 * 86400000).toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      safeStorage.setItem(`${STORAGE_KEYS.SUBSCRIPTIONS}_${ownerId}`, JSON.stringify(demoSub));
      return demoSub;
    }
    try {
      return JSON.parse(raw);
    } catch {
      return {
        id: `sub_${ownerId}`,
        ownerId,
        planTier: 'FREE',
        status: 'ACTIVE',
        monthlyReviewLimit: 30,
        monthlyReviewsUsed: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
    }
  },
  saveSubscription(sub: UserSubscription) {
    safeStorage.setItem(`${STORAGE_KEYS.SUBSCRIPTIONS}_${sub.ownerId}`, JSON.stringify(sub));
  },

  // --- Search Keywords & SEO Booster ---
  getSearchKeywords(businessId: string): SearchKeyword[] {
    const raw = safeStorage.getItem(`${STORAGE_KEYS.KEYWORDS}_${businessId}`);
    if (!raw) {
      if (isLocalFallbackAllowed) {
        safeStorage.setItem(`${STORAGE_KEYS.KEYWORDS}_${businessId}`, JSON.stringify(DEMO_SEARCH_KEYWORDS));
        return DEMO_SEARCH_KEYWORDS;
      }
      return [];
    }
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },
  saveSearchKeywords(businessId: string, keywords: SearchKeyword[]) {
    safeStorage.setItem(`${STORAGE_KEYS.KEYWORDS}_${businessId}`, JSON.stringify(keywords));
  },
  addSearchKeyword(businessId: string, keyword: string, source: KeywordSource = 'MANUAL', isTarget = true): SearchKeyword {
    const list = this.getSearchKeywords(businessId);
    const trimmed = keyword.trim();
    const existing = list.find(k => k.keyword.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      existing.occurrences += 1;
      existing.lastSeenAt = new Date().toISOString();
      if (isTarget) existing.isTargetRanking = true;
      this.saveSearchKeywords(businessId, list);
      return existing;
    }
    const newKw: SearchKeyword = {
      id: `kw_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      businessId,
      keyword: trimmed,
      source,
      occurrences: 1,
      isTargetRanking: isTarget,
      lastSeenAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    const updated = [newKw, ...list];
    this.saveSearchKeywords(businessId, updated);
    return newKw;
  },
  deleteSearchKeyword(businessId: string, keywordId: string) {
    const list = this.getSearchKeywords(businessId);
    const updated = list.filter(k => k.id !== keywordId);
    this.saveSearchKeywords(businessId, updated);
  },
  toggleKeywordTarget(businessId: string, keywordId: string) {
    const list = this.getSearchKeywords(businessId);
    const updated = list.map(k => k.id === keywordId ? { ...k, isTargetRanking: !k.isTargetRanking } : k);
    this.saveSearchKeywords(businessId, updated);
  },
  autoExtractAndSaveKeywords(businessId: string, extractedKeywords: string[]): SearchKeyword[] {
    if (!extractedKeywords || extractedKeywords.length === 0) return [];
    const addedOrUpdated: SearchKeyword[] = [];
    for (const kw of extractedKeywords) {
      if (kw && kw.trim().length >= 3) {
        const item = this.addSearchKeyword(businessId, kw, 'AUTO_EXTRACTED', true);
        addedOrUpdated.push(item);
      }
    }
    return addedOrUpdated;
  }
};

/**
 * Generates a guaranteed unique slug by checking against both local cache and global Supabase database
 */
export async function generateGloballyUniqueSlug(baseName: string, existingLocalSlugs: string[] = []): Promise<string> {
  const baseSlug = baseName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || 'business';

  const existingSlugs = new Set<string>(existingLocalSlugs.map(s => s.toLowerCase()));

  if (isSupabaseConfigured && supabase) {
    try {
      const { data } = await supabase
        .from('businesses')
        .select('slug')
        .ilike('slug', `${baseSlug}%`);
      if (data && Array.isArray(data)) {
        data.forEach((row: { slug: string }) => {
          if (row?.slug) existingSlugs.add(row.slug.toLowerCase());
        });
      }
    } catch (err) {
      console.warn('Error checking global slug uniqueness in Supabase:', err);
    }
  }

  if (!existingSlugs.has(baseSlug)) {
    return baseSlug;
  }

  let counter = 1;
  while (existingSlugs.has(`${baseSlug}-${counter}`)) {
    counter++;
  }
  return `${baseSlug}-${counter}`;
}
