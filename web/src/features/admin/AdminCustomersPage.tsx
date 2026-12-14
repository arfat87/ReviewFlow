import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  Building2,
  X,
  RefreshCw,
  Crown,
  RotateCcw,
  Globe,
  Share2,
  Ban,
  CheckCircle2,
  AlertOctagon,
  Headphones,
  ExternalLink,
  Bell,
  Sparkles,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  getAdminCustomers,
  overrideCustomerPlan,
  resetCustomerMonthlyQuota,
  toggleCustomerSuspension,
  triggerCustomerSync,
  getSystemErrorLogs,
  getSupportTickets,
  sendReconnectAlert,
  canManageSystemSettings,
} from '../../lib/adminStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/NotificationContext';
import { emitAdminStatsRefresh } from './AdminLayout';
import type {
  AdminCustomerSummary,
  BusinessCategory,
  SubscriptionTier,
  SupportTicket,
  SystemErrorLog,
} from '../../types';

const PLAN_TIERS: SubscriptionTier[] = ['FREE', 'STARTER', 'PRO', 'ENTERPRISE'];

function statusPillClasses(status: string): string {
  switch (status) {
    case 'CONNECTED':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    case 'EXPIRED':
    case 'REVOKED':
    case 'NEEDS_ATTENTION':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}

function tierBadgeClasses(tier: SubscriptionTier): string {
  switch (tier) {
    case 'ENTERPRISE':
      return 'bg-violet-500/20 text-violet-300 border-violet-500/40';
    case 'PRO':
      return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40';
    case 'STARTER':
      return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
    default:
      return 'bg-slate-800 text-slate-300 border-slate-700';
  }
}

export const AdminCustomersPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const isSuperAdmin = canManageSystemSettings(user?.role);

  const [customers, setCustomers] = useState<AdminCustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [tierFilter, setTierFilter] = useState<'ALL' | SubscriptionTier>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | BusinessCategory>('ALL');
  const [healthFilter, setHealthFilter] = useState<'ALL' | 'HEALTHY' | 'ISSUES' | 'SUSPENDED'>('ALL');

  // Detail Drawer state
  const [selectedCustomer, setSelectedCustomer] = useState<AdminCustomerSummary | null>(null);
  const [drawerPlanTier, setDrawerPlanTier] = useState<SubscriptionTier>('PRO');
  const [drawerErrors, setDrawerErrors] = useState<SystemErrorLog[]>([]);
  const [drawerTickets, setDrawerTickets] = useState<SupportTicket[]>([]);
  const [drawerLoadingExtras, setDrawerLoadingExtras] = useState(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminCustomers();
      setCustomers(data);
      setSelectedCustomer(prev => {
        if (!prev) return null;
        return data.find(c => c.businessId === prev.businessId) || null;
      });
    } catch (err: any) {
      showToast(err?.message || 'Failed to load customers', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const openCustomerDrawer = async (customer: AdminCustomerSummary) => {
    setSelectedCustomer(customer);
    setDrawerPlanTier(customer.planTier);
    setDrawerLoadingExtras(true);
    try {
      const [allErrors, bizTickets] = await Promise.all([
        getSystemErrorLogs(),
        getSupportTickets({ businessId: customer.businessId }),
      ]);
      setDrawerErrors(allErrors.filter(e => e.businessId === customer.businessId));
      setDrawerTickets(bizTickets);
    } catch {
      setDrawerErrors([]);
      setDrawerTickets([]);
    } finally {
      setDrawerLoadingExtras(false);
    }
  };

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter(c => {
      if (tierFilter !== 'ALL' && c.planTier !== tierFilter) return false;
      if (categoryFilter !== 'ALL' && c.category !== categoryFilter) return false;
      if (healthFilter === 'SUSPENDED' && !c.isSuspended) return false;
      if (healthFilter === 'ISSUES') {
        const hasIssue =
          c.unresolvedErrorCount > 0 ||
          c.googleStatus === 'EXPIRED' ||
          c.instagramStatus === 'EXPIRED' ||
          c.facebookStatus === 'EXPIRED';
        if (!hasIssue) return false;
      }
      if (healthFilter === 'HEALTHY') {
        const isHealthy =
          !c.isSuspended &&
          c.unresolvedErrorCount === 0 &&
          c.googleStatus !== 'EXPIRED' &&
          c.instagramStatus !== 'EXPIRED';
        if (!isHealthy) return false;
      }
      if (!q) return true;
      return (
        c.businessName.toLowerCase().includes(q) ||
        c.ownerName.toLowerCase().includes(q) ||
        c.ownerEmail.toLowerCase().includes(q) ||
        c.businessSlug.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    });
  }, [customers, searchQuery, tierFilter, categoryFilter, healthFilter]);

  const categories = useMemo(() => {
    const set = new Set<BusinessCategory>();
    customers.forEach(c => set.add(c.category));
    return Array.from(set);
  }, [customers]);

  const handleOverridePlan = async () => {
    if (!selectedCustomer) return;
    setBusyAction('plan');
    try {
      const updated = await overrideCustomerPlan(selectedCustomer.businessId, drawerPlanTier);
      setCustomers(prev => prev.map(c => (c.businessId === updated.businessId ? updated : c)));
      setSelectedCustomer(updated);
      emitAdminStatsRefresh();
      showToast(`Updated ${updated.businessName} to ${drawerPlanTier} tier.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to override plan tier', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleResetQuota = async () => {
    if (!selectedCustomer) return;
    setBusyAction('quota');
    try {
      const updated = await resetCustomerMonthlyQuota(selectedCustomer.businessId);
      setCustomers(prev => prev.map(c => (c.businessId === updated.businessId ? updated : c)));
      setSelectedCustomer(updated);
      showToast(`Monthly AI review quota reset to 0 for ${updated.businessName}.`, 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to reset quota', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleForceSync = async (
    jobType: 'SYNC_GOOGLE_REVIEWS' | 'SYNC_GOOGLE_KEYWORDS' | 'DAILY_SOCIAL_POST',
    label: string
  ) => {
    if (!selectedCustomer) return;
    setBusyAction(jobType);
    try {
      const job = await triggerCustomerSync(selectedCustomer.businessId, jobType);
      emitAdminStatsRefresh();
      showToast(`${label} completed (Job ${job.id}).`, 'success');
    } catch (err: any) {
      showToast(err?.message || `Failed to trigger ${label}`, 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleSuspension = async () => {
    if (!selectedCustomer) return;
    const nextSuspended = !selectedCustomer.isSuspended;
    setBusyAction('suspend');
    try {
      const updated = await toggleCustomerSuspension(selectedCustomer.businessId, nextSuspended);
      setCustomers(prev => prev.map(c => (c.businessId === updated.businessId ? updated : c)));
      setSelectedCustomer(updated);
      emitAdminStatsRefresh();
      showToast(
        nextSuspended
          ? `Account suspended & automation paused for ${updated.businessName}.`
          : `Account reactivated for ${updated.businessName}.`,
        nextSuspended ? 'warning' : 'success'
      );
    } catch (err: any) {
      showToast(err?.message || 'Failed to update suspension status', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSendReconnect = async (platform: 'GOOGLE' | 'INSTAGRAM' | 'FACEBOOK') => {
    if (!selectedCustomer) return;
    setBusyAction(`reconnect_${platform}`);
    try {
      const res = await sendReconnectAlert(selectedCustomer.businessId, platform);
      showToast(res.message, 'info');
    } catch (err: any) {
      showToast(err?.message || 'Failed to dispatch reconnect alert', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Customer &amp; Business Directory
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Inspect every registered tenant, OAuth token health, usage quota, and execute direct operational overrides.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadCustomers()}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Directory</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search business, owner name, email, or slug..."
            className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={tierFilter}
            onChange={e => setTierFilter(e.target.value as 'ALL' | SubscriptionTier)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Plans</option>
            {PLAN_TIERS.map(t => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value as 'ALL' | BusinessCategory)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Categories</option>
            {categories.map(cat => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <select
            value={healthFilter}
            onChange={e => setHealthFilter(e.target.value as 'ALL' | 'HEALTHY' | 'ISSUES' | 'SUSPENDED')}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Health States</option>
            <option value="HEALTHY">Healthy</option>
            <option value="ISSUES">Token / Error Issues</option>
            <option value="SUSPENDED">Suspended</option>
          </select>
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                <th className="py-3.5 px-4">Business &amp; Owner</th>
                <th className="py-3.5 px-4">Category</th>
                <th className="py-3.5 px-4">Plan &amp; Monthly Quota</th>
                <th className="py-3.5 px-4">Google Maps</th>
                <th className="py-3.5 px-4">IG / FB Auto-Post</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80 text-xs">
              {loading && customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Loading customer businesses...
                  </td>
                </tr>
              ) : filteredCustomers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    No customer businesses match the active filters.
                  </td>
                </tr>
              ) : (
                filteredCustomers.map(c => {
                  const pct =
                    c.monthlyReviewLimit >= 999999
                      ? Math.min(100, Math.round((c.monthlyReviewsUsed / 2000) * 100))
                      : Math.min(100, Math.round((c.monthlyReviewsUsed / Math.max(1, c.monthlyReviewLimit)) * 100));
                  const barColor =
                    pct >= 90 ? 'bg-rose-500' : pct >= 70 ? 'bg-amber-500' : 'bg-indigo-500';

                  return (
                    <tr
                      key={c.businessId}
                      onClick={() => void openCustomerDrawer(c)}
                      className="hover:bg-slate-800/45 cursor-pointer transition"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <div className="w-9 h-9 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center text-indigo-300 shrink-0">
                            <Building2 className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-100 truncate">{c.businessName}</div>
                            <div className="text-[11px] text-slate-400 truncate">
                              {c.ownerName} • {c.ownerEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2 py-1 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300">
                          {c.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 min-w-[170px]">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tierBadgeClasses(
                              c.planTier
                            )}`}
                          >
                            {c.planTier}
                          </span>
                          <span className="font-mono text-[11px] text-slate-400">
                            {c.monthlyReviewsUsed} /{' '}
                            {c.monthlyReviewLimit >= 999999 ? '∞' : c.monthlyReviewLimit}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                          <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusPillClasses(
                            c.googleStatus
                          )}`}
                        >
                          <Globe className="w-3 h-3" />
                          {c.googleStatus}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${statusPillClasses(
                                c.instagramStatus
                              )}`}
                            >
                              IG: {c.instagramStatus === 'CONNECTED' ? 'ON' : c.instagramStatus}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-bold ${statusPillClasses(
                                c.facebookStatus
                              )}`}
                            >
                              FB: {c.facebookStatus === 'CONNECTED' ? 'ON' : c.facebookStatus}
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-semibold ${
                              c.autopostEnabled ? 'text-emerald-400' : 'text-slate-500'
                            }`}
                          >
                            Daily Autopilot: {c.autopostEnabled ? 'Active' : 'Paused'}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-col gap-1 items-start">
                          {c.isSuspended ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold">
                              <Ban className="w-3 h-3" />
                              SUSPENDED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              ACTIVE
                            </span>
                          )}
                          {(c.unresolvedErrorCount > 0 || c.openTicketCount > 0) && (
                            <div className="flex items-center gap-1.5 text-[10px] font-semibold">
                              {c.unresolvedErrorCount > 0 && (
                                <span className="text-rose-400">{c.unresolvedErrorCount} err</span>
                              )}
                              {c.openTicketCount > 0 && (
                                <span className="text-indigo-400">{c.openTicketCount} tkt</span>
                              )}
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            void openCustomerDrawer(c);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-300 font-semibold transition"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Rich Customer Detail Drawer */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setSelectedCustomer(null)}
          />
          <div className="relative z-10 w-full max-w-xl bg-slate-950 border-l border-slate-800 h-full flex flex-col shadow-2xl overflow-hidden">
            {/* Drawer Header */}
            <div className="px-6 py-5 border-b border-slate-800 flex items-start justify-between gap-4 bg-slate-900/70">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-extrabold text-white truncate">
                    {selectedCustomer.businessName}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${tierBadgeClasses(
                      selectedCustomer.planTier
                    )}`}
                  >
                    {selectedCustomer.planTier}
                  </span>
                  {selectedCustomer.isSuspended && (
                    <span className="px-2 py-0.5 rounded-md bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[10px] font-bold">
                      SUSPENDED
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  {selectedCustomer.ownerName} • {selectedCustomer.ownerEmail}
                </p>
                <div className="mt-2 flex items-center gap-3 text-[11px]">
                  <span className="font-mono text-slate-500">ID: {selectedCustomer.businessId}</span>
                  <Link
                    to={`/review/${selectedCustomer.businessSlug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-semibold"
                  >
                    <span>Open Review Funnel</span>
                    <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Integration Health Grid */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  OAuth &amp; Integration Health
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {(
                    [
                      { label: 'Google Maps', status: selectedCustomer.googleStatus, platform: 'GOOGLE' as const },
                      { label: 'Instagram', status: selectedCustomer.instagramStatus, platform: 'INSTAGRAM' as const },
                      { label: 'Facebook Page', status: selectedCustomer.facebookStatus, platform: 'FACEBOOK' as const },
                    ]
                  ).map(item => (
                    <div
                      key={item.platform}
                      className="rounded-xl bg-slate-900 border border-slate-800 p-3 flex flex-col justify-between gap-2"
                    >
                      <div className="text-[11px] font-semibold text-slate-400">{item.label}</div>
                      <span
                        className={`self-start px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusPillClasses(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                      {item.status !== 'CONNECTED' && (
                        <button
                          type="button"
                          disabled={busyAction === `reconnect_${item.platform}`}
                          onClick={() => void handleSendReconnect(item.platform)}
                          className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300 hover:text-amber-200 transition disabled:opacity-50"
                        >
                          <Bell className="w-3 h-3" />
                          <span>Send Reconnect Alert</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Plan Tier Override & Monthly Quota */}
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-indigo-400" />
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                      Subscription &amp; Quota Overrides
                    </h4>
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    Used: {selectedCustomer.monthlyReviewsUsed} /{' '}
                    {selectedCustomer.monthlyReviewLimit >= 999999
                      ? 'Unlimited'
                      : selectedCustomer.monthlyReviewLimit}
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <select
                    value={drawerPlanTier}
                    disabled={!isSuperAdmin}
                    onChange={e => setDrawerPlanTier(e.target.value as SubscriptionTier)}
                    className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-semibold text-slate-100 focus:outline-none focus:border-indigo-500 disabled:opacity-50"
                  >
                    <option value="FREE">FREE (30 reviews/mo)</option>
                    <option value="STARTER">STARTER — $29/mo (200 reviews/mo)</option>
                    <option value="PRO">PRO — $79/mo (1,000 reviews/mo)</option>
                    <option value="ENTERPRISE">ENTERPRISE — $199/mo (Unlimited)</option>
                  </select>
                  <button
                    type="button"
                    disabled={!isSuperAdmin || busyAction === 'plan' || drawerPlanTier === selectedCustomer.planTier}
                    onClick={() => void handleOverridePlan()}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-bold transition"
                  >
                    {busyAction === 'plan' ? 'Applying...' : 'Override Plan'}
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    disabled={!isSuperAdmin || busyAction === 'quota'}
                    onClick={() => void handleResetQuota()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 transition disabled:opacity-40"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-sky-400" />
                    <span>{busyAction === 'quota' ? 'Resetting...' : 'Reset Monthly Quota'}</span>
                  </button>

                  {!isSuperAdmin && (
                    <span className="text-[11px] text-amber-400">
                      SUPER_ADMIN required for billing overrides
                    </span>
                  )}
                </div>
              </div>

              {/* Remote Automation Triggers */}
              <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  <h4 className="text-xs font-bold text-white uppercase tracking-wider">
                    Force Trigger Cloud Automation
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleForceSync('SYNC_GOOGLE_REVIEWS', 'Google Reviews Sync')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 border border-sky-500/30 text-sky-300 text-xs font-semibold transition disabled:opacity-50"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    <span>{busyAction === 'SYNC_GOOGLE_REVIEWS' ? 'Syncing...' : 'Sync Reviews'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleForceSync('SYNC_GOOGLE_KEYWORDS', 'Google Maps Keywords Sync')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-semibold transition disabled:opacity-50"
                  >
                    <TrendingUp className="w-3.5 h-3.5" />
                    <span>{busyAction === 'SYNC_GOOGLE_KEYWORDS' ? 'Syncing...' : 'Sync Keywords'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleForceSync('DAILY_SOCIAL_POST', 'Daily IG/FB Auto-Post')}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-500/30 text-violet-300 text-xs font-semibold transition disabled:opacity-50"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>{busyAction === 'DAILY_SOCIAL_POST' ? 'Posting...' : 'Trigger Social Post'}</span>
                  </button>
                </div>
              </div>

              {/* Customer Recent Error Logs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertOctagon className="w-3.5 h-3.5 text-rose-400" />
                    <span>Recent Error Logs ({drawerErrors.length})</span>
                  </h4>
                  <Link
                    to="/admin/errors"
                    className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300"
                  >
                    Error Monitor →
                  </Link>
                </div>

                {drawerLoadingExtras ? (
                  <p className="text-xs text-slate-500">Loading diagnostics...</p>
                ) : drawerErrors.length === 0 ? (
                  <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 text-xs text-slate-400">
                    No errors logged for this business.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {drawerErrors.slice(0, 4).map(err => (
                      <div
                        key={err.id}
                        className="rounded-xl bg-slate-900 border border-slate-800 p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300">
                            {err.severity} • {err.source}
                          </span>
                          <span className="text-[10px] font-mono text-slate-500">{err.status}</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{err.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Customer Support Tickets */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Support Tickets ({drawerTickets.length})</span>
                  </h4>
                  <Link
                    to="/admin/support"
                    className="text-[11px] font-semibold text-indigo-400 hover:text-indigo-300"
                  >
                    Support Desk →
                  </Link>
                </div>

                {drawerTickets.length === 0 ? (
                  <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-3 text-xs text-slate-400">
                    No support tickets filed by this customer.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {drawerTickets.map(tkt => (
                      <Link
                        key={tkt.id}
                        to={`/admin/support?ticket=${encodeURIComponent(tkt.id)}`}
                        className="block rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 p-3 transition"
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-[10px] font-bold text-indigo-300">
                            {tkt.priority} • {tkt.status}
                          </span>
                          <span className="text-[10px] text-slate-500">{tkt.category}</span>
                        </div>
                        <div className="text-xs font-semibold text-slate-200">{tkt.subject}</div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {/* Danger Zone: Suspend / Reactivate */}
              <div className="rounded-2xl bg-rose-500/5 border border-rose-500/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-rose-200">
                    {selectedCustomer.isSuspended ? 'Reactivate Customer Account' : 'Suspend Customer Account'}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {selectedCustomer.isSuspended
                      ? 'Restores portal access and allows the owner to re-enable daily automation.'
                      : 'Immediately pauses IG/FB auto-posting and flags the account as suspended.'}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!isSuperAdmin || busyAction === 'suspend'}
                  onClick={() => void handleToggleSuspension()}
                  className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 disabled:opacity-40 ${
                    selectedCustomer.isSuspended
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'bg-rose-600 hover:bg-rose-500 text-white'
                  }`}
                >
                  {selectedCustomer.isSuspended ? (
                    <>
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>{busyAction === 'suspend' ? 'Updating...' : 'Reactivate'}</span>
                    </>
                  ) : (
                    <>
                      <Ban className="w-3.5 h-3.5" />
                      <span>{busyAction === 'suspend' ? 'Updating...' : 'Suspend Account'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
