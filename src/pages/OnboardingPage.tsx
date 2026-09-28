import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { 
  GoogleBusinessAccount, 
  GoogleBusinessLocation, 
  OnboardingStep, 
  BusinessCategory 
} from '../types';
import { 
  fetchGoogleAccounts, 
  fetchGoogleLocations, 
  generateGoogleReviewUrl, 
  mapGoogleCategoryToBusinessCategory,
  initiateGoogleBusinessOAuth
} from '../lib/googleBusiness';
import { INDUSTRY_QUESTION_PRESETS } from '../data/questionPresets';
import { QrCodeCard } from '../components/QrCodeCard';
import { 
  Building2, 
  MapPin, 
  CheckCircle2, 
  ArrowRight, 
  Sparkles, 
  Search, 
  RefreshCw, 
  ExternalLink, 
  ShieldCheck, 
  ChevronRight, 
  AlertCircle
} from 'lucide-react';

export const OnboardingPage: React.FC = () => {
  const { user } = useAuth();
  const { businesses, connectGoogleLocation, addBusiness, addQuestion, currentBusiness } = useBusiness();


  // Onboarding Step Flow
  const [step, setStep] = useState<OnboardingStep>('CONNECT_GOOGLE');

  // Accounts & Locations state
  const [accounts, setAccounts] = useState<GoogleBusinessAccount[]>([]);
  const [selectedAccountName, setSelectedAccountName] = useState<string>('');
  const [locations, setLocations] = useState<GoogleBusinessLocation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<GoogleBusinessLocation | null>(null);
  
  // Loading & Error states
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Editable Import Details (Step 3)
  const [businessName, setBusinessName] = useState('');
  const [category, setCategory] = useState<BusinessCategory>('RESTAURANT');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [reviewUrl, setReviewUrl] = useState('');
  const [isManual, setIsManual] = useState(false);

  // Selected Preset Questions (Step 4)
  const [selectedPresetId, setSelectedPresetId] = useState<string>('preset_restaurants');
  const [selectedQuestionIndices, setSelectedQuestionIndices] = useState<number[]>([0, 1, 2, 3]);

  // Check if user is logged in; if so, fetch Google accounts
  useEffect(() => {
    if (user) {
      loadGoogleAccounts();
    }
  }, [user]);

  const loadGoogleAccounts = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const accs = await fetchGoogleAccounts();
      setAccounts(accs);
      if (accs.length > 0) {
        setSelectedAccountName(accs[0].name);
        await loadLocations(accs[0].name);
        setStep('SELECT_BUSINESS');
      }
    } catch (err: any) {
      // In local fallback or if not yet connected, stay on CONNECT_GOOGLE
      console.warn('Google accounts load note:', err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadLocations = async (accountName: string) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const locs = await fetchGoogleLocations(accountName);
      setLocations(locs);
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to load business locations.');
    } finally {
      setLoading(false);
    }
  };

  const handleAccountChange = async (accName: string) => {
    setSelectedAccountName(accName);
    setSelectedLocation(null);
    await loadLocations(accName);
  };

  // Step 1: Initiate Google Connection
  const handleConnectGoogle = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      await initiateGoogleBusinessOAuth({ redirectPath: '/auth/google-callback' });
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to initiate Google connection.');
      setLoading(false);
    }
  };

  // Step 2: Location selection
  const handleSelectLocation = (loc: GoogleBusinessLocation) => {
    setSelectedLocation(loc);
    setBusinessName(loc.title || '');
    const mappedCat = mapGoogleCategoryToBusinessCategory(loc.primaryCategory);
    setCategory(mappedCat);
    setAddress(loc.formattedAddress || (loc.addressLines ? loc.addressLines.join(', ') : ''));
    setPhone(loc.primaryPhone || '');
    setReviewUrl(loc.googleReviewUrl || generateGoogleReviewUrl(loc.placeId));

    // Update preset based on category
    const foundPreset = INDUSTRY_QUESTION_PRESETS.find(p => p.category === mappedCat) || INDUSTRY_QUESTION_PRESETS[0];
    setSelectedPresetId(foundPreset.id);
    setSelectedQuestionIndices(foundPreset.questions.map((_, idx) => idx));

    setStep('CONFIRM_IMPORT');
  };

  const handleManualStart = () => {
    setIsManual(true);
    setSelectedLocation(null);
    setBusinessName('');
    setCategory('RESTAURANT');
    setAddress('');
    setPhone('');
    setReviewUrl('');
    const defaultPreset = INDUSTRY_QUESTION_PRESETS[0];
    setSelectedPresetId(defaultPreset.id);
    setSelectedQuestionIndices(defaultPreset.questions.map((_, idx) => idx));
    setStep('CONFIRM_IMPORT');
  };

  // Step 3 -> Step 4
  const handleConfirmImport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName.trim()) {
      setErrorMsg('Please enter a business name.');
      return;
    }
    if (!reviewUrl.trim()) {
      setErrorMsg('Please enter a Google Review link.');
      return;
    }
    setErrorMsg('');
    setStep('SETUP_QUESTIONS');
  };

  // Preset switch
  const handlePresetChange = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = INDUSTRY_QUESTION_PRESETS.find(p => p.id === presetId);
    if (preset) {
      setCategory(preset.category);
      setSelectedQuestionIndices(preset.questions.map((_, idx) => idx));
    }
  };

  const toggleQuestionIndex = (idx: number) => {
    setSelectedQuestionIndices(prev => 
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
    );
  };

  // Step 4 -> Step 5: Save everything and generate QR
  const handleFinalizeSetup = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      let createdBiz;
      const activePreset = INDUSTRY_QUESTION_PRESETS.find(p => p.id === selectedPresetId) || INDUSTRY_QUESTION_PRESETS[0];

      if (selectedLocation && !isManual) {
        // Connect Google Location directly
        createdBiz = await connectGoogleLocation({
          ...selectedLocation,
          title: businessName.trim(),
          formattedAddress: address.trim(),
          primaryPhone: phone.trim(),
          googleReviewUrl: reviewUrl.trim(),
        }, category);
      } else {
        // Create manual business
        const baseSlug = businessName.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') || 'business';
        let slug = baseSlug;
        let c = 1;
        while (businesses.some(b => b.slug === slug)) {
          slug = `${baseSlug}-${c}`;
          c++;
        }

        createdBiz = await addBusiness({
          ownerId: user?.id || 'dev_owner',
          name: businessName.trim(),
          slug,
          category,
          address: address.trim(),
          phone: phone.trim(),
          googleReviewUrl: reviewUrl.trim(),
          googleConnectionStatus: 'DISCONNECTED',
        });

        // Seed chosen questions
        const questionsToAdd = activePreset.questions.filter((_, idx) => selectedQuestionIndices.includes(idx));
        for (let i = 0; i < questionsToAdd.length; i++) {
          const q = questionsToAdd[i];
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

      setStep('CREATE_FIRST_QR');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to complete business setup.');
    } finally {
      setLoading(false);
    }
  };

  // Filter locations
  const filteredLocations = locations.filter(loc => {
    const q = searchTerm.toLowerCase();
    const titleMatch = loc.title?.toLowerCase().includes(q);
    const addrMatch = loc.formattedAddress?.toLowerCase().includes(q) || loc.locality?.toLowerCase().includes(q);
    const catMatch = loc.primaryCategory?.toLowerCase().includes(q);
    return titleMatch || addrMatch || catMatch;
  });

  const activePreset = INDUSTRY_QUESTION_PRESETS.find(p => p.id === selectedPresetId) || INDUSTRY_QUESTION_PRESETS[0];

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        
        {/* Top Header & Step Progress Bar */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center space-x-2 text-xs font-bold text-indigo-600 uppercase tracking-wider mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Business Profile Onboarding</span>
              </div>
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                {step === 'CONNECT_GOOGLE' && 'Connect Your Google Business Profile'}
                {step === 'SELECT_BUSINESS' && 'Select Your Business Location'}
                {step === 'CONFIRM_IMPORT' && 'Confirm Business Information'}
                {step === 'SETUP_QUESTIONS' && 'Suggested Review Questions'}
                {step === 'CREATE_FIRST_QR' && 'Your ReviewFlow Standee is Ready!'}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {step === 'CONNECT_GOOGLE' && 'Authorize ReviewFlow to discover your verified business locations.'}
                {step === 'SELECT_BUSINESS' && 'Choose which Google profile location to configure with dynamic review QR codes.'}
                {step === 'CONFIRM_IMPORT' && 'Verify your direct Google Review link, address, and category.'}
                {step === 'SETUP_QUESTIONS' && 'ReviewFlow drafts authentic reviews based on these verified customer responses.'}
                {step === 'CREATE_FIRST_QR' && 'Scan, test, or print your standee to begin collecting customer reviews.'}
              </p>
            </div>

            <div className="flex items-center space-x-2 text-xs font-semibold text-slate-500">
              <span className={`px-2.5 py-1 rounded-full ${step === 'CONNECT_GOOGLE' ? 'bg-indigo-600 text-white' : 'bg-slate-100'}`}>1</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className={`px-2.5 py-1 rounded-full ${step === 'SELECT_BUSINESS' ? 'bg-indigo-600 text-white' : 'bg-slate-100'}`}>2</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className={`px-2.5 py-1 rounded-full ${step === 'CONFIRM_IMPORT' ? 'bg-indigo-600 text-white' : 'bg-slate-100'}`}>3</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className={`px-2.5 py-1 rounded-full ${step === 'SETUP_QUESTIONS' ? 'bg-indigo-600 text-white' : 'bg-slate-100'}`}>4</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-300" />
              <span className={`px-2.5 py-1 rounded-full ${step === 'CREATE_FIRST_QR' ? 'bg-emerald-600 text-white' : 'bg-slate-100'}`}>5</span>
            </div>
          </div>

          {errorMsg && (
            <div className="text-xs text-rose-700 bg-rose-50 p-3.5 rounded-2xl border border-rose-200 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        {/* ------------------------------------------------------------------ */}
        {/* STEP 1: CONNECT GOOGLE BUSINESS PROFILE */}
        {/* ------------------------------------------------------------------ */}
        {step === 'CONNECT_GOOGLE' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
              <div className="space-y-4">
                <div className="inline-flex p-3 rounded-2xl bg-indigo-50 text-indigo-600">
                  <Building2 className="w-8 h-8" />
                </div>
                <h2 className="text-xl font-bold text-slate-900">
                  Connect Once. Sync All Locations Automatically.
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Connecting your Google Business Profile imports your verified Place ID, exact address, store hours, and official Google Review link.
                </p>

                <div className="space-y-2 text-xs text-slate-600 pt-1">
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Instant Place ID and Review link verification</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Multi-location support for franchises and chains</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>Customer flow remains 100% login-free</span>
                  </div>
                </div>

                <div className="pt-4 space-y-3">
                  <button
                    type="button"
                    onClick={handleConnectGoogle}
                    disabled={loading}
                    className="w-full py-3.5 px-4 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm rounded-xl border border-slate-300 shadow-xs transition flex items-center justify-center space-x-3 cursor-pointer hover:border-slate-400"
                  >
                    <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                    </svg>
                    <span>{loading ? 'Opening Google Authorization...' : 'Connect with Google Business Profile'}</span>
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      onClick={handleManualStart}
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold underline underline-offset-2"
                    >
                      Or set up manually without Google Business Profile
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 rounded-2xl p-6 border border-slate-200 space-y-4">
                <div className="flex items-center space-x-2 text-slate-800 font-bold text-sm">
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                  <span>Google Security & Privacy Promise</span>
                </div>
                <div className="space-y-3 text-xs text-slate-600">
                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <p className="font-semibold text-slate-800">Server-Side Token Storage</p>
                    <p className="text-slate-500 mt-0.5">Google OAuth tokens are stored in encrypted backend tables protected by Row Level Security. Tokens are never exposed in browser storage.</p>
                  </div>
                  <div className="p-3 bg-white rounded-xl border border-slate-200">
                    <p className="font-semibold text-slate-800">No Review Manipulation</p>
                    <p className="text-slate-500 mt-0.5">ReviewFlow does not submit or delete Google reviews automatically. Customers paste their drafted words directly on Google.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STEP 2: SELECT GOOGLE LOCATION */}
        {/* ------------------------------------------------------------------ */}
        {step === 'SELECT_BUSINESS' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              {accounts.length > 1 && (
                <div className="flex items-center space-x-2">
                  <label className="text-xs font-bold text-slate-700">Account:</label>
                  <select
                    value={selectedAccountName}
                    onChange={(e) => handleAccountChange(e.target.value)}
                    className="text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {accounts.map(acc => (
                      <option key={acc.name} value={acc.name}>{acc.accountName}</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Search locations by title, address, or category..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <button
                type="button"
                onClick={() => selectedAccountName && loadLocations(selectedAccountName)}
                disabled={loading}
                className="p-2 text-slate-500 hover:text-indigo-600 rounded-xl hover:bg-slate-100 transition self-end sm:self-auto"
                title="Refresh locations"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {loading ? (
              <div className="py-12 text-center space-y-3">
                <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto" />
                <p className="text-xs text-slate-500">Retrieving verified Google Business locations...</p>
              </div>
            ) : filteredLocations.length === 0 ? (
              <div className="py-12 text-center space-y-4 bg-slate-50 rounded-2xl border border-slate-200">
                <Building2 className="w-10 h-10 text-slate-400 mx-auto" />
                <div className="space-y-1">
                  <p className="font-bold text-slate-800 text-sm">No Google locations found</p>
                  <p className="text-xs text-slate-500">We couldn't find locations under this account or your search filter.</p>
                </div>
                <button
                  type="button"
                  onClick={handleManualStart}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-semibold hover:bg-indigo-700 transition"
                >
                  Configure Business Manually
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredLocations.map(loc => {
                  const isAlreadyConnected = businesses.some(b => b.googleLocationResourceName === loc.name);

                  return (
                    <div 
                      key={loc.name}
                      className="p-5 rounded-2xl border border-slate-200 hover:border-indigo-400 hover:shadow-md transition flex flex-col justify-between space-y-3 bg-white"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold text-slate-900 text-sm">{loc.title}</h3>
                          {loc.primaryCategory && (
                            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 bg-slate-100 text-slate-700 rounded-md shrink-0">
                              {loc.primaryCategory}
                            </span>
                          )}
                        </div>

                        {loc.formattedAddress && (
                          <div className="flex items-start space-x-1.5 text-xs text-slate-500">
                            <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                            <span>{loc.formattedAddress}</span>
                          </div>
                        )}

                        <div className="flex items-center space-x-2 text-[11px] text-slate-400 pt-1">
                          <span className="inline-flex items-center space-x-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            <span>Verified Place ID</span>
                          </span>
                          {loc.storeCode && (
                            <>
                              <span>•</span>
                              <span>Code: {loc.storeCode}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                        {isAlreadyConnected ? (
                          <span className="text-xs font-bold text-emerald-600 flex items-center space-x-1">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Already Configured</span>
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">Ready to import</span>
                        )}

                        <button
                          type="button"
                          onClick={() => handleSelectLocation(loc)}
                          className="py-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center space-x-1.5 shadow-xs"
                        >
                          <span>{isAlreadyConnected ? 'Re-link' : 'Import'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STEP 3: CONFIRM IMPORTED INFORMATION */}
        {/* ------------------------------------------------------------------ */}
        {step === 'CONFIRM_IMPORT' && (
          <form onSubmit={handleConfirmImport} className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="font-bold text-slate-900 text-base">
                {isManual ? 'Manual Business Setup' : 'Review Google Profile Details'}
              </h2>
              <button
                type="button"
                onClick={() => setStep('SELECT_BUSINESS')}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                ← Back to locations
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Business Name *</label>
                <input
                  type="text"
                  required
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder="e.g. Limra Restaurant & Cafe"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">ReviewFlow Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none bg-white font-medium"
                >
                  <option value="RESTAURANT">Restaurant & Dining</option>
                  <option value="SALON">Salon & Spa</option>
                  <option value="HOTEL">Hotel & Hospitality</option>
                  <option value="RETAIL">Retail & Boutique</option>
                  <option value="GYM">Gym & Fitness</option>
                  <option value="HEALTHCARE">Healthcare & Clinic</option>
                  <option value="SERVICES">Professional Services</option>
                  <option value="AUTOMOTIVE">Automotive & Repair</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder="Street, City, Postal Code"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Contact Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder="+1 (555) 000-0000"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700">Google Review Destination URL *</label>
                  {reviewUrl && (
                    <a
                      href={reviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center space-x-1"
                    >
                      <span>Test Link</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <input
                  type="url"
                  required
                  value={reviewUrl}
                  onChange={(e) => setReviewUrl(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl px-3.5 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  placeholder="https://search.google.com/local/writereview?placeid=..."
                />
              </div>
            </div>

            <div className="pt-4 flex items-center justify-end space-x-3">
              <button
                type="submit"
                className="py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center space-x-2"
              >
                <span>Continue to Question Setup</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STEP 4: SETUP QUESTIONS PRESET */}
        {/* ------------------------------------------------------------------ */}
        {step === 'SETUP_QUESTIONS' && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h2 className="font-bold text-slate-900 text-base">Select Question Preset</h2>
                <p className="text-xs text-slate-500">Pick which questions customers will answer when scanning your counter QR code.</p>
              </div>

              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-slate-600">Preset:</span>
                <select
                  value={selectedPresetId}
                  onChange={(e) => handlePresetChange(e.target.value)}
                  className="text-xs bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {INDUSTRY_QUESTION_PRESETS.map(p => (
                    <option key={p.id} value={p.id}>{p.categoryLabel}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-3">
              {activePreset.questions.map((q, idx) => {
                const isSelected = selectedQuestionIndices.includes(idx);

                return (
                  <div 
                    key={idx}
                    onClick={() => toggleQuestionIndex(idx)}
                    className={`p-4 rounded-2xl border transition cursor-pointer flex items-start space-x-3 ${
                      isSelected 
                        ? 'border-indigo-500 bg-indigo-50/40' 
                        : 'border-slate-200 bg-slate-50/50 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => {}}
                      className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900 text-xs">{q.questionText}</span>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase px-1.5 py-0.5 bg-white border border-slate-200 rounded">
                          {q.questionType}
                        </span>
                      </div>
                      {q.options && q.options.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {q.options.slice(0, 5).map((opt, oIdx) => (
                            <span key={oIdx} className="text-[10px] px-2 py-0.5 bg-white border border-slate-200 rounded-full text-slate-600">
                              {opt}
                            </span>
                          ))}
                          {q.options.length > 5 && (
                            <span className="text-[10px] text-slate-400 pl-1">+{q.options.length - 5} more</span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-4 flex items-center justify-between border-t border-slate-100">
              <button
                type="button"
                onClick={() => setStep('CONFIRM_IMPORT')}
                className="text-xs text-slate-500 hover:text-slate-800"
              >
                ← Back
              </button>

              <button
                type="button"
                onClick={handleFinalizeSetup}
                disabled={loading || selectedQuestionIndices.length === 0}
                className="py-3 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center space-x-2"
              >
                <span>{loading ? 'Generating Business Profile...' : 'Save & Create QR Standee'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------------ */}
        {/* STEP 5: FIRST QR READY & COMPLETED */}
        {/* ------------------------------------------------------------------ */}
        {step === 'CREATE_FIRST_QR' && currentBusiness && (
          <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-sm space-y-6">
            <div className="text-center space-y-2 max-w-md mx-auto">
              <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <h2 className="text-2xl font-black text-slate-900">Your Standee is Ready to Print!</h2>
              <p className="text-xs text-slate-500">
                Customers scan this QR code, answer your 3–4 prompts, and generate a natural draft ready to paste into Google Reviews.
              </p>
            </div>

            <div className="max-w-md mx-auto">
              <QrCodeCard
                campaign={{
                  id: 'camp_init',
                  businessId: currentBusiness.id,
                  name: 'Main Counter QR',
                  code: 'COUNTER-01',
                  qrPayloadUrl: `${window.location.origin}/review/${currentBusiness.slug}`,
                  locationTag: 'Billing Counter',
                  scansCount: 0,
                  sessionsStarted: 0,
                  reviewsGenerated: 0,
                  reviewsCopied: 0,
                  googleClicks: 0,
                  isActive: true,
                  createdAt: new Date().toISOString(),
                }}
                businessName={currentBusiness.name}
                category={currentBusiness.category}
              />
            </div>

            <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/dashboard"
                className="w-full sm:w-auto py-3 px-8 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition text-center"
              >
                Open Owner Dashboard
              </Link>

              <Link
                to={`/review/${currentBusiness.slug}`}
                target="_blank"
                className="w-full sm:w-auto py-3 px-6 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-sm rounded-xl transition text-center flex items-center justify-center space-x-1.5"
              >
                <span>Test Customer Experience</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
