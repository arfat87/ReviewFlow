import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useBusiness } from '../context/BusinessContext';
import { useAuth } from '../context/AuthContext';
import { generateCustomerReview } from '../lib/gemini';
import { localStore, supabase, isSupabaseConfigured, isLocalFallbackAllowed } from '../lib/supabase';
import { 
  CustomerAnswer, 
  GeneratedReviewResult, 
  ReviewTone, 
  ReviewLength, 
  SupportedLanguage,
  ReviewQuestion,
  ReviewSession,
  Business,
  BusinessSettings,
  ReviewDestination,
  RewriteOption
} from '../types';
import { 
  Sparkles, 
  Copy, 
  Check, 
  ExternalLink, 
  RefreshCw, 
  ShieldCheck, 
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Loader2,
  FileEdit,
  RotateCcw,
  TrendingUp
} from 'lucide-react';
import { validateGoogleReviewUrl, MAX_REGENERATIONS_PER_SESSION, isValidUuid, generateSecureUuid } from '../lib/validation';
import { extractKeywordsFromCustomerAnswers, generateInstantCustomerReply } from '../lib/seoKeywords';

type CustomerStep = 'QUESTIONS' | 'CONFIRM_FACTS' | 'DRAFT_EDIT' | 'COMPLETED';

export const CustomerReviewPage: React.FC = () => {
  const { slug, campaign } = useParams<{ slug: string; campaign?: string }>();
  const [searchParams] = useSearchParams();
  const campaignTag = campaign || searchParams.get('campaign') || undefined;
  const staffTag = searchParams.get('staff') || undefined;
  const staffUuid = staffTag && isValidUuid(staffTag) ? staffTag : undefined;

  const { user } = useAuth();
  const { 
    businesses, 
    currentBusiness, 
    questions: contextQuestions, 
    settings: contextSettings, 
    destinations: contextDestinations, 
    submitPrivateFeedback,
    autoExtractAndSaveKeywords,
  } = useBusiness();

  const [biz, setBiz] = useState<Business | null>(null);
  const [publicSettings, setPublicSettings] = useState<BusinessSettings | null>(null);
  const [publicDestinations, setPublicDestinations] = useState<ReviewDestination[]>([]);
  const [bizLoading, setBizLoading] = useState(true);

  const [questions, setQuestions] = useState<ReviewQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [tone, setTone] = useState<ReviewTone>('NATURAL');
  const [length] = useState<ReviewLength>('MEDIUM');
  const [language, setLanguage] = useState<SupportedLanguage>('en');

  // Customer Journey State Machine
  const [currentStep, setCurrentStep] = useState<CustomerStep>('QUESTIONS');

  // Auto-Reply & Extracted Keywords State
  const [instantReplyText, setInstantReplyText] = useState<string>('');
  const [extractedKeywords, setExtractedKeywords] = useState<string[]>([]);

  // Generation state
  const [sessionId] = useState<string>(() => {
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem(`air_sess_${slug || 'default'}`) : null;
    if (saved && isValidUuid(saved)) return saved;
    const newId = generateSecureUuid();
    try {
      sessionStorage.setItem(`air_sess_${slug || 'default'}`, newId);
    } catch {
      // storage blocked
    }
    return newId;
  });
  const [campaignId, setCampaignId] = useState<string | null>(() => {
    return isValidUuid(campaignTag) ? campaignTag! : null;
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [reviewResult, setReviewResult] = useState<GeneratedReviewResult | null>(null);
  const [editedText, setEditedText] = useState('');
  const [copied, setCopied] = useState(false);
  const [showGoogleModal, setShowGoogleModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [generationCount, setGenerationCount] = useState(0);

  // Private Negative Feedback Shield State
  const [showPrivateComplaintModal, setShowPrivateComplaintModal] = useState(false);
  const [complaintName, setComplaintName] = useState('');
  const [complaintPhone, setComplaintPhone] = useState('');
  const [complaintEmail, setComplaintEmail] = useState('');
  const [complaintSubmitted, setComplaintSubmitted] = useState(false);

  // 1. Resolve business from Supabase by slug (or local dev fallback)
  useEffect(() => {
    let isMounted = true;
    async function resolveBusiness() {
      setBizLoading(true);

      // If Supabase is configured, fetch directly by slug
      if (isSupabaseConfigured && supabase && slug) {
        try {
          const { data: bData, error } = await supabase
            .from('businesses')
            .select('*')
            .eq('slug', slug)
            .maybeSingle();

          if (bData && !error && isMounted) {
            const resolvedBiz: Business = {
              id: bData.id,
              ownerId: bData.owner_id,
              name: bData.name,
              slug: bData.slug,
              category: bData.category,
              description: bData.description,
              address: bData.address,
              phone: bData.phone,
              websiteUrl: bData.website_url,
              googleReviewUrl: bData.google_review_url,
              logoUrl: bData.logo_url,
              createdAt: bData.created_at,
              updatedAt: bData.updated_at,
            };
            setBiz(resolvedBiz);

            // Fetch questions for this business
            const { data: qData } = await supabase
              .from('review_questions')
              .select('*')
              .eq('business_id', bData.id)
              .eq('is_active', true)
              .order('display_order', { ascending: true });

            if (qData && qData.length > 0 && isMounted) {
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

            // Fetch full public settings
            const { data: sData } = await supabase
              .from('business_settings')
              .select('*')
              .eq('business_id', bData.id)
              .maybeSingle();

            if (sData && isMounted) {
              const resolvedSettings: BusinessSettings = {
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
                allowMultiPlatformChoice: sData.allow_multi_platform_choice ?? true,
                enableAutoReply: sData.enable_auto_reply ?? true,
                autoReplyCustomSignature: sData.auto_reply_custom_signature,
                enableInstantCustomerReply: sData.enable_instant_customer_reply ?? true,
              };
              setPublicSettings(resolvedSettings);
              if (sData.default_tone) setTone(sData.default_tone);
              if (sData.default_language) setLanguage(sData.default_language);
            }

            // Publicly fetch active multi-platform destinations
            const { data: dData } = await supabase
              .from('business_review_destinations')
              .select('*')
              .eq('business_id', bData.id)
              .eq('is_active', true)
              .order('display_order', { ascending: true });

            if (dData && isMounted) {
              setPublicDestinations(dData.map((d: any) => ({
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

            // Resolve campaign UUID if campaignTag was provided
            if (campaignTag && isMounted) {
              if (isValidUuid(campaignTag)) {
                setCampaignId(campaignTag);
              } else {
                const { data: cData } = await supabase
                  .from('qr_campaigns')
                  .select('id')
                  .eq('business_id', bData.id)
                  .eq('code', campaignTag)
                  .maybeSingle();
                if (cData?.id && isMounted) {
                  setCampaignId(cData.id);
                }
              }
            }

            setBizLoading(false);
            return;
          }
        } catch (err) {
          console.warn('Error resolving business from Supabase:', err);
        }
      }

      // Local development fallback if allowed
      if (isLocalFallbackAllowed && isMounted) {
        const fallbackBiz = businesses.find(b => b.slug === slug) || currentBusiness;
        setBiz(fallbackBiz || null);
        if (fallbackBiz) {
          const qs = contextQuestions.filter(q => q.isActive);
          setQuestions(qs.length > 0 ? qs : localStore.getQuestions(fallbackBiz.id));
          const resolvedSettings = contextSettings || localStore.getSettings(fallbackBiz.id);
          setPublicSettings(resolvedSettings);
          if (resolvedSettings?.defaultTone) setTone(resolvedSettings.defaultTone);
          if (resolvedSettings?.defaultLanguage) setLanguage(resolvedSettings.defaultLanguage);
          const resolvedDests =
            contextDestinations && contextDestinations.length > 0
              ? contextDestinations
              : localStore.getReviewDestinations(fallbackBiz.id);
          setPublicDestinations(resolvedDests);
        }
      } else if (isMounted) {
        setBiz(null);
      }

      if (isMounted) {
        setBizLoading(false);
      }
    }

    resolveBusiness();
    return () => { isMounted = false; };
  }, [slug, isSupabaseConfigured]);

  // Record initial visit / scan (deduplicated by session key)
  useEffect(() => {
    if (biz) {
      const scanTrackKey = `air_scanned_${biz.id}_${campaignTag || 'direct'}_${sessionId}`;
      const alreadyTracked = typeof window !== 'undefined' ? sessionStorage.getItem(scanTrackKey) : null;

      if (!alreadyTracked) {
        try {
          sessionStorage.setItem(scanTrackKey, 'true');
        } catch {
          // ignore
        }

        localStore.recordCampaignMetric(biz.id, campaignTag, 'scansCount');
        localStore.recordCampaignMetric(biz.id, campaignTag, 'sessionsStarted');

        if (isSupabaseConfigured && supabase) {
          supabase.functions.invoke('track-analytics', {
            body: {
              businessId: biz.id,
              campaignCode: campaignTag || 'DIRECT',
              staffId: staffTag,
              eventType: 'QR_SCANNED',
              metadata: { sessionId, staffId: staffTag },
            },
          }).catch(console.warn);
        }
      }
    }
  }, [biz?.id]);

  if (bizLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-8 text-center max-w-sm w-full border border-slate-200 shadow-sm space-y-3">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Connecting to business review assistant...</p>
        </div>
      </div>
    );
  }

  if (!biz) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl p-6 text-center max-w-sm w-full border border-slate-200 shadow-sm space-y-2">
          <AlertCircle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-800">Business Not Found or Inactive</h2>
          <p className="text-xs text-slate-500 leading-relaxed">
            Please ensure you scanned a valid QR code or that the link URL is correct.
          </p>
          <div className="pt-2">
            <Link
              to="/"
              className="text-xs text-indigo-600 font-semibold hover:underline"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeBiz = biz;
  const settings = publicSettings || contextSettings;
  const destinations = publicDestinations.length > 0 ? publicDestinations : contextDestinations;

  // Active user answers list
  const answeredList: CustomerAnswer[] = questions
    .filter(q => answers[q.id] && answers[q.id].trim().length > 0)
    .map(q => ({
      questionId: q.id,
      questionText: q.questionText,
      answerText: answers[q.id].trim(),
    }));

  const handleChipToggle = (questionId: string, option: string) => {
    const current = answers[questionId] || '';
    if (!current) {
      setAnswers(prev => ({ ...prev, [questionId]: option }));
    } else {
      const parts = current.split(', ').map(s => s.trim()).filter(Boolean);
      if (parts.includes(option)) {
        const remaining = parts.filter(p => p !== option);
        setAnswers(prev => ({ ...prev, [questionId]: remaining.join(', ') }));
      } else {
        setAnswers(prev => ({ ...prev, [questionId]: [...parts, option].join(', ') }));
      }
    }
  };

  const handleTextChange = (questionId: string, val: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: val }));
  };

  // STEP 1 -> STEP 2: Proceed to Fact Confirmation
  const handleProceedToConfirmation = () => {
    setErrorMsg('');

    // Check mandatory questions
    const missingRequired = questions.filter(q => q.isRequired && (!answers[q.id] || !answers[q.id].trim()));
    if (missingRequired.length > 0) {
      setErrorMsg(`Please answer required question: "${missingRequired[0].questionText}"`);
      return;
    }

    if (answeredList.length === 0) {
      setErrorMsg('Please tap or write an answer to at least one question.');
      return;
    }

    // Telemetry: QUESTIONS_COMPLETED
    localStore.recordCampaignMetric(activeBiz.id, campaignTag, 'questionsCompleted');

    if (isSupabaseConfigured && supabase) {
      supabase.functions.invoke('track-analytics', {
        body: {
          businessId: activeBiz.id,
          campaignCode: campaignTag || 'DIRECT',
          eventType: 'QUESTIONS_COMPLETED',
          metadata: { sessionId },
        },
      }).catch(console.warn);

      supabase.from('review_sessions').upsert({
        id: sessionId,
        business_id: activeBiz.id,
        campaign_id: campaignId || null,
        staff_id: staffUuid || null,
        status: 'QUESTIONS_COMPLETED',
        selected_language: language,
        selected_tone: tone,
      }).then(({ error }) => {
        if (error) console.warn('Supabase upsert error:', error);
      });
    }

    setCurrentStep('CONFIRM_FACTS');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // STEP 2 -> STEP 3: Confirm Facts & Generate Review Draft
  const handleConfirmAndGenerate = async (rewriteStyle?: RewriteOption) => {
    setErrorMsg('');

    if (generationCount >= MAX_REGENERATIONS_PER_SESSION) {
      setErrorMsg(`Maximum ${MAX_REGENERATIONS_PER_SESSION} drafts reached. You can edit the text directly above or continue to Google.`);
      return;
    }

    // Telemetry on first generation: FACTS_CONFIRMED
    if (generationCount === 0) {
      localStore.recordCampaignMetric(activeBiz.id, campaignTag, 'factsConfirmed');

      if (isSupabaseConfigured && supabase) {
        supabase.functions.invoke('track-analytics', {
          body: {
            businessId: activeBiz.id,
            campaignCode: campaignTag || 'DIRECT',
            eventType: 'FACTS_CONFIRMED',
            metadata: { sessionId },
          },
        }).catch(console.warn);
      }
    }

    setIsGenerating(true);
    try {
      const result = await generateCustomerReview({
        businessName: activeBiz.name,
        businessCategory: activeBiz.category,
        answers: answeredList,
        tone,
        length,
        language,
        rewriteStyle,
      });

      const nextCount = generationCount + 1;
      setGenerationCount(nextCount);
      setReviewResult(result);
      setEditedText(result.reviewText);

      // 1. Auto-extract search keywords from customer answers (works for unauthenticated public visitors via RPC!)
      const extracted = extractKeywordsFromCustomerAnswers(answeredList, activeBiz.category);
      setExtractedKeywords(extracted);
      if (extracted.length > 0) {
        if (isSupabaseConfigured && supabase) {
          for (const kw of extracted) {
            supabase.rpc('record_extracted_keyword', {
              p_business_id: activeBiz.id,
              p_keyword: kw,
            }).then(({ error }) => {
              if (error) console.warn('record_extracted_keyword RPC warning:', error);
            });
          }
        } else if (currentBusiness?.id === activeBiz.id) {
          autoExtractAndSaveKeywords(extracted);
        } else if (isLocalFallbackAllowed) {
          localStore.autoExtractAndSaveKeywords(activeBiz.id, extracted);
        }
      }

      // 2. Generate instant personalized auto-reply directly from resolved business (works even when logged out!)
      const orderedItemsList = answeredList
        .filter(a => /order|dish|bought|item|food|drink|service|treatment/i.test(a.questionText))
        .map(a => a.answerText);
      const autoReply = generateInstantCustomerReply({
        businessName: activeBiz.name,
        itemsMentioned: orderedItemsList,
        sentiment: result.sentiment,
        signature: settings?.autoReplyCustomSignature || `${activeBiz.name} Team`,
        language,
      });
      setInstantReplyText(autoReply);

      setCurrentStep('DRAFT_EDIT');

      localStore.recordCampaignMetric(activeBiz.id, campaignTag, 'reviewsGenerated');

      const sessionObj: ReviewSession = {
        id: sessionId,
        businessId: activeBiz.id,
        campaignId: campaignId || undefined,
        staffId: staffTag,
        status: 'GENERATED',
        selectedLanguage: language,
        selectedTone: tone,
        generatedDraft: result.reviewText,
        customerEditedDraft: result.reviewText,
        isCopied: false,
        isGoogleClicked: false,
        sentiment: result.sentiment,
        factsUsed: result.factsUsed,
        factsConfirmed: true,
        factsConfirmedAt: new Date().toISOString(),
        draftGeneratedAt: new Date().toISOString(),
        regenerationCount: nextCount,
        instantOwnerReply: autoReply,
        instantOwnerReplyAt: new Date().toISOString(),
        extractedKeywords: extracted,
        createdAt: new Date().toISOString(),
      };
      localStore.saveReviewSession(sessionObj);

      if (isSupabaseConfigured && supabase) {
        supabase.from('review_sessions').upsert({
          id: sessionId,
          business_id: activeBiz.id,
          campaign_id: campaignId || null,
          staff_id: staffUuid || null,
          status: 'GENERATED',
          selected_language: language,
          selected_tone: tone,
          generated_draft: result.reviewText,
          customer_edited_draft: result.reviewText,
          sentiment: result.sentiment,
          facts_used: result.factsUsed,
          facts_confirmed: true,
          facts_confirmed_at: new Date().toISOString(),
          draft_generated_at: new Date().toISOString(),
          regeneration_count: nextCount,
        }).then(({ error }) => {
          if (error) console.warn('Supabase upsert error:', error);
        });

        supabase.functions.invoke('track-analytics', {
          body: {
            businessId: activeBiz.id,
            campaignCode: campaignTag || 'DIRECT',
            staffId: staffTag,
            eventType: 'REVIEW_GENERATED',
            metadata: { sessionId, generationCount: nextCount, staffId: staffTag, sentiment: result.sentiment },
          },
        }).catch(console.warn);
      }

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate review draft. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  // STEP 3: Handle Copy to Clipboard
  const handleCopyReview = async () => {
    try {
      if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(editedText);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = editedText;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
    } catch {
      try {
        const textArea = document.createElement('textarea');
        textArea.value = editedText;
        textArea.style.position = 'fixed';
        textArea.style.left = '-9999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (e) {
        console.warn('Clipboard copy fallback failed:', e);
      }
    }
    setCopied(true);
    localStore.recordCampaignMetric(activeBiz.id, campaignTag, 'reviewsCopied');

    const updatedSession: ReviewSession = {
      id: sessionId,
      businessId: activeBiz.id,
      campaignId: campaignTag,
      status: 'COPIED',
      selectedLanguage: language,
      selectedTone: tone,
      generatedDraft: reviewResult?.reviewText || editedText,
      customerEditedDraft: editedText,
      isCopied: true,
      isGoogleClicked: false,
      sentiment: reviewResult?.sentiment || 'positive',
      copiedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    localStore.saveReviewSession(updatedSession);

    if (isSupabaseConfigured && supabase) {
      supabase.from('review_sessions').update({
        customer_edited_draft: editedText,
        is_copied: true,
        status: 'COPIED',
        copied_at: new Date().toISOString(),
      }).eq('id', sessionId).then(({ error }) => {
        if (error) console.warn('Supabase update error:', error);
      });

      supabase.functions.invoke('track-analytics', {
        body: {
          businessId: activeBiz.id,
          campaignCode: campaignTag || 'DIRECT',
          eventType: 'REVIEW_COPIED',
          metadata: { sessionId },
        },
      }).catch(console.warn);
    }

    setTimeout(() => setCopied(false), 2500);
  };

  // STEP 3 -> STEP 4: Copy, Open Review Platform, Show Post-Click Guidance
  const handleOpenGoogle = (customPlatformUrl?: string) => {
    handleCopyReview();
    setShowGoogleModal(false);
    setCurrentStep('COMPLETED');
    localStore.recordCampaignMetric(activeBiz.id, campaignTag, 'googleClicks');

    const completedSession: ReviewSession = {
      id: sessionId,
      businessId: activeBiz.id,
      campaignId: campaignTag,
      status: 'COMPLETED',
      selectedLanguage: language,
      selectedTone: tone,
      generatedDraft: reviewResult?.reviewText || editedText,
      customerEditedDraft: editedText,
      isCopied: true,
      isGoogleClicked: true,
      sentiment: reviewResult?.sentiment || 'positive',
      googleClickedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    };
    localStore.saveReviewSession(completedSession);

    if (isSupabaseConfigured && supabase) {
      supabase.from('review_sessions').update({
        is_google_clicked: true,
        status: 'COMPLETED',
        google_clicked_at: new Date().toISOString(),
      }).eq('id', sessionId).then(({ error }) => {
        if (error) console.warn('Supabase update error:', error);
      });

      supabase.functions.invoke('track-analytics', {
        body: {
          businessId: activeBiz.id,
          campaignCode: campaignTag || 'DIRECT',
          staffId: staffTag,
          eventType: 'GOOGLE_CLICKED',
          metadata: { sessionId, staffId: staffTag, sentiment: reviewResult?.sentiment || 'positive' },
        },
      }).catch(console.warn);
    }

    // Determine target review destination
    let destinationUrl = customPlatformUrl;
    if (!destinationUrl) {
      const { isValid, sanitizedUrl } = validateGoogleReviewUrl(activeBiz.googleReviewUrl);
      destinationUrl = isValid && sanitizedUrl ? sanitizedUrl : 'https://search.google.com/local/writereview';
    }

    try {
      window.open(destinationUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // Ignore popup blocking
    }
  };

  const handleSendPrivateComplaint = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editedText.trim()) return;
    await submitPrivateFeedback({
      businessId: activeBiz.id,
      campaignId: campaignId || undefined,
      customerName: complaintName.trim() || undefined,
      customerPhone: complaintPhone.trim() || undefined,
      customerEmail: complaintEmail.trim() || undefined,
      feedbackText: editedText.trim(),
      sentiment: (reviewResult?.sentiment === 'critical' ? 'critical' : 'mixed'),
    });
    setComplaintSubmitted(true);
  };

  const stepsHeader = [
    { id: 'QUESTIONS', label: '1. Share' },
    { id: 'CONFIRM_FACTS', label: '2. Confirm' },
    { id: 'DRAFT_EDIT', label: '3. Draft' },
    { id: 'COMPLETED', label: '4. Review' },
  ];

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-start p-3 sm:p-6 antialiased">
      {/* Quick Navigation Back to Business Dashboard — ONLY visible to authenticated owners */}
      {user && (
        <div className="w-full max-w-lg mb-3 flex flex-col xs:flex-row items-start xs:items-center justify-between gap-2 px-1">
          <Link
            to="/dashboard"
            className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 bg-white/80 hover:bg-white px-3 py-1.5 rounded-lg border border-slate-200/80 shadow-xs transition shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Exit to Owner Dashboard</span>
          </Link>
          <span className="text-[11px] font-medium text-slate-400 text-left xs:text-right">
            Owner Preview Mode
          </span>
        </div>
      )}

      {/* Main Experience Container */}
      <div className="w-full max-w-lg bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden flex flex-col">
        
        {/* Business Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-700 text-white p-5 sm:p-6 relative">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center font-black text-xl text-white border border-white/20 shadow-inner shrink-0">
              {activeBiz.name.charAt(0)}
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-[10px] uppercase font-bold tracking-widest bg-white/20 px-2 py-0.5 rounded-full text-indigo-100 inline-block mb-0.5">
                {activeBiz.category}
              </span>
              <h1 className="text-lg sm:text-xl font-black mt-0.5 tracking-tight break-words line-clamp-2">{activeBiz.name}</h1>
              <p className="text-xs text-indigo-100 truncate">Turn real experiences into genuine reviews</p>
            </div>
          </div>
        </div>

        {/* 4-Step Customer Progress Journey Bar */}
        <div className="bg-slate-50 border-b border-slate-200/80 px-4 py-2.5 flex items-center justify-between text-[11px] font-semibold text-slate-500">
          {stepsHeader.map((st, idx) => {
            const isCurrent = currentStep === st.id;
            const isPassed = 
              (currentStep === 'CONFIRM_FACTS' && idx === 0) ||
              (currentStep === 'DRAFT_EDIT' && idx <= 1) ||
              (currentStep === 'COMPLETED');

            return (
              <div
                key={st.id}
                className={`flex items-center space-x-1 ${
                  isCurrent 
                    ? 'text-indigo-600 font-bold' 
                    : isPassed 
                    ? 'text-emerald-600 font-medium' 
                    : 'text-slate-400'
                }`}
              >
                {isPassed && !isCurrent ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <span className={`w-2 h-2 rounded-full ${isCurrent ? 'bg-indigo-600' : 'bg-slate-300'}`} />
                )}
                <span>{st.label}</span>
              </div>
            );
          })}
        </div>

        {/* Ethical Safety Notice */}
        <div className="bg-indigo-50/70 border-b border-indigo-100 px-3.5 sm:px-4 py-2 flex items-start sm:items-center space-x-2 text-[11px] text-indigo-900 font-medium leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
          <span>
            You are always in full control. We never post anything automatically to Google.
          </span>
        </div>

        {/* ==================================================================== */}
        {/* STEP 1: ANSWER EXPERIENCE QUESTIONS                                  */}
        {/* ==================================================================== */}
        {currentStep === 'QUESTIONS' && (
          <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
            <div className="space-y-1">
              <h2 className="text-base sm:text-lg font-black text-slate-900">Share Your Experience</h2>
              <p className="text-xs text-slate-500">
                Tap quick chips or type a few words. Takes under 30 seconds.
              </p>
            </div>

            {/* Questions List */}
            <div className="space-y-4 sm:space-y-5">
              {questions.map((q, idx) => {
                const selectedOptions = (answers[q.id] || '').split(', ').filter(Boolean);

                return (
                  <div key={q.id} className="space-y-2">
                    <label className="block text-xs font-bold text-slate-800 leading-snug">
                      {idx + 1}. {q.questionText}
                      {q.isRequired && <span className="text-rose-500 ml-1">*</span>}
                    </label>

                    {q.questionType === 'CHIPS' ? (
                      <div className="flex flex-wrap gap-1.5 sm:gap-2">
                        {q.options.map((opt, oIdx) => {
                          const isSelected = selectedOptions.includes(opt);
                          return (
                            <button
                              key={oIdx}
                              type="button"
                              onClick={() => handleChipToggle(q.id, opt)}
                              className={`text-xs px-3 py-2 rounded-xl border transition-all text-left touch-manipulation break-words max-w-full leading-snug ${
                                isSelected
                                  ? 'bg-indigo-600 text-white border-indigo-600 font-medium shadow-sm scale-[1.02]'
                                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100 active:bg-slate-200'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <textarea
                        rows={2}
                        placeholder={q.placeholderText || 'Type your experience...'}
                        value={answers[q.id] || ''}
                        onChange={(e) => handleTextChange(q.id, e.target.value)}
                        className="w-full text-xs border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                      />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Optional Tone & Language Preferences */}
            {(settings?.allowToneSelection !== false || settings?.allowLanguageSelection !== false) && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 xs:grid-cols-2 gap-2.5 sm:gap-3">
                {settings?.allowToneSelection !== false && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Review Tone</label>
                    <select
                      value={tone}
                      onChange={(e) => setTone(e.target.value as ReviewTone)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                    >
                      <option value="NATURAL">Natural & Genuine</option>
                      <option value="CASUAL">Casual & Friendly</option>
                      <option value="FORMAL">Formal & Polite</option>
                      <option value="ENTHUSIASTIC">Enthusiastic</option>
                    </select>
                  </div>
                )}

                {settings?.allowLanguageSelection !== false && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Language</label>
                    <select
                      value={language}
                      onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                      className="w-full text-xs border border-slate-200 rounded-lg px-2.5 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white"
                    >
                      <option value="en">English</option>
                      <option value="hinglish">Hinglish</option>
                      <option value="hi">Hindi (हिंदी)</option>
                      <option value="bn">Bengali (বাংলা)</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            {/* Primary Action Button: Proceed to Fact Confirmation */}
            <button
              type="button"
              onClick={handleProceedToConfirmation}
              className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-indigo-100 transition flex items-center justify-center space-x-2 touch-manipulation"
            >
              <span>Check Your Experience</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STEP 2: CONFIRM FACTS (NEW STEP: "Check Your Experience")            */}
        {/* ==================================================================== */}
        {currentStep === 'CONFIRM_FACTS' && (
          <div className="p-4 sm:p-6 space-y-5 animate-in fade-in">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">
                Step 2 of 4 • Confirmation
              </span>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">Check Your Experience</h2>
              <p className="text-xs text-slate-500">
                Here’s what you shared with us. Our writing assistant will draft your review based strictly on these details.
              </p>
            </div>

            {/* Factual Bullet Points Container (Derived strictly from user answers) */}
            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
              <div className="text-xs font-bold text-slate-800 flex items-center space-x-1.5 pb-2 border-b border-slate-200/80">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Here’s What You Shared:</span>
              </div>

              <ul className="space-y-2.5">
                {answeredList.map((item, idx) => (
                  <li key={idx} className="flex items-start space-x-2 text-xs">
                    <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 mt-1.5 shrink-0" />
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-700">{item.questionText}:</span>{' '}
                      <span className="text-slate-900 font-medium bg-white px-2 py-0.5 rounded-md border border-slate-200/80 inline-block mt-0.5">
                        {item.answerText}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="pt-2 border-t border-slate-200/80 text-[11px] text-slate-500 flex items-center space-x-1.5">
                <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
                <span>Zero hallucination guarantee: AI will only use facts listed above.</span>
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            {/* Action Buttons: Edit Answers (Secondary) vs Looks Correct (Primary) */}
            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={() => handleConfirmAndGenerate()}
                disabled={isGenerating}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-indigo-100 transition flex items-center justify-center space-x-2 touch-manipulation disabled:opacity-75"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Drafting Your Review...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Looks Correct — Draft My Review</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setCurrentStep('QUESTIONS')}
                disabled={isGenerating}
                className="w-full py-3 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs rounded-xl border border-slate-200 transition flex items-center justify-center space-x-1.5"
              >
                <FileEdit className="w-3.5 h-3.5 text-slate-400" />
                <span>Edit My Answers</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STEP 3: WRITE & EDIT DRAFT ("Your Review Draft")                     */}
        {/* ==================================================================== */}
        {currentStep === 'DRAFT_EDIT' && reviewResult && (
          <div className="p-4 sm:p-6 space-y-5 animate-in fade-in">
            <div className="space-y-1">
              <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider">
                Step 3 of 4 • Your Review Draft
              </span>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">Your Review Draft</h2>
            </div>

            {/* Prominent Trust Message */}
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-xs text-emerald-950 space-y-1 leading-relaxed">
              <div className="font-bold flex items-center space-x-1.5 text-emerald-900">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>You’re in control</span>
              </div>
              <p className="text-emerald-800 text-[11px]">
                This draft is based only on what you shared. Feel free to edit anything in the text box below before copying.
              </p>
            </div>

            {/* Editable Text Area */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span>Draft #{generationCount} (Tap below to edit)</span>
                <span className="text-[11px] text-slate-400">
                  {MAX_REGENERATIONS_PER_SESSION - generationCount} of {MAX_REGENERATIONS_PER_SESSION} rewrites left
                </span>
              </div>

              <textarea
                rows={5}
                value={editedText}
                onChange={(e) => setEditedText(e.target.value)}
                className="w-full text-xs font-normal text-slate-900 bg-white border border-slate-300 rounded-2xl p-3.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed shadow-inner"
              />
            </div>

            {/* Plain-Language Rewrite Options with Strict 3-Regeneration Limit */}
            <div className="space-y-2 pt-1">
              <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                Rewrite Options:
              </div>

              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: 'Make it shorter', style: 'shorter' as RewriteOption },
                  { label: 'Make it more natural', style: 'natural' as RewriteOption },
                  { label: 'Make it friendlier', style: 'friendlier' as RewriteOption },
                  { label: 'Make it more detailed', style: 'detailed' as RewriteOption },
                  { label: 'Try another version', style: 'retry' as RewriteOption },
                ].map((btn, bIdx) => {
                  const isDisabled = isGenerating || generationCount >= MAX_REGENERATIONS_PER_SESSION;
                  return (
                    <button
                      key={bIdx}
                      type="button"
                      disabled={isDisabled}
                      onClick={() => handleConfirmAndGenerate(btn.style)}
                      className={`text-xs px-3 py-1.5 rounded-xl border transition flex items-center space-x-1 ${
                        isDisabled
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                          : 'bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border-slate-200 hover:border-indigo-300 shadow-2xs'
                      }`}
                    >
                      <RefreshCw className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} />
                      <span>{btn.label}</span>
                    </button>
                  );
                })}
              </div>

              {generationCount >= MAX_REGENERATIONS_PER_SESSION && (
                <p className="text-[11px] text-amber-700 bg-amber-50 p-2 rounded-xl border border-amber-200/80">
                  Maximum 3 rewrites reached. You have full freedom to edit the text directly in the box above.
                </p>
              )}
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            {/* Private Negative Feedback Deflection Shield */}
            {(reviewResult.sentiment === 'critical' || reviewResult.sentiment === 'mixed') && (
              <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 text-xs text-rose-950 space-y-2.5">
                <div className="flex items-center space-x-2 text-rose-800 font-bold">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Didn't have a 5-star experience?</span>
                </div>
                <p className="text-[11px] text-rose-900 leading-relaxed">
                  We are deeply sorry your visit was less than exceptional. Before posting publicly, would you like to speak directly with our General Manager so we can make this right for you immediately?
                </p>
                <div className="flex flex-col sm:flex-row gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowPrivateComplaintModal(true)}
                    className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl shadow-xs transition text-center"
                  >
                    Resolve Privately with Manager
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGoogleModal(true)}
                    className="py-2.5 px-3 bg-white hover:bg-rose-100 text-rose-800 font-semibold text-xs rounded-xl border border-rose-300 transition text-center"
                  >
                    Continue to Public Review
                  </button>
                </div>
              </div>
            )}

            {/* Action Buttons: Copy Review & Open Google */}
            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setShowGoogleModal(true)}
                className="w-full py-3.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-lg shadow-emerald-100 transition flex items-center justify-center space-x-2 touch-manipulation"
              >
                <span>Copy & Open Google Reviews</span>
                <ExternalLink className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={handleCopyReview}
                className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition flex items-center justify-center space-x-2 touch-manipulation"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied to Clipboard!' : 'Copy Review Text Only'}</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================================================================== */}
        {/* STEP 4: COMPLETED / THANK YOU & INSTANT RESTAURANT AUTO-REPLY        */}
        {/* ==================================================================== */}
        {currentStep === 'COMPLETED' && (
          <div className="p-6 sm:p-8 text-center space-y-4 animate-in zoom-in-95">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
              <Check className="w-8 h-8" />
            </div>
            
            <div className="space-y-1">
              <h2 className="text-xl font-black text-slate-900">Google Reviews Opened!</h2>
              <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                Your draft has been copied to your clipboard. Simply paste it into the Google Reviews box, pick your rating, and submit!
              </p>
            </div>

            {/* Instant Restaurant Auto-Reply Delivered Directly to Customer */}
            <div className="bg-gradient-to-br from-indigo-50/80 via-white to-violet-50/80 border border-indigo-200/80 rounded-2xl p-4 sm:p-5 text-left space-y-2.5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-full bg-indigo-600 text-white flex items-center justify-center font-black text-xs shadow-xs">
                    {activeBiz.name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900 flex items-center space-x-1.5">
                      <span>Message from {activeBiz.name}</span>
                    </h3>
                    <p className="text-[10px] text-slate-500 font-medium">Instant Chef & Management Auto-Reply</p>
                  </div>
                </div>
                <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  <Check className="w-3 h-3" />
                  <span>Auto-Replied</span>
                </span>
              </div>

              <div className="bg-white/80 rounded-xl p-3 border border-indigo-100 text-xs text-slate-700 italic leading-relaxed">
                "{instantReplyText || `Thank you so much for visiting ${activeBiz.name}! We truly appreciate your feedback and look forward to welcoming you back soon! - Culinary & Management Team`}"
              </div>

              {extractedKeywords.length > 0 && (
                <div className="pt-1 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-semibold text-slate-500 flex items-center space-x-1">
                    <TrendingUp className="w-3 h-3 text-indigo-600" />
                    <span>Discovered Keywords:</span>
                  </span>
                  {extractedKeywords.slice(0, 3).map((kw, i) => (
                    <span key={i} className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md">
                      #{kw.replace(/\s+/g, '')}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Manual Instructions Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs">
              <div className="font-bold text-slate-800">Next Steps on Google:</div>
              <ol className="space-y-1.5 text-slate-600 list-decimal list-inside">
                <li>Long-press or right-click to <strong>Paste</strong> your review.</li>
                <li>Select your honest star rating.</li>
                <li>Tap <strong>Post</strong> to submit your review!</li>
              </ol>
            </div>

            <div className="pt-3 flex flex-col items-center gap-2">
              <button
                onClick={() => {
                  const { isValid, sanitizedUrl } = validateGoogleReviewUrl(activeBiz.googleReviewUrl);
                  const destinationUrl = isValid && sanitizedUrl ? sanitizedUrl : 'https://search.google.com/local/writereview';
                  window.open(destinationUrl, '_blank', 'noopener,noreferrer');
                }}
                className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5"
              >
                <span>Re-open Google Reviews Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => {
                  setCurrentStep('QUESTIONS');
                  setReviewResult(null);
                  setAnswers({});
                  setGenerationCount(0);
                }}
                className="text-xs text-slate-500 hover:text-indigo-600 font-semibold flex items-center space-x-1 pt-1"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Start Another Feedback Session</span>
              </button>
            </div>
          </div>
        )}

        {/* Footer info */}
        <div className="bg-slate-50 border-t border-slate-200 py-3 px-4 sm:px-6 text-center text-[10px] text-slate-400">
          Powered by ReviewFlow • Turn Real Experiences into Genuine Reviews
        </div>
      </div>

      {/* Confirmation Modal Before Opening Google */}
      {showGoogleModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-2xl text-center space-y-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <ExternalLink className="w-6 h-6" />
            </div>

            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Google Reviews Opened</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Paste your review and submit it yourself.
              </p>
            </div>

            <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 text-left text-xs space-y-1.5 text-slate-600">
              <div>1. We copied your text to your clipboard.</div>
              <div>2. Tap below to launch Google Reviews.</div>
              <div>3. Paste the text and tap <strong>Post</strong>.</div>
            </div>

            <div className="flex flex-col-reverse xs:flex-row items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="w-full xs:flex-1 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Back to Edit
              </button>

              {destinations && destinations.filter(d => d.isActive).length > 1 ? (
                <div className="w-full xs:flex-1 space-y-1.5">
                  {destinations.filter(d => d.isActive).map(dest => (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => handleOpenGoogle(dest.reviewUrl)}
                      className="w-full py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-xs transition flex items-center justify-center space-x-1"
                    >
                      <span>Post on {dest.platformName}</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  ))}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleOpenGoogle()}
                  className="w-full xs:flex-1 py-2.5 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-sm transition"
                >
                  Open Google Page
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Private Negative Feedback Shield Modal */}
      {showPrivateComplaintModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-2xl text-left space-y-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            {complaintSubmitted ? (
              <div className="text-center space-y-3 py-4">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-slate-900">Message Delivered to Management</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Thank you for letting us know directly. Our manager has been alerted and will reach out to resolve your issue.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowPrivateComplaintModal(false);
                    setCurrentStep('COMPLETED');
                  }}
                  className="w-full py-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleSendPrivateComplaint} className="space-y-3.5">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Direct Message to Management</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your feedback will be sent directly to the owner of {activeBiz.name} to resolve privately.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Your Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Kunal Verma"
                    value={complaintName}
                    onChange={(e) => setComplaintName(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile / WhatsApp Number</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={complaintPhone}
                    onChange={(e) => setComplaintPhone(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Email (Optional)</label>
                  <input
                    type="email"
                    placeholder="kunal@example.com"
                    value={complaintEmail}
                    onChange={(e) => setComplaintEmail(e.target.value)}
                    className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  />
                </div>

                <div className="bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-[11px] text-slate-600">
                  <strong>Attached Feedback:</strong> {editedText}
                </div>

                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowPrivateComplaintModal(false)}
                    className="text-xs font-semibold text-slate-600 hover:text-slate-800 px-3 py-2"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-4 py-2 rounded-xl transition"
                  >
                    Send to Manager
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
