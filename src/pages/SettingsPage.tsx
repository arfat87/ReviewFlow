import React, { useState, useEffect } from 'react';
import { useBusiness } from '../context/BusinessContext';
import { Settings, ShieldCheck, Check, ExternalLink, Save } from 'lucide-react';
import { ReviewTone, ReviewLength, SupportedLanguage } from '../types';
import { validateGoogleReviewUrl } from '../lib/validation';

export const SettingsPage: React.FC = () => {
  const { currentBusiness, settings, updateBusiness, updateSettings } = useBusiness();

  // Business form state
  const [name, setName] = useState('');
  const [category, setCategory] = useState<any>('RESTAURANT');
  const [description, setDescription] = useState('');
  const [googleReviewUrl, setGoogleReviewUrl] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');

  // Settings form state
  const [defaultTone, setDefaultTone] = useState<ReviewTone>('NATURAL');
  const [defaultLength, setDefaultLength] = useState<ReviewLength>('MEDIUM');
  const [defaultLanguage, setDefaultLanguage] = useState<SupportedLanguage>('en');
  const [allowToneSelection, setAllowToneSelection] = useState(true);
  const [allowLanguageSelection, setAllowLanguageSelection] = useState(true);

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
        {/* Google Profile Connection */}
        <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-xs sm:text-sm font-bold text-slate-900">Google Business Profile Connection</h2>
            <span className="text-[11px] sm:text-xs text-emerald-600 font-semibold flex items-center space-x-1">
              <ShieldCheck className="w-4 h-4" />
              <span>Direct Link Support</span>
            </span>
          </div>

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
