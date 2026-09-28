import React, { useState } from 'react';
import { useBusiness } from '../context/BusinessContext';
import { 
  BarChart3, 
  Inbox, 
  QrCode, 
  Smartphone, 
  CheckSquare, 
  ShieldCheck, 
  Sparkles, 
  Copy, 
  ExternalLink,
  ArrowRight
} from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const { currentBusiness, campaigns } = useBusiness();
  const [timeRange, setTimeRange] = useState<'7D' | '30D' | 'ALL'>('30D');

  if (!currentBusiness) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <h2 className="text-xl font-bold text-slate-800">No Business Selected</h2>
      </div>
    );
  }

  // Calculate real un-manipulated metrics from campaigns
  const totalScans = campaigns.reduce((acc, c) => acc + (c.scansCount || 0), 0);
  const totalSessions = campaigns.reduce((acc, c) => acc + (c.sessionsStarted || 0), 0);
  const totalQuestionsCompleted = campaigns.reduce((acc, c) => acc + (c.questionsCompleted || 0), 0);
  const totalFactsConfirmed = campaigns.reduce((acc, c) => acc + (c.factsConfirmed || 0), 0);
  const totalGenerated = campaigns.reduce((acc, c) => acc + (c.reviewsGenerated || 0), 0);
  const totalCopied = campaigns.reduce((acc, c) => acc + (c.reviewsCopied || 0), 0);
  const totalGoogleClicks = campaigns.reduce((acc, c) => acc + (c.googleClicks || 0), 0);

  const overallConversionRate = totalScans > 0 ? Math.round((totalGoogleClicks / totalScans) * 100) : 0;

  const funnelStages = [
    {
      step: 1,
      title: 'QR Scans',
      count: totalScans,
      subtitle: 'Top of funnel',
      percentage: 100,
      icon: QrCode,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-200',
    },
    {
      step: 2,
      title: 'Sessions Started',
      count: totalSessions,
      subtitle: totalScans > 0 ? `${Math.round((totalSessions / totalScans) * 100)}% of scans` : '0%',
      percentage: totalScans > 0 ? Math.round((totalSessions / totalScans) * 100) : 0,
      icon: Smartphone,
      color: 'text-blue-600 bg-blue-50 border-blue-200',
    },
    {
      step: 3,
      title: 'Questions Done',
      count: totalQuestionsCompleted,
      subtitle: totalSessions > 0 ? `${Math.round((totalQuestionsCompleted / totalSessions) * 100)}% of sessions` : '0%',
      percentage: totalSessions > 0 ? Math.round((totalQuestionsCompleted / totalSessions) * 100) : 0,
      icon: CheckSquare,
      color: 'text-cyan-600 bg-cyan-50 border-cyan-200',
    },
    {
      step: 4,
      title: 'Facts Confirmed',
      count: totalFactsConfirmed,
      subtitle: totalQuestionsCompleted > 0 ? `${Math.round((totalFactsConfirmed / totalQuestionsCompleted) * 100)}% verified` : '0%',
      percentage: totalQuestionsCompleted > 0 ? Math.round((totalFactsConfirmed / totalQuestionsCompleted) * 100) : 0,
      icon: ShieldCheck,
      color: 'text-teal-600 bg-teal-50 border-teal-200',
    },
    {
      step: 5,
      title: 'Drafts Generated',
      count: totalGenerated,
      subtitle: totalFactsConfirmed > 0 ? `${Math.round((totalGenerated / totalFactsConfirmed) * 100)}% drafted` : '0%',
      percentage: totalFactsConfirmed > 0 ? Math.round((totalGenerated / totalFactsConfirmed) * 100) : 0,
      icon: Sparkles,
      color: 'text-violet-600 bg-violet-50 border-violet-200',
    },
    {
      step: 6,
      title: 'Reviews Copied',
      count: totalCopied,
      subtitle: totalGenerated > 0 ? `${Math.round((totalCopied / totalGenerated) * 100)}% copied` : '0%',
      percentage: totalGenerated > 0 ? Math.round((totalCopied / totalGenerated) * 100) : 0,
      icon: Copy,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    {
      step: 7,
      title: 'Google Clicks',
      count: totalGoogleClicks,
      subtitle: `${overallConversionRate}% end-to-end`,
      percentage: overallConversionRate,
      icon: ExternalLink,
      color: 'text-amber-600 bg-amber-50 border-amber-200',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" />
            <span>Conversion & Funnel Analytics</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Real-time tracking across all 7 customer journey stages from physical QR scan to Google Review.
          </p>
        </div>

        {/* Time Filter */}
        <div className="flex items-center space-x-1 bg-white p-1 rounded-xl border border-slate-200 w-full sm:w-auto justify-between sm:justify-start shadow-xs">
          <button
            onClick={() => setTimeRange('7D')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition text-center ${
              timeRange === '7D' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 7 Days
          </button>
          <button
            onClick={() => setTimeRange('30D')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition text-center ${
              timeRange === '30D' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Last 30 Days
          </button>
          <button
            onClick={() => setTimeRange('ALL')}
            className={`flex-1 sm:flex-none px-3 py-1.5 rounded-lg text-xs font-semibold transition text-center ${
              timeRange === 'ALL' ? 'bg-indigo-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Time
          </button>
        </div>
      </div>

      {/* Honest Empty State if Zero Scans */}
      {totalScans === 0 ? (
        <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 sm:p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Inbox className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-800">No Customer Scans Recorded Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            As soon as customers scan your ReviewFlow QR code, you will see real-time drop-offs across all 7 journey stages here.
          </p>
        </div>
      ) : (
        <>
          {/* 7-Stage Funnel Overview Cards */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Full 7-Stage Customer Journey Funnel
              </h3>
              <span className="text-xs font-semibold text-indigo-600">
                Overall Conversion: {overallConversionRate}%
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-2.5 sm:gap-3">
              {funnelStages.map((stage) => {
                const Icon = stage.icon;
                return (
                  <div
                    key={stage.step}
                    className="bg-white p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">
                          Stage {stage.step}
                        </span>
                        <div className={`p-1.5 rounded-lg border ${stage.color}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                      </div>
                      <div className="text-lg sm:text-xl font-black text-slate-900">{stage.count}</div>
                      <div className="text-[11px] font-semibold text-slate-700 mt-0.5 truncate">{stage.title}</div>
                    </div>
                    <div className="text-[10px] text-slate-400 mt-2 pt-2 border-t border-slate-100 truncate">
                      {stage.subtitle}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Visual Step Funnel Progress Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-bold text-slate-900">Funnel Progression Flow</h3>

            <div className="flex flex-col md:flex-row items-center justify-between gap-2 overflow-x-auto py-2">
              {funnelStages.map((stage, idx) => (
                <React.Fragment key={stage.step}>
                  <div className="flex-1 w-full bg-slate-50 p-3 rounded-xl border border-slate-200/80 text-center">
                    <div className="text-[10px] uppercase font-bold text-slate-400">Step {stage.step}</div>
                    <div className="text-sm font-black text-slate-800">{stage.count}</div>
                    <div className="text-[11px] text-slate-600 truncate">{stage.title}</div>
                  </div>
                  {idx < funnelStages.length - 1 && (
                    <ArrowRight className="w-4 h-4 text-slate-300 shrink-0 hidden md:block" />
                  )}
                </React.Fragment>
              ))}
            </div>
          </div>
        </>
      )}

      {/* Campaign Touchpoint Placement Comparison Table */}
      <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-xs">
        <h3 className="text-base font-bold text-slate-900 mb-1">Touchpoint Placement Comparison</h3>
        <p className="text-xs text-slate-500 mb-4">
          Compare scan volumes and conversion efficiency between counters, dining tables, and delivery tags.
        </p>

        {campaigns.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-xl">
            <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No QR campaigns deployed yet</p>
            <p className="text-xs text-slate-400">Create your first QR code in QR Studio to begin tracking conversion touchpoints.</p>
          </div>
        ) : (
          <div className="overflow-x-auto no-scrollbar -mx-4 sm:mx-0 px-4 sm:px-0">
            <table className="w-full min-w-[640px] text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 sm:px-4">Placement / Campaign</th>
                  <th className="py-2.5 px-3 sm:px-4">Location Tag</th>
                  <th className="py-2.5 px-3 sm:px-4 text-center">Scans</th>
                  <th className="py-2.5 px-3 sm:px-4 text-center">Sessions</th>
                  <th className="py-2.5 px-3 sm:px-4 text-center">Drafts</th>
                  <th className="py-2.5 px-3 sm:px-4 text-center">Copied</th>
                  <th className="py-2.5 px-3 sm:px-4 text-center">Google Clicks</th>
                  <th className="py-2.5 px-3 sm:px-4 text-right">Conversion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {campaigns.map((camp) => {
                  const cScans = camp.scansCount || 0;
                  const cSessions = camp.sessionsStarted || 0;
                  const cClicks = camp.googleClicks || 0;
                  const cGenerated = camp.reviewsGenerated || 0;
                  const cCopied = camp.reviewsCopied || 0;
                  const rate = cScans > 0 ? Math.round((cClicks / cScans) * 100) : 0;
                  return (
                    <tr key={camp.id} className="hover:bg-slate-50/80">
                      <td className="py-3 px-3 sm:px-4 font-bold text-slate-800">{camp.name}</td>
                      <td className="py-3 px-3 sm:px-4 text-slate-500">{camp.locationTag || 'General'}</td>
                      <td className="py-3 px-3 sm:px-4 text-center font-medium text-slate-700">{cScans}</td>
                      <td className="py-3 px-3 sm:px-4 text-center text-slate-600">{cSessions}</td>
                      <td className="py-3 px-3 sm:px-4 text-center text-slate-700">{cGenerated}</td>
                      <td className="py-3 px-3 sm:px-4 text-center text-slate-700">{cCopied}</td>
                      <td className="py-3 px-3 sm:px-4 text-center text-emerald-600 font-bold">{cClicks}</td>
                      <td className="py-3 px-3 sm:px-4 text-right font-bold text-indigo-600">{rate}%</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
