import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  AlertOctagon,
  Search,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  RotateCcw,
  Bell,
  CheckCircle2,
  FlaskConical,
  Terminal,
  Clock,
  Layers,
  Eye,
  X,
} from 'lucide-react';
import {
  getSystemErrorLogs,
  getAutomationJobs,
  resolveSystemError,
  updateSystemErrorStatus,
  retryAutomationJob,
  triggerCustomerSync,
  sendReconnectAlert,
  simulateSystemError,
} from '../../lib/adminStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/NotificationContext';
import { isProduction } from '../../lib/supabase';
import { emitAdminStatsRefresh } from './AdminLayout';
import type {
  AutomationJob,
  SystemErrorLog,
  SystemErrorSeverity,
  SystemErrorSource,
  SystemErrorStatus,
} from '../../types';

const SOURCES: SystemErrorSource[] = [
  'ANDROID_APP',
  'EDGE_SOCIAL_AUTOPOST',
  'EDGE_GOOGLE_SYNC',
  'WEB_FRONTEND',
  'EDGE_GENERATE_REVIEW',
  'EDGE_META_OAUTH',
  'EDGE_STRIPE',
];

function severityBadge(sev: SystemErrorSeverity): string {
  switch (sev) {
    case 'CRITICAL':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    case 'ERROR':
      return 'bg-orange-500/20 text-orange-300 border-orange-500/40';
    default:
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  }
}

function statusBadge(status: SystemErrorStatus): string {
  switch (status) {
    case 'OPEN':
      return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
    case 'INVESTIGATING':
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30';
    case 'RESOLVED':
      return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}

function detectPlatformFromError(err: SystemErrorLog): 'GOOGLE' | 'INSTAGRAM' | 'FACEBOOK' {
  const payloadPlatform = String(err.contextPayload?.platform || '').toUpperCase();
  if (payloadPlatform === 'FACEBOOK') return 'FACEBOOK';
  if (payloadPlatform === 'INSTAGRAM') return 'INSTAGRAM';
  if (err.source === 'EDGE_GOOGLE_SYNC' || err.message.toLowerCase().includes('google')) return 'GOOGLE';
  if (err.message.toLowerCase().includes('facebook')) return 'FACEBOOK';
  return 'INSTAGRAM';
}

export const AdminErrorMonitorPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<'ERRORS' | 'JOBS'>('ERRORS');
  const [errors, setErrors] = useState<SystemErrorLog[]>([]);
  const [jobs, setJobs] = useState<AutomationJob[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [severityFilter, setSeverityFilter] = useState<'ALL' | SystemErrorSeverity>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | SystemErrorSource>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | SystemErrorStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Expandable rows & resolution modal
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [resolvingTarget, setResolvingTarget] = useState<SystemErrorLog | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [errLogs, autoJobs] = await Promise.all([
        getSystemErrorLogs(),
        getAutomationJobs(),
      ]);
      setErrors(errLogs);
      setJobs(autoJobs);
    } catch (err: any) {
      showToast(err?.message || 'Failed to fetch system error logs', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filteredErrors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return errors.filter(e => {
      if (severityFilter !== 'ALL' && e.severity !== severityFilter) return false;
      if (sourceFilter !== 'ALL' && e.source !== sourceFilter) return false;
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.message.toLowerCase().includes(q) ||
        (e.errorCode || '').toLowerCase().includes(q) ||
        (e.businessName || '').toLowerCase().includes(q) ||
        e.source.toLowerCase().includes(q)
      );
    });
  }, [errors, severityFilter, sourceFilter, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    const openOrInv = errors.filter(e => e.status === 'OPEN' || e.status === 'INVESTIGATING');
    return {
      critical: openOrInv.filter(e => e.severity === 'CRITICAL').length,
      unresolved: openOrInv.length,
      failedJobs: jobs.filter(j => j.status === 'FAILED').length,
      resolved: errors.filter(e => e.status === 'RESOLVED').length,
    };
  }, [errors, jobs]);

  const handleRetryForError = async (err: SystemErrorLog) => {
    setBusyId(`retry_${err.id}`);
    try {
      const matchingJob = jobs.find(
        j => j.businessId === err.businessId && j.status === 'FAILED'
      );
      if (matchingJob) {
        await retryAutomationJob(matchingJob.id);
        showToast(`Retried failed job ${matchingJob.id} (${matchingJob.jobType}) successfully.`, 'success');
      } else if (err.businessId) {
        const jobType =
          err.source === 'EDGE_GOOGLE_SYNC' ? 'SYNC_GOOGLE_KEYWORDS' : 'DAILY_SOCIAL_POST';
        const job = await triggerCustomerSync(err.businessId, jobType);
        showToast(`Triggered recovery job ${job.id} (${jobType}) successfully.`, 'success');
      } else {
        showToast('Re-queued system task for retry.', 'info');
      }
      emitAdminStatsRefresh();
      await loadData();
    } catch (e: any) {
      showToast(e?.message || 'Retry failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleRetryJobDirect = async (job: AutomationJob) => {
    setBusyId(`job_${job.id}`);
    try {
      await retryAutomationJob(job.id);
      showToast(`Job ${job.id} (${job.jobType}) recovered and completed.`, 'success');
      emitAdminStatsRefresh();
      await loadData();
    } catch (e: any) {
      showToast(e?.message || 'Job retry failed', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleReconnectAlert = async (err: SystemErrorLog) => {
    if (!err.businessId) {
      showToast('No business linked to this error log.', 'warning');
      return;
    }
    setBusyId(`alert_${err.id}`);
    try {
      const platform = detectPlatformFromError(err);
      const res = await sendReconnectAlert(err.businessId, platform);
      showToast(res.message, 'info');
    } catch (e: any) {
      showToast(e?.message || 'Failed to send reconnect alert', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkInvestigating = async (err: SystemErrorLog) => {
    setBusyId(`inv_${err.id}`);
    try {
      await updateSystemErrorStatus(err.id, 'INVESTIGATING');
      showToast('Error status updated to INVESTIGATING.', 'info');
      await loadData();
    } catch (e: any) {
      showToast(e?.message || 'Failed to update status', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvingTarget) return;
    setBusyId(`resolve_${resolvingTarget.id}`);
    try {
      await resolveSystemError(
        resolvingTarget.id,
        user?.fullName || user?.email || 'Company SRE',
        resolutionNote.trim() || 'Resolved by Company Operations team.'
      );
      showToast('Error log marked as RESOLVED.', 'success');
      setResolvingTarget(null);
      setResolutionNote('');
      emitAdminStatsRefresh();
      await loadData();
    } catch (err: any) {
      showToast(err?.message || 'Failed to resolve error', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const handleSimulateError = async () => {
    setBusyId('simulate');
    try {
      const created = await simulateSystemError();
      showToast(`Simulated CRITICAL error logged (${created.errorCode}).`, 'warning');
      emitAdminStatsRefresh();
      await loadData();
      setExpandedId(created.id);
    } catch (err: any) {
      showToast(err?.message || 'Failed to simulate error', 'error');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Live Error Monitor &amp; Failed Jobs
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Real-time crash telemetry from Android App, Web Frontend, Meta Social Auto-Post &amp; Google Maps Sync.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isProduction && (
            <button
              type="button"
              disabled={busyId === 'simulate'}
              onClick={() => void handleSimulateError()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-xs font-bold transition disabled:opacity-50"
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>{busyId === 'simulate' ? 'Simulating...' : 'Simulate Error'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-indigo-400 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-slate-900 border border-rose-500/30 p-4">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Critical Open</div>
          <div className="text-2xl font-extrabold text-rose-400 mt-1">{summary.critical}</div>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Total Unresolved</div>
          <div className="text-2xl font-extrabold text-white mt-1">{summary.unresolved}</div>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Failed Cron Jobs</div>
          <div className="text-2xl font-extrabold text-amber-400 mt-1">{summary.failedJobs}</div>
        </div>
        <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
          <div className="text-[11px] font-bold text-slate-400 uppercase">Resolved</div>
          <div className="text-2xl font-extrabold text-emerald-400 mt-1">{summary.resolved}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('ERRORS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'ERRORS'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <AlertOctagon className="w-3.5 h-3.5" />
          <span>System Error Logs ({errors.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('JOBS')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition ${
            activeTab === 'JOBS'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Automation Jobs Queue ({jobs.length})</span>
          {summary.failedJobs > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500/25 text-rose-200 text-[10px]">
              {summary.failedJobs} failed
            </span>
          )}
        </button>
      </div>

      {activeTab === 'ERRORS' ? (
        <>
          {/* Filter Bar */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search error message, code, or business..."
                className="w-full bg-slate-950 border border-slate-800 focus:border-indigo-500 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={severityFilter}
                onChange={e => setSeverityFilter(e.target.value as 'ALL' | SystemErrorSeverity)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">CRITICAL</option>
                <option value="ERROR">ERROR</option>
                <option value="WARNING">WARNING</option>
              </select>

              <select
                value={sourceFilter}
                onChange={e => setSourceFilter(e.target.value as 'ALL' | SystemErrorSource)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Sources</option>
                {SOURCES.map(src => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value as 'ALL' | SystemErrorStatus)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">OPEN</option>
                <option value="INVESTIGATING">INVESTIGATING</option>
                <option value="RESOLVED">RESOLVED</option>
                <option value="IGNORED">IGNORED</option>
              </select>
            </div>
          </div>

          {/* Error Stream */}
          <div className="space-y-3">
            {filteredErrors.length === 0 ? (
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-10 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
                <p className="text-sm font-bold text-white">No Matching Error Logs</p>
                <p className="text-xs text-slate-400 mt-1">
                  Try widening your severity/source filters or click Simulate Error in dev mode to test triage.
                </p>
              </div>
            ) : (
              filteredErrors.map(err => {
                const isExpanded = expandedId === err.id;
                const isResolved = err.status === 'RESOLVED';

                return (
                  <div
                    key={err.id}
                    className={`rounded-2xl bg-slate-900/90 border transition overflow-hidden ${
                      err.severity === 'CRITICAL' && !isResolved
                        ? 'border-rose-500/40'
                        : 'border-slate-800'
                    }`}
                  >
                    {/* Main Row */}
                    <div
                      onClick={() => setExpandedId(isExpanded ? null : err.id)}
                      className="p-4 sm:p-5 cursor-pointer hover:bg-slate-800/35 transition space-y-3"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-slate-500">
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${severityBadge(
                              err.severity
                            )}`}
                          >
                            {err.severity}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-200 font-mono text-[10px] font-semibold">
                            {err.source}
                          </span>
                          {err.errorCode && (
                            <span className="px-2 py-0.5 rounded-md bg-slate-950 border border-slate-800 text-indigo-300 font-mono text-[10px]">
                              {err.errorCode}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${statusBadge(
                              err.status
                            )}`}
                          >
                            {err.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-400">
                          {err.businessName && (
                            <span className="font-semibold text-slate-200">{err.businessName}</span>
                          )}
                          <span className="flex items-center gap-1 text-slate-500">
                            <Clock className="w-3 h-3" />
                            {new Date(err.createdAt).toLocaleString()}
                          </span>
                        </div>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-200 leading-relaxed pl-6">
                        {err.message}
                      </p>

                      {/* Action Buttons Bar */}
                      <div
                        className="flex flex-wrap items-center gap-2 pl-6 pt-1"
                        onClick={e => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={busyId === `retry_${err.id}`}
                          onClick={() => void handleRetryForError(err)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-300 text-[11px] font-semibold transition disabled:opacity-50"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{busyId === `retry_${err.id}` ? 'Retrying...' : '1-Click Retry Job'}</span>
                        </button>

                        {err.businessId && (
                          <button
                            type="button"
                            disabled={busyId === `alert_${err.id}`}
                            onClick={() => void handleReconnectAlert(err)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 text-[11px] font-semibold transition disabled:opacity-50"
                          >
                            <Bell className="w-3 h-3" />
                            <span>Send Reconnect Alert</span>
                          </button>
                        )}

                        {err.status === 'OPEN' && (
                          <button
                            type="button"
                            disabled={busyId === `inv_${err.id}`}
                            onClick={() => void handleMarkInvestigating(err)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 text-[11px] font-semibold transition disabled:opacity-50"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Investigating</span>
                          </button>
                        )}

                        {!isResolved && (
                          <button
                            type="button"
                            onClick={() => {
                              setResolvingTarget(err);
                              setResolutionNote('');
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-[11px] font-semibold transition"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Mark Resolved</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Expandable Stack Trace & JSON Payload Viewer */}
                    {isExpanded && (
                      <div className="border-t border-slate-800 bg-slate-950/90 p-4 sm:p-5 space-y-4">
                        {err.resolutionNote && (
                          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs text-emerald-200">
                            <span className="font-bold">Resolved by {err.resolvedBy || 'Admin'}:</span>{' '}
                            {err.resolutionNote}
                            {err.resolvedAt && (
                              <span className="text-emerald-400/70 ml-2">
                                ({new Date(err.resolvedAt).toLocaleString()})
                              </span>
                            )}
                          </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div>
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                              <Terminal className="w-3.5 h-3.5 text-rose-400" />
                              <span>Stack Trace</span>
                            </div>
                            <pre className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 text-[11px] font-mono text-rose-200/90 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-64">
                              {err.stackTrace || 'No stack trace captured for this event.'}
                            </pre>
                          </div>

                          <div>
                            <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                              <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                              <span>JSON Context Payload</span>
                            </div>
                            <pre className="rounded-xl bg-slate-900 border border-slate-800 p-3.5 text-[11px] font-mono text-indigo-200/90 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-64">
                              {JSON.stringify(err.contextPayload || {}, null, 2)}
                            </pre>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* Automation Jobs Queue Table */
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3.5 px-4">Job ID &amp; Type</th>
                  <th className="py-3.5 px-4">Business</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Attempts</th>
                  <th className="py-3.5 px-4">Detail / Error</th>
                  <th className="py-3.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {jobs.map(job => (
                  <tr key={job.id} className="hover:bg-slate-800/35">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-100">{job.jobType}</div>
                      <div className="font-mono text-[10px] text-slate-500">{job.id}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-200 font-medium">
                      {job.businessName || job.businessId}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          job.status === 'FAILED'
                            ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                            : job.status === 'COMPLETED'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                            : 'bg-indigo-500/15 text-indigo-300 border-indigo-500/35'
                        }`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-300">{job.attempts}</td>
                    <td className="py-3.5 px-4 max-w-sm">
                      {job.errorMessage ? (
                        <span className="text-rose-300">{job.errorMessage}</span>
                      ) : (
                        <span className="text-slate-400 font-mono text-[11px]">
                          {job.result ? JSON.stringify(job.result) : 'Scheduled cleanly'}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {job.status === 'FAILED' ? (
                        <button
                          type="button"
                          disabled={busyId === `job_${job.id}`}
                          onClick={() => void handleRetryJobDirect(job)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-bold transition disabled:opacity-50"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>{busyId === `job_${job.id}` ? 'Retrying...' : '1-Click Retry Job'}</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-emerald-400 font-semibold">Done</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mark Resolved Modal */}
      {resolvingTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setResolvingTarget(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">Resolve System Error</h3>
                <p className="text-xs text-slate-400 mt-0.5 font-mono">
                  {resolvingTarget.errorCode || resolvingTarget.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setResolvingTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-950 border border-slate-800 p-3 text-xs text-slate-300">
              {resolvingTarget.message}
            </div>

            <form onSubmit={e => void handleConfirmResolve(e)} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Resolution Note (stored in audit trail)
                </label>
                <textarea
                  rows={3}
                  required
                  value={resolutionNote}
                  onChange={e => setResolutionNote(e.target.value)}
                  placeholder="e.g. Customer reconnected Instagram OAuth token and retry job published successfully."
                  className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl p-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResolvingTarget(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === `resolve_${resolvingTarget.id}`}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition disabled:opacity-50"
                >
                  {busyId === `resolve_${resolvingTarget.id}` ? 'Saving...' : 'Confirm Resolved'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
