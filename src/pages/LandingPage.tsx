import React from 'react';
import { Link } from 'react-router-dom';
import { 
  Sparkles, 
  QrCode, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  MessageSquareHeart, 
  Sliders, 
  ExternalLink,
  CheckSquare,
  FileEdit
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  return (
    <div className="bg-slate-50 min-h-screen">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto">
            <div className="inline-flex items-center space-x-2 bg-indigo-50 border border-indigo-200/60 px-3.5 py-1.5 rounded-full text-indigo-700 text-xs font-semibold uppercase tracking-wider mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              <span>ReviewFlow • Customer Review Writing Assistant</span>
            </div>

            <h1 className="text-3xl xs:text-4xl sm:text-5xl lg:text-6xl font-black text-slate-900 tracking-tight leading-tight">
              Turn Real Experiences into{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-600">
                Genuine Reviews
              </span>
            </h1>

            <p className="mt-5 sm:mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Customers want to support your business, but often freeze when faced with a blank review box.
              ReviewFlow asks 3–5 quick questions, confirms their real answers, and drafts an authentic,
              first-person review ready to paste directly on Google.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
              <Link
                to="/dashboard"
                className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 sm:px-8 py-3.5 rounded-xl shadow-lg shadow-indigo-200 transition text-sm sm:text-base"
              >
                <span>Create Your QR</span>
                <ArrowRight className="w-5 h-5" />
              </Link>
              <Link
                to="/review/limra-restaurant"
                className="w-full sm:w-auto flex items-center justify-center space-x-2 bg-white hover:bg-slate-100 text-slate-800 font-semibold px-5 sm:px-6 py-3.5 rounded-xl border border-slate-300 transition text-sm sm:text-base shadow-sm"
              >
                <span>See How It Works</span>
                <ExternalLink className="w-4 h-4 text-slate-500" />
              </Link>
            </div>

            {/* Core Ethical Trust Notice */}
            <div className="mt-10 pt-6 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-left">
              <div className="flex items-start space-x-3 bg-white p-3.5 rounded-xl border border-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs text-slate-600 font-medium">
                  <strong>Zero Faked Reviews:</strong> Drafts reflect strictly what the customer confirmed.
                </span>
              </div>
              <div className="flex items-start space-x-3 bg-white p-3.5 rounded-xl border border-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs text-slate-600 font-medium">
                  <strong>No Auto-Posting:</strong> The customer reviews, edits, and posts manually on Google.
                </span>
              </div>
              <div className="flex items-start space-x-3 bg-white p-3.5 rounded-xl border border-slate-200">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="text-xs text-slate-600 font-medium">
                  <strong>Zero Review Gating:</strong> All feedback—positive, neutral, or critical—reaches Google.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How the Customer Experience Works */}
      <section className="py-14 sm:py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-16">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              The Transparent Customer Journey
            </h2>
            <p className="mt-2.5 sm:mt-3 text-slate-600 text-xs sm:text-sm">
              Takes less than 45 seconds from physical QR scan to a finished review posted on Google.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-6">
            {/* Step 1 */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-center flex flex-col items-center">
              <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center font-bold text-sm mb-3">
                1
              </div>
              <QrCode className="w-7 h-7 text-indigo-600 mb-2" />
              <h3 className="font-bold text-slate-900 mb-1 text-sm">Scan QR Code</h3>
              <p className="text-xs text-slate-500">
                Located on tables, front billing counters, bill folios, or takeaway bags.
              </p>
            </div>

            {/* Step 2 */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-center flex flex-col items-center">
              <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center font-bold text-sm mb-3">
                2
              </div>
              <Sliders className="w-7 h-7 text-indigo-600 mb-2" />
              <h3 className="font-bold text-slate-900 mb-1 text-sm">Answer Quick Chips</h3>
              <p className="text-xs text-slate-500">
                Tap chips for what was ordered, food quality, hospitality, and overall vibe.
              </p>
            </div>

            {/* Step 3 */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-center flex flex-col items-center">
              <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center font-bold text-sm mb-3">
                3
              </div>
              <CheckSquare className="w-7 h-7 text-indigo-600 mb-2" />
              <h3 className="font-bold text-slate-900 mb-1 text-sm">Confirm Facts</h3>
              <p className="text-xs text-slate-500">
                Customer verifies bullet points of their shared answers before any draft is generated.
              </p>
            </div>

            {/* Step 4 */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-center flex flex-col items-center">
              <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center font-bold text-sm mb-3">
                4
              </div>
              <FileEdit className="w-7 h-7 text-indigo-600 mb-2" />
              <h3 className="font-bold text-slate-900 mb-1 text-sm">Draft & Edit</h3>
              <p className="text-xs text-slate-500">
                AI crafts a natural first-person draft. Customer can edit or rewrite in 1 tap.
              </p>
            </div>

            {/* Step 5 */}
            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200 text-center flex flex-col items-center sm:col-span-2 lg:col-span-1">
              <div className="w-10 h-10 bg-indigo-100 text-indigo-700 rounded-xl flex items-center justify-center font-bold text-sm mb-3">
                5
              </div>
              <MessageSquareHeart className="w-7 h-7 text-indigo-600 mb-2" />
              <h3 className="font-bold text-slate-900 mb-1 text-sm">Copy & Post</h3>
              <p className="text-xs text-slate-500">
                Copies text to clipboard and opens Google Reviews for manual paste and submission.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Pillars */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center space-x-2 text-indigo-600 font-semibold text-xs tracking-wider uppercase mb-2">
                <ShieldCheck className="w-4 h-4" />
                <span>Multi-Category SaaS Engine</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-snug">
                Built for High-Velocity Hospitality, Retail & Service Businesses
              </h2>
              <p className="mt-3.5 sm:mt-4 text-slate-600 text-sm sm:text-base leading-relaxed">
                Whether you run a single restaurant branch or manage a multi-location salon chain,
                ReviewFlow provides complete campaign isolation, customizable question builders,
                and real-time 7-stage conversion analytics.
              </p>

              <div className="mt-6 space-y-4">
                <div className="flex items-start space-x-3">
                  <div className="p-1 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Dynamic Campaign Tracking</h4>
                    <p className="text-xs text-slate-500">
                      Generate unique QR codes for each table, cashier register, or takeaway bag to see which touchpoints drive reviews.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="p-1 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">7 Neutral Industry Presets</h4>
                    <p className="text-xs text-slate-500">
                      1-click apply tailored question templates for Restaurants, Hotels, Salons, Gyms, Clinics, Retail, and Automotive shops.
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <div className="p-1 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-800">Full 7-Stage Conversion Telemetry</h4>
                    <p className="text-xs text-slate-500">
                      Track scans, sessions, questions done, facts confirmed, drafts made, copies, and Google clicks with zero data distortion.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8">
                <Link
                  to="/dashboard"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-3 rounded-xl transition"
                >
                  <span>Go to Management Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Visual Interactive Preview */}
            <div className="bg-gradient-to-tr from-indigo-900 to-slate-900 p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-2xl text-white">
              <div className="flex items-center justify-between border-b border-indigo-800/60 pb-3 sm:pb-4 mb-4">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full bg-rose-500" />
                  <div className="w-3 h-3 rounded-full bg-amber-500" />
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                </div>
                <span className="text-xs text-indigo-300 font-mono">reviewflow-preview</span>
              </div>

              <div className="bg-slate-800/90 rounded-2xl p-4 sm:p-5 border border-indigo-700/50 space-y-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500 flex items-center justify-center font-bold shrink-0">
                    LR
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm truncate">Limra Restaurant & Cafe</div>
                    <div className="text-xs text-indigo-300 truncate">Turn real experiences into genuine reviews</div>
                  </div>
                </div>

                <div className="bg-slate-900/80 p-3.5 rounded-xl border border-slate-700 text-xs space-y-2">
                  <div className="text-slate-400 font-semibold">1. Confirmed Experience:</div>
                  <div className="flex flex-wrap gap-1.5">
                    <span className="bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-500/30">
                      Chicken Dum Biryani
                    </span>
                    <span className="bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-500/30">
                      Fresh & Flavorful
                    </span>
                    <span className="bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-md border border-indigo-500/30">
                      Warm Hospitality
                    </span>
                  </div>
                </div>

                <div className="bg-indigo-950/70 p-3.5 rounded-xl border border-indigo-600/40 text-xs">
                  <div className="text-indigo-400 font-semibold mb-1 flex items-center space-x-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>2. Synthesized Review Draft (Editable):</span>
                  </div>
                  <p className="text-slate-200 italic leading-relaxed">
                    "I recently visited Limra Restaurant & Cafe and ordered the Chicken Dum Biryani. The food was fresh and flavorful, and the staff was courteous throughout our meal. A genuine dining experience."
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
