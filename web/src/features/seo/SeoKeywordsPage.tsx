import React, { useState } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { 
  TrendingUp, 
  Search, 
  Plus, 
  Trash2, 
  Star, 
  CheckCircle2, 
  Flame, 
  Globe, 
  Zap, 
  Save,
  RefreshCw,
  Loader2,
  MapPin,
  BarChart3
} from 'lucide-react';
import { cleanKeyword } from '../../lib/seoKeywords';

export const SeoKeywordsPage: React.FC = () => {
  const { 
    currentBusiness, 
    searchKeywords, 
    addSearchKeyword, 
    deleteSearchKeyword, 
    toggleKeywordTarget, 
    syncGoogleKeywords,
    settings, 
    updateSettings
  } = useBusiness();
  const { showToast } = useToast();

  const [newKeyword, setNewKeyword] = useState('');
  const [filterType, setFilterType] = useState<'ALL' | 'GOOGLE_MAPS_INSIGHTS' | 'TARGET' | 'AUTO_EXTRACTED'>('ALL');
  const [keywordSearch, setKeywordSearch] = useState('');
  const [isSyncingMaps, setIsSyncingMaps] = useState(false);
  
  // Google Search Simulator State
  const [simulatedQuery, setSimulatedQuery] = useState(
    searchKeywords.length > 0 ? searchKeywords[0].keyword : 'Best Dum Biryani'
  );

  // Settings State
  const [enableAutoReply, setEnableAutoReply] = useState(settings?.enableAutoReply ?? true);
  const [includeSeoKeywords, setIncludeSeoKeywords] = useState(settings?.includeSeoKeywordsInReply ?? true);
  const [customSignature, setCustomSignature] = useState(settings?.autoReplyCustomSignature || 'Chef & The Team');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const handleAddKeyword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = cleanKeyword(newKeyword);
    if (!cleaned) {
      showToast('Please enter a valid keyword or dish phrase (at least 3 characters).', 'error');
      return;
    }

    try {
      await addSearchKeyword(cleaned, 'MANUAL', true);
      setNewKeyword('');
      setSimulatedQuery(cleaned);
      showToast(`Keyword "${cleaned}" added to your target ranking bank!`, 'success');
    } catch {
      showToast('Failed to add keyword.', 'error');
    }
  };

  const handleDeleteKeyword = async (id: string, keyword: string) => {
    await deleteSearchKeyword(id);
    showToast(`Removed "${keyword}".`, 'info');
  };

  const handleToggleTarget = async (id: string) => {
    await toggleKeywordTarget(id);
  };

  const handleSyncGoogleMapsKeywords = async () => {
    setIsSyncingMaps(true);
    try {
      const synced = await syncGoogleKeywords();
      const verifiedCount = synced.filter(k => k.googleMapsSynced || k.source === 'GOOGLE_MAPS_INSIGHTS').length;
      showToast(
        `Synced ${verifiedCount} Google Maps Search Keywords with live monthly search impressions!`,
        'success'
      );
      if (synced.length > 0) {
        setSimulatedQuery(synced[0].keyword);
      }
    } catch {
      showToast('Failed to sync Google Maps search keywords. Please retry.', 'error');
    } finally {
      setIsSyncingMaps(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setIsSavingSettings(true);
    try {
      await updateSettings({
        ...settings,
        enableAutoReply,
        includeSeoKeywordsInReply: includeSeoKeywords,
        autoReplyCustomSignature: customSignature.trim(),
      });
      showToast('Auto-Reply & SEO Ranking settings saved successfully!', 'success');
    } finally {
      setIsSavingSettings(false);
    }
  };

  const filteredKeywords = searchKeywords.filter(k => {
    const matchesFilter = 
      filterType === 'ALL' ||
      (filterType === 'GOOGLE_MAPS_INSIGHTS' && (k.googleMapsSynced || k.source === 'GOOGLE_MAPS_INSIGHTS')) ||
      (filterType === 'TARGET' && k.isTargetRanking) ||
      (filterType === 'AUTO_EXTRACTED' && k.source === 'AUTO_EXTRACTED');
    const matchesSearch = keywordSearch === '' || k.keyword.toLowerCase().includes(keywordSearch.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const totalCount = searchKeywords.length;
  const mapsVerifiedCount = searchKeywords.filter(k => k.googleMapsSynced || k.source === 'GOOGLE_MAPS_INSIGHTS').length;
  const totalMonthlyImpressions = searchKeywords.reduce((sum, k) => sum + (k.monthlyImpressions || 0), 0);
  const targetCount = searchKeywords.filter(k => k.isTargetRanking).length;
  const autoExtractedCount = searchKeywords.filter(k => k.source === 'AUTO_EXTRACTED').length;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-xl shadow-indigo-100 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-indigo-500/30 border border-indigo-400/40 px-3 py-1 rounded-full text-xs font-bold text-indigo-200 mb-2.5">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            <span>Local SEO & Google Ranking Booster</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black break-words">
            Search Keywords & Auto-Reply Hub
          </h1>
          <p className="text-indigo-200 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Ensure your restaurant ranks #1 when customers search for your dishes, specialties, and dining vibe on Google Maps & Google Search.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isSyncingMaps}
            onClick={handleSyncGoogleMapsKeywords}
            className="flex-1 xs:flex-none flex items-center justify-center space-x-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-black px-4 py-2.5 rounded-xl shadow-md transition disabled:opacity-60"
          >
            {isSyncingMaps ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            <span>{isSyncingMaps ? 'Syncing Maps...' : 'Sync Google Maps Search Keywords'}</span>
          </button>

          <a
            href="#simulator"
            className="flex-1 xs:flex-none flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs sm:text-sm font-bold px-4 py-2.5 rounded-xl shadow-xs transition"
          >
            <Search className="w-4 h-4" />
            <span>Test Google Rank Simulator</span>
          </a>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Tracked Keywords</span>
            <Search className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{totalCount}</div>
          <p className="text-[11px] text-slate-500 mt-1">Dishes & specialties tracked</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Priority Target</span>
            <Star className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{targetCount}</div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">Active in Review & Reply AI</p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Maps Verified</span>
            <MapPin className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">{mapsVerifiedCount}</div>
          <p className="text-[11px] text-emerald-600 font-semibold mt-1">
            {totalMonthlyImpressions > 0
              ? `${totalMonthlyImpressions.toLocaleString()} monthly impressions`
              : 'Click Sync Maps to import volume'}
          </p>
        </div>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">SEO Boost Power</span>
            <Flame className="w-4 h-4 text-rose-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-slate-900">
            {targetCount > 0 ? Math.min(100, 60 + targetCount * 8) : 50}%
          </div>
          <p className="text-[11px] text-slate-500 mt-1">Local Maps indexing strength</p>
        </div>
      </div>

      {/* Add New Keyword Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <Plus className="w-4 h-4 text-indigo-600" />
            <span>Add New Restaurant Search Keyword</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Enter dishes, specialties, or terms people search on Google (e.g., "Best Dum Biryani", "Cozy Coffee Cafe", "Late Night Pizza", "Family Dinner").
          </p>
        </div>

        <form onSubmit={handleAddKeyword} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3.5" />
            <input
              type="text"
              placeholder="e.g. Chicken Tikka, Crispy Dosa, Romantic Dining, Fast WiFi Cafe..."
              value={newKeyword}
              onChange={(e) => setNewKeyword(e.target.value)}
              className="w-full text-xs sm:text-sm border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 sm:py-3 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
            />
          </div>
          <button
            type="submit"
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 sm:py-3 rounded-xl shadow-xs transition flex items-center justify-center space-x-1.5 shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Keyword</span>
          </button>
        </form>

        {/* Quick Suggestion Chips */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400 font-semibold">Suggested for {currentBusiness.category}:</span>
          {[
            'Best Dum Biryani',
            'Authentic Butter Chicken',
            'Crispy Garlic Naan',
            'Family Friendly Dining',
            'Late Night Cafe',
            'Clean & Hygienic Food'
          ].map((sug, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setNewKeyword(sug)}
              className="text-[11px] bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 hover:border-indigo-200 border border-slate-200/60 px-2.5 py-1 rounded-lg text-slate-600 font-medium transition"
            >
              + {sug}
            </button>
          ))}
        </div>
      </div>

      {/* Keywords Management Grid / Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Table Filter Bar */}
        <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search keyword list..."
              value={keywordSearch}
              onChange={(e) => setKeywordSearch(e.target.value)}
              className="w-full text-xs border border-slate-300 rounded-xl pl-9 pr-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap bg-slate-100 p-0.5 rounded-xl text-xs font-semibold">
            {(['ALL', 'GOOGLE_MAPS_INSIGHTS', 'TARGET', 'AUTO_EXTRACTED'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setFilterType(tab)}
                className={`px-3 py-1.5 rounded-lg transition ${
                  filterType === tab ? 'bg-white text-indigo-700 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab === 'ALL'
                  ? `All (${totalCount})`
                  : tab === 'GOOGLE_MAPS_INSIGHTS'
                  ? `Maps Verified (${mapsVerifiedCount})`
                  : tab === 'TARGET'
                  ? `Target (${targetCount})`
                  : `Auto-Discovered (${autoExtractedCount})`}
              </button>
            ))}
          </div>
        </div>

        {/* Keyword Items List */}
        {filteredKeywords.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Search className="w-8 h-8 text-slate-300 mx-auto" />
            <h3 className="text-sm font-bold text-slate-700">No Keywords Match</h3>
            <p className="text-xs text-slate-400">Add keywords above or change your filter.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredKeywords.map(item => (
              <div 
                key={item.id} 
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/60 transition"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {item.keyword}
                    </span>
                    {(item.googleMapsSynced || item.source === 'GOOGLE_MAPS_INSIGHTS') && (
                      <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded-full inline-flex items-center space-x-1">
                        <MapPin className="w-2.5 h-2.5 text-emerald-600" />
                        <span>Google Maps Verified</span>
                      </span>
                    )}
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      item.source === 'GOOGLE_MAPS_INSIGHTS'
                        ? 'bg-teal-100 text-teal-800'
                        : item.source === 'AUTO_EXTRACTED'
                        ? 'bg-purple-100 text-purple-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {item.source === 'GOOGLE_MAPS_INSIGHTS'
                        ? 'Maps Insights'
                        : item.source === 'AUTO_EXTRACTED'
                        ? 'Auto-Extracted'
                        : 'Owner Added'}
                    </span>
                    {item.isTargetRanking && (
                      <span className="text-[10px] font-bold bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full flex items-center space-x-1">
                        <Star className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
                        <span>Target Priority</span>
                      </span>
                    )}
                    {typeof item.monthlyImpressions === 'number' && item.monthlyImpressions > 0 && (
                      <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full inline-flex items-center space-x-1">
                        <BarChart3 className="w-2.5 h-2.5" />
                        <span>{item.monthlyImpressions.toLocaleString()} searches/mo</span>
                        {typeof item.trendDelta === 'number' && item.trendDelta !== 0 && (
                          <span className={item.trendDelta > 0 ? 'text-emerald-600' : 'text-rose-600'}>
                            ({item.trendDelta > 0 ? `+${item.trendDelta}%` : `${item.trendDelta}%`})
                          </span>
                        )}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>Mentioned in <strong>{item.occurrences}</strong> reviews</span>
                    <span>•</span>
                    <span>Added {new Date(item.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>

                <div className="flex items-center space-x-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setSimulatedQuery(item.keyword);
                      document.getElementById('simulator')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="text-xs font-semibold px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 rounded-lg transition flex items-center space-x-1"
                  >
                    <Search className="w-3 h-3" />
                    <span>Test Google Rank</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleTarget(item.id)}
                    title={item.isTargetRanking ? 'Remove from Priority' : 'Set as Priority Target'}
                    className={`p-1.5 rounded-lg border transition ${
                      item.isTargetRanking 
                        ? 'bg-amber-50 text-amber-600 border-amber-200' 
                        : 'bg-white text-slate-400 border-slate-200 hover:text-slate-600'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${item.isTargetRanking ? 'fill-amber-500' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeleteKeyword(item.id, item.keyword)}
                    title="Delete keyword"
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Live Google Search & Maps Ranking Simulator */}
      <div id="simulator" className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-7 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div className="inline-flex items-center space-x-1.5 text-xs font-bold text-indigo-600 mb-1">
              <Globe className="w-3.5 h-3.5" />
              <span>Live Search Simulator</span>
            </div>
            <h2 className="text-base font-bold text-slate-900">
              How Your Restaurant Appears on Google Search & Maps
            </h2>
          </div>
          <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full self-start sm:self-auto">
            #1 Local Pack Result Preview
          </span>
        </div>

        {/* Search Input Bar Mock */}
        <div className="bg-slate-50 p-2.5 rounded-2xl border border-slate-200 flex items-center space-x-2">
          <Search className="w-4 h-4 text-slate-400 ml-2" />
          <input
            type="text"
            value={simulatedQuery}
            onChange={(e) => setSimulatedQuery(e.target.value)}
            placeholder="Type search query, e.g. Best Biryani near me..."
            className="w-full text-xs sm:text-sm bg-transparent border-none focus:outline-none font-semibold text-slate-800"
          />
          <button
            type="button"
            className="bg-indigo-600 text-white font-bold text-xs px-3 py-1.5 rounded-xl shrink-0"
          >
            Simulate
          </button>
        </div>

        {/* Realistic Google Search & Local Pack Preview */}
        <div className="bg-slate-50/70 border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-3 font-sans">
          <div className="flex items-center space-x-2 text-[11px] text-slate-500">
            <span className="font-bold text-slate-800">google.com</span>
            <span>›</span>
            <span>maps</span>
            <span>›</span>
            <span>{currentBusiness.slug}</span>
          </div>

          <div className="space-y-1">
            <h3 className="text-base sm:text-lg font-bold text-blue-700 hover:underline cursor-pointer flex items-center space-x-2">
              <span>{currentBusiness.name}</span>
            </h3>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-amber-500 font-bold">4.9 ★★★★★</span>
              <span className="text-slate-600">(184 Google reviews)</span>
              <span className="text-slate-400">•</span>
              <span className="text-slate-600 font-medium capitalize">{currentBusiness.category.toLowerCase()}</span>
              <span className="text-slate-400">•</span>
              <span className="text-emerald-700 font-bold">Open now</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed pt-1">
              {currentBusiness.address || '42 Main Boulevard, Central District'} • {currentBusiness.phone || '+1 (555) 234-5678'}
            </p>
          </div>

          {/* Review Snippet with Matched Keyword */}
          <div className="bg-white p-3.5 rounded-xl border border-slate-200 space-y-1.5 text-xs">
            <div className="text-slate-700 leading-relaxed">
              <span className="font-semibold text-slate-900">Review mention: </span>
              "We had an incredible dining experience! If you're looking for the{' '}
              <span className="bg-amber-100 text-amber-900 font-bold px-1 rounded">
                {simulatedQuery || 'Best Dum Biryani'}
              </span>{' '}
              and prompt service, {currentBusiness.name} is unmatched in quality and taste."
            </div>

            <div className="flex items-center space-x-1.5 text-[11px] text-indigo-700 font-semibold pt-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Owner auto-replied confirming {simulatedQuery || 'signature dishes'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Auto-Pilot & SEO Settings Card */}
      <form onSubmit={handleSaveSettings} className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center space-x-2">
            <Zap className="w-4 h-4 text-indigo-600" />
            <span>AI Auto-Reply & SEO Keyword Injection Controls</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure how incoming reviews and customer drafts receive automatic replies.
          </p>
        </div>

        <div className="space-y-3.5 text-xs">
          <label className="flex items-start space-x-3 cursor-pointer">
            <input
              type="checkbox"
              checked={enableAutoReply}
              onChange={(e) => setEnableAutoReply(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
            />
            <div>
              <span className="font-bold text-slate-800">Enable AI Auto-Pilot on Incoming Reviews</span>
              <p className="text-slate-500 text-[11px]">Automatically posts genuine, warm replies as soon as new reviews are synced.</p>
            </div>
          </label>

          <label className="flex items-start space-x-3 cursor-pointer">
            <input
              type="checkbox"
              checked={includeSeoKeywords}
              onChange={(e) => setIncludeSeoKeywords(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500"
            />
            <div>
              <span className="font-bold text-slate-800">Weave Target SEO Search Keywords in AI Replies</span>
              <p className="text-slate-500 text-[11px]">Boosts Google search indexing by including your top dishes in owner responses.</p>
            </div>
          </label>

          <div className="pt-2">
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Restaurant Manager / Chef Signature
            </label>
            <input
              type="text"
              value={customSignature}
              onChange={(e) => setCustomSignature(e.target.value)}
              placeholder="e.g. Warmly, Chef Farhan & The Limra Team"
              className="w-full sm:w-96 text-xs border border-slate-300 rounded-xl p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={isSavingSettings}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs sm:text-sm px-5 py-2.5 rounded-xl shadow-xs transition flex items-center space-x-1.5"
          >
            <Save className="w-4 h-4" />
            <span>{isSavingSettings ? 'Saving...' : 'Save Auto-Reply & SEO Settings'}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
