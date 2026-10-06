import React, { useState } from 'react';
import { useBusiness } from '../../context/BusinessContext';
import { useToast } from '../../context/NotificationContext';
import { SubscriptionTier } from '../../types';
import { 
  CreditCard, 
  Check, 
  ArrowRight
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
  const { showToast } = useToast();
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  const currentTier = subscription?.planTier || 'FREE';
  const reviewsUsed = subscription?.monthlyReviewsUsed || 42;
  const reviewLimit = subscription?.monthlyReviewLimit || 500;
  const usagePercent = Math.min(100, Math.round((reviewsUsed / reviewLimit) * 100));

  const handleSelectPlan = async (tier: SubscriptionTier) => {
    if (tier === currentTier) return;
    setLoadingTier(tier);
    try {
      await upgradeSubscription(tier);
      showToast(`Successfully upgraded to ${tier === 'PRO' ? 'Growth Pro' : tier === 'AGENCY' ? 'Agency Enterprise' : 'Starter'} plan!`, 'success');
    } finally {
      setLoadingTier(null);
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
          Scale your local review volume with transparent tiered plans. Upgrade or downgrade at any time.
        </p>
      </div>

      {/* Current Quota Usage Card */}
      <div className="bg-white p-5 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Current Plan</span>
            <span className="text-xs font-black bg-indigo-100 text-indigo-700 px-2.5 py-0.5 rounded-full uppercase">
              {currentTier}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            {reviewsUsed} / {reviewLimit} Monthly AI Reviews Used
          </h2>
          <p className="text-xs text-slate-500">
            Renews automatically in {subscription?.currentPeriodEnd ? Math.ceil((new Date(subscription.currentPeriodEnd).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) : 25} days.
          </p>
        </div>

        {/* Progress bar */}
        <div className="w-full md:w-72 space-y-2">
          <div className="flex justify-between text-xs font-semibold">
            <span className="text-slate-600">Quota Consumed</span>
            <span className={usagePercent > 85 ? 'text-rose-600 font-bold' : 'text-indigo-600 font-bold'}>
              {usagePercent}%
            </span>
          </div>
          <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                usagePercent > 85 ? 'bg-rose-500' : 'bg-gradient-to-r from-indigo-500 to-violet-600'
              }`}
              style={{ width: `${usagePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Pricing Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
        {PLANS.map(plan => {
          const isCurrent = plan.id === currentTier;
          return (
            <div
              key={plan.id}
              className={`bg-white rounded-3xl p-6 sm:p-7 border transition relative flex flex-col justify-between ${
                plan.popular
                  ? 'border-indigo-600 shadow-xl shadow-indigo-100 ring-2 ring-indigo-600'
                  : 'border-slate-200 shadow-xs'
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-[11px] font-black px-3.5 py-1 rounded-full uppercase tracking-wider shadow-md">
                  Most Popular for Local Biz
                </div>
              )}

              <div>
                <h3 className="text-lg font-black text-slate-900">{plan.name}</h3>
                <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{plan.description}</p>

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
    </div>
  );
};
