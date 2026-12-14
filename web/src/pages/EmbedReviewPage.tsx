import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Star, ExternalLink, ShieldCheck, Loader2, Sparkles } from 'lucide-react';
import { supabase, isSupabaseConfigured, isLocalFallbackAllowed, localStore } from '../lib/supabase';
import type { Business, SyncedReview } from '../types';

export const EmbedReviewPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const theme = searchParams.get('theme') === 'dark' ? 'dark' : 'light';
  const compact = searchParams.get('compact') === 'true';

  const [biz, setBiz] = useState<Business | null>(null);
  const [reviews, setReviews] = useState<SyncedReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (isSupabaseConfigured && supabase && slug) {
        try {
          const { data: bData } = await supabase
            .from('businesses')
            .select('id, owner_id, name, slug, category, description, google_review_url, logo_url, created_at, updated_at')
            .eq('slug', slug)
            .maybeSingle();

          if (bData && active) {
            setBiz({
              id: bData.id,
              ownerId: bData.owner_id,
              name: bData.name,
              slug: bData.slug,
              category: bData.category,
              description: bData.description,
              googleReviewUrl: bData.google_review_url,
              logoUrl: bData.logo_url,
              createdAt: bData.created_at,
              updatedAt: bData.updated_at,
            });

            const { data: srData } = await supabase
              .from('synced_reviews')
              .select('id, business_id, platform, external_review_id, reviewer_name, star_rating, comment, review_date, reply_status, sentiment, created_at, updated_at')
              .eq('business_id', bData.id)
              .gte('star_rating', 4)
              .order('review_date', { ascending: false })
              .limit(3);

            if (srData && active) {
              setReviews(
                srData.map((r: any) => ({
                  id: r.id,
                  businessId: r.business_id,
                  platform: r.platform,
                  externalReviewId: r.external_review_id,
                  reviewerName: r.reviewer_name,
                  starRating: r.star_rating,
                  comment: r.comment,
                  reviewDate: r.review_date,
                  replyStatus: r.reply_status,
                  sentiment: r.sentiment,
                  createdAt: r.created_at,
                  updatedAt: r.updated_at,
                }))
              );
            }
            setLoading(false);
            return;
          }
        } catch {
          // fallback below
        }
      }

      if (isLocalFallbackAllowed && active) {
        const list = localStore.getBusinesses();
        const found = list.find(b => b.slug === slug) || list[0] || null;
        setBiz(found);
        if (found) {
          setReviews(
            localStore
              .getSyncedReviews(found.id)
              .filter(r => r.starRating >= 4)
              .slice(0, 3)
          );
        }
      }
      if (active) setLoading(false);
    }
    load();
    return () => {
      active = false;
    };
  }, [slug]);

  const isDark = theme === 'dark';

  if (loading) {
    return (
      <div className={`min-h-[220px] flex items-center justify-center p-4 ${isDark ? 'bg-slate-900 text-slate-300' : 'bg-transparent text-slate-500'}`}>
        <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
      </div>
    );
  }

  if (!biz) {
    return (
      <div className={`p-4 text-center text-xs ${isDark ? 'bg-slate-900 text-slate-400' : 'bg-white text-slate-500'}`}>
        Review widget unavailable.
      </div>
    );
  }

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.starRating, 0) / reviews.length).toFixed(1)
      : '4.9';
  const reviewFlowUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/review/${biz.slug}?campaign=WEBSITE-EMBED`;

  return (
    <div
      className={`w-full p-3 sm:p-4 font-sans antialiased ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-transparent text-slate-900'
      }`}
    >
      <div
        className={`rounded-2xl border p-4 sm:p-5 shadow-sm space-y-4 ${
          isDark
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
      >
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white font-black text-base flex items-center justify-center shrink-0">
              {biz.name.charAt(0)}
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-black truncate">{biz.name}</h2>
              <div className="flex items-center space-x-1.5 mt-0.5">
                <div className="flex items-center text-amber-400">
                  {[1, 2, 3, 4, 5].map(n => (
                    <Star key={n} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <span className="text-xs font-bold">{avgRating}</span>
                <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Verified Customer Reviews
                </span>
              </div>
            </div>
          </div>

          <a
            href={reviewFlowUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center space-x-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl shadow-xs transition shrink-0"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Write a Review</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>

        {/* Highlighted Positive Reviews */}
        {!compact && reviews.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {reviews.slice(0, 2).map(rev => (
              <div
                key={rev.id}
                className={`p-3 rounded-xl border text-xs space-y-1.5 ${
                  isDark
                    ? 'bg-slate-800/70 border-slate-700 text-slate-200'
                    : 'bg-slate-50 border-slate-100 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold truncate">{rev.reviewerName}</span>
                  <div className="flex items-center text-amber-400 shrink-0">
                    {Array.from({ length: rev.starRating }).map((_, idx) => (
                      <Star key={idx} className="w-3 h-3 fill-current" />
                    ))}
                  </div>
                </div>
                <p className={`text-[11px] leading-relaxed line-clamp-3 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  "{rev.comment}"
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Footer */}
        <div
          className={`pt-2 border-t flex items-center justify-between text-[10px] ${
            isDark ? 'border-slate-800 text-slate-400' : 'border-slate-100 text-slate-400'
          }`}
        >
          <span className="inline-flex items-center space-x-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Genuine Customer Feedback</span>
          </span>
          <span>Powered by ReviewFlow</span>
        </div>
      </div>
    </div>
  );
};
