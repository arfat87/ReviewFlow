import React, { createContext, useContext, useState, useEffect } from 'react';
import { 
  Business, 
  BusinessSettings, 
  ReviewQuestion, 
  QrCampaign, 
  GoogleBusinessLocation, 
  BusinessCategory,
  BusinessStaff,
  ReviewDestination,
  PrivateFeedback,
  SyncedReview, 
  UserSubscription,
  SubscriptionTier,
  ReviewPlatform,
  SearchKeyword,
  KeywordSource
} from '../types';
import { localStore, isSupabaseConfigured, supabase, isLocalFallbackAllowed, generateGloballyUniqueSlug } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { INDUSTRY_QUESTION_PRESETS } from '../data/questionPresets';
import { generateGoogleReviewUrl, mapGoogleCategoryToBusinessCategory, disconnectGoogleBusiness } from '../lib/googleBusiness';
import { generateAutoReplyForReview, generateInstantCustomerReply } from '../lib/seoKeywords';
import { isValidUuid } from '../lib/validation';

const TIER_LIMIT_MAP: Record<SubscriptionTier, number> = {
  FREE: 30,
  STARTER: 200,
  PRO: 1000,
  ENTERPRISE: 999999,
};

interface BusinessContextType {
  businesses: Business[];
  currentBusiness: Business | null;
  settings: BusinessSettings | null;
  questions: ReviewQuestion[];
  campaigns: QrCampaign[];
  staff: BusinessStaff[];
  destinations: ReviewDestination[];
  privateFeedbacks: PrivateFeedback[];
  syncedReviews: SyncedReview[];
  searchKeywords: SearchKeyword[];
  subscription: UserSubscription | null;
  setCurrentBusinessId: (id: string) => void;
  addBusiness: (business: Omit<Business, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Business>;
  updateBusiness: (business: Business) => Promise<void>;
  updateSettings: (settings: BusinessSettings) => Promise<void>;
  connectGoogleLocation: (location: GoogleBusinessLocation, category?: BusinessCategory) => Promise<Business>;
  disconnectGoogleLocation: (businessId: string) => Promise<void>;
  refreshGoogleLocationData: (businessId: string) => Promise<void>;
  addQuestion: (question: Omit<ReviewQuestion, 'id'>) => Promise<void>;
  updateQuestion: (question: ReviewQuestion) => Promise<void>;
  deleteQuestion: (questionId: string) => Promise<void>;
  addCampaign: (name: string, locationTag?: string, staffId?: string) => Promise<QrCampaign>;
  addStaff: (name: string, roleTitle: string, email?: string, phone?: string) => Promise<BusinessStaff>;
  updateStaff: (staff: BusinessStaff) => Promise<void>;
  deleteStaff: (id: string) => Promise<void>;
  addDestination: (platform: ReviewPlatform, platformName: string, reviewUrl: string, isPrimary?: boolean) => Promise<ReviewDestination>;
  updateDestination: (destination: ReviewDestination) => Promise<void>;
  deleteDestination: (id: string) => Promise<void>;
  submitPrivateFeedback: (feedback: Omit<PrivateFeedback, 'id' | 'createdAt' | 'updatedAt' | 'status'>) => Promise<PrivateFeedback>;
  updateFeedbackStatus: (feedbackId: string, status: 'UNRESOLVED' | 'CONTACTED' | 'RESOLVED', notes?: string) => Promise<void>;
  replyToSyncedReview: (reviewId: string, replyComment: string) => Promise<void>;
  addSearchKeyword: (keyword: string, source?: KeywordSource, isTarget?: boolean) => Promise<SearchKeyword>;
  deleteSearchKeyword: (keywordId: string) => Promise<void>;
  toggleKeywordTarget: (keywordId: string) => Promise<void>;
  autoExtractAndSaveKeywords: (keywords: string[]) => Promise<SearchKeyword[]>;
  syncGoogleKeywords: () => Promise<SearchKeyword[]>;
  syncGoogleReviews: () => Promise<SyncedReview[]>;
  runAutoPilotReplies: () => Promise<number>;
  triggerInstantCustomerReply: (itemsMentioned?: string[], sentiment?: string, customerName?: string) => string;
  upgradeSubscription: (tier: SubscriptionTier) => Promise<void>;
  reloadBusinessData: () => void;
}

const BusinessContext = createContext<BusinessContextType | undefined>(undefined);

export const BusinessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [businesses, setBusinesses] = useState<Business[]>(() => {
    return isLocalFallbackAllowed ? localStore.getBusinesses() : [];
  });
  const [currentBusiness, setCurrentBusiness] = useState<Business | null>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? list[0] : null;
  });
  const [settings, setSettings] = useState<BusinessSettings | null>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? localStore.getSettings(list[0].id) : null;
  });
  const [questions, setQuestions] = useState<ReviewQuestion[]>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? localStore.getQuestions(list[0].id) : [];
  });
  const [campaigns, setCampaigns] = useState<QrCampaign[]>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? localStore.getCampaigns(list[0].id) : [];
  });
  const [staff, setStaff] = useState<BusinessStaff[]>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? localStore.getStaff(list[0].id) : [];
  });
  const [destinations, setDestinations] = useState<ReviewDestination[]>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? localStore.getReviewDestinations(list[0].id) : [];
  });
  const [privateFeedbacks, setPrivateFeedbacks] = useState<PrivateFeedback[]>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? localStore.getPrivateFeedbacks(list[0].id) : [];
  });
  const [syncedReviews, setSyncedReviews] = useState<SyncedReview[]>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? localStore.getSyncedReviews(list[0].id) : [];
  });
  const [searchKeywords, setSearchKeywords] = useState<SearchKeyword[]>(() => {
    const list = isLocalFallbackAllowed ? localStore.getBusinesses() : [];
    return list.length > 0 ? localStore.getSearchKeywords(list[0].id) : [];
  });
  const [subscription, setSubscription] = useState<UserSubscription | null>(() => {
    return user?.id ? localStore.getSubscription(user.id) : null;
  });

  // Load Initial Businesses and Subscription when user changes or mounts
  useEffect(() => {
    loadBusinesses();
    loadSubscription();
  }, [user?.id]);

  const loadSubscription = async () => {
    if (!user?.id) {
      setSubscription(null);
      return;
    }
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('subscriptions')
          .select('*')
          .eq('owner_id', user.id)
          .maybeSingle();
        if (!error && data) {
          const tier = (data.plan_tier || 'FREE') as SubscriptionTier;
          setSubscription({
            id: data.id,
            ownerId: data.owner_id,
            planTier: tier,
            status: data.status || 'ACTIVE',
            stripeCustomerId: data.stripe_customer_id,
            stripeSubscriptionId: data.stripe_subscription_id,
            currentPeriodEnd: data.current_period_end,
            monthlyReviewLimit: data.monthly_review_limit || TIER_LIMIT_MAP[tier] || 30,
            monthlyReviewsUsed: data.monthly_reviews_used || 0,
            createdAt: data.created_at,
            updatedAt: data.updated_at,
          });
          return;
        }
      } catch (err) {
        console.warn('Supabase subscription load warning:', err);
      }
    }
    if (isLocalFallbackAllowed) {
      setSubscription(localStore.getSubscription(user.id));
    }
  };

  const loadBusinesses = async () => {
    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase
          .from('businesses')
          .select('*')
          .order('created_at', { ascending: false });

        if (data && !error) {
          const mapped: Business[] = data.map((b: any) => ({
            id: b.id,
            ownerId: b.owner_id,
            name: b.name,
            slug: b.slug,
            category: b.category,
            description: b.description,
            address: b.address,
            phone: b.phone,
            websiteUrl: b.website_url,
            googleReviewUrl: b.google_review_url,
            logoUrl: b.logo_url,
            googleAccountResourceName: b.google_account_resource_name,
            googleLocationResourceName: b.google_location_resource_name,
            googlePlaceId: b.google_place_id,
            googleConnectedAt: b.google_connected_at,
            googleConnectionStatus: b.google_connection_status,
            googleLastSyncedAt: b.google_last_synced_at,
            createdAt: b.created_at,
            updatedAt: b.updated_at,
          }));

          setBusinesses(mapped);
          if (mapped.length > 0) {
            setCurrentBusiness(prev => {
              if (prev && mapped.some(m => m.id === prev.id)) {
                return mapped.find(m => m.id === prev.id)!;
              }
              return mapped[0];
            });
          } else {
            setCurrentBusiness(null);
          }
          return;
        }
      } catch (err) {
        console.warn('Supabase businesses load error:', err);
      }
    }

    if (isLocalFallbackAllowed) {
      const local = localStore.getBusinesses();
      setBusinesses(local);
      if (local.length > 0) {
        setCurrentBusiness(local[0]);
      }
    }
  };

  // When active business changes, load its questions, settings, campaigns
  useEffect(() => {
    if (!currentBusiness) {
      setSettings(null);
      setQuestions([]);
      setCampaigns([]);
      return;
    }
    const bId = currentBusiness.id;

    async function fetchRelations() {
      if (isSupabaseConfigured && supabase) {
        try {
          // 1. Settings
          const { data: sData } = await supabase
            .from('business_settings')
            .select('*')
            .eq('business_id', bId)
            .maybeSingle();

          if (sData) {
            setSettings({
              id: sData.id,
              businessId: sData.business_id,
              defaultTone: sData.default_tone || 'NATURAL',
              defaultLength: sData.default_length || 'MEDIUM',
              defaultLanguage: sData.default_language || 'en',
              allowToneSelection: sData.allow_tone_selection ?? true,
              allowLanguageSelection: sData.allow_language_selection ?? true,
              allowLengthSelection: sData.allow_length_selection ?? true,
              brandPrimaryColor: sData.brand_primary_color,
              brandAccentColor: sData.brand_accent_color,
              welcomeMessage: sData.welcome_message,
              thankYouMessage: sData.thank_you_message,
              enableDirectGoogleRedirect: sData.enable_direct_google_redirect ?? false,
              minQuestionsRequired: sData.min_questions_required ?? 1,
              enableNegativeFeedbackShield: sData.enable_negative_feedback_shield ?? true,
              managerAlertEmail: sData.manager_alert_email,
              managerAlertPhone: sData.manager_alert_phone,
              customStandeeTitle: sData.custom_standee_title,
              customStandeeSubtitle: sData.custom_standee_subtitle,
              allowMultiPlatformChoice: sData.allow_multi_platform_choice ?? true,
              enableAutoReply: sData.enable_auto_reply ?? true,
              autoReplyMode: sData.auto_reply_mode || 'ALL',
              autoReplyTone: sData.auto_reply_tone || 'NATURAL',
              autoReplyCustomSignature: sData.auto_reply_custom_signature,
              includeSeoKeywordsInReply: sData.include_seo_keywords_in_reply ?? true,
              enableInstantCustomerReply: sData.enable_instant_customer_reply ?? true,
              badReviewAutoReplyMode: sData.bad_review_auto_reply_mode || 'APPROVE_FIRST',
              targetSearchKeywords: Array.isArray(sData.target_search_keywords) ? sData.target_search_keywords : [],
            });
          }

          // 2. Questions
          const { data: qData } = await supabase
            .from('review_questions')
            .select('*')
            .eq('business_id', bId)
            .order('display_order', { ascending: true });

          if (qData) {
            setQuestions(qData.map((q: any) => ({
              id: q.id,
              businessId: q.business_id,
              category: q.category,
              questionText: q.question_text,
              questionType: q.question_type,
              options: Array.isArray(q.options) ? q.options : [],
              placeholderText: q.placeholder_text,
              displayOrder: q.display_order,
              isRequired: q.is_required,
              isActive: q.is_active,
            })));
          }

          // 3. Campaigns
          const { data: cData } = await supabase
            .from('qr_campaigns')
            .select('*')
            .eq('business_id', bId)
            .order('created_at', { ascending: false });

          if (cData) {
            setCampaigns(cData.map((c: any) => ({
              id: c.id,
              businessId: c.business_id,
              name: c.name,
              code: c.code,
              qrPayloadUrl: c.qr_payload_url,
              locationTag: c.location_tag,
              scansCount: c.scans_count || 0,
              sessionsStarted: c.sessions_started || 0,
              reviewsGenerated: c.reviews_generated || 0,
              reviewsCopied: c.reviews_copied || 0,
              googleClicks: c.google_clicks || 0,
              isActive: c.is_active,
              createdAt: c.created_at,
            })));
          }

          // 4. Staff
          const { data: sStaff } = await supabase
            .from('business_staff')
            .select('*')
            .eq('business_id', bId)
            .order('reviews_count', { ascending: false });

          if (sStaff) {
            setStaff(sStaff.map((s: any) => ({
              id: s.id,
              businessId: s.business_id,
              name: s.name,
              roleTitle: s.role_title,
              email: s.email,
              phone: s.phone,
              isActive: s.is_active,
              reviewsCount: s.reviews_count || 0,
              positiveReviewsCount: s.positive_reviews_count || 0,
              createdAt: s.created_at,
              updatedAt: s.updated_at,
            })));
          }

          // 5. Review Destinations
          const { data: dData } = await supabase
            .from('business_review_destinations')
            .select('*')
            .eq('business_id', bId)
            .order('display_order', { ascending: true });

          if (dData) {
            setDestinations(dData.map((d: any) => ({
              id: d.id,
              businessId: d.business_id,
              platform: d.platform,
              platformName: d.platform_name,
              reviewUrl: d.review_url,
              iconName: d.icon_name,
              isPrimary: d.is_primary,
              isActive: d.is_active,
              displayOrder: d.display_order,
              createdAt: d.created_at,
            })));
          }

          // 6. Private Feedbacks
          const { data: fbData } = await supabase
            .from('private_feedbacks')
            .select('*')
            .eq('business_id', bId)
            .order('created_at', { ascending: false });

          if (fbData) {
            setPrivateFeedbacks(fbData.map((f: any) => ({
              id: f.id,
              businessId: f.business_id,
              campaignId: f.campaign_id,
              customerName: f.customer_name,
              customerPhone: f.customer_phone,
              customerEmail: f.customer_email,
              feedbackText: f.feedback_text,
              sentiment: f.sentiment,
              status: f.status,
              resolutionNotes: f.resolution_notes,
              createdAt: f.created_at,
              updatedAt: f.updated_at,
            })));
          }

          // 7. Synced Reviews
          const { data: srData } = await supabase
            .from('synced_reviews')
            .select('*')
            .eq('business_id', bId)
            .order('review_date', { ascending: false });

          if (srData) {
            setSyncedReviews(srData.map((r: any) => ({
              id: r.id,
              businessId: r.business_id,
              platform: r.platform,
              externalReviewId: r.external_review_id,
              reviewerName: r.reviewer_name,
              reviewerAvatarUrl: r.reviewer_avatar_url,
              starRating: r.star_rating,
              comment: r.comment,
              reviewDate: r.review_date,
              replyComment: r.reply_comment,
              replyDate: r.reply_date,
              replyStatus: r.reply_status,
              sentiment: r.sentiment,
              createdAt: r.created_at,
              updatedAt: r.updated_at,
            })));
          }

          // 8. Search Keywords (SEO Booster)
          const { data: kwData } = await supabase
            .from('search_keywords')
            .select('*')
            .eq('business_id', bId)
            .order('occurrences', { ascending: false });

          if (kwData) {
            setSearchKeywords(kwData.map((k: any) => ({
              id: k.id,
              businessId: k.business_id,
              keyword: k.keyword,
              source: k.source,
              occurrences: k.occurrences || 1,
              isTargetRanking: k.is_target_ranking ?? true,
              monthlyImpressions: k.monthly_impressions ?? 0,
              googleMapsSynced: Boolean(k.google_maps_synced),
              trendDelta: k.trend_delta ?? 0,
              lastSeenAt: k.last_seen_at,
              createdAt: k.created_at,
            })));
          }
          return;
        } catch (err) {
          console.warn('Error fetching business relations:', err);
        }
      }

      if (isLocalFallbackAllowed) {
        setSettings(localStore.getSettings(bId));
        setQuestions(localStore.getQuestions(bId));
        setCampaigns(localStore.getCampaigns(bId));
        setStaff(localStore.getStaff(bId));
        setDestinations(localStore.getReviewDestinations(bId));
        setPrivateFeedbacks(localStore.getPrivateFeedbacks(bId));
        setSyncedReviews(localStore.getSyncedReviews(bId));
        setSearchKeywords(localStore.getSearchKeywords(bId));
      }
    }

    fetchRelations();
  }, [currentBusiness?.id]);

  const setCurrentBusinessId = (id: string) => {
    const found = businesses.find(b => b.id === id);
    if (found) {
      setCurrentBusiness(found);
    }
  };

  const addBusiness = async (data: Omit<Business, 'id' | 'createdAt' | 'updatedAt'>): Promise<Business> => {
    if (isSupabaseConfigured && supabase) {
      const { data: inserted, error } = await supabase.from('businesses').insert({
        owner_id: user?.id,
        name: data.name,
        slug: data.slug,
        category: data.category,
        description: data.description,
        address: data.address,
        phone: data.phone,
        website_url: data.websiteUrl,
        google_review_url: data.googleReviewUrl,
        logo_url: data.logoUrl,
        google_account_resource_name: data.googleAccountResourceName,
        google_location_resource_name: data.googleLocationResourceName,
        google_place_id: data.googlePlaceId,
        google_connected_at: data.googleConnectedAt,
        google_connection_status: data.googleConnectionStatus || 'DISCONNECTED',
        google_last_synced_at: data.googleLastSyncedAt,
      }).select('*').single();

      if (error) throw error;

      const newBiz: Business = {
        id: inserted.id,
        ownerId: inserted.owner_id,
        name: inserted.name,
        slug: inserted.slug,
        category: inserted.category,
        description: inserted.description,
        address: inserted.address,
        phone: inserted.phone,
        websiteUrl: inserted.website_url,
        googleReviewUrl: inserted.google_review_url,
        logoUrl: inserted.logo_url,
        googleAccountResourceName: inserted.google_account_resource_name,
        googleLocationResourceName: inserted.google_location_resource_name,
        googlePlaceId: inserted.google_place_id,
        googleConnectedAt: inserted.google_connected_at,
        googleConnectionStatus: inserted.google_connection_status,
        googleLastSyncedAt: inserted.google_last_synced_at,
        createdAt: inserted.created_at,
        updatedAt: inserted.updated_at,
      };

      // Create default settings row in Supabase
      const { data: setRow } = await supabase.from('business_settings').insert({
        business_id: newBiz.id,
        default_tone: 'NATURAL',
        default_length: 'MEDIUM',
        default_language: 'en',
      }).select('*').maybeSingle();

      if (setRow) {
        setSettings({
          id: setRow.id,
          businessId: newBiz.id,
          defaultTone: 'NATURAL',
          defaultLength: 'MEDIUM',
          defaultLanguage: 'en',
          allowToneSelection: true,
          allowLanguageSelection: true,
          allowLengthSelection: true,
          enableDirectGoogleRedirect: false,
          minQuestionsRequired: 1,
        });
      }

      // Create default starter campaign in Supabase
      const code = `QR-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      const qrPayloadUrl = `${window.location.origin}/review/${newBiz.slug}?campaign=${code}`;
      const { data: campRow } = await supabase.from('qr_campaigns').insert({
        business_id: newBiz.id,
        name: 'Main Counter QR',
        code,
        qr_payload_url: qrPayloadUrl,
        location_tag: 'Billing Counter',
      }).select('*').maybeSingle();

      if (campRow) {
        setCampaigns([{
          id: campRow.id,
          businessId: newBiz.id,
          name: campRow.name,
          code: campRow.code,
          qrPayloadUrl: campRow.qr_payload_url,
          locationTag: campRow.location_tag,
          scansCount: 0,
          sessionsStarted: 0,
          reviewsGenerated: 0,
          reviewsCopied: 0,
          googleClicks: 0,
          isActive: true,
          createdAt: campRow.created_at,
        }]);
      }

      const updated = [newBiz, ...businesses];
      setBusinesses(updated);
      setCurrentBusiness(newBiz);
      return newBiz;
    }

    if (!isLocalFallbackAllowed) {
      throw new Error('Supabase is required in production to add a business.');
    }

    // Local mode
    const newBiz: Business = {
      ...data,
      id: `biz_${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const updated = [...businesses, newBiz];
    setBusinesses(updated);
    setCurrentBusiness(newBiz);
    localStore.saveBusinesses(updated);

    const defaultSet: BusinessSettings = {
      id: `set_${newBiz.id}`,
      businessId: newBiz.id,
      defaultTone: 'NATURAL',
      defaultLength: 'MEDIUM',
      defaultLanguage: 'en',
      allowToneSelection: true,
      allowLanguageSelection: true,
      allowLengthSelection: true,
      brandPrimaryColor: '#4f46e5',
      brandAccentColor: '#f59e0b',
      enableDirectGoogleRedirect: false,
      minQuestionsRequired: 1,
    };
    localStore.saveSettings(defaultSet);
    setSettings(defaultSet);

    const defaultCamp: QrCampaign = {
      id: `camp_${Date.now()}`,
      businessId: newBiz.id,
      name: 'Main Counter QR',
      code: `QR-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      qrPayloadUrl: `${window.location.origin}/review/${newBiz.slug}`,
      locationTag: 'Billing Counter',
      scansCount: 0,
      sessionsStarted: 0,
      reviewsGenerated: 0,
      reviewsCopied: 0,
      googleClicks: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    localStore.saveCampaigns(newBiz.id, [defaultCamp]);
    setCampaigns([defaultCamp]);

    return newBiz;
  };

  const updateBusiness = async (b: Business) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('businesses').update({
        name: b.name,
        category: b.category,
        description: b.description,
        address: b.address,
        phone: b.phone,
        website_url: b.websiteUrl,
        google_review_url: b.googleReviewUrl,
        logo_url: b.logoUrl,
        google_account_resource_name: b.googleAccountResourceName,
        google_location_resource_name: b.googleLocationResourceName,
        google_place_id: b.googlePlaceId,
        google_connected_at: b.googleConnectedAt,
        google_connection_status: b.googleConnectionStatus,
        google_last_synced_at: b.googleLastSyncedAt,
        updated_at: new Date().toISOString(),
      }).eq('id', b.id);

      if (error) throw error;
    }

    const updated = businesses.map(item => item.id === b.id ? b : item);
    setBusinesses(updated);
    setCurrentBusiness(b);
    if (isLocalFallbackAllowed) {
      localStore.saveBusinesses(updated);
    }
  };

  const connectGoogleLocation = async (location: GoogleBusinessLocation, customCategory?: BusinessCategory): Promise<Business> => {
    const category = customCategory || mapGoogleCategoryToBusinessCategory(location.primaryCategory);
    const reviewUrl = location.googleReviewUrl || generateGoogleReviewUrl(location.placeId);
    const address = location.formattedAddress || (location.addressLines ? location.addressLines.join(', ') : '');

    // Check if location is already connected in existing businesses
    const existingBiz = businesses.find(b => b.googleLocationResourceName === location.name);
    if (existingBiz) {
      const updatedBiz: Business = {
        ...existingBiz,
        name: location.title || existingBiz.name,
        address: address || existingBiz.address,
        phone: location.primaryPhone || existingBiz.phone,
        websiteUrl: location.websiteUri || existingBiz.websiteUrl,
        googleReviewUrl: reviewUrl || existingBiz.googleReviewUrl,
        googlePlaceId: location.placeId || existingBiz.googlePlaceId,
        googleConnectedAt: existingBiz.googleConnectedAt || new Date().toISOString(),
        googleConnectionStatus: 'CONNECTED',
        googleLastSyncedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await updateBusiness(updatedBiz);
      setCurrentBusiness(updatedBiz);
      return updatedBiz;
    }

    // Create new business connected to this Google location with guaranteed unique slug
    const slug = await generateGloballyUniqueSlug(
      location.title,
      businesses.map(b => b.slug)
    );

    const newBizData: Omit<Business, 'id' | 'createdAt' | 'updatedAt'> = {
      ownerId: user?.id || 'dev_owner',
      name: location.title,
      slug,
      category,
      description: `Verified Google Business Profile: ${location.title}`,
      address,
      phone: location.primaryPhone,
      websiteUrl: location.websiteUri,
      googleReviewUrl: reviewUrl,
      googleLocationResourceName: location.name,
      googlePlaceId: location.placeId,
      googleConnectedAt: new Date().toISOString(),
      googleConnectionStatus: 'CONNECTED',
      googleLastSyncedAt: new Date().toISOString(),
    };

    const createdBiz = await addBusiness(newBizData);

    // Seed default questions from category preset
    const preset = INDUSTRY_QUESTION_PRESETS.find(p => p.category === category) || INDUSTRY_QUESTION_PRESETS[0];
    if (preset && preset.questions && preset.questions.length > 0) {
      for (let i = 0; i < preset.questions.length; i++) {
        const q = preset.questions[i];
        await addQuestion({
          businessId: createdBiz.id,
          category: createdBiz.category,
          questionText: q.questionText,
          questionType: q.questionType,
          options: q.options || [],
          placeholderText: q.placeholderText || '',
          displayOrder: i + 1,
          isRequired: q.isRequired ?? true,
          isActive: true,
        });
      }
    }

    setCurrentBusiness(createdBiz);
    return createdBiz;
  };

  const disconnectGoogleLocation = async (businessId: string): Promise<void> => {
    const target = businesses.find(b => b.id === businessId);
    if (!target) return;

    const updatedTarget: Business = {
      ...target,
      googleConnectionStatus: 'DISCONNECTED',
      googleLastSyncedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        await disconnectGoogleBusiness(businessId);
      } catch (e) {
        console.warn('Disconnect edge function call fallback:', e);
      }
    }

    await updateBusiness(updatedTarget);
  };

  const refreshGoogleLocationData = async (businessId: string): Promise<void> => {
    const target = businesses.find(b => b.id === businessId);
    if (!target) return;

    const now = new Date().toISOString();
    const updatedTarget: Business = {
      ...target,
      googleLastSyncedAt: now,
      updatedAt: now,
    };

    await updateBusiness(updatedTarget);
  };


  const updateSettings = async (s: BusinessSettings) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('business_settings').upsert({
        business_id: s.businessId,
        default_tone: s.defaultTone,
        default_length: s.defaultLength,
        default_language: s.defaultLanguage,
        allow_tone_selection: s.allowToneSelection,
        allow_language_selection: s.allowLanguageSelection,
        allow_length_selection: s.allowLengthSelection,
        brand_primary_color: s.brandPrimaryColor || null,
        brand_accent_color: s.brandAccentColor || null,
        welcome_message: s.welcomeMessage || null,
        thank_you_message: s.thankYouMessage || null,
        enable_direct_google_redirect: s.enableDirectGoogleRedirect,
        min_questions_required: s.minQuestionsRequired,
        enable_negative_feedback_shield: s.enableNegativeFeedbackShield ?? true,
        manager_alert_email: s.managerAlertEmail || null,
        manager_alert_phone: s.managerAlertPhone || null,
        custom_standee_title: s.customStandeeTitle || null,
        custom_standee_subtitle: s.customStandeeSubtitle || null,
        allow_multi_platform_choice: s.allowMultiPlatformChoice ?? true,
        enable_auto_reply: s.enableAutoReply ?? true,
        auto_reply_mode: s.autoReplyMode || 'ALL',
        auto_reply_tone: s.autoReplyTone || 'NATURAL',
        auto_reply_custom_signature: s.autoReplyCustomSignature || null,
        include_seo_keywords_in_reply: s.includeSeoKeywordsInReply ?? true,
        enable_instant_customer_reply: s.enableInstantCustomerReply ?? true,
        bad_review_auto_reply_mode: s.badReviewAutoReplyMode || 'APPROVE_FIRST',
        target_search_keywords: s.targetSearchKeywords || [],
        updated_at: new Date().toISOString(),
      }, { onConflict: 'business_id' });

      if (error) throw error;
    }

    setSettings(s);
    if (isLocalFallbackAllowed) {
      localStore.saveSettings(s);
    }
  };

  const addQuestion = async (q: Omit<ReviewQuestion, 'id'>) => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      const { data: newQ, error } = await supabase.from('review_questions').insert({
        business_id: currentBusiness.id,
        category: q.category,
        question_text: q.questionText,
        question_type: q.questionType,
        options: q.options,
        placeholder_text: q.placeholderText,
        display_order: q.displayOrder,
        is_required: q.isRequired,
        is_active: q.isActive,
      }).select('*').single();

      if (error) throw error;

      const created: ReviewQuestion = {
        id: newQ.id,
        businessId: newQ.business_id,
        category: newQ.category,
        questionText: newQ.question_text,
        questionType: newQ.question_type,
        options: Array.isArray(newQ.options) ? newQ.options : [],
        placeholderText: newQ.placeholder_text,
        displayOrder: newQ.display_order,
        isRequired: newQ.is_required,
        isActive: newQ.is_active,
      };

      setQuestions(prev => [...prev, created]);
      return;
    }

    const newQ: ReviewQuestion = {
      ...q,
      id: `q_${Date.now()}`,
    };
    const updated = [...questions, newQ];
    setQuestions(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveQuestions(currentBusiness.id, updated);
    }
  };

  const updateQuestion = async (q: ReviewQuestion) => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('review_questions').update({
        question_text: q.questionText,
        question_type: q.questionType,
        options: q.options,
        placeholder_text: q.placeholderText,
        display_order: q.displayOrder,
        is_required: q.isRequired,
        is_active: q.isActive,
      }).eq('id', q.id);

      if (error) throw error;
    }

    const updated = questions.map(item => item.id === q.id ? q : item);
    setQuestions(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveQuestions(currentBusiness.id, updated);
    }
  };

  const deleteQuestion = async (questionId: string) => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('review_questions').delete().eq('id', questionId);
      if (error) throw error;
    }

    const updated = questions.filter(item => item.id !== questionId);
    setQuestions(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveQuestions(currentBusiness.id, updated);
    }
  };

  const addCampaign = async (name: string, locationTag?: string, staffId?: string): Promise<QrCampaign> => {
    if (!currentBusiness) throw new Error('No business selected');
    const code = `QR-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const qrPayloadUrl = `${window.location.origin}/review/${currentBusiness.slug}?campaign=${code}`;

    if (isSupabaseConfigured && supabase) {
      const { data: newC, error } = await supabase.from('qr_campaigns').insert({
        business_id: currentBusiness.id,
        name,
        code,
        qr_payload_url: qrPayloadUrl,
        location_tag: locationTag,
        staff_id: staffId || null,
      }).select('*').single();

      if (error) throw error;

      const created: QrCampaign = {
        id: newC.id,
        businessId: newC.business_id,
        name: newC.name,
        code: newC.code,
        qrPayloadUrl: newC.qr_payload_url,
        locationTag: newC.location_tag,
        staffId: newC.staff_id,
        scansCount: 0,
        sessionsStarted: 0,
        reviewsGenerated: 0,
        reviewsCopied: 0,
        googleClicks: 0,
        isActive: newC.is_active,
        createdAt: newC.created_at,
      };

      setCampaigns(prev => [created, ...prev]);
      return created;
    }

    const newCamp: QrCampaign = {
      id: `camp_${Date.now()}`,
      businessId: currentBusiness.id,
      name,
      code,
      qrPayloadUrl,
      locationTag,
      staffId,
      scansCount: 0,
      sessionsStarted: 0,
      reviewsGenerated: 0,
      reviewsCopied: 0,
      googleClicks: 0,
      isActive: true,
      createdAt: new Date().toISOString(),
    };
    const updated = [newCamp, ...campaigns];
    setCampaigns(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveCampaigns(currentBusiness.id, updated);
    }
    return newCamp;
  };

  // --- Staff Actions ---
  const addStaff = async (name: string, roleTitle: string, email?: string, phone?: string): Promise<BusinessStaff> => {
    if (!currentBusiness) throw new Error('No business selected');

    if (isSupabaseConfigured && supabase) {
      const { data: inserted, error } = await supabase.from('business_staff').insert({
        business_id: currentBusiness.id,
        name,
        role_title: roleTitle,
        email: email || null,
        phone: phone || null,
        is_active: true,
      }).select('*').single();

      if (error) throw error;

      const newStaff: BusinessStaff = {
        id: inserted.id,
        businessId: inserted.business_id,
        name: inserted.name,
        roleTitle: inserted.role_title,
        email: inserted.email || undefined,
        phone: inserted.phone || undefined,
        isActive: inserted.is_active,
        reviewsCount: inserted.reviews_count || 0,
        positiveReviewsCount: inserted.positive_reviews_count || 0,
        createdAt: inserted.created_at,
        updatedAt: inserted.updated_at,
      };

      const updated = [newStaff, ...staff];
      setStaff(updated);
      if (isLocalFallbackAllowed) {
        localStore.saveStaff(currentBusiness.id, updated);
      }
      return newStaff;
    }

    const newStaff: BusinessStaff = {
      id: `staff_${Date.now()}`,
      businessId: currentBusiness.id,
      name,
      roleTitle,
      email,
      phone,
      isActive: true,
      reviewsCount: 0,
      positiveReviewsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newStaff, ...staff];
    setStaff(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveStaff(currentBusiness.id, updated);
    }
    return newStaff;
  };

  const updateStaff = async (staffMember: BusinessStaff): Promise<void> => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('business_staff').update({
        name: staffMember.name,
        role_title: staffMember.roleTitle,
        email: staffMember.email || null,
        phone: staffMember.phone || null,
        is_active: staffMember.isActive,
        reviews_count: staffMember.reviewsCount,
        positive_reviews_count: staffMember.positiveReviewsCount,
        updated_at: new Date().toISOString(),
      }).eq('id', staffMember.id);

      if (error) throw error;
    }

    const updated = staff.map(s => s.id === staffMember.id ? staffMember : s);
    setStaff(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveStaff(currentBusiness.id, updated);
    }
  };

  const deleteStaff = async (id: string): Promise<void> => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('business_staff').delete().eq('id', id);
      if (error) throw error;
    }

    const updated = staff.filter(s => s.id !== id);
    setStaff(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveStaff(currentBusiness.id, updated);
    }
  };

  // --- Review Destinations Actions ---
  const addDestination = async (platform: ReviewPlatform, platformName: string, reviewUrl: string, isPrimary = false): Promise<ReviewDestination> => {
    if (!currentBusiness) throw new Error('No business selected');

    if (isSupabaseConfigured && supabase) {
      const { data: inserted, error } = await supabase.from('business_review_destinations').insert({
        business_id: currentBusiness.id,
        platform,
        platform_name: platformName,
        review_url: reviewUrl,
        is_primary: isPrimary,
        is_active: true,
        display_order: destinations.length + 1,
      }).select('*').single();

      if (error) throw error;

      const newDest: ReviewDestination = {
        id: inserted.id,
        businessId: inserted.business_id,
        platform: inserted.platform,
        platformName: inserted.platform_name,
        reviewUrl: inserted.review_url,
        iconName: inserted.icon_name || undefined,
        isPrimary: inserted.is_primary,
        isActive: inserted.is_active,
        displayOrder: inserted.display_order,
        createdAt: inserted.created_at,
      };

      const updated = [...destinations, newDest];
      setDestinations(updated);
      if (isLocalFallbackAllowed) {
        localStore.saveReviewDestinations(currentBusiness.id, updated);
      }
      return newDest;
    }

    const newDest: ReviewDestination = {
      id: `dest_${Date.now()}`,
      businessId: currentBusiness.id,
      platform,
      platformName,
      reviewUrl,
      isPrimary,
      isActive: true,
      displayOrder: destinations.length + 1,
      createdAt: new Date().toISOString(),
    };
    const updated = [...destinations, newDest];
    setDestinations(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveReviewDestinations(currentBusiness.id, updated);
    }
    return newDest;
  };

  const updateDestination = async (destination: ReviewDestination): Promise<void> => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('business_review_destinations').update({
        platform: destination.platform,
        platform_name: destination.platformName,
        review_url: destination.reviewUrl,
        is_primary: destination.isPrimary,
        is_active: destination.isActive,
        display_order: destination.displayOrder,
      }).eq('id', destination.id);

      if (error) throw error;
    }

    const updated = destinations.map(d => d.id === destination.id ? destination : d);
    setDestinations(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveReviewDestinations(currentBusiness.id, updated);
    }
  };

  const deleteDestination = async (id: string): Promise<void> => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('business_review_destinations').delete().eq('id', id);
      if (error) throw error;
    }

    const updated = destinations.filter(d => d.id !== id);
    setDestinations(updated);
    if (isLocalFallbackAllowed) {
      localStore.saveReviewDestinations(currentBusiness.id, updated);
    }
  };

  // --- Private Feedback Deflection Actions ---
  const submitPrivateFeedback = async (feedback: Omit<PrivateFeedback, 'id' | 'createdAt' | 'updatedAt' | 'status'>): Promise<PrivateFeedback> => {
    const safeCampaignUuid = feedback.campaignId && isValidUuid(feedback.campaignId) ? feedback.campaignId : null;

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: inserted, error } = await supabase.from('private_feedbacks').insert({
          business_id: feedback.businessId,
          campaign_id: safeCampaignUuid,
          customer_name: feedback.customerName || null,
          customer_phone: feedback.customerPhone || null,
          customer_email: feedback.customerEmail || null,
          feedback_text: feedback.feedbackText,
          sentiment: feedback.sentiment || 'critical',
          status: 'UNRESOLVED',
        }).select('*').single();

        if (!error && inserted) {
          const newFb: PrivateFeedback = {
            id: inserted.id,
            businessId: inserted.business_id,
            campaignId: inserted.campaign_id,
            customerName: inserted.customer_name,
            customerPhone: inserted.customer_phone,
            customerEmail: inserted.customer_email,
            feedbackText: inserted.feedback_text,
            sentiment: inserted.sentiment,
            status: inserted.status,
            resolutionNotes: inserted.resolution_notes,
            createdAt: inserted.created_at,
            updatedAt: inserted.updated_at,
          };
          setPrivateFeedbacks(prev => [newFb, ...prev]);
          if (isLocalFallbackAllowed) {
            localStore.savePrivateFeedback(newFb);
          }

          // Best-effort manager alert dispatch via Edge Function
          supabase.functions.invoke('send-manager-alert', {
            body: {
              businessId: feedback.businessId,
              feedbackId: inserted.id,
              customerName: feedback.customerName,
              customerPhone: feedback.customerPhone,
              feedbackText: feedback.feedbackText,
              sentiment: feedback.sentiment || 'critical',
            },
          }).catch(() => {});

          return newFb;
        } else if (error) {
          console.warn('Supabase private feedback insert error, falling back to localStore:', error);
        }
      } catch (err) {
        console.warn('Network error submitting private feedback to Supabase:', err);
      }
    }

    const newFb: PrivateFeedback = {
      ...feedback,
      campaignId: safeCampaignUuid || undefined,
      id: `fb_${Date.now()}`,
      status: 'UNRESOLVED',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    const updated = [newFb, ...privateFeedbacks];
    setPrivateFeedbacks(updated);
    if (isLocalFallbackAllowed) {
      localStore.savePrivateFeedback(newFb);
    }
    return newFb;
  };

  const updateFeedbackStatus = async (feedbackId: string, status: 'UNRESOLVED' | 'CONTACTED' | 'RESOLVED', notes?: string): Promise<void> => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('private_feedbacks').update({
        status,
        resolution_notes: notes !== undefined ? notes : null,
        updated_at: new Date().toISOString(),
      }).eq('id', feedbackId);

      if (error) console.warn('Error updating feedback status in Supabase:', error);
    }

    const updated = privateFeedbacks.map(f => f.id === feedbackId ? {
      ...f,
      status,
      resolutionNotes: notes !== undefined ? notes : f.resolutionNotes,
      updatedAt: new Date().toISOString()
    } : f);
    setPrivateFeedbacks(updated);
    if (isLocalFallbackAllowed) {
      localStore.updatePrivateFeedback(feedbackId, { status, resolutionNotes: notes }, currentBusiness.id);
    }
  };

  // --- Synced Reviews & AI Replies Actions ---
  const replyToSyncedReview = async (reviewId: string, replyComment: string): Promise<void> => {
    if (!currentBusiness) return;
    const target = syncedReviews.find(r => r.id === reviewId);

    if (isSupabaseConfigured && supabase) {
      // Publish live to Google Business Profile if connected
      if (target && target.platform === 'GOOGLE' && currentBusiness.googleConnectionStatus === 'CONNECTED') {
        supabase.functions.invoke('google-business', {
          body: {
            action: 'post-review-reply',
            businessId: currentBusiness.id,
            reviewId,
            externalReviewId: target.externalReviewId,
            replyComment,
          },
        }).catch(console.warn);
      }

      const { error } = await supabase.from('synced_reviews').update({
        reply_comment: replyComment,
        reply_date: new Date().toISOString(),
        reply_status: 'REPLIED',
        updated_at: new Date().toISOString(),
      }).eq('id', reviewId);

      if (error) console.warn('Error replying to review in Supabase:', error);
    }

    const updated = syncedReviews.map(r => r.id === reviewId ? {
      ...r,
      replyComment,
      replyDate: new Date().toISOString(),
      replyStatus: 'REPLIED' as const,
      updatedAt: new Date().toISOString()
    } : r);
    setSyncedReviews(updated);
    if (isLocalFallbackAllowed) {
      localStore.updateSyncedReviewReply(currentBusiness.id, reviewId, replyComment);
    }
  };

  // --- Search Keywords & SEO Booster Actions ---
  const addSearchKeyword = async (keyword: string, source: KeywordSource = 'MANUAL', isTarget = true): Promise<SearchKeyword> => {
    if (!currentBusiness) throw new Error('No business selected');
    const trimmed = keyword.trim();

    if (isSupabaseConfigured && supabase) {
      try {
        const { data: existing } = await supabase
          .from('search_keywords')
          .select('*')
          .eq('business_id', currentBusiness.id)
          .ilike('keyword', trimmed)
          .maybeSingle();

        if (existing) {
          const { data: updatedKw } = await supabase
            .from('search_keywords')
            .update({
              occurrences: (existing.occurrences || 1) + 1,
              last_seen_at: new Date().toISOString(),
              is_target_ranking: isTarget ? true : existing.is_target_ranking,
            })
            .eq('id', existing.id)
            .select('*')
            .single();

          if (updatedKw) {
            const mapped: SearchKeyword = {
              id: updatedKw.id,
              businessId: updatedKw.business_id,
              keyword: updatedKw.keyword,
              source: updatedKw.source,
              occurrences: updatedKw.occurrences,
              isTargetRanking: updatedKw.is_target_ranking,
              lastSeenAt: updatedKw.last_seen_at,
              createdAt: updatedKw.created_at,
            };
            setSearchKeywords(prev => prev.map(k => k.id === mapped.id ? mapped : k));
            return mapped;
          }
        } else {
          const { data: newKw } = await supabase
            .from('search_keywords')
            .insert({
              business_id: currentBusiness.id,
              keyword: trimmed,
              source,
              occurrences: 1,
              is_target_ranking: isTarget,
            })
            .select('*')
            .single();

          if (newKw) {
            const mapped: SearchKeyword = {
              id: newKw.id,
              businessId: newKw.business_id,
              keyword: newKw.keyword,
              source: newKw.source,
              occurrences: newKw.occurrences,
              isTargetRanking: newKw.is_target_ranking,
              lastSeenAt: newKw.last_seen_at,
              createdAt: newKw.created_at,
            };
            setSearchKeywords(prev => [mapped, ...prev]);
            return mapped;
          }
        }
      } catch (err) {
        console.warn('Network error interacting with search_keywords on Supabase:', err);
      }
    }

    const created = localStore.addSearchKeyword(currentBusiness.id, keyword, source, isTarget);
    setSearchKeywords(localStore.getSearchKeywords(currentBusiness.id));
    return created;
  };

  const deleteSearchKeyword = async (keywordId: string): Promise<void> => {
    if (!currentBusiness) return;

    if (isSupabaseConfigured && supabase) {
      await supabase.from('search_keywords').delete().eq('id', keywordId);
      setSearchKeywords(prev => prev.filter(k => k.id !== keywordId));
    }

    localStore.deleteSearchKeyword(currentBusiness.id, keywordId);
    if (!isSupabaseConfigured) {
      setSearchKeywords(localStore.getSearchKeywords(currentBusiness.id));
    }
  };

  const toggleKeywordTarget = async (keywordId: string): Promise<void> => {
    if (!currentBusiness) return;
    const current = searchKeywords.find(k => k.id === keywordId);

    if (isSupabaseConfigured && supabase && current) {
      await supabase
        .from('search_keywords')
        .update({ is_target_ranking: !current.isTargetRanking })
        .eq('id', keywordId);

      setSearchKeywords(prev => prev.map(k => k.id === keywordId ? { ...k, isTargetRanking: !k.isTargetRanking } : k));
    }

    localStore.toggleKeywordTarget(currentBusiness.id, keywordId);
    if (!isSupabaseConfigured) {
      setSearchKeywords(localStore.getSearchKeywords(currentBusiness.id));
    }
  };

  const autoExtractAndSaveKeywords = async (keywords: string[]): Promise<SearchKeyword[]> => {
    if (!currentBusiness || !keywords || keywords.length === 0) return [];
    const addedList: SearchKeyword[] = [];
    for (const kw of keywords) {
      if (kw && kw.trim().length >= 3) {
        const item = await addSearchKeyword(kw.trim(), 'AUTO_EXTRACTED', true);
        addedList.push(item);
      }
    }
    return addedList;
  };

  const syncGoogleKeywords = async (): Promise<SearchKeyword[]> => {
    if (!currentBusiness) return [];

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.functions.invoke('google-business', {
          body: { action: 'sync-search-keywords', businessId: currentBusiness.id },
        });
        if (!error && Array.isArray(data?.keywords)) {
          const mapped: SearchKeyword[] = data.keywords.map((k: any) => ({
            id: k.id,
            businessId: k.business_id || currentBusiness.id,
            keyword: k.keyword,
            source: k.source || 'GOOGLE_MAPS_INSIGHTS',
            occurrences: k.occurrences || 1,
            isTargetRanking: k.is_target_ranking ?? true,
            monthlyImpressions: k.monthly_impressions ?? 0,
            googleMapsSynced: true,
            trendDelta: k.trend_delta ?? 0,
            lastSeenAt: k.last_seen_at || new Date().toISOString(),
            createdAt: k.created_at || new Date().toISOString(),
          }));
          setSearchKeywords(mapped);
          return mapped;
        }
      } catch (err) {
        console.warn('Google Maps keywords sync fallback:', err);
      }
    }

    // Category-aware realistic Google Maps Search Insights sync for local dev/preview
    const insightsByCategory: Record<string, Array<{ keyword: string; impressions: number; delta: number }>> = {
      RESTAURANT: [
        { keyword: 'Best Dum Biryani Near Me', impressions: 1840, delta: 24 },
        { keyword: 'Family Restaurant Open Now', impressions: 1420, delta: 18 },
        { keyword: 'Authentic Tandoor Kebabs', impressions: 960, delta: 12 },
        { keyword: 'Late Night Dining Cafe', impressions: 710, delta: 9 },
      ],
      SALON: [
        { keyword: 'Best Keratin Hair Spa Near Me', impressions: 1290, delta: 21 },
        { keyword: 'Balayage Hair Salon', impressions: 940, delta: 15 },
        { keyword: 'Bridal Makeup Studio', impressions: 820, delta: 11 },
      ],
      HEALTHCARE: [
        { keyword: 'Painless Dental Clinic Near Me', impressions: 1650, delta: 19 },
        { keyword: 'Emergency Dentist Open Today', impressions: 1120, delta: 14 },
      ],
      HOTEL: [
        { keyword: 'Boutique Hotel Near City Center', impressions: 2150, delta: 27 },
        { keyword: 'Weekend Staycation Suites', impressions: 980, delta: 16 },
      ],
    };
    const pool = insightsByCategory[currentBusiness.category] || insightsByCategory.RESTAURANT;
    const now = new Date().toISOString();

    const currentList = [...searchKeywords];
    for (const item of pool) {
      const idx = currentList.findIndex(k => k.keyword.toLowerCase() === item.keyword.toLowerCase());
      if (idx >= 0) {
        currentList[idx] = {
          ...currentList[idx],
          source: 'GOOGLE_MAPS_INSIGHTS',
          monthlyImpressions: item.impressions,
          googleMapsSynced: true,
          trendDelta: item.delta,
          lastSeenAt: now,
        };
      } else {
        currentList.unshift({
          id: `kw_gmb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          businessId: currentBusiness.id,
          keyword: item.keyword,
          source: 'GOOGLE_MAPS_INSIGHTS',
          occurrences: Math.max(12, Math.round(item.impressions / 45)),
          isTargetRanking: true,
          monthlyImpressions: item.impressions,
          googleMapsSynced: true,
          trendDelta: item.delta,
          lastSeenAt: now,
          createdAt: now,
        });
      }
    }

    setSearchKeywords(currentList);
    if (isLocalFallbackAllowed) {
      localStore.saveSearchKeywords(currentBusiness.id, currentList);
    }
    return currentList;
  };

  const syncGoogleReviews = async (): Promise<SyncedReview[]> => {
    if (!currentBusiness) return [];

    if (isSupabaseConfigured && supabase) {
      try {
        const { data, error } = await supabase.functions.invoke('google-business', {
          body: { action: 'sync-reviews', businessId: currentBusiness.id },
        });
        if (!error && Array.isArray(data?.reviews)) {
          const mapped: SyncedReview[] = data.reviews.map((r: any) => ({
            id: r.id,
            businessId: r.business_id,
            platform: r.platform || 'GOOGLE',
            externalReviewId: r.external_review_id,
            reviewerName: r.reviewer_name,
            reviewerAvatarUrl: r.reviewer_avatar_url,
            starRating: r.star_rating,
            comment: r.comment,
            reviewDate: r.review_date,
            replyComment: r.reply_comment,
            replyDate: r.reply_date,
            replyStatus: r.reply_status || 'PENDING_REPLY',
            sentiment: r.sentiment || (r.star_rating >= 4 ? 'positive' : 'critical'),
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          }));
          setSyncedReviews(mapped);
          return mapped;
        }
      } catch (err) {
        console.warn('Google reviews sync fallback:', err);
      }
    }

    // Local dev simulator: adds a fresh 5-star and 1-star Google review if not already synced
    const now = new Date().toISOString();
    const freshSamples: SyncedReview[] = [
      {
        id: `sr_sync_pos_${currentBusiness.id}`,
        businessId: currentBusiness.id,
        platform: 'GOOGLE',
        externalReviewId: `g_sync_pos_${currentBusiness.id}`,
        reviewerName: 'Meera Krishnan',
        starRating: 5,
        comment: `Hands down the best experience at ${currentBusiness.name}! Prompt staff and top-notch quality.`,
        reviewDate: now,
        replyStatus: 'PENDING_REPLY',
        sentiment: 'positive',
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `sr_sync_crit_${currentBusiness.id}`,
        businessId: currentBusiness.id,
        platform: 'GOOGLE',
        externalReviewId: `g_sync_crit_${currentBusiness.id}`,
        reviewerName: 'Devansh Joshi',
        starRating: 1,
        comment: 'Waited 35 minutes past our promised time and the order came out lukewarm. Expected much better.',
        reviewDate: now,
        replyStatus: 'PENDING_REPLY',
        sentiment: 'critical',
        createdAt: now,
        updatedAt: now,
      },
    ];

    const merged = [...syncedReviews];
    for (const sample of freshSamples) {
      if (!merged.some(r => r.externalReviewId === sample.externalReviewId)) {
        merged.unshift(sample);
      }
    }

    setSyncedReviews(merged);
    if (isLocalFallbackAllowed) {
      localStore.saveSyncedReviews(currentBusiness.id, merged);
    }
    return merged;
  };

  const runAutoPilotReplies = async (): Promise<number> => {
    if (!currentBusiness) return 0;
    const priorityGoogleMapsKeywords = searchKeywords
      .filter(k => k.isTargetRanking && (k.source === 'GOOGLE_MAPS_INSIGHTS' || k.googleMapsSynced))
      .map(k => k.keyword);
    const targetKws = searchKeywords
      .filter(k => k.isTargetRanking)
      .map(k => k.keyword);

    const badReviewPolicy = settings?.badReviewAutoReplyMode || 'APPROVE_FIRST';
    const managerContact = settings?.managerAlertPhone || settings?.managerAlertEmail || currentBusiness.phone;

    const pending = syncedReviews.filter(r => r.replyStatus === 'PENDING_REPLY');
    if (pending.length === 0) return 0;

    let count = 0;
    const now = new Date().toISOString();
    const updated: SyncedReview[] = [];

    for (const r of syncedReviews) {
      if (r.replyStatus !== 'PENDING_REPLY') {
        updated.push(r);
        continue;
      }

      // Respect Bad-Review Safety Policy for 1-3 star reviews
      const isBadReview = r.starRating <= 3;
      if (isBadReview && badReviewPolicy !== 'AUTO_POST') {
        updated.push(r);
        continue;
      }

      const result = generateAutoReplyForReview({
        review: r,
        businessName: currentBusiness.name,
        targetKeywords: targetKws,
        priorityGoogleMapsKeywords,
        signature: settings?.autoReplyCustomSignature || `Management & ${currentBusiness.name} Team`,
        tone: settings?.autoReplyTone || 'NATURAL',
        includeKeywords: settings?.includeSeoKeywordsInReply ?? true,
        managerContact,
      });

      count++;

      // Persist reply to Supabase if configured
      if (isSupabaseConfigured && supabase) {
        try {
          await supabase.from('synced_reviews').update({
            reply_comment: result.replyText,
            reply_date: now,
            reply_status: 'REPLIED',
            updated_at: now,
          }).eq('id', r.id);

          if (r.platform === 'GOOGLE' && currentBusiness.googleConnectionStatus === 'CONNECTED') {
            supabase.functions.invoke('google-business', {
              body: {
                action: 'post-review-reply',
                businessId: currentBusiness.id,
                reviewId: r.id,
                externalReviewId: r.externalReviewId,
                replyComment: result.replyText,
              },
            }).catch(() => {});
          }
        } catch (err) {
          console.warn('Supabase auto-pilot reply persist warning:', err);
        }
      }

      if (isLocalFallbackAllowed) {
        localStore.updateSyncedReviewReply(currentBusiness.id, r.id, result.replyText);
      }

      updated.push({
        ...r,
        replyComment: result.replyText,
        replyDate: now,
        replyStatus: 'REPLIED',
        isAutoReplied: true,
        replyKeywordsUsed: result.keywordsUsed,
        updatedAt: now,
      });
    }

    setSyncedReviews(updated);
    return count;
  };

  const triggerInstantCustomerReply = (itemsMentioned: string[] = [], sentiment = 'positive', customerName?: string): string => {
    if (!currentBusiness) return '';
    return generateInstantCustomerReply({
      businessName: currentBusiness.name,
      itemsMentioned,
      sentiment,
      customerName,
      signature: settings?.autoReplyCustomSignature || 'Chef & The Limra Team',
      language: settings?.defaultLanguage || 'en',
    });
  };

  // --- Subscription Actions ---
  const upgradeSubscription = async (tier: SubscriptionTier): Promise<void> => {
    if (!user?.id) return;
    const limit = TIER_LIMIT_MAP[tier] || 30;
    const newSub: UserSubscription = {
      id: subscription?.id || `sub_${user.id}`,
      ownerId: user.id,
      planTier: tier,
      status: 'ACTIVE',
      monthlyReviewLimit: limit,
      monthlyReviewsUsed: subscription?.monthlyReviewsUsed || 0,
      currentPeriodEnd: new Date(Date.now() + 30 * 86400000).toISOString(),
      createdAt: subscription?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      try {
        const { error } = await supabase.from('subscriptions').upsert({
          owner_id: user.id,
          plan_tier: tier,
          status: 'ACTIVE',
          monthly_review_limit: limit,
          monthly_reviews_used: newSub.monthlyReviewsUsed,
          current_period_end: newSub.currentPeriodEnd,
          updated_at: new Date().toISOString(),
        }, { onConflict: 'owner_id' });

        if (error) console.warn('Supabase subscriptions upsert warning:', error);
      } catch (err) {
        console.warn('Network error updating subscription in Supabase:', err);
      }
    }

    setSubscription(newSub);
    if (isLocalFallbackAllowed) {
      localStore.saveSubscription(newSub);
    }
  };

  const reloadBusinessData = () => {
    loadBusinesses();
    loadSubscription();
  };

  return (
    <BusinessContext.Provider
      value={{
        businesses,
        currentBusiness,
        settings,
        questions,
        campaigns,
        staff,
        destinations,
        privateFeedbacks,
        syncedReviews,
        searchKeywords,
        subscription,
        setCurrentBusinessId,
        addBusiness,
        updateBusiness,
        updateSettings,
        connectGoogleLocation,
        disconnectGoogleLocation,
        refreshGoogleLocationData,
        addQuestion,
        updateQuestion,
        deleteQuestion,
        addCampaign,
        addStaff,
        updateStaff,
        deleteStaff,
        addDestination,
        updateDestination,
        deleteDestination,
        submitPrivateFeedback,
        updateFeedbackStatus,
        replyToSyncedReview,
        addSearchKeyword,
        deleteSearchKeyword,
        toggleKeywordTarget,
        autoExtractAndSaveKeywords,
        syncGoogleKeywords,
        syncGoogleReviews,
        runAutoPilotReplies,
        triggerInstantCustomerReply,
        upgradeSubscription,
        reloadBusinessData,
      }}
    >
      {children}
    </BusinessContext.Provider>
  );
};

export const useBusiness = () => {
  const context = useContext(BusinessContext);
  if (!context) throw new Error('useBusiness must be used within a BusinessProvider');
  return context;
};
