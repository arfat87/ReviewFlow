import React, { useState } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { ReviewPlatform, ReviewDestination } from '../../types';
import { 
  Globe, 
  Plus, 
  ExternalLink, 
  Trash2, 
  Sparkles 
} from 'lucide-react';

const PRESET_PLATFORMS: Array<{ platform: ReviewPlatform; name: string; placeholder: string }> = [
  { platform: 'GOOGLE', name: 'Google Reviews', placeholder: 'https://search.google.com/local/writereview?placeid=...' },
  { platform: 'TRIPADVISOR', name: 'TripAdvisor', placeholder: 'https://www.tripadvisor.com/UserReview-...' },
  { platform: 'YELP', name: 'Yelp', placeholder: 'https://www.yelp.com/writeareview/biz/...' },
  { platform: 'FACEBOOK', name: 'Facebook Reviews', placeholder: 'https://www.facebook.com/yourpage/reviews' },
  { platform: 'TRUSTPILOT', name: 'Trustpilot', placeholder: 'https://www.trustpilot.com/evaluate/yourdomain.com' },
  { platform: 'ZOMATO', name: 'Zomato', placeholder: 'https://www.zomato.com/yourrestaurant' },
];

export const DestinationsPage: React.FC = () => {
  const { currentBusiness, destinations, addDestination, updateDestination, deleteDestination, settings, updateSettings } = useBusiness();
  const { showToast } = useToast();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState<ReviewPlatform>('TRIPADVISOR');
  const [customName, setCustomName] = useState('TripAdvisor');
  const [url, setUrl] = useState('');
  const [isPrimary, setIsPrimary] = useState(false);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const handlePlatformChange = (p: ReviewPlatform) => {
    setSelectedPlatform(p);
    const found = PRESET_PLATFORMS.find(item => item.platform === p);
    if (found) setCustomName(found.name);
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    await addDestination(selectedPlatform, customName.trim(), url.trim(), isPrimary);
    showToast(`${customName} review destination added!`, 'success');
    setUrl('');
    setIsPrimary(false);
    setShowAddModal(false);
  };

  const handleToggleActive = async (dest: ReviewDestination) => {
    await updateDestination({ ...dest, isActive: !dest.isActive });
    showToast(`${dest.platformName} ${dest.isActive ? 'deactivated' : 'activated'}`, 'info');
  };

  const handleToggleMultiChoice = async () => {
    if (!settings) return;
    const newVal = !settings.allowMultiPlatformChoice;
    await updateSettings({ ...settings, allowMultiPlatformChoice: newVal });
    showToast(newVal ? 'Customer platform selection enabled!' : 'Single platform redirect enabled', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-blue-50 border border-blue-200 px-3 py-1 rounded-full text-xs font-bold text-blue-700 mb-2">
            <Globe className="w-3.5 h-3.5" />
            <span>Omnichannel Platform Expansion</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
            <span>Review Platforms & Destinations</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Allow customers to publish their drafted reviews to Google, TripAdvisor, Yelp, Facebook, or Trustpilot.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl shadow-xs transition"
        >
          <Plus className="w-4 h-4" />
          <span>Add Platform URL</span>
        </button>
      </div>

      {/* Multi-platform switch card */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 p-4 sm:p-5 rounded-2xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-bold text-sm flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>Customer Platform Selector</span>
          </h3>
          <p className="text-xs text-slate-300 mt-0.5">
            When enabled, customers can choose which platform they want to paste their review on after drafting.
          </p>
        </div>

        <button
          onClick={handleToggleMultiChoice}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition flex items-center space-x-2 shrink-0 ${
            settings?.allowMultiPlatformChoice
              ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
              : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
          }`}
        >
          <span>{settings?.allowMultiPlatformChoice ? 'Enabled (Multi-Choice)' : 'Disabled (Google Only)'}</span>
        </button>
      </div>

      {/* Destinations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {destinations.map(dest => (
          <div
            key={dest.id}
            className={`bg-white rounded-2xl border p-4 sm:p-5 transition hover:shadow-md flex flex-col justify-between ${
              dest.isPrimary ? 'border-indigo-400 ring-2 ring-indigo-100' : 'border-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-sm text-slate-900">{dest.platformName}</span>
                  {dest.isPrimary && (
                    <span className="text-[10px] bg-indigo-100 text-indigo-700 font-bold px-2 py-0.5 rounded-full">
                      Primary
                    </span>
                  )}
                </div>

                <button
                  onClick={() => handleToggleActive(dest)}
                  className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full transition ${
                    dest.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {dest.isActive ? 'Active' : 'Paused'}
                </button>
              </div>

              <p className="text-xs text-slate-500 font-mono break-all line-clamp-2 bg-slate-50 p-2 rounded-lg border border-slate-100">
                {dest.reviewUrl}
              </p>
            </div>

            <div className="flex items-center justify-between pt-4 mt-3 border-t border-slate-100">
              <a
                href={dest.reviewUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold flex items-center space-x-1"
              >
                <span>Test Link</span>
                <ExternalLink className="w-3 h-3" />
              </a>

              <button
                onClick={() => deleteDestination(dest.id)}
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition"
                title="Remove destination"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl animate-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-900 mb-1">Add Review Platform</h3>
            <p className="text-xs text-slate-500 mb-4">
              Add your official review destination link for any third-party platform.
            </p>

            <form onSubmit={handleAdd} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Platform</label>
                <select
                  value={selectedPlatform}
                  onChange={(e) => handlePlatformChange(e.target.value as ReviewPlatform)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  {PRESET_PLATFORMS.map(p => (
                    <option key={p.platform} value={p.platform}>{p.name}</option>
                  ))}
                  <option value="OTHER">Other Custom Platform</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Platform Label Name</label>
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Direct Write Review URL *</label>
                <input
                  type="url"
                  required
                  placeholder="https://..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  className="w-full text-xs border border-slate-300 rounded-lg px-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-mono"
                />
              </div>

              <div className="flex items-center space-x-2 pt-1">
                <input
                  type="checkbox"
                  id="primaryDest"
                  checked={isPrimary}
                  onChange={(e) => setIsPrimary(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="primaryDest" className="text-xs text-slate-700 font-medium">
                  Set as primary default review link
                </label>
              </div>

              <div className="flex items-center justify-end space-x-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="text-xs font-semibold text-slate-600 hover:text-slate-800 px-3 py-2"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-xl shadow-xs transition"
                >
                  Save Platform
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
