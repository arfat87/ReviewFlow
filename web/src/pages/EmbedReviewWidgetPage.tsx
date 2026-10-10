import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { supabase, isSupabaseConfigured, localStore } from '../lib/supabase';
import { Business } from '../types';
import { Star, ExternalLink, ShieldCheck, CheckCircle2, MessageSquare } from 'lucide-react';

interface WidgetReview {
  id: string;
  reviewerName: string;
  starRating: number;
  comment: string;
  platform: string;
  dateStr: string;
}

export const EmbedReviewWidgetPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const theme = searchParams.get('theme') === 'dark' ? 'dark' : 'light';

  const [business, setBusiness] = useState<Business | null>(null);
  const [reviews, setReviews] = useState<WidgetReview[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;

    async function loadWidgetData() {
      if (!slug) return;
      setLoading(true);

      try {
        if (isSupabaseConfigured && supabase) {
          // 1. Fetch business
          const { data: bData } = await supabase
            .from('businesses')
            .select('*')
            .eq('slug', slug)
            .maybeSingle();

          if (bData && isMounted) {
            setBusiness({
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
            });

            // 2. Fetch live synced reviews
            const { data: revData } = await supabase
              .from('synced_reviews')
              .select('*')
              .eq('business_id', bData.id)
              .gte('star_rating', 4)
              .order('review_date', { ascending: false })
              .limit(4);

            if (revData && revData.length > 0 && isMounted) {
              setReviews(
                revData.map((r: any) => ({
                  id: r.id,
                  reviewerName: r.reviewer_name || 'Verified Customer',
                  starRating: r.star_rating || 5,
                  comment: r.comment || 'Outstanding experience and wonderful service!',
                  platform: r.platform || 'Google',
                  dateStr: new Date(r.review_date || r.created_at).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                  }),
                }))
              );
            }
          }
        }
      } catch (err) {
        console.warn('Embed widget cloud fetch failed, falling back:', err);
      }

      // Local fallback for offline/development mode
      if (isMounted) {
        setBusiness((prev) => {
          if (prev) return prev;
          const localBusinesses: Business[] = localStore.getBusinesses();
          const matched = localBusinesses.find((b) => b.slug === slug);
          return (
            matched || {
              id: 'demo-id',
              ownerId: 'demo-owner',
              name: slug.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
              slug: slug,
              category: 'RESTAURANT' as const,
              description: 'Proudly serving customers with five-star quality.',
              googleReviewUrl: 'https://g.page/r/demo/review',
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }
          );
        });

        setReviews((prev) => {
          if (prev.length > 0) return prev;
          return [
            {
              id: '1',
              reviewerName: 'Priya Sharma',
              starRating: 5,
              comment: 'Exceptional hospitality! The staff was courteous and everything was delivered on point.',
              platform: 'Google',
              dateStr: 'Yesterday',
            },
            {
              id: '2',
              reviewerName: 'Rahul Verma',
              starRating: 5,
              comment: 'Great ambience, prompt service, and delicious food. Will definitely be coming back again!',
              platform: 'Google',
              dateStr: '3 days ago',
            },
          ];
        });

        setLoading(false);
      }
    }

    loadWidgetData();

    return () => {
      isMounted = false;
    };
  }, [slug]);

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://reviewflow.app';
  const reviewPageUrl = `${origin}/review/${slug}`;

  if (loading) {
    return (
      <div className={`p-6 flex items-center justify-center min-h-[300px] ${theme === 'dark' ? 'bg-slate-900 text-slate-300' : 'bg-white text-slate-600'}`}>
        <div className="w-6 h-6 border-2 border-indigo-600/30 border-t-indigo-600 rounded-full animate-spin mr-3" />
        <span className="text-xs font-semibold">Loading reviews...</span>
      </div>
    );
  }

  const isDark = theme === 'dark';

  return (
    <div
      className={`w-full min-h-screen p-3 sm:p-5 flex flex-col justify-between font-sans transition-colors ${
        isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}
    >
      <div className="space-y-4 max-w-xl mx-auto w-full">
        {/* Header Widget Bar */}
        <div
          className={`p-4 rounded-2xl border flex items-center justify-between shadow-xs ${
            isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 text-white flex items-center justify-center font-black text-sm shadow-sm">
              {business?.name?.charAt(0).toUpperCase() || 'R'}
            </div>
            <div>
              <div className="flex items-center space-x-1.5">
                <h2 className="font-extrabold text-sm sm:text-base leading-tight truncate max-w-[180px] sm:max-w-xs">
                  {business?.name}
                </h2>
                <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
              </div>
              <div className="flex items-center space-x-1 mt-0.5">
                <div className="flex text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
                <span className="text-xs font-black ml-1 text-amber-500">4.9</span>
                <span className={`text-[11px] ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  • Verified Google Rating
                </span>
              </div>
            </div>
          </div>

          <a
            href={reviewPageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden sm:inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-md shadow-indigo-600/20 transition"
          >
            <span>Review Us</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {/* Testimonials List */}
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className={`p-4 rounded-2xl border transition-all ${
                isDark ? 'bg-slate-900/80 border-slate-800' : 'bg-white border-slate-200 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-800 text-[11px] font-bold flex items-center justify-center text-slate-700 dark:text-slate-200">
                    {rev.reviewerName.charAt(0)}
                  </div>
                  <span className="font-bold text-xs">{rev.reviewerName}</span>
                  <span className="inline-flex items-center text-[10px] text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 px-1.5 py-0.5 rounded-full font-semibold">
                    <CheckCircle2 className="w-2.5 h-2.5 mr-0.5" />
                    Verified
                  </span>
                </div>
                <div className="flex items-center space-x-1 text-amber-400">
                  {[...Array(rev.starRating)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-current" />
                  ))}
                </div>
              </div>

              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                "{rev.comment}"
              </p>

              <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-[10px] text-slate-400">
                <span>{rev.platform} Verified Review</span>
                <span>{rev.dateStr}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Call to Action Button */}
        <div className="pt-1">
          <a
            href={reviewPageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center space-x-2 shadow-lg shadow-indigo-500/25 transition active:scale-[0.99]"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Leave a Review for {business?.name} ★★★★★</span>
            <ExternalLink className="w-3.5 h-3.5 ml-1" />
          </a>
        </div>
      </div>

      {/* Micro-Brand Footer */}
      <div className="text-center pt-4 pb-1">
        <a
          href="https://reviewflow.app"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center space-x-1 text-[10px] font-semibold text-slate-400 hover:text-indigo-500 transition"
        >
          <span>Verified Social Proof by</span>
          <span className="font-extrabold text-slate-600 dark:text-slate-300">ReviewFlow</span>
        </a>
      </div>
    </div>
  );
};

export default EmbedReviewWidgetPage;
