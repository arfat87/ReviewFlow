import React, { useState, useEffect } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/NotificationContext';
import { SubscriptionTier } from '../../types';
import { isProduction, supabase } from '../../lib/supabase';
import { 
  CreditCard, 
  Check, 
  ArrowRight,
  ShieldCheck,
  Lock,
  X
} from 'lucide-react';

interface PricingTier {
  id: SubscriptionTier;
  name: string;
  priceMonthly: number;
  description: string;
  popular?: boolean;
  features: string[];
  reviewLimit: number;
  qrLimit: string;
}

const PLANS: PricingTier[] = [
  {
    id: 'FREE',
    name: 'Starter Free',
    priceMonthly: 0,
    description: 'Perfect for trying ReviewFlow at a single counter or test location.',
    reviewLimit: 30,
    qrLimit: '2 Active QR Codes',
    features: [
      '30 AI Review Drafts / month',
      '2 Active QR Standees',
      'Google Review integration',
      'Standard conversion analytics',
      'Prompt-injection defense'
    ]
  },
  {
    id: 'PRO',
    name: 'Growth Pro',
    priceMonthly: 29,
    popular: true,
    description: 'Ideal for busy restaurants, salons, and retail shops looking to dominate local search.',
    reviewLimit: 500,
    qrLimit: 'Unlimited QR Codes',
    features: [
      '500 AI Review Drafts / month',
      'Unlimited QR Standees & Campaigns',
      'Private Negative Feedback Shield',
      'Multi-Platform (TripAdvisor, Yelp, Zomato)',
      'Staff Attribution & Leaderboards',
      'High-Resolution PDF Standee Studio',
      'Website Social Proof Embed Widgets',
      'WhatsApp & SMS Review Invites'
    ]
  },
  {
    id: 'AGENCY',
    name: 'Agency & Enterprise',
    priceMonthly: 99,
    description: 'For marketing agencies or multi-location restaurant chains managing 10+ venues.',
    reviewLimit: 2000,
    qrLimit: 'Unlimited Locations',
    features: [
      '2,000 AI Review Drafts / month',
      'Manage up to 10 Business Locations',
      'White-label Standee Branding',
      'Dedicated Account Manager',
      'Custom POS & Webhook Integrations',
      'Full API Access & Live Review Replies'
    ]
  }
];

export const BillingPage: React.FC = () => {
  const { subscription, upgradeSubscription } = useBusiness();
  const { user } = useAuth();
  const { showToast } = useToast();
  const [loadingTier, setLoadingTier] = useState<string | null>(null);
  const [pendingTier, setPendingTier] = useState<PricingTier | null>(null);
  const [isProcessingCheckout, setIsProcessingCheckout] = useState(false);
  const [cardNumber, setCardNumber] = useState('4242 •••• •••• 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('123');

  const currentTier = subscription?.planTier || 'FREE';
  const reviewsUsed = subscription?.monthlyReviewsUsed || 42;
  const reviewLimit = subscription?.monthlyReviewLimit || 500;
  const usagePercent = Math.min(100, Math.round((reviewsUsed / reviewLimit) * 100));

  // Handle return redirect from Stripe Checkout
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment');
    const returnedTier = urlParams.get('tier') as SubscriptionTier;

    if (paymentStatus === 'success' && returnedTier) {
      upgradeSubscription(returnedTier);
      showToast(`Welcome to ReviewFlow ${returnedTier === 'AGENCY' ? 'Agency Enterprise' : 'Growth Pro'}! Subscription is now active.`, 'success');
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (paymentStatus === 'cancelled') {
      showToast('Checkout was cancelled. No charges were made.', 'info');
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleSelectPlan = async (tier: SubscriptionTier) => {
    if (tier === currentTier) return;

    if (tier === 'FREE') {
      // Downgrade directly
      setLoadingTier(tier);
      try {
        await upgradeSubscription('FREE');
        showToast('Switched to Starter Free plan.', 'success');
      } finally {
        setLoadingTier(null);
      }
      return;
    }

    setLoadingTier(tier);
    try {
      // 1. Try invoking Supabase Edge function create-checkout-session
      if (supabase) {
        try {
          const { data, error } = await supabase.functions.invoke('create-checkout-session', {
            body: {
              tier,
              ownerId: user?.id,
              customerEmail: user?.email,
              returnUrl: `${window.location.origin}/billing?payment=success&tier=${tier}`,
              cancelUrl: `${window.location.origin}/billing?payment=cancelled`,
            },
          });

          if (!error && data?.sessionUrl) {
            window.location.href = data.sessionUrl;
            return;
          }
        } catch {
          // Fall back gracefully to direct link or dev simulation modal
        }
      }

      // 2. Check for configured Stripe Payment Link
      const env = (typeof import.meta !== 'undefined' && (import.meta as any)?.env) ? (import.meta as any).env : {};
      const stripeLink = tier === 'PRO' 
        ? env.VITE_STRIPE_PAYMENT_LINK_PRO 
        : tier === 'AGENCY' 
        ? env.VITE_STRIPE_PAYMENT_LINK_AGENCY 
        : null;

      if (stripeLink && typeof stripeLink === 'string' && stripeLink.startsWith('https://buy.stripe.com/')) {
        const url = new URL(stripeLink);
        if (user?.id) url.searchParams.set('client_reference_id', user.id);
        if (user?.email) url.searchParams.set('prefilled_email', user.email);
        window.location.href = url.toString();
        return;
      }

      if (isProduction && !stripeLink) {
        showToast('Stripe payment link or edge function is required in production mode. Please check environment variables.', 'error');
        return;
      }

      // In development / preview mode, open the test Stripe Checkout modal
      const plan = PLANS.find(p => p.id === tier);
      if (plan) {
        setPendingTier(plan);
      }
    } finally {
      setLoadingTier(null);
    }
  };

  const handleConfirmTestCheckout = async () => {
    if (!pendingTier) return;
    setIsProcessingCheckout(true);
    try {
      // Simulate Stripe 3D Secure verification delay
      await new Promise(r => setTimeout(r, 1200));
      await upgradeSubscription(pendingTier.id);
      showToast(`Stripe Payment Approved! Upgraded to ${pendingTier.name} ($${pendingTier.priceMonthly}/mo).`, 'success');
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
          <span>SaaS Subscription & Quota Limits</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
          <span>Plans & Usage Metering</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Scale your local review volume with transparent tiered plans. Powered by Stripe Checkout.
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
            Reset cycle: 1st of every month • Quota applies to all active counter standees
          </p>
        </div>

        <div className="w-full md:w-72 space-y-2">
          <div className="flex justify-between text-xs font-bold text-slate-700">
            <span>{reviewsUsed} used</span>
            <span>{reviewLimit} monthly limit</span>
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
            {reviewLimit - reviewsUsed} drafts remaining this billing cycle
          </div>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PLANS.map((plan) => {
          const isCurrent = plan.id === currentTier;

          return (
            <div
              key={plan.id}
              className={`relative bg-white rounded-3xl p-6 sm:p-8 flex flex-col justify-between border transition-all ${
                plan.popular 
                  ? 'border-indigo-500 ring-2 ring-indigo-500/20 shadow-xl' 
                  : 'border-slate-200 shadow-xs hover:border-slate-300'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[11px] font-black uppercase tracking-wider px-3 py-1 rounded-full shadow-md">
                  Most Popular for Local Biz
                </div>
              )}

              <div>
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-lg font-black text-slate-900">{plan.name}</h3>
                  {isCurrent && (
                    <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                      Current
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 min-h-[32px]">{plan.description}</p>

                <div className="mt-5 mb-6 flex items-baseline space-x-1">
                  <span className="text-3xl sm:text-4xl font-black text-slate-900">${plan.priceMonthly}</span>
                  <span className="text-xs text-slate-500 font-semibold">/ month</span>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-100">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">What's Included:</div>
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start space-x-2 text-xs text-slate-600">
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-8 mt-6 border-t border-slate-100">
                <button
                  onClick={() => handleSelectPlan(plan.id)}
                  disabled={isCurrent || loadingTier === plan.id}
                  className={`w-full py-3 rounded-xl font-bold text-xs sm:text-sm transition flex items-center justify-center space-x-2 ${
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
                    <span>Processing Upgrade...</span>
                  ) : (
                    <>
                      <span>Choose {plan.name}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stripe Checkout Simulation Modal */}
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
                <span>Monthly Review Drafts Limit:</span>
                <span className="font-bold text-slate-700">{pendingTier.reviewLimit} Drafts</span>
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
