import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useBusiness } from '../../context/BusinessContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/NotificationContext';
import { SubscriptionTier } from '../../types';
import { isProduction, isSupabaseConfigured, supabase } from '../../lib/supabase';
import {
  CreditCard,
  Check,
  ArrowRight,
  ShieldCheck,
  Lock,
  X,
  Sparkles,
} from 'lucide-react';

interface PricingTier {
  id: SubscriptionTier;
  name: string;
  priceMonthly: number;
  description: string;
  popular?: boolean;
  features: string[];
  reviewLimit: number;
  reviewLimitLabel: string;
  qrLimit: string;
  socialAutopostBadge: string;
}

const PLANS: PricingTier[] = [
  {
    id: 'FREE',
    name: 'Free',
    priceMonthly: 0,
    description: 'Try ReviewFlow at a single counter or test location.',
    reviewLimit: 30,
    reviewLimitLabel: '30 / mo',
    qrLimit: '1 QR Standee',
    socialAutopostBadge: 'Manual Preview Only',
    features: [
      '30 AI Review Drafts / month',
      '1 Active QR Standee & 1 Staff',
      'Google Review Funnel integration',
      'Standard conversion analytics',
      'In-App Support Ticketing',
    ],
  },
  {
    id: 'STARTER',
    name: 'Starter',
    priceMonthly: 29,
    description: 'For growing cafes, salons, and clinics automating daily marketing.',
    reviewLimit: 200,
    reviewLimitLabel: '200 / mo',
    qrLimit: '5 QR Standees',
    socialAutopostBadge: 'Daily IG & FB Auto-Post (30/mo)',
    features: [
      '200 AI Review Drafts / month',
      'Daily Instagram & Facebook Auto-Post',
      '5 QR Standees & 5 Staff Members',
      'Private Negative Feedback Shield',
      'Printable PDF Standee Studio',
      'Multi-Platform Review Links',
    ],
  },
  {
    id: 'PRO',
    name: 'Growth Pro',
    priceMonthly: 79,
    popular: true,
    description: 'Complete Growth OS to dominate Google Maps & daily social feeds.',
    reviewLimit: 1000,
    reviewLimitLabel: '1,000 / mo',
    qrLimit: 'Unlimited QR Standees',
    socialAutopostBadge: 'Daily AI Visuals + Photo Library',
    features: [
      '1,000 AI Review Drafts / month',
      'Daily IG/FB Auto-Post (AI Imagen + Photo Library)',
      'Google Maps Search Keyword Insights Sync',
      'Bad-Review De-Escalation & AI Auto-Reply',
      'Unlimited QR Standees & 25 Staff',
      'Website Social Proof Embed Widgets',
      'WhatsApp & SMS Review Invites',
    ],
  },
  {
    id: 'ENTERPRISE',
    name: 'Enterprise',
    priceMonthly: 199,
    description: 'For chains, franchises, and agencies managing multiple locations.',
    reviewLimit: 999999,
    reviewLimitLabel: 'Unlimited',
    qrLimit: 'Unlimited Locations',
    socialAutopostBadge: 'Multi-Location Auto-Pilot + Priority AI',
    features: [
      'Unlimited AI Review Drafts & Replies',
      'Unlimited Locations, QR & Staff',
      'Multi-Branch Daily IG/FB Auto-Posting',
      'White-Label Standee & Embed Branding',
      'Priority Support Desk SLA & Diagnostics',
      'Custom POS, Webhooks & API Access',
    ],
  },
];

export const BillingPage: React.FC = () => {
  const { subscription, upgradeSubscription, reloadBusinessData } = useBusiness();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [pendingTier, setPendingTier] = useState<PricingTier | null>(null);
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('123');

  // Handle Stripe Checkout return query params
  useEffect(() => {
    const checkoutStatus = searchParams.get('checkout');
    if (checkoutStatus === 'success') {
      showToast('Payment confirmed! Your subscription plan has been activated.', 'success');
      reloadBusinessData();
      searchParams.delete('checkout');
      setSearchParams(searchParams, { replace: true });
    } else if (checkoutStatus === 'cancelled') {
      showToast('Stripe checkout was cancelled. No charges were made.', 'warning');
      searchParams.delete('checkout');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams]);

  const currentTier: SubscriptionTier = subscription?.planTier || 'FREE';
  const reviewsUsed = subscription?.monthlyReviewsUsed ?? 0;
  const reviewLimit = subscription?.monthlyReviewLimit || 30;
  const isUnlimited = reviewLimit >= 999999;
  const usagePercent = isUnlimited ? 8 : Math.min(100, Math.round((reviewsUsed / reviewLimit) * 100));

  const handleSelectPlan = async (tier: SubscriptionTier) => {
    if (tier === currentTier) return;

    if (tier === 'FREE') {
      setLoadingTier(tier);
      try {
        await upgradeSubscription('FREE');
        showToast('Switched to Free plan.', 'success');
      } finally {
        setLoadingTier(null);
      }
      return;
    }

    // 1. Try server-side Stripe Checkout Edge Function when Supabase is configured
    if (isSupabaseConfigured && supabase) {
      setLoadingTier(tier);
      try {
        const origin = window.location.origin;
        const { data, error } = await supabase.functions.invoke('stripe-checkout', {
          body: {
            planTier: tier,
            successUrl: `${origin}/billing?checkout=success`,
            cancelUrl: `${origin}/billing?checkout=cancelled`,
          },
        });
        if (!error && data?.url) {
          window.location.href = data.url;
          return;
        }
      } catch (err) {
        console.warn('stripe-checkout Edge Function fallback:', err);
      } finally {
        setLoadingTier(null);
      }
    }

    // 2. Fallback to configured Stripe Payment Links if provided
    const env = (typeof import.meta !== 'undefined' && (import.meta as any)?.env) ? (import.meta as any).env : {};
    const stripeLink =
      tier === 'STARTER'
        ? env.VITE_STRIPE_PAYMENT_LINK_STARTER
        : tier === 'PRO'
        ? env.VITE_STRIPE_PAYMENT_LINK_PRO
        : tier === 'ENTERPRISE'
        ? env.VITE_STRIPE_PAYMENT_LINK_ENTERPRISE || env.VITE_STRIPE_PAYMENT_LINK_AGENCY
        : null;

    if (stripeLink && typeof stripeLink === 'string' && stripeLink.startsWith('https://buy.stripe.com/')) {
      const url = new URL(stripeLink);
      if (user?.id) url.searchParams.set('client_reference_id', user.id);
      if (user?.email) url.searchParams.set('prefilled_email', user.email);
      window.location.href = url.toString();
      return;
    }

    if (isProduction) {
      showToast(
        'Stripe checkout is not configured yet. Please configure STRIPE_SECRET_KEY in Supabase Secrets or VITE_STRIPE_PAYMENT_LINK_* env vars.',
        'error'
      );
      return;
    }

    // 3. In development / preview mode, open interactive test Stripe Checkout modal
    const plan = PLANS.find(p => p.id === tier);
    if (plan) {
      setPendingTier(plan);
    }
  };

  const handleConfirmTestCheckout = async () => {
    if (!pendingTier) return;
    setIsProcessingCheckout(true);
    try {
      await new Promise(r => setTimeout(r, 900));
      await upgradeSubscription(pendingTier.id);
      showToast(
        `Stripe Payment Approved! Upgraded to ${pendingTier.name} ($${pendingTier.priceMonthly}/mo).`,
        'success'
      );
      setPendingTier(null);
    } catch {
      showToast('Payment processing failed. Please try again.', 'error');
    } finally {
      setIsProcessingCheckout(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header */}
      <div>
        <div className="inline-flex items-center space-x-1.5 bg-indigo-50 border border-indigo-200 px-3 py-1 rounded-full text-xs font-bold text-indigo-700 mb-2">
          <CreditCard className="w-3.5 h-3.5" />
          <span>Growth OS Subscription & Quota Limits</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">
          Plans, Social Auto-Post & Usage Metering
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Transparent 4-tier SaaS pricing with AI Review Funnels, Google Maps SEO, and Daily IG/FB Auto-Posting. Powered by Stripe.
        </p>
      </div>

      {/* Current Quota Usage Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Tier</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-black bg-indigo-100 text-indigo-700 uppercase tracking-wider">
              {currentTier}
            </span>
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-800">
            Monthly Review Generation Quota
          </h3>
          <p className="text-xs text-slate-500">
            Reset cycle: 1st of every month • Quota applies across all counter QR standees & invites
          </p>
        </div>

        <div className="w-full md:w-72 space-y-2">
          <div className="flex justify-between text-xs font-bold text-slate-700">
            <span>{reviewsUsed} used</span>
            <span>{isUnlimited ? 'Unlimited monthly limit' : `${reviewLimit.toLocaleString()} monthly limit`}</span>
          </div>
          <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                usagePercent > 90 ? 'bg-rose-500' : usagePercent > 70 ? 'bg-amber-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${usagePercent}%` }}
            />
          </div>
          <div className="text-[11px] text-slate-400 text-right">
            {isUnlimited
              ? 'Unlimited drafts available this billing cycle'
              : `${Math.max(0, reviewLimit - reviewsUsed).toLocaleString()} drafts remaining this cycle`}
          </div>
        </div>
      </div>

      {/* 4-Tier Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {PLANS.map((plan) => {
          const isCurrent = plan.id === currentTier;

          return (
            <div
              key={plan.id}
              className={`relative bg-white rounded-3xl p-6 flex flex-col justify-between border transition-all ${
                plan.popular
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl'
                  : 'border-slate-200 shadow-xs hover:border-slate-300'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-md whitespace-nowrap">
                  Most Popular Growth OS
                </div>
              )}

              <div>
                <div className="flex justify-between items-start mb-1.5">
                  <h3 className="text-lg font-black text-slate-900">{plan.name}</h3>
                  {isCurrent && (
                    <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                      Current
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 min-h-[34px] leading-relaxed">{plan.description}</p>

                <div className="mt-4 mb-4 flex items-baseline space-x-1">
                  <span className="text-3xl font-black text-slate-900">${plan.priceMonthly}</span>
                  <span className="text-xs text-slate-500 font-semibold">/ month</span>
                </div>

                {/* Daily Social Auto-Post Highlight Pill */}
                <div className="mb-4 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-fuchsia-50 to-indigo-50 border border-indigo-100 flex items-center space-x-1.5 text-[11px] font-bold text-indigo-800">
                  <Sparkles className="w-3.5 h-3.5 text-fuchsia-600 shrink-0" />
                  <span className="truncate">{plan.socialAutopostBadge}</span>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-100">
                  <div className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">What's Included:</div>
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start space-x-2 text-xs text-slate-600">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 mt-5 border-t border-slate-100">
                <button
                  onClick={() => handleSelectPlan(plan.id)}
                  disabled={isCurrent || loadingTier === plan.id}
                  className={`w-full py-2.5 rounded-xl font-bold text-xs transition flex items-center justify-center space-x-1.5 ${
                    isCurrent
                      ? 'bg-slate-100 text-slate-400 cursor-default'
                      : plan.popular
                      ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-200'
                      : 'bg-slate-900 hover:bg-slate-800 text-white'
                  }`}
                >
                  {isCurrent ? (
                    <span>Current Active Plan</span>
                  ) : loadingTier === plan.id ? (
                    <span>Connecting to Stripe...</span>
                  ) : (
                    <>
                      <span>Choose {plan.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stripe Checkout Test Modal (Local Dev Mode) */}
      {pendingTier && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl animate-in zoom-in-95 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
                  S
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">Stripe Checkout</h4>
                  <p className="text-[11px] text-slate-500">256-bit SSL Encrypted Payment</p>
                </div>
              </div>
              <button
                onClick={() => setPendingTier(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-600">ReviewFlow {pendingTier.name}</span>
                <span className="font-bold text-slate-900">${pendingTier.priceMonthly}.00 / mo</span>
              </div>
              <div className="flex justify-between items-center text-[11px] text-slate-500">
                <span>Monthly Review Quota:</span>
                <span className="font-bold text-slate-700">{pendingTier.reviewLimitLabel}</span>
              </div>
              <div className="flex justify-between items-center text-[11px] text-slate-500">
                <span>Daily Social Auto-Post:</span>
                <span className="font-bold text-indigo-700">{pendingTier.socialAutopostBadge}</span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between items-center text-xs font-black text-slate-900">
                <span>Total Due Today:</span>
                <span className="text-indigo-600">${pendingTier.priceMonthly}.00</span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span>Payment Details</span>
                <span className="text-[10px] text-indigo-600 font-semibold bg-indigo-50 px-2 py-0.5 rounded-full">
                  Stripe Test Mode
                </span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Card Number</label>
                <div className="relative">
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3 py-2 pl-9 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Expires</label>
                  <input
                    type="text"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">CVC</label>
                  <input
                    type="text"
                    value={cvc}
                    onChange={(e) => setCvc(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-mono text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={handleConfirmTestCheckout}
                disabled={isProcessingCheckout}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs flex items-center justify-center space-x-2 shadow-lg shadow-indigo-200 transition"
              >
                {isProcessingCheckout ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Authorizing with Stripe...</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Pay ${pendingTier.priceMonthly}.00 with Stripe</span>
                  </>
                )}
              </button>
            </div>

            <div className="flex items-center justify-center space-x-1.5 text-[10px] text-slate-400 text-center">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
              <span>Payments processed securely by Stripe. Cancel anytime in dashboard.</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
