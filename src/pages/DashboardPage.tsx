import React from 'react';
import { Link } from 'react-router-dom';
import { useBusiness } from '../context/BusinessContext';
import { 
  QrCode, 
  TrendingUp, 
  Users, 
  Copy, 
  ExternalLink, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  ArrowUpRight,
  MessageSquareText,
  Search
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { currentBusiness, campaigns, questions, searchKeywords, settings } = useBusiness();

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
        <p className="text-sm text-slate-500 mt-2">Please create or select a business to view dashboard.</p>
      </div>
    );
  }

  // Aggregate metrics across active campaigns
  const totalScans = campaigns.reduce((acc, c) => acc + (c.scansCount || 0), 0);
  const totalSessions = campaigns.reduce((acc, c) => acc + (c.sessionsStarted || 0), 0);
  const totalGenerated = campaigns.reduce((acc, c) => acc + (c.reviewsGenerated || 0), 0);
  const totalCopied = campaigns.reduce((acc, c) => acc + (c.reviewsCopied || 0), 0);
  const totalGoogleClicks = campaigns.reduce((acc, c) => acc + (c.googleClicks || 0), 0);
  const completionRate = totalScans > 0 ? Math.round((totalGoogleClicks / totalScans) * 100) : 0;

  // Onboarding checklist items
  const hasValidGoogleUrl = Boolean(currentBusiness.googleReviewUrl && currentBusiness.googleReviewUrl.length > 10);
  const hasQuestions = questions.filter(q => q.isActive).length >= 2;
  const hasCampaigns = campaigns.length > 0;

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-700 rounded-2xl sm:rounded-3xl p-5 sm:p-8 text-white shadow-xl shadow-indigo-100 flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
        <div>
          <div className="inline-flex items-center space-x-2 bg-indigo-500/30 border border-indigo-400/40 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider mb-2">
            <span>{currentBusiness.category} Business</span>
          </div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-black break-words">{currentBusiness.name}</h1>
          <p className="text-indigo-100 text-xs sm:text-sm mt-1 max-w-xl">
            Empower your customers to draft authentic reviews in 30 seconds without writer's block.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <Link
            to={`/review/${currentBusiness.slug}`}
            className="flex-1 xs:flex-none flex items-center justify-center space-x-2 bg-white hover:bg-slate-50 text-indigo-700 text-xs sm:text-sm font-bold px-3.5 py-2.5 rounded-xl shadow-xs transition"
          >
            <Sparkles className="w-4 h-4 text-indigo-600" />
            <span>Test Customer Flow</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/reviews"
            className="flex-1 xs:flex-none flex items-center justify-center space-x-2 bg-indigo-800/80 hover:bg-indigo-900 text-white text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl border border-indigo-400/30 transition"
          >
            <MessageSquareText className="w-4 h-4" />
            <span>Customer Drafts</span>
          </Link>
          <Link
            to="/qr-studio"
            className="w-full xs:w-auto flex items-center justify-center space-x-2 bg-indigo-800/80 hover:bg-indigo-900 text-white text-xs sm:text-sm font-semibold px-3.5 py-2.5 rounded-xl border border-indigo-400/30 transition"
          >
            <QrCode className="w-4 h-4" />
            <span>Print QR Standees</span>
          </Link>
        </div>
      </div>

      {/* KPI Stats Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">QR Scans</span>
            <QrCode className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalScans}</div>
          <div className="text-[10px] sm:text-[11px] text-emerald-600 font-medium mt-1 truncate">Total scans</div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">Sessions</span>
            <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalSessions}</div>
          <div className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-1 truncate">Questions started</div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">Drafts</span>
            <Sparkles className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-500" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalGenerated}</div>
          <div className="text-[10px] sm:text-[11px] text-slate-500 font-medium mt-1 truncate">Generated by AI</div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">Copied</span>
            <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalCopied}</div>
          <div className="text-[10px] sm:text-[11px] text-emerald-600 font-medium mt-1 truncate">Copied to clipboard</div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">Google Clicks</span>
            <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalGoogleClicks}</div>
          <div className="text-[10px] sm:text-[11px] text-blue-600 font-medium mt-1 truncate">Redirected to review</div>
        </div>

        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between text-slate-400 mb-1 sm:mb-2">
            <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">Conversion</span>
            <TrendingUp className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-violet-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{completionRate}%</div>
          <div className="text-[10px] sm:text-[11px] text-violet-600 font-medium mt-1 truncate">Scan to Google</div>
        </div>
      </div>

      {/* Conversion Funnel Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-slate-900">Conversion Funnel Breakdown</h3>
          <span className="text-xs text-slate-400">All Active Campaigns</span>
        </div>

        <div className="space-y-3">
          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-slate-700">1. Customers Scanned QR</span>
              <span className="text-slate-900">{totalScans} (100%)</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3">
              <div className="bg-indigo-600 h-3 rounded-full" style={{ width: '100%' }}></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-slate-700">2. Answered Questions</span>
              <span className="text-slate-900">
                {totalSessions} ({totalScans > 0 ? Math.round((totalSessions / totalScans) * 100) : 0}%)
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3">
              <div
                className="bg-indigo-500 h-3 rounded-full"
                style={{ width: `${totalScans > 0 ? (totalSessions / totalScans) * 100 : 0}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-slate-700">3. Generated Review Draft</span>
              <span className="text-slate-900">
                {totalGenerated} ({totalScans > 0 ? Math.round((totalGenerated / totalScans) * 100) : 0}%)
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3">
              <div
                className="bg-indigo-400 h-3 rounded-full"
                style={{ width: `${totalScans > 0 ? (totalGenerated / totalScans) * 100 : 0}%` }}
              ></div>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold mb-1">
              <span className="text-slate-700">4. Copied / Continued to Google</span>
              <span className="text-slate-900">
                {totalGoogleClicks} ({totalScans > 0 ? Math.round((totalGoogleClicks / totalScans) * 100) : 0}%)
              </span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-3">
              <div
                className="bg-emerald-500 h-3 rounded-full"
                style={{ width: `${totalScans > 0 ? (totalGoogleClicks / totalScans) * 100 : 0}%` }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Google Search Keywords & AI Auto-Reply Booster Widget */}
      <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-indigo-900 rounded-2xl sm:rounded-3xl p-5 sm:p-7 text-white shadow-xl shadow-indigo-100/30 border border-indigo-800/40 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-emerald-400 shrink-0">
              <TrendingUp className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base sm:text-lg font-bold text-white">Google Search Keywords & AI Auto-Reply</h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  {settings?.enableAutoReply ? '⚡ Auto-Pilot Active' : 'SEO Ready'}
                </span>
              </div>
              <p className="text-xs text-indigo-200 mt-0.5 max-w-xl">
                When people search for these dishes and terms, Google indexes your customer reviews and auto-replies to rank your restaurant at the top.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <Link
              to="/seo-keywords"
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs transition flex items-center space-x-1.5"
            >
              <span>Manage Search Keywords</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              to="/live-reviews"
              className="bg-white/10 hover:bg-white/20 text-white font-semibold text-xs px-3.5 py-2 rounded-xl transition flex items-center space-x-1.5"
            >
              <span>Auto-Reply Inbox</span>
            </Link>
          </div>
        </div>

        {/* Live Search Keywords Chips */}
        <div className="pt-3 border-t border-indigo-800/50 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-indigo-300 font-semibold flex items-center space-x-1 text-[11px]">
            <Search className="w-3.5 h-3.5 text-amber-400" />
            <span>Target Search Keywords:</span>
          </span>
          {searchKeywords.slice(0, 6).map((kw) => (
            <span
              key={kw.id}
              className="bg-indigo-900/60 hover:bg-indigo-800/60 text-indigo-100 border border-indigo-700/50 px-2.5 py-1 rounded-lg text-xs font-medium flex items-center space-x-1"
            >
              <span>#{kw.keyword.replace(/\s+/g, '')}</span>
              <span className="text-[10px] text-indigo-300">({kw.occurrences})</span>
            </span>
          ))}
          <Link
            to="/seo-keywords"
            className="text-[11px] font-bold text-indigo-300 hover:text-white underline ml-1"
          >
            + Add more keywords
          </Link>
        </div>
      </div>

      {/* Two Column Layout: Setup Checklist & Active Campaigns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Setup Checklist */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 mb-1">Launch Checklist</h3>
            <p className="text-xs text-slate-500 mb-4">Complete these items to maximize customer reviews.</p>

            <div className="space-y-3">
              <div className="flex items-start space-x-3 text-xs">
                {hasValidGoogleUrl ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className={`font-semibold ${hasValidGoogleUrl ? 'text-slate-800' : 'text-amber-800'}`}>
                    Google Review Link
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    {hasValidGoogleUrl ? 'Configured and active.' : 'Add your Google Business review link in Settings.'}
                  </div>
                </div>
              </div>

              <div className="flex items-start space-x-3 text-xs">
                {hasQuestions ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-slate-800">Experience Questions</div>
                  <div className="text-slate-500 text-[11px]">
                    {questions.length} active tailored questions configured.
                  </div>
                </div>
              </div>

              <div className="flex items-start space-x-3 text-xs">
                {hasCampaigns ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-slate-800">Campaign QR Codes</div>
                  <div className="text-slate-500 text-[11px]">
                    {campaigns.length} campaigns ready for standee printing.
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-100 mt-6">
            <Link
              to="/settings"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center justify-between"
            >
              <span>Review Business Settings</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Campaign List Preview */}
        <div className="lg:col-span-2 bg-white p-4 sm:p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex flex-col xs:flex-row xs:items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Campaign QR Codes</h3>
              <p className="text-xs text-slate-500">Track which physical placement generates the most reviews.</p>
            </div>
            <Link
              to="/qr-studio"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 shrink-0"
            >
              Manage in Studio →
            </Link>
          </div>

          <div className="overflow-x-auto no-scrollbar -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[500px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Campaign</th>
                  <th className="py-2.5 px-3">Location</th>
                  <th className="py-2.5 px-3">Scans</th>
                  <th className="py-2.5 px-3">Drafts</th>
                  <th className="py-2.5 px-3">Google Clicks</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.map((camp) => (
                  <tr key={camp.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 font-semibold text-slate-800">
                      <div>{camp.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">{camp.code}</div>
                    </td>
                    <td className="py-3 px-3 text-slate-600">{camp.locationTag || 'General'}</td>
                    <td className="py-3 px-3 font-bold text-slate-700">{camp.scansCount}</td>
                    <td className="py-3 px-3 text-slate-700">{camp.reviewsGenerated}</td>
                    <td className="py-3 px-3 text-emerald-600 font-bold">{camp.googleClicks}</td>
                    <td className="py-3 px-3 text-right">
                      <Link
                        to="/qr-studio"
                        className="text-indigo-600 hover:text-indigo-700 font-semibold"
                      >
                        Print QR
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
