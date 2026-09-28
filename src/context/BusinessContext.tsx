import React, { createContext, useContext, useState, useEffect } from 'react';
import { Business, BusinessSettings, ReviewQuestion, QrCampaign } from '../types';
import { localStore, isSupabaseConfigured, supabase, isLocalFallbackAllowed } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface BusinessContextType {
  businesses: Business[];
  currentBusiness: Business | null;
  settings: BusinessSettings | null;
  questions: ReviewQuestion[];
  campaigns: QrCampaign[];
  setCurrentBusinessId: (id: string) => void;
  addBusiness: (business: Omit<Business, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Business>;
  updateBusiness: (business: Business) => Promise<void>;
  updateSettings: (settings: BusinessSettings) => Promise<void>;
  addQuestion: (question: Omit<ReviewQuestion, 'id'>) => Promise<void>;
  updateQuestion: (question: ReviewQuestion) => Promise<void>;
  deleteQuestion: (questionId: string) => Promise<void>;
  addCampaign: (name: string, locationTag?: string) => Promise<QrCampaign>;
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

  // Load Initial Businesses when user changes or mounts
  useEffect(() => {
    loadBusinesses();
  }, [user?.id]);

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
          return;
        } catch (err) {
          console.warn('Error fetching business relations:', err);
        }
      }

      if (isLocalFallbackAllowed) {
        setSettings(localStore.getSettings(bId));
        setQuestions(localStore.getQuestions(bId));
        setCampaigns(localStore.getCampaigns(bId));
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

  const addCampaign = async (name: string, locationTag?: string): Promise<QrCampaign> => {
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
      }).select('*').single();

      if (error) throw error;

      const created: QrCampaign = {
        id: newC.id,
        businessId: newC.business_id,
        name: newC.name,
        code: newC.code,
        qrPayloadUrl: newC.qr_payload_url,
        locationTag: newC.location_tag,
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

  const reloadBusinessData = () => {
    loadBusinesses();
  };

  return (
    <BusinessContext.Provider
      value={{
        businesses,
        currentBusiness,
        settings,
        questions,
        campaigns,
        setCurrentBusinessId,
        addBusiness,
        updateBusiness,
        updateSettings,
        addQuestion,
        updateQuestion,
        deleteQuestion,
        addCampaign,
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
