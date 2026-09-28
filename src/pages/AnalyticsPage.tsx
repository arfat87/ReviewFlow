import React, { useState } from 'react';
import { useBusiness } from '../context/BusinessContext';
import { BarChart3, Inbox } from 'lucide-react';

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
  const totalGenerated = campaigns.reduce((acc, c) => acc + (c.reviewsGenerated || 0), 0);
  const totalCopied = campaigns.reduce((acc, c) => acc + (c.reviewsCopied || 0), 0);
  const totalGoogleClicks = campaigns.reduce((acc, c) => acc + (c.googleClicks || 0), 0);

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-8 space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 sm:w-6 sm:h-6 text-indigo-600" />
            <span>Conversion & Engagement Analytics</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track user journey metrics from physical QR scan to Google Review submission.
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

      {/* KPI row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-slate-400 text-[11px] sm:text-xs font-semibold uppercase mb-1">Scans</div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalScans}</div>
          <div className="text-[10px] text-slate-500 mt-1 truncate">100% Top of Funnel</div>
        </div>
        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-slate-400 text-[11px] sm:text-xs font-semibold uppercase mb-1">Sessions</div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalSessions}</div>
          <div className="text-[10px] text-slate-500 mt-1 truncate">
            {totalScans > 0 ? Math.round((totalSessions / totalScans) * 100) : 0}% Engagement
          </div>
        </div>
        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-slate-400 text-[11px] sm:text-xs font-semibold uppercase mb-1">Drafts Made</div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalGenerated}</div>
          <div className="text-[10px] text-slate-500 mt-1 truncate">
            {totalSessions > 0 ? Math.round((totalGenerated / totalSessions) * 100) : 0}% Form Done
          </div>
        </div>
        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs">
          <div className="text-slate-400 text-[11px] sm:text-xs font-semibold uppercase mb-1">Review Copied</div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalCopied}</div>
          <div className="text-[10px] text-emerald-600 font-semibold mt-1 truncate">
            {totalGenerated > 0 ? Math.round((totalCopied / totalGenerated) * 100) : 0}% Copy Rate
          </div>
        </div>
        <div className="bg-white p-3.5 sm:p-5 rounded-xl sm:rounded-2xl border border-slate-200 shadow-xs col-span-2 sm:col-span-1 lg:col-span-1">
          <div className="text-slate-400 text-[11px] sm:text-xs font-semibold uppercase mb-1">Google Clicks</div>
          <div className="text-xl sm:text-2xl font-black text-slate-900">{totalGoogleClicks}</div>
          <div className="text-[10px] text-blue-600 font-semibold mt-1 truncate">
            {totalScans > 0 ? Math.round((totalGoogleClicks / totalScans) * 100) : 0}% End-to-End
          </div>
        </div>
      </div>

      {/* Campaign Efficiency Table */}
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
            <table className="w-full min-w-[520px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-y border-slate-200">
              <tr>
                <th className="py-2.5 px-3 sm:px-4">Placement / Campaign</th>
                <th className="py-2.5 px-3 sm:px-4">Location Tag</th>
                <th className="py-2.5 px-3 sm:px-4">Scans</th>
                <th className="py-2.5 px-3 sm:px-4">Drafts</th>
                <th className="py-2.5 px-3 sm:px-4">Google Clicks</th>
                <th className="py-2.5 px-3 sm:px-4 text-right">Conversion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.map((camp) => {
                const cScans = camp.scansCount || 0;
                const cClicks = camp.googleClicks || 0;
                const cGenerated = camp.reviewsGenerated || 0;
                const rate = cScans > 0 ? Math.round((cClicks / cScans) * 100) : 0;
                return (
                  <tr key={camp.id} className="hover:bg-slate-50/80">
                    <td className="py-3 px-3 sm:px-4 font-bold text-slate-800">{camp.name}</td>
                    <td className="py-3 px-3 sm:px-4 text-slate-500">{camp.locationTag || 'General'}</td>
                    <td className="py-3 px-3 sm:px-4 font-medium text-slate-700">{cScans}</td>
                    <td className="py-3 px-3 sm:px-4 text-slate-700">{cGenerated}</td>
                    <td className="py-3 px-3 sm:px-4 text-emerald-600 font-bold">{cClicks}</td>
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
