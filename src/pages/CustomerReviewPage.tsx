import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useBusiness } from '../context/BusinessContext';
import { generateCustomerReview } from '../lib/gemini';
import { localStore, supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  CustomerAnswer, 
  GeneratedReviewResult, 
  ReviewTone, 
  ReviewLength, 
  SupportedLanguage,
  ReviewQuestion,
  ReviewSession,
  Business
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
  Loader2
} from 'lucide-react';
import { validateGoogleReviewUrl, MAX_REGENERATIONS_PER_SESSION, isValidUuid, generateSecureUuid } from '../lib/validation';
import { isLocalFallbackAllowed } from '../lib/supabase';

export const CustomerReviewPage: React.FC = () => {
  const { slug, campaign } = useParams<{ slug: string; campaign?: string }>();
  const [searchParams] = useSearchParams();
  const campaignTag = campaign || searchParams.get('campaign') || undefined;

  const { businesses, currentBusiness, questions: contextQuestions, settings } = useBusiness();

  const [biz, setBiz] = useState<Business | null>(null);
  const [bizLoading, setBizLoading] = useState(true);

  const [questions, setQuestions] = useState<ReviewQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [tone, setTone] = useState<ReviewTone>('NATURAL');
  const [length] = useState<ReviewLength>('MEDIUM');
  const [language, setLanguage] = useState<SupportedLanguage>('en');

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
  const [completed, setCompleted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [generationCount, setGenerationCount] = useState(0);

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

            // Fetch settings
            const { data: sData } = await supabase
              .from('business_settings')
              .select('*')
              .eq('business_id', bData.id)
              .maybeSingle();

            if (sData && isMounted) {
              if (sData.default_tone) setTone(sData.default_tone);
              if (sData.default_language) setLanguage(sData.default_language);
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
          if (settings) {
            if (settings.defaultTone) setTone(settings.defaultTone);
            if (settings.defaultLanguage) setLanguage(settings.defaultLanguage);
          }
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
              eventType: 'QR_SCANNED',
              metadata: { sessionId },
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

  const handleGenerate = async () => {
    setErrorMsg('');

    if (generationCount >= MAX_REGENERATIONS_PER_SESSION) {
      setErrorMsg(`Maximum ${MAX_REGENERATIONS_PER_SESSION} drafts reached. You can edit the text directly above or continue to Google.`);
      return;
    }

    const formattedAnswers: CustomerAnswer[] = questions
      .filter(q => answers[q.id] && answers[q.id].trim().length > 0)
      .map(q => ({
        questionId: q.id,
        questionText: q.questionText,
        answerText: answers[q.id].trim(),
      }));

    if (formattedAnswers.length === 0) {
      setErrorMsg('Please tap or write an answer to at least one question.');
      return;
    }

    setIsGenerating(true);
    try {
      const result = await generateCustomerReview({
        businessName: activeBiz.name,
        businessCategory: activeBiz.category,
        answers: formattedAnswers,
        tone,
        length,
        language,
      });

      const nextCount = generationCount + 1;
      setGenerationCount(nextCount);
      setReviewResult(result);
      setEditedText(result.reviewText);

      localStore.recordCampaignMetric(activeBiz.id, campaignTag, 'reviewsGenerated');

      const sessionObj: ReviewSession = {
        id: sessionId,
        businessId: activeBiz.id,
        campaignId: campaignTag,
        status: 'GENERATED',
        selectedLanguage: language,
        selectedTone: tone,
        generatedDraft: result.reviewText,
        customerEditedDraft: result.reviewText,
        isCopied: false,
        isGoogleClicked: false,
        sentiment: result.sentiment,
        createdAt: new Date().toISOString(),
      };
      localStore.saveReviewSession(sessionObj);

      if (isSupabaseConfigured && supabase) {
        supabase.from('review_sessions').upsert({
          id: sessionId,
          business_id: activeBiz.id,
          campaign_id: campaignId || null,
          status: 'GENERATED',
          selected_language: language,
          selected_tone: tone,
          generated_draft: result.reviewText,
          customer_edited_draft: result.reviewText,
          sentiment: result.sentiment,
          facts_used: result.factsUsed,
        }).then(({ error }) => {
          if (error) console.warn('Supabase upsert error:', error);
        });
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to generate review draft. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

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
      // Fallback copy attempt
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
      createdAt: new Date().toISOString(),
    };
    localStore.saveReviewSession(updatedSession);

    if (isSupabaseConfigured && supabase) {
      supabase.from('review_sessions').update({
        customer_edited_draft: editedText,
        is_copied: true,
        status: 'COPIED',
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

  const handleOpenGoogle = () => {
    handleCopyReview();
    setShowGoogleModal(false);
    setCompleted(true);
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
      createdAt: new Date().toISOString(),
    };
    localStore.saveReviewSession(completedSession);

    if (isSupabaseConfigured && supabase) {
      supabase.from('review_sessions').update({
        is_google_clicked: true,
        status: 'COMPLETED',
      }).eq('id', sessionId).then(({ error }) => {
        if (error) console.warn('Supabase update error:', error);
      });
      supabase.functions.invoke('track-analytics', {
        body: {
          businessId: activeBiz.id,
          campaignCode: campaignTag || 'DIRECT',
          eventType: 'GOOGLE_CLICKED',
          metadata: { sessionId },
        },
      }).catch(console.warn);
    }

    // Validate Google review destination
    const { isValid, sanitizedUrl } = validateGoogleReviewUrl(activeBiz.googleReviewUrl);
    const destinationUrl = isValid && sanitizedUrl ? sanitizedUrl : 'https://search.google.com/local/writereview';

    try {
      window.open(destinationUrl, '_blank', 'noopener,noreferrer');
    } catch {
      // Ignore popup blocking
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-start p-3 sm:p-6 antialiased">
      {/* Quick Navigation Back to Business Dashboard */}
      <div className="w-full max-w-lg mb-3 flex flex-col xs:flex-row items-start xs:items-center justify-between gap-2 px-1">
        <Link
          to="/dashboard"
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-600 hover:text-indigo-600 bg-white/80 hover:bg-white px-3 py-1.5 rounded-lg border border-slate-200/80 shadow-xs transition shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit to Owner Dashboard</span>
        </Link>
        <span className="text-[11px] font-medium text-slate-400 text-left xs:text-right">
          Previewing Customer Mobile Experience
        </span>
      </div>

      {/* Container simulating high-end mobile review experience */}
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
              <p className="text-xs text-indigo-100 truncate">Help others with your genuine experience</p>
            </div>
          </div>
        </div>

        {/* Ethical Safety Notice */}
        <div className="bg-indigo-50/70 border-b border-indigo-100 px-3.5 sm:px-4 py-2.5 flex items-start sm:items-center space-x-2 text-[11px] text-indigo-900 font-medium leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5 sm:mt-0" />
          <span>
            Drafts are generated <strong>only</strong> from your answers. You have 100% control to edit or discard.
          </span>
        </div>

        {/* Thank You State */}
        {completed ? (
          <div className="p-8 text-center space-y-4">
            <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
              <Check className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Thank You So Much!</h2>
            <p className="text-xs text-slate-600 max-w-xs mx-auto">
              Your feedback is deeply appreciated by the team at {activeBiz.name}. Your genuine review helps other customers make great decisions.
            </p>
            <div className="pt-4">
              <button
                onClick={() => {
                  setCompleted(false);
                  setReviewResult(null);
                  setAnswers({});
                  setGenerationCount(0);
                }}
                className="text-xs text-indigo-600 font-bold hover:underline"
              >
                Write Another Review
              </button>
            </div>
          </div>
        ) : (
          <div className="p-4 sm:p-6 space-y-5 sm:space-y-6">
            
            {/* Question List */}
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

            {/* Tone & Language Preferences (Only show if allowed by business owner) */}
            {(settings?.allowToneSelection !== false || settings?.allowLanguageSelection !== false) && (
              <div className="pt-3 border-t border-slate-100 grid grid-cols-1 xs:grid-cols-2 gap-2.5 sm:gap-3">
                {settings?.allowToneSelection !== false && (
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tone</label>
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

            {/* Generate Action Button */}
            {!reviewResult && (
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating}
                className="w-full py-3.5 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm rounded-2xl shadow-lg shadow-indigo-100 transition flex items-center justify-center space-x-2 touch-manipulation"
              >
                {isGenerating ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Drafting Natural Review...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Generate Review Draft</span>
                  </>
                )}
              </button>
            )}

            {/* Generated Review Container */}
            {reviewResult && (
              <div className="space-y-4 pt-2 animate-in fade-in">
                <div className="bg-slate-50 border border-indigo-200/80 rounded-2xl p-3.5 sm:p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-indigo-700 flex items-center space-x-1">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span>Review Draft #{generationCount} (Tap to edit)</span>
                    </span>
                    <button
                      onClick={handleGenerate}
                      disabled={isGenerating || generationCount >= MAX_REGENERATIONS_PER_SESSION}
                      className={`text-[11px] font-semibold flex items-center space-x-1 touch-manipulation ${
                        generationCount >= MAX_REGENERATIONS_PER_SESSION
                          ? 'text-slate-400 cursor-not-allowed opacity-60'
                          : 'text-slate-500 hover:text-indigo-600'
                      }`}
                      title={generationCount >= MAX_REGENERATIONS_PER_SESSION ? 'Draft limit reached' : 'Regenerate draft'}
                    >
                      <RefreshCw className={`w-3 h-3 ${isGenerating ? 'animate-spin' : ''}`} />
                      <span>
                        {generationCount >= MAX_REGENERATIONS_PER_SESSION
                          ? 'Limit reached (3/3)'
                          : `Regenerate (${generationCount}/${MAX_REGENERATIONS_PER_SESSION})`}
                      </span>
                    </button>
                  </div>

                  <textarea
                    rows={4}
                    value={editedText}
                    onChange={(e) => setEditedText(e.target.value)}
                    className="w-full text-xs font-normal text-slate-800 bg-white border border-slate-300 rounded-xl p-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none leading-relaxed"
                  />

                  {/* Facts Used Pill List */}
                  {reviewResult.factsUsed.length > 0 && (
                    <div className="text-[10px] text-slate-500 space-y-1">
                      <span className="font-semibold text-slate-600">Facts incorporated:</span>
                      <div className="flex flex-wrap gap-1">
                        {reviewResult.factsUsed.map((fact, fIdx) => (
                          <span key={fIdx} className="bg-slate-200/70 text-slate-700 px-2 py-0.5 rounded-md break-words">
                            {fact}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Primary CTA Buttons */}
                <div className="space-y-2.5">
                  <button
                    onClick={handleCopyReview}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center justify-center space-x-2 touch-manipulation"
                  >
                    {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied to Clipboard!' : 'Copy Review Text'}</span>
                  </button>

                  <button
                    onClick={() => setShowGoogleModal(true)}
                    className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs rounded-xl shadow-md shadow-emerald-100 transition flex items-center justify-center space-x-2 touch-manipulation"
                  >
                    <span>Continue to Google Review</span>
                    <ExternalLink className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Footer info */}
        <div className="bg-slate-50 border-t border-slate-200 py-3 px-4 sm:px-6 text-center text-[10px] text-slate-400">
          Powered by Review Assistant • Genuine Customer Feedback
        </div>
      </div>

      {/* Confirmation Modal Before Opening Google */}
      {showGoogleModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-2xl text-center space-y-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto">
              <ExternalLink className="w-6 h-6" />
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900">Ready to Post?</h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Your draft has been copied to your clipboard. Next, we will open {activeBiz.name}'s Google Review page where you can simply paste and submit!
              </p>
            </div>

            <div className="flex flex-col-reverse xs:flex-row items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowGoogleModal(false)}
                className="w-full xs:flex-1 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition"
              >
                Back to Edit
              </button>
              <button
                type="button"
                onClick={handleOpenGoogle}
                className="w-full xs:flex-1 py-2.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm transition"
              >
                Open Google Page
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
