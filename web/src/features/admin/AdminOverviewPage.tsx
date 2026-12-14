import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  DollarSign,
  Share2,
  MessageSquareText,
  AlertOctagon,
  Headphones,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ArrowRight,
  Clock,
  ShieldAlert,
  Sparkles,
  Zap,
} from 'lucide-react';
import {
  getAdminOverviewStats,
  getSystemErrorLogs,
  getSupportTickets,
  getPlatformConfig,
  pingServiceHealth,
  resolveSystemError,
} from '../../lib/adminStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/NotificationContext';
import { emitAdminStatsRefresh } from './AdminLayout';
import type {
  AdminOverviewStats,
  PlatformConfig,
  SupportTicket,
  SystemErrorLog,
} from '../../types';

type ServiceKey = 'supabase' | 'gemini' | 'google' | 'meta' | 'stripe';

interface ServicePingResult {
  key: ServiceKey;
  label: string;
  status: 'HEALTHY' | 'DEGRADED' | 'DOWN' | 'CHECKING';
  latencyMs?: number;
  message?: string;
}

const INITIAL_SERVICES: ServicePingResult[] = [
  { key: 'supabase', label: 'Supabase DB', status: 'CHECKING' },
  { key: 'gemini', label: 'Gemini & Imagen AI', status: 'CHECKING' },
  { key: 'google', label: 'Google Business API', status: 'CHECKING' },
  { key: 'meta', label: 'Meta Graph API', status: 'CHECKING' },
  { key: 'stripe', label: 'Stripe Billing', status: 'CHECKING' },
];

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.max(1, Math.round(diffMs / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.round(hrs / 24)}d ago`;
}

export const AdminOverviewPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState<AdminOverviewStats | null>(null);
  const [recentErrors, setRecentErrors] = useState<SystemErrorLog[]>([]);
  const [urgentTickets, setUrgentTickets] = useState<SupportTicket[]>([]);
  const [config, setConfig] = useState<PlatformConfig | null>(null);
  const [services, setServices] = useState<ServicePingResult[]>(INITIAL_SERVICES);
  const [loading, setLoading] = useState(true);
  const [pingingAll, setPingingAll] = useState(false);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const [overview, errors, tickets, platformCfg] = await Promise.all([
        getAdminOverviewStats(),
        getSystemErrorLogs(),
        getSupportTickets(),
        getPlatformConfig(),
      ]);
      setStats(overview);
      setRecentErrors(
        errors
          .filter(e => e.status === 'OPEN' || e.status === 'INVESTIGATING')
          .slice(0, 5)
      );
      const priorityRank: Record<string, number> = { URGENT: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };
      setUrgentTickets(
        tickets
          .filter(t => t.status === 'OPEN' || t.status === 'IN_PROGRESS' || t.status === 'WAITING_ON_CUSTOMER')
          .sort((a, b) => (priorityRank[a.priority] ?? 9) - (priorityRank[b.priority] ?? 9))
          .slice(0, 5)
      );
      setConfig(platformCfg);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load company operations data', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  const runHealthPings = useCallback(async () => {
    setPingingAll(true);
    setServices(prev => prev.map(s => ({ ...s, status: 'CHECKING' })));
    try {
      const results = await Promise.all(
        INITIAL_SERVICES.map(async svc => {
          const res = await pingServiceHealth(svc.key);
          return {
            key: svc.key,
            label: svc.label,
            status: res.status,
            latencyMs: res.latencyMs,
            message: res.message,
          } as ServicePingResult;
        })
      );
      setServices(results);
    } finally {
      setPingingAll(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard();
    void runHealthPings();
  }, [loadDashboard, runHealthPings]);

  const handleQuickResolve = async (errorId: string) => {
    setResolvingId(errorId);
    try {
      await resolveSystemError(
        errorId,
        user?.fullName || user?.email || 'Company Admin',
        'Quick-resolved from Operations Overview'
      );
      showToast('Error marked as resolved.', 'success');
      emitAdminStatsRefresh();
      await loadDashboard();
    } catch (err: any) {
      showToast(err?.message || 'Failed to resolve error', 'error');
    } finally {
      setResolvingId(null);
    }
  };

  if (loading && !stats) {
    return (
      <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3">
        <div className="w-9 h-9 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-400">Loading Company Command Center...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Global Alert Banner when Kill-Switches Active */}
      {config && (config.maintenanceMode || !config.globalAutopostEnabled || !config.globalAutoreplyEnabled) && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-amber-200">Global Kill-Switch Active</div>
              <p className="text-xs text-amber-300/80 mt-0.5">
                {config.maintenanceMode && 'Maintenance Mode is ON. '}
                {!config.globalAutopostEnabled && 'Daily IG/FB Auto-Post is PAUSED globally. '}
                {!config.globalAutoreplyEnabled && 'Global AI Auto-Reply is PAUSED.'}
              </p>
            </div>
          </div>
          <Link
            to="/admin/settings"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 text-xs font-semibold transition shrink-0"
          >
            <span>Manage Switches</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Master Operations Command Center
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Real-time health across all customer businesses, daily social automation, Google Maps sync &amp; support SLA.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void loadDashboard();
            void runHealthPings();
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${loading || pingingAll ? 'animate-spin' : ''}`} />
          <span>Refresh Telemetry</span>
        </button>
      </div>

      {/* Master KPI Grid */}
      {stats && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* Total Businesses */}
          <Link
            to="/admin/customers"
            className="group bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-5 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Total Businesses
              </span>
              <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                <Building2 className="w-4 h-4 text-indigo-400" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">{stats.totalBusinesses}</span>
              <span className="text-xs font-medium text-emerald-400">
                +{stats.todayReviewsGenerated} reviews today
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>Multi-tenant customer directory</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition" />
            </div>
          </Link>

          {/* Active Paid & MRR */}
          <Link
            to="/admin/customers"
            className="group bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-emerald-500/40 rounded-2xl p-5 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Active Paid &amp; MRR
              </span>
              <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                ${stats.mrrUsd.toLocaleString()}
              </span>
              <span className="text-xs font-medium text-slate-400">/ month</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs">
              <span className="text-emerald-400 font-semibold">
                {stats.activePaidCustomers} active paid accounts
              </span>
              <span className="text-slate-500">Stripe Live</span>
            </div>
          </Link>

          {/* Daily IG/FB Posts Published vs Failed */}
          <Link
            to="/admin/errors"
            className="group bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-violet-500/40 rounded-2xl p-5 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Daily IG/FB Auto-Posts
              </span>
              <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
                <Share2 className="w-4 h-4 text-violet-400" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-white">
                {stats.todaySocialPostsPublished}
              </span>
              <span className="text-xs font-semibold text-emerald-400">Published</span>
              <span className="text-slate-700">|</span>
              <span
                className={`text-lg font-bold ${
                  stats.todaySocialPostsFailed > 0 ? 'text-rose-400' : 'text-slate-400'
                }`}
              >
                {stats.todaySocialPostsFailed}
              </span>
              <span
                className={`text-xs font-semibold ${
                  stats.todaySocialPostsFailed > 0 ? 'text-rose-400' : 'text-slate-500'
                }`}
              >
                Failed
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>Meta Graph API daily scheduler</span>
              <Zap className="w-3.5 h-3.5 text-violet-400" />
            </div>
          </Link>

          {/* Google Reviews Replied */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Google Reviews Replied
              </span>
              <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-500/30 flex items-center justify-center">
                <MessageSquareText className="w-4 h-4 text-sky-400" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-white">
                {stats.googleReviewsReplied.toLocaleString()}
              </span>
              <span className="text-xs font-medium text-sky-400">SEO + De-escalation</span>
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>Automated &amp; approved replies synced</span>
              <Sparkles className="w-3.5 h-3.5 text-sky-400" />
            </div>
          </div>

          {/* Unresolved Errors */}
          <Link
            to="/admin/errors"
            className={`group bg-slate-900/90 hover:bg-slate-900 border rounded-2xl p-5 transition ${
              stats.criticalErrors > 0
                ? 'border-rose-500/40 hover:border-rose-500/70'
                : 'border-slate-800 hover:border-amber-500/40'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Unresolved Errors
              </span>
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                  stats.criticalErrors > 0
                    ? 'bg-rose-500/15 border border-rose-500/30'
                    : 'bg-amber-500/15 border border-amber-500/30'
                }`}
              >
                <AlertOctagon
                  className={`w-4 h-4 ${
                    stats.criticalErrors > 0 ? 'text-rose-400' : 'text-amber-400'
                  }`}
                />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-white">{stats.unresolvedErrors}</span>
              {stats.criticalErrors > 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-[11px] font-bold text-rose-300">
                  {stats.criticalErrors} CRITICAL
                </span>
              ) : (
                <span className="text-xs font-semibold text-emerald-400">0 critical</span>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>Edge Functions, Web &amp; Android telemetry</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-rose-400 group-hover:translate-x-0.5 transition" />
            </div>
          </Link>

          {/* Open Support Tickets */}
          <Link
            to="/admin/support"
            className="group bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-5 transition"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Open Support Tickets
              </span>
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <Headphones className="w-4 h-4 text-amber-400" />
              </div>
            </div>
            <div className="mt-3 flex items-baseline gap-2.5">
              <span className="text-3xl font-extrabold text-white">{stats.openSupportTickets}</span>
              {stats.urgentSupportTickets > 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-[11px] font-bold text-amber-300">
                  {stats.urgentSupportTickets} Urgent/High
                </span>
              ) : (
                <span className="text-xs font-semibold text-emerald-400">SLA healthy</span>
              )}
            </div>
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>Customer helpdesk &amp; live diagnostics</span>
              <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition" />
            </div>
          </Link>
        </div>
      )}

      {/* Service Health Strip */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white">External &amp; Platform Service Health</h3>
            <p className="text-xs text-slate-400">
              Live connectivity &amp; latency across critical SaaS integrations
            </p>
          </div>
          <button
            type="button"
            onClick={() => void runHealthPings()}
            disabled={pingingAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition self-start sm:self-auto disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${pingingAll ? 'animate-spin' : ''}`} />
            <span>Ping All Services</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {services.map(svc => {
            const isHealthy = svc.status === 'HEALTHY';
            const isDegraded = svc.status === 'DEGRADED';
            const isDown = svc.status === 'DOWN';

            return (
              <div
                key={svc.key}
                className="rounded-xl bg-slate-950/80 border border-slate-800/90 p-3.5 flex flex-col justify-between gap-2"
                title={svc.message}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-200 truncate">{svc.label}</span>
                  {svc.status === 'CHECKING' ? (
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse shrink-0" />
                  ) : isHealthy ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : isDegraded ? (
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span
                    className={`font-semibold ${
                      isHealthy
                        ? 'text-emerald-400'
                        : isDegraded
                        ? 'text-amber-400'
                        : isDown
                        ? 'text-rose-400'
                        : 'text-indigo-400'
                    }`}
                  >
                    {svc.status}
                  </span>
                  <span className="font-mono text-slate-500">
                    {svc.latencyMs !== undefined ? `${svc.latencyMs}ms` : '...'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Action Cards: Critical Errors + Urgent Support Tickets */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Recent Unresolved Errors */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center">
                <AlertOctagon className="w-4 h-4 text-rose-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Recent Critical &amp; Open Errors</h3>
                <p className="text-[11px] text-slate-400">Requires engineering or ops triage</p>
              </div>
            </div>
            <Link
              to="/admin/errors"
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              <span>Open Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-800/80 flex-1">
            {recentErrors.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-200">Zero Unresolved Errors</p>
                <p className="text-xs text-slate-500 mt-0.5">All automation pipelines are running cleanly.</p>
              </div>
            ) : (
              recentErrors.map(err => (
                <div key={err.id} className="p-4 hover:bg-slate-800/40 transition space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          err.severity === 'CRITICAL'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : err.severity === 'ERROR'
                            ? 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
                            : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                        }`}
                      >
                        {err.severity}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-mono">
                        {err.source}
                      </span>
                      {err.businessName && (
                        <span className="text-xs font-semibold text-slate-200 truncate max-w-[180px]">
                          {err.businessName}
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(err.createdAt)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed">{err.message}</p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] font-mono text-slate-500">
                      {err.errorCode || err.id}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={resolvingId === err.id}
                        onClick={() => void handleQuickResolve(err.id)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-[11px] font-semibold transition disabled:opacity-50"
                      >
                        {resolvingId === err.id ? 'Resolving...' : 'Quick Resolve'}
                      </button>
                      <Link
                        to="/admin/errors"
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold transition"
                      >
                        Inspect
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Urgent & Open Support Tickets */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center">
                <Headphones className="w-4 h-4 text-indigo-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Urgent &amp; Open Support Tickets</h3>
                <p className="text-[11px] text-slate-400">Customer requests awaiting company helpdesk</p>
              </div>
            </div>
            <Link
              to="/admin/support"
              className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
            >
              <span>Open Helpdesk</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="divide-y divide-slate-800/80 flex-1">
            {urgentTickets.length === 0 ? (
              <div className="p-8 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-200">Inbox Zero!</p>
                <p className="text-xs text-slate-500 mt-0.5">All customer support tickets are resolved.</p>
              </div>
            ) : (
              urgentTickets.map(ticket => (
                <div key={ticket.id} className="p-4 hover:bg-slate-800/40 transition space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          ticket.priority === 'URGENT'
                            ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                            : ticket.priority === 'HIGH'
                            ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                            : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                        }`}
                      >
                        {ticket.priority}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-semibold">
                        {ticket.category.replace('_', ' ')}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-800/80 text-sky-300 text-[10px] font-semibold">
                        {ticket.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 shrink-0">
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(ticket.updatedAt)}
                    </span>
                  </div>

                  <div className="text-sm font-semibold text-slate-100 leading-snug">
                    {ticket.subject}
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <span className="text-slate-400 truncate max-w-[240px]">
                      {ticket.businessName || 'Business'} • {ticket.ownerName || ticket.ownerEmail}
                    </span>
                    <Link
                      to={`/admin/support?ticket=${encodeURIComponent(ticket.id)}`}
                      className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-300 text-[11px] font-semibold transition shrink-0"
                    >
                      Reply &amp; Diagnose
                    </Link>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
