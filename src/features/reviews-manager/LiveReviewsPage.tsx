import React, { useState } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { SyncedReview } from '../../types';
import { 
  MessageSquare, 
  Sparkles, 
  Send, 
  ExternalLink, 
  Search, 
  Bot
} from 'lucide-react';

export const LiveReviewsPage: React.FC = () => {
  const { currentBusiness, syncedReviews, replyToSyncedReview } = useBusiness();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'SYNCED_REVIEWS' | 'CUSTOMER_DRAFTS'>('SYNCED_REVIEWS');
  const [filterRating, setFilterRating] = useState<'ALL' | 'POSITIVE' | 'CRITICAL'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');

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

  const filteredSynced = syncedReviews.filter(r => {
    const matchRating = filterRating === 'ALL' || (filterRating === 'POSITIVE' ? r.starRating >= 4 : r.starRating <= 3);
    const matchSearch = searchTerm === '' ||
      r.reviewerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.comment.toLowerCase().includes(searchTerm.toLowerCase());
    return matchRating && matchSearch;
  });

  const handleGenerateAiReply = (review: SyncedReview) => {
    setReplyingReviewId(review.id);

    // AI synthesis tailored to sentiment & rating
    setTimeout(() => {
      let draft = '';
      if (review.starRating >= 4) {
        draft = `Hi ${review.reviewerName}, thank you so much for the wonderful ${review.starRating}-star review! We are delighted that you enjoyed your experience with us at ${currentBusiness.name}. We look forward to welcoming you back soon!`;
      } else {
        draft = `Dear ${review.reviewerName}, thank you for your candid feedback. We sincerely apologize that your visit did not meet our usual high standards. We take this seriously and would love the chance to make things right. Please feel free to reach out to our management directly.`;
      }
      setReplyText(draft);
      showToast('AI reply drafted! You can review or edit before submitting.', 'success');
    }, 400);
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

        {/* Tab Toggle */}
        <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-bold shrink-0 self-start sm:self-auto">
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

      {activeTab === 'SYNCED_REVIEWS' ? (
        <>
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

                  <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full self-start sm:self-auto ${
                    review.replyStatus === 'REPLIED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {review.replyStatus === 'REPLIED' ? 'Replied' : 'Pending Reply'}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
                  "{review.comment}"
                </p>

                {/* Published Reply */}
                {review.replyComment && replyingReviewId !== review.id && (
                  <div className="bg-indigo-50/50 p-3.5 rounded-xl border border-indigo-100 space-y-1">
                    <div className="text-[11px] font-bold text-indigo-900 flex items-center space-x-1.5">
                      <Bot className="w-3.5 h-3.5 text-indigo-600" />
                      <span>Your Published Reply ({new Date(review.replyDate || '').toLocaleDateString()}):</span>
                    </div>
                    <p className="text-xs text-slate-700 italic">"{review.replyComment}"</p>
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
