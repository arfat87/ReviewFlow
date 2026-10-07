import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useBusiness } from '../context/BusinessContext';
import { Settings, Check, ExternalLink, Save, RefreshCw, AlertTriangle, Zap } from 'lucide-react';
import { ReviewTone, ReviewLength, SupportedLanguage } from '../types';
import { validateGoogleReviewUrl } from '../lib/validation';
import { initiateGoogleBusinessOAuth } from '../lib/googleBusiness';

export const SettingsPage: React.FC = () => {
  const { 
    currentBusiness, 
    settings, 
    updateBusiness, 
    updateSettings, 
    disconnectGoogleLocation, 
    refreshGoogleLocationData,
    searchKeywords
  } = useBusiness();

  // Business form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<any>('RESTAURANT');
  const [description, setDescription] = useState('');
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');

  // Google Profile State & Actions
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showDisconnectModal, setShowDisconnectModal] = useState(false);
  const [actionSuccessMsg, setActionSuccessMsg] = useState('');

  // Settings form state
  const [defaultTone, setDefaultTone] = useState<ReviewTone>('NATURAL');
  const [defaultLength, setDefaultLength] = useState<ReviewLength>('MEDIUM');
  const [defaultLanguage, setDefaultLanguage] = useState<SupportedLanguage>('en');
  const [allowToneSelection, setAllowToneSelection] = useState(true);
  const [allowLanguageSelection, setAllowLanguageSelection] = useState(true);

  // Auto-Reply & SEO Search Keywords State
  const [enableAutoReply, setEnableAutoReply] = useState(true);
  const [includeSeoKeywords, setIncludeSeoKeywords] = useState(true);
  const [customSignature, setCustomSignature] = useState('Warmly, Chef & Management Team');

  const [saved, setSaved] = useState(false);
  const [urlError, setUrlError] = useState('');

  useEffect(() => {
    if (currentBusiness) {
      setName(currentBusiness.name || '');
      setCategory(currentBusiness.category || 'RESTAURANT');
      setDescription(currentBusiness.description || '');
      setGoogleReviewUrl(currentBusiness.googleReviewUrl || '');
      setAddress(currentBusiness.address || '');
      setPhone(currentBusiness.phone || '');
    }
    if (settings) {
      setDefaultTone(settings.defaultTone);
      setDefaultLength(settings.defaultLength);
      setDefaultLanguage(settings.defaultLanguage);
      setAllowToneSelection(settings.allowToneSelection);
      setAllowLanguageSelection(settings.allowLanguageSelection);
      setEnableAutoReply(settings.enableAutoReply ?? true);
      setIncludeSeoKeywords(settings.includeSeoKeywordsInReply ?? true);
      setCustomSignature(settings.autoReplyCustomSignature || 'Warmly, Chef & Management Team');
    }
  }, [currentBusiness, settings]);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError('');

    const validation = validateGoogleReviewUrl(googleReviewUrl);
    if (!validation.isValid) {
      setUrlError(validation.error || 'Please enter a valid HTTPS Google Review URL.');
      return;
    }

    const cleanUrl = validation.sanitizedUrl || googleReviewUrl.trim();

    await updateBusiness({
      ...currentBusiness,
      name,
      category,
      description,
      googleReviewUrl: cleanUrl,
      address,
      phone,
      updatedAt: new Date().toISOString(),
    });

    if (settings) {
      await updateSettings({
        ...settings,
        defaultTone,
        defaultLength,
        defaultLanguage,
        allowToneSelection,
        allowLanguageSelection,
        enableAutoReply,
        includeSeoKeywordsInReply: includeSeoKeywords,
        autoReplyCustomSignature: customSignature.trim(),
      });
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-5xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
          <Settings className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" />
          <span>Business & Review Engine Settings</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Manage your Google Business Profile connection, AI review tone preferences, and compliance controls.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-5 sm:space-y-6">
        {/* Google Profile Connection Card */}
        <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center space-x-2">
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <h2 className="text-xs sm:text-sm font-bold text-slate-900">Google Business Profile Integration</h2>
            </div>
            
            {currentBusiness.googleConnectionStatus === 'CONNECTED' ? (
              <span className="text-[11px] sm:text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full font-bold flex items-center space-x-1">
                <Check className="w-3.5 h-3.5" />
                <span>Connected & Verified</span>
              </span>
            ) : (
              <span className="text-[11px] sm:text-xs text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-1 rounded-full font-semibold">
                Disconnected / Manual
              </span>
            )}
          </div>

          {/* Connection Details Banner */}
          {currentBusiness.googleConnectionStatus === 'CONNECTED' ? (
            <div className="bg-slate-50 rounded-xl p-3.5 border border-slate-200 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="font-bold text-slate-800 flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    <span>Synced Location: {currentBusiness.name}</span>
                  </div>
                  {currentBusiness.googlePlaceId && (
                    <div className="text-[11px] text-slate-500 font-mono">
                      Place ID: {currentBusiness.googlePlaceId}
                    </div>
                  )}
                  {currentBusiness.googleLastSyncedAt && (
                    <div className="text-[11px] text-slate-400">
                      Last synchronized: {new Date(currentBusiness.googleLastSyncedAt).toLocaleDateString()} {new Date(currentBusiness.googleLastSyncedAt).toLocaleTimeString()}
                    </div>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setIsRefreshing(true);
                      await refreshGoogleLocationData(currentBusiness.id);
                      setIsRefreshing(false);
                      setActionSuccessMsg('Google Business Profile data synchronized!');
                      setTimeout(() => setActionSuccessMsg(''), 3000);
                    }}
                    disabled={isRefreshing}
                    className="px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-700 hover:bg-slate-50 font-semibold flex items-center space-x-1 shadow-2xs"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>Refresh</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDisconnectModal(true)}
                    className="px-2.5 py-1.5 bg-white border border-rose-200 rounded-lg text-rose-600 hover:bg-rose-50 font-semibold shadow-2xs"
                  >
                    Disconnect
                  </button>
                </div>
              </div>

              {actionSuccessMsg && (
                <div className="text-[11px] text-emerald-700 bg-emerald-100/60 p-2 rounded-lg font-medium flex items-center space-x-1.5">
                  <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{actionSuccessMsg}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-amber-50/60 rounded-xl p-3.5 border border-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold text-amber-900">Google Business Profile Not Connected</p>
                <p className="text-amber-800 text-[11px] mt-0.5">
                  Connect your Google account to automatically synchronize place IDs, addresses, and official review links.
                </p>
              </div>
              <button
                type="button"
                onClick={() => initiateGoogleBusinessOAuth()}
                className="py-2 px-3.5 bg-white border border-amber-300 hover:border-amber-400 text-amber-900 rounded-lg font-bold shadow-2xs shrink-0 flex items-center justify-center space-x-2"
              >
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                </svg>
                <span>Connect Google Profile</span>
              </button>
            </div>
          )}

          {/* Disconnect Confirmation Modal */}
          {showDisconnectModal && (
            <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
              <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-slate-200 space-y-4">
                <div className="flex items-center space-x-2 text-rose-600 font-bold text-sm">
                  <AlertTriangle className="w-5 h-5 shrink-0" />
                  <span>Disconnect Google Business Profile?</span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Disconnecting will stop automatic synchronization with Google. Your existing ReviewFlow QR codes, custom questions, review history, and campaign analytics will <strong>remain completely intact and operational</strong>.
                </p>
                <div className="flex items-center justify-end space-x-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDisconnectModal(false)}
                    className="px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await disconnectGoogleLocation(currentBusiness.id);
                      setShowDisconnectModal(false);
                      setActionSuccessMsg('Google profile disconnected. Your data is preserved.');
                      setTimeout(() => setActionSuccessMsg(''), 3000);
                    }}
                    className="px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-lg shadow-2xs"
                  >
                    Confirm Disconnect
                  </button>
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Google Review Write Link (URL)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                required
                value={googleReviewUrl}
                onChange={(e) => setGoogleReviewUrl(e.target.value)}
                placeholder="https://g.page/r/.../review or https://search.google.com/local/writereview?placeid=..."
                className="flex-1 text-xs sm:text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              {googleReviewUrl && (
                <a
                  href={googleReviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1 transition shrink-0"
                >
                  <span>Test Link</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
            {urlError && (
              <p className="text-xs text-rose-600 font-medium mt-1.5 flex items-center space-x-1">
                <span>{urlError}</span>
              </p>
            )}
            <p className="text-[11px] text-slate-400 mt-1">
              Customers will be directed to this link when they choose to copy and submit their review to Google.
            </p>
          </div>
        </div>

        {/* Business Information */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            Business Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Business Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="RESTAURANT">Restaurant / Cafe</option>
                <option value="SALON">Salon / Spa</option>
                <option value="HOTEL">Hotel / Hospitality</option>
                <option value="RETAIL">Retail / Shop</option>
                <option value="SERVICES">Services / Healthcare</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Specialty</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Specialty coffee, artisanal pastries, and friendly study atmosphere"
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* AI Assistant Preferences */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-bold text-slate-900 border-b border-slate-100 pb-3">
            AI Review Drafting Engine Options
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default Tone</label>
              <select
                value={defaultTone}
                onChange={(e) => setDefaultTone(e.target.value as ReviewTone)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="NATURAL">Natural & Genuine</option>
                <option value="CASUAL">Casual & Friendly</option>
                <option value="FORMAL">Formal & Professional</option>
                <option value="ENTHUSIASTIC">Enthusiastic & Warm</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default Length</label>
              <select
                value={defaultLength}
                onChange={(e) => setDefaultLength(e.target.value as ReviewLength)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="SHORT">Short (2-3 sentences)</option>
                <option value="MEDIUM">Medium (Balanced)</option>
                <option value="DETAILED">Detailed</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Default Language</label>
              <select
                value={defaultLanguage}
                onChange={(e) => setDefaultLanguage(e.target.value as SupportedLanguage)}
                className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value="en">English</option>
                <option value="hinglish">Hinglish</option>
                <option value="hi">Hindi (हिंदी)</option>
                <option value="bn">Bengali (বাংলা)</option>
                <option value="es">Spanish (Español)</option>
                <option value="fr">French (Français)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 space-y-2">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="toneCheck"
                checked={allowToneSelection}
                onChange={(e) => setAllowToneSelection(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
              />
              <label htmlFor="toneCheck" className="text-xs text-slate-700 font-medium">
                Allow customers to switch review tone (Casual, Formal, Enthusiastic)
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="langCheck"
                checked={allowLanguageSelection}
                onChange={(e) => setAllowLanguageSelection(e.target.checked)}
                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
              />
              <label htmlFor="langCheck" className="text-xs text-slate-700 font-medium">
                Allow customers to switch language on the review page
              </label>
            </div>
          </div>
        </div>

        {/* AI Auto-Reply & Search Keywords SEO Settings */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
              <Zap className="w-4 h-4 text-indigo-600" />
              <span>AI Review Auto-Reply & SEO Keywords Controls</span>
            </h2>
            <Link
              to="/seo-keywords"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center space-x-1"
            >
              <span>Manage Dish & Search Keywords ({searchKeywords.length})</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="flex items-start space-x-3">
              <input
                type="checkbox"
                id="autoReplyCheck"
                checked={enableAutoReply}
                onChange={(e) => setEnableAutoReply(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
              />
              <label htmlFor="autoReplyCheck" className="cursor-pointer">
                <span className="font-bold text-slate-800">Always-On AI Auto-Pilot for Incoming Reviews</span>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Automatically generates and publishes personalized responses to Google reviews, saving time and keeping customers engaged.
                </p>
              </label>
            </div>

            <div className="flex items-start space-x-3">
              <input
                type="checkbox"
                id="seoKeywordsCheck"
                checked={includeSeoKeywords}
                onChange={(e) => setIncludeSeoKeywords(e.target.checked)}
                className="mt-0.5 w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
              />
              <label htmlFor="seoKeywordsCheck" className="cursor-pointer">
                <span className="font-bold text-slate-800">Weave Search Keywords into AI Replies</span>
                <p className="text-slate-500 text-[11px] mt-0.5">
                  Naturally mentions your target dish and atmosphere keywords (e.g. signature Biryani, Butter Chicken, Family Dining) in owner responses to maximize Google Maps ranking.
                </p>
              </label>
            </div>

            <div className="pt-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Owner / Chef Signature on Replies
              </label>
              <input
                type="text"
                value={customSignature}
                onChange={(e) => setCustomSignature(e.target.value)}
                placeholder="e.g. Warmly, Chef Farhan & Limra Team"
                className="w-full sm:w-96 text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
              />
            </div>
          </div>
        </div>

        {/* Submit */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pt-2">
          {saved && (
            <span className="text-xs text-emerald-600 font-semibold flex items-center space-x-1 animate-in fade-in self-start sm:self-auto">
              <Check className="w-4 h-4" />
              <span>Settings successfully updated!</span>
            </span>
          )}
          <button
            type="submit"
            className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm px-6 py-2.5 rounded-xl shadow-xs transition"
          >
            <Save className="w-4 h-4" />
            <span>Save Changes</span>
          </button>
        </div>
      </form>
    </div>
  );
};
