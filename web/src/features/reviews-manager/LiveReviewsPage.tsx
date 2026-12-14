import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { SyncedReview, BadReviewAutoReplyMode } from '../../types';
import { generateAutoReplyForReview, detectComplaintTopic } from '../../lib/seoKeywords';
import { 
  MessageSquare, 
  Sparkles, 
  Send, 
  ExternalLink, 
  Search, 
  Bot,
  Zap,
  TrendingUp,
  Check,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck
} from 'lucide-react';

export const LiveReviewsPage: React.FC = () => {
  const { 
    currentBusiness, 
    syncedReviews, 
    replyToSyncedReview, 
    searchKeywords, 
    runAutoPilotReplies, 
    syncGoogleReviews,
    settings, 
    updateSettings 
  } = useBusiness();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'SYNCED_REVIEWS' | 'CUSTOMER_DRAFTS'>('SYNCED_REVIEWS');
  const [filterRating, setFilterRating] = useState<'ALL' | 'POSITIVE' | 'CRITICAL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [isRunningAutoPilot, setIsRunningAutoPilot] = useState(false);
  const [isSyncingReviews, setIsSyncingReviews] = useState(false);

  // Replying state
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  const pendingReviewsCount = syncedReviews.filter(r => r.replyStatus === 'PENDING_REPLY').length;
  const isAutoPilotActive = settings?.enableAutoReply ?? true;
  const badReviewPolicy: BadReviewAutoReplyMode = settings?.badReviewAutoReplyMode || 'APPROVE_FIRST';
  const targetKeywords = searchKeywords.filter(k => k.isTargetRanking);
  const googleMapsKeywords = searchKeywords
    .filter(k => k.googleMapsSynced || k.source === 'GOOGLE_MAPS_INSIGHTS')
    .map(k => k.keyword);

  const handleToggleAutoPilot = async () => {
    if (!settings) return;
    const newState = !isAutoPilotActive;
    await updateSettings({
      ...settings,
      enableAutoReply: newState,
    });
    showToast(`AI Auto-Pilot is now ${newState ? 'Active & Ready' : 'Paused'}.`, 'info');
  };

  const handleChangeBadReviewPolicy = async (mode: BadReviewAutoReplyMode) => {
    if (!settings) return;
    await updateSettings({
      ...settings,
      badReviewAutoReplyMode: mode,
    });
    showToast(
      mode === 'APPROVE_FIRST'
        ? 'Bad-Review Safety Policy set: Auto 4-5★ + Approve 1-3★.'
        : 'Bad-Review Policy set: Full Auto 1-5★ (De-Escalation active for 1-3★).',
      'success'
    );
  };

  const handleSyncLiveReviews = async () => {
    setIsSyncingReviews(true);
    try {
      const updatedList = await syncGoogleReviews();
      showToast(`Synced ${updatedList.length} live Google Maps reviews!`, 'success');
    } catch {
      showToast('Failed to sync Google reviews. Please check your Google Maps connection.', 'error');
    } finally {
      setIsSyncingReviews(false);
    }
  };

  const handleRunAutoPilotNow = async () => {
    setIsRunningAutoPilot(true);
    try {
      const count = await runAutoPilotReplies();
      if (count > 0) {
        showToast(`⚡ AI Auto-Pilot automatically replied to ${count} review(s) with SEO search keywords!`, 'success');
      } else {
        showToast('All reviews already have replies! Auto-Pilot will reply to new reviews automatically.', 'info');
      }
    } finally {
      setIsRunningAutoPilot(false);
    }
  };

  const filteredSynced = syncedReviews.filter(r => {
    const matchRating = filterRating === 'ALL' || (filterRating === 'POSITIVE' ? r.starRating >= 4 : r.starRating <= 3);
    const matchSearch = searchTerm === '' ||
      r.reviewerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.comment.toLowerCase().includes(searchTerm.toLowerCase());
    return matchRating && matchSearch;
  });

  const handleGenerateAiReply = (review: SyncedReview) => {
    setReplyingReviewId(review.id);

    // AI synthesis tailored to sentiment & rating:
    // Positive 4-5★ weaves Google Maps SEO keywords; 1-3★ triggers Bad-Review De-Escalation Engine
    setTimeout(() => {
      const result = generateAutoReplyForReview({
        review,
        businessName: currentBusiness.name,
        targetKeywords: targetKeywords.map(k => k.keyword),
        priorityGoogleMapsKeywords: googleMapsKeywords,
        signature: settings?.autoReplyCustomSignature || 'Management & Team',
        includeKeywords: settings?.includeSeoKeywordsInReply ?? true,
        managerContact: settings?.managerAlertPhone || settings?.managerAlertEmail || currentBusiness.phone,
      });
      setReplyText(result.replyText);
      showToast(
        result.strategy === 'BAD_REVIEW_DEESCALATION'
          ? 'Empathetic Bad-Review De-Escalation reply drafted (zero promotional SEO stuffing).'
          : 'AI reply drafted with Google Maps SEO search keywords!',
        'success'
      );
    }, 300);
  };

  const handlePostReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    await replyToSyncedReview(reviewId, replyText.trim());
    showToast('Reply published successfully!', 'success');
    setReplyingReviewId(null);
    setReplyText('');
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full text-xs font-bold text-indigo-700 mb-2">
            <Bot className="w-3.5 h-3.5" />
            <span>Reputation & Review Management</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
            <span>Reviews Inbox & AI Auto-Reply</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Monitor public reviews across Google & TripAdvisor, and respond instantly with empathetic AI assistance.
          </p>
        </div>

        {/* Header Actions & Tab Toggle */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            disabled={isSyncingReviews}
            onClick={handleSyncLiveReviews}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition flex items-center space-x-1.5 disabled:opacity-60"
          >
            {isSyncingReviews ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <RefreshCw className="w-3.5 h-3.5" />
            )}
            <span>{isSyncingReviews ? 'Syncing...' : 'Sync Live Google Reviews'}</span>
          </button>

          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0">
            <button
              onClick={() => setActiveTab('SYNCED_REVIEWS')}
              className={`px-3.5 py-1.5 rounded-lg transition ${
                activeTab === 'SYNCED_REVIEWS' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Live Reviews ({syncedReviews.length})
            </button>
            <button
              onClick={() => setActiveTab('CUSTOMER_DRAFTS')}
              className={`px-3.5 py-1.5 rounded-lg transition ${
                activeTab === 'CUSTOMER_DRAFTS' ? 'bg-white text-indigo-700 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Customer Drafts Feed
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'SYNCED_REVIEWS' ? (
        <>
          {/* AI Review Auto-Pilot Controller Banner */}
          <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-2xl p-4 sm:p-5 text-white border border-indigo-900/50 shadow-md space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  isAutoPilotActive ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}>
                  <Zap className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <h2 className="text-sm sm:text-base font-bold text-white">AI Auto-Pilot Mode</h2>
                    <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                      isAutoPilotActive ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40' : 'bg-slate-700 text-slate-300'
                    }`}>
                      {isAutoPilotActive ? 'Active (Auto-Reply ON)' : 'Paused'}
                    </span>
                  </div>
                  <p className="text-xs text-indigo-200/80 mt-0.5">
                    Automatically responds to new customer reviews using warm phrasing and high-ranking SEO search keywords.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={handleToggleAutoPilot}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    isAutoPilotActive 
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700' 
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-500'
                  }`}
                >
                  {isAutoPilotActive ? 'Pause Auto-Pilot' : 'Enable Auto-Pilot'}
                </button>

                <button
                  type="button"
                  disabled={isRunningAutoPilot || pendingReviewsCount === 0}
                  onClick={handleRunAutoPilotNow}
                  className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white shadow-xs transition flex items-center space-x-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isRunningAutoPilot ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Zap className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>Auto-Reply to Pending ({pendingReviewsCount})</span>
                </button>
              </div>
            </div>

            {/* Bad-Review Safety Policy Toggle */}
            <div className="pt-2.5 border-t border-indigo-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
                <div>
                  <span className="font-bold text-white">Bad-Review Policy (1–3★):</span>
                  <span className="text-indigo-200/80 ml-1.5 text-[11px]">
                    {badReviewPolicy === 'APPROVE_FIRST'
                      ? 'Auto-replies 4-5★ immediately; holds 1-3★ for 1-tap owner approval.'
                      : 'Automatically replies to all 1-5★ reviews using diplomatic De-Escalation for 1-3★.'}
                  </span>
                </div>
              </div>

              <div className="inline-flex bg-slate-800/90 p-0.5 rounded-xl border border-slate-700 text-[11px] font-bold shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => handleChangeBadReviewPolicy('APPROVE_FIRST')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    badReviewPolicy === 'APPROVE_FIRST'
                      ? 'bg-amber-400 text-slate-950 shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Auto 4-5★ + Approve 1-3★
                </button>
                <button
                  type="button"
                  onClick={() => handleChangeBadReviewPolicy('AUTO_POST')}
                  className={`px-3 py-1.5 rounded-lg transition ${
                    badReviewPolicy === 'AUTO_POST'
                      ? 'bg-indigo-500 text-white shadow-xs'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Full Auto 1-5★
                </button>
              </div>
            </div>

            {/* Target Keywords Strip */}
            <div className="pt-2 border-t border-indigo-900/40 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-indigo-300 font-semibold flex items-center space-x-1 text-[11px]">
                  <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Rank Boosting Keywords:</span>
                </span>
                {targetKeywords.length > 0 ? (
                  targetKeywords.slice(0, 4).map(k => (
                    <span key={k.id} className="bg-indigo-900/60 text-indigo-200 border border-indigo-700/50 px-2 py-0.5 rounded-md text-[10px] font-medium">
                      #{k.keyword.replace(/\s+/g, '')}
                    </span>
                  ))
                ) : (
                  <span className="text-slate-400 text-[10px]">No target keywords set yet</span>
                )}
              </div>

              <Link
                to="/seo-keywords"
                className="text-indigo-300 hover:text-white font-semibold text-[11px] flex items-center space-x-1"
              >
                <span>Manage Search Keywords Hub</span>
                <ExternalLink className="w-3 h-3" />
              </Link>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-xs">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search reviews by name or keyword..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full text-xs border border-slate-300 rounded-lg pl-9 pr-3 py-2 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
            </div>

            <div className="flex bg-slate-100 p-0.5 rounded-lg text-xs font-medium">
              {(['ALL', 'POSITIVE', 'CRITICAL'] as const).map(f => (
                <button
                  key={f}
                  onClick={() => setFilterRating(f)}
                  className={`px-3 py-1 rounded-md transition ${filterRating === f ? 'bg-white text-slate-900 shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {f === 'ALL' ? 'All Reviews' : f === 'POSITIVE' ? '4-5 Stars' : '1-3 Stars'}
                </button>
              ))}
            </div>
          </div>

          {/* Synced Reviews List */}
          <div className="space-y-4">
            {filteredSynced.map(review => (
              <div
                key={review.id}
                className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3 transition hover:shadow-md"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center space-x-3">
                    <img
                      src={review.reviewerAvatarUrl || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=60&auto=format&fit=crop'}
                      alt={review.reviewerName}
                      className="w-9 h-9 rounded-full object-cover border border-slate-200"
                    />
                    <div>
                      <div className="font-bold text-sm text-slate-900 flex items-center space-x-2">
                        <span>{review.reviewerName}</span>
                        <span className="text-[10px] bg-slate-100 text-slate-600 font-semibold px-2 py-0.5 rounded-full">
                          {review.platform}
                        </span>
                      </div>
                      <div className="flex items-center space-x-2 mt-0.5">
                        <span className="text-amber-400 text-xs font-black tracking-wider">
                          {'★'.repeat(review.starRating)}
                          {'☆'.repeat(5 - review.starRating)}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {new Date(review.reviewDate).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 self-start sm:self-auto">
                    {review.starRating <= 3 && (
                      <span className="text-[10px] font-black px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-200 inline-flex items-center space-x-1">
                        <ShieldAlert className="w-3 h-3 text-rose-600" />
                        <span>
                          Bad-Review De-Escalation
                          {detectComplaintTopic(review.comment)
                            ? ` • ${detectComplaintTopic(review.comment)!.topic.replace(/_/g, ' ')}`
                            : ''}
                        </span>
                      </span>
                    )}
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                      review.replyStatus === 'REPLIED'
                        ? 'bg-emerald-100 text-emerald-800'
                        : review.starRating <= 3 && badReviewPolicy === 'APPROVE_FIRST'
                        ? 'bg-orange-100 text-orange-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {review.replyStatus === 'REPLIED'
                        ? 'Replied'
                        : review.starRating <= 3 && badReviewPolicy === 'APPROVE_FIRST'
                        ? 'Needs Owner Approval'
                        : 'Pending Reply'}
                    </span>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                  "{review.comment}"
                </p>

                {/* Published Reply */}
                {review.replyComment && replyingReviewId !== review.id && (
                  <div className="bg-indigo-50/50 p-3.5 rounded-xl border border-indigo-100 space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="font-bold text-indigo-900 flex items-center space-x-1.5">
                        <Bot className="w-3.5 h-3.5 text-indigo-600" />
                        <span>Your Reply ({new Date(review.replyDate || '').toLocaleDateString()}):</span>
                      </div>
                      <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full">
                        <Check className="w-2.5 h-2.5" />
                        <span>{review.isAutoReplied ? 'AI Auto-Pilot Replied' : 'Published Reply'}</span>
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 italic">"{review.replyComment}"</p>
                    {review.replyKeywordsUsed && review.replyKeywordsUsed.length > 0 && (
                      <div className="pt-1 flex flex-wrap items-center gap-1 border-t border-indigo-100/60">
                        <span className="text-[10px] text-slate-500 font-semibold">SEO Search Keywords Inserted:</span>
                        {review.replyKeywordsUsed.map((kw, i) => (
                          <span key={i} className="text-[10px] font-bold bg-indigo-100 text-indigo-800 px-1.5 py-0.5 rounded">
                            #{kw.replace(/\s+/g, '')}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Reply Composer Modal/Box */}
                {replyingReviewId === review.id ? (
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        <span>AI Reply Composer</span>
                      </span>
                      <button
                        onClick={() => handleGenerateAiReply(review)}
                        className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center space-x-1"
                      >
                        <span>Regenerate Phrasing</span>
                      </button>
                    </div>

                    {/* Quick SEO Keyword Insertion Chips (only for positive 4-5★ reviews) */}
                    {review.starRating >= 4 && targetKeywords.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 text-[11px]">
                        <span className="text-[10px] font-semibold text-slate-500">Insert SEO Keyword:</span>
                        {targetKeywords.slice(0, 4).map(kw => (
                          <button
                            key={kw.id}
                            type="button"
                            onClick={() => {
                              if (!replyText.includes(kw.keyword)) {
                                setReplyText(prev => `${prev} We take great pride in our signature ${kw.keyword}!`);
                              }
                            }}
                            className="text-[10px] font-semibold bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-300 text-slate-700 hover:text-indigo-700 px-2 py-0.5 rounded-md transition"
                          >
                            + {kw.keyword}
                          </button>
                        ))}
                      </div>
                    )}
                    {review.starRating <= 3 && (
                      <div className="text-[11px] bg-rose-50 border border-rose-200 text-rose-800 rounded-lg px-2.5 py-1.5 flex items-center space-x-1.5 font-medium">
                        <ShieldAlert className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                        <span>De-Escalation Active: Promotional SEO keywords suppressed for sincere, calm recovery.</span>
                      </div>
                    )}

                    <textarea
                      rows={3}
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write or review your reply..."
                      className="w-full text-xs border border-slate-300 rounded-lg p-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
                    />

                    <div className="flex items-center justify-end space-x-2">
                      <button
                        onClick={() => setReplyingReviewId(null)}
                        className="text-xs font-semibold text-slate-600 hover:text-slate-800 px-3 py-1.5"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={() => handlePostReply(review.id)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2 rounded-xl shadow-xs transition flex items-center space-x-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Publish Reply to {review.platform}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-end pt-2">
                    <button
                      onClick={() => handleGenerateAiReply(review)}
                      className="text-xs font-bold px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl border border-indigo-200 transition flex items-center space-x-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{review.replyComment ? 'Edit / Re-draft Reply' : '1-Click AI Reply'}</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      ) : (
        /* Customer Drafts Feed redirect card or message */
        <div className="bg-white p-8 rounded-2xl border border-slate-200 text-center space-y-3">
          <MessageSquare className="w-10 h-10 text-indigo-600 mx-auto" />
          <h3 className="font-bold text-base text-slate-800">Visiting Customer Drafts</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            You can view real-time customer generated review drafts and copy conversions in the dedicated Customer Drafts page.
          </p>
          <a
            href="/reviews"
            className="inline-flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-4 py-2.5 rounded-xl transition"
          >
            <span>Open Customer Drafts Stream</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      )}
    </div>
  );
};
