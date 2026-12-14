import React, { useState, useEffect, useCallback } from 'react';
import {
  Sliders,
  ShieldAlert,
  Share2,
  MessageSquareText,
  Sparkles,
  Image,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Lock,
  Activity,
} from 'lucide-react';
import {
  getPlatformConfig,
  updatePlatformConfig,
  pingServiceHealth,
  canManageSystemSettings,
} from '../../lib/adminStore';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/NotificationContext';
import type { PlatformConfig } from '../../types';

type PingServiceKey = 'supabase' | 'gemini' | 'google' | 'meta' | 'stripe';

interface PingEntry {
  key: PingServiceKey;
  label: string;
  description: string;
  status: 'IDLE' | 'CHECKING' | 'HEALTHY' | 'DEGRADED' | 'DOWN';
  latencyMs?: number;
  message?: string;
}

const GEMINI_MODELS = [
  { value: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Recommended — Fast & Cost-Efficient)' },
  { value: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (High Reasoning Quality)' },
  { value: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash (Legacy Fallback)' },
  { value: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro (Extended Context)' },
];

const INITIAL_PING_LIST: PingEntry[] = [
  {
    key: 'supabase',
    label: 'Supabase PostgreSQL & RLS',
    description: 'Primary multi-tenant database & row-level security engine',
    status: 'IDLE',
  },
  {
    key: 'gemini',
    label: 'Google Gemini & Imagen AI',
    description: 'Review writer, bad-review de-escalation & social post visuals',
    status: 'IDLE',
  },
  {
    key: 'google',
    label: 'Google Business Profile API',
    description: 'Live Google Maps reviews, auto-replies & search keyword insights',
    status: 'IDLE',
  },
  {
    key: 'meta',
    label: 'Meta Graph API (Instagram & Facebook)',
    description: 'Daily social media container publishing & 60-day OAuth tokens',
    status: 'IDLE',
  },
  {
    key: 'stripe',
    label: 'Stripe Billing & Webhooks',
    description: 'Checkout sessions, subscription upgrades & usage tiers',
    status: 'IDLE',
  },
];

export const AdminSystemSettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canEdit = canManageSystemSettings(user?.role);

  const [config, setConfig] = useState<PlatformConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [pings, setPings] = useState<PingEntry[]>(INITIAL_PING_LIST);
  const [pingingAll, setPingingAll] = useState(false);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getPlatformConfig();
      setConfig(data);
    } catch (err: any) {
      showToast(err?.message || 'Failed to load platform configuration', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const handleSave = async (overrides?: Partial<PlatformConfig>) => {
    if (!config || !canEdit) return;
    setSaving(true);
    try {
      const payload = overrides ? { ...config, ...overrides } : config;
      const saved = await updatePlatformConfig(payload);
      setConfig(saved);
      showToast('Global platform settings saved and applied.', 'success');
    } catch (err: any) {
      showToast(err?.message || 'Failed to save platform settings', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSwitch = async (
    field: 'maintenanceMode' | 'globalAutopostEnabled' | 'globalAutoreplyEnabled'
  ) => {
    if (!config || !canEdit) return;
    const nextVal = !config[field];
    const updatedLocal = { ...config, [field]: nextVal };
    setConfig(updatedLocal);
    await handleSave({ [field]: nextVal });
  };

  const handlePingSingle = async (key: PingServiceKey) => {
    setPings(prev =>
      prev.map(p => (p.key === key ? { ...p, status: 'CHECKING', message: 'Pinging...' } : p))
    );
    try {
      const result = await pingServiceHealth(key);
      setPings(prev =>
        prev.map(p =>
          p.key === key
            ? {
                ...p,
                status: result.status,
                latencyMs: result.latencyMs,
                message: result.message,
              }
            : p
        )
      );
      showToast(`${result.service}: ${result.status} (${result.latencyMs}ms)`, result.status === 'HEALTHY' ? 'success' : 'warning');
    } catch (err: any) {
      setPings(prev =>
        prev.map(p =>
          p.key === key
            ? { ...p, status: 'DOWN', message: err?.message || 'Ping failed' }
            : p
        )
      );
    }
  };

  const handlePingAll = async () => {
    setPingingAll(true);
    setPings(prev => prev.map(p => ({ ...p, status: 'CHECKING', message: 'Pinging...' })));
    try {
      const results = await Promise.all(
        INITIAL_PING_LIST.map(async entry => {
          const res = await pingServiceHealth(entry.key);
          return {
            ...entry,
            status: res.status,
            latencyMs: res.latencyMs,
            message: res.message,
          } as PingEntry;
        })
      );
      setPings(results);
      const healthyCount = results.filter(r => r.status === 'HEALTHY').length;
      showToast(
        `API Health Check complete: ${healthyCount}/${results.length} services healthy.`,
        healthyCount === results.length ? 'success' : 'warning'
      );
    } finally {
      setPingingAll(false);
    }
  };

  if (loading || !config) {
    return (
      <div className="min-h-[45vh] flex flex-col items-center justify-center gap-3">
        <div className="w-9 h-9 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
        <p className="text-xs font-semibold text-slate-400">Loading Global System Controls...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            Global System Controls &amp; Kill-Switches
          </h2>
          <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
            Master company switches for maintenance mode, scheduled automation, AI model routing &amp; live API health pings.
          </p>
        </div>
        <div className="text-[11px] font-mono text-slate-500">
          Last updated: {new Date(config.updatedAt).toLocaleString()}
        </div>
      </div>

      {/* Read-only notice for SUPPORT_AGENT */}
      {!canEdit && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-500/30 p-4 flex items-center gap-3 text-xs text-amber-200">
          <Lock className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            You are signed in as <strong>{user?.role}</strong>. Viewing configuration and running API Health Pings are enabled, while mutating global kill-switches requires <strong>SUPER_ADMIN</strong>.
          </span>
        </div>
      )}

      {/* Global Kill-Switches */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Maintenance Mode */}
        <div
          className={`rounded-2xl p-5 border transition flex flex-col justify-between gap-4 ${
            config.maintenanceMode
              ? 'bg-rose-500/10 border-rose-500/50'
              : 'bg-slate-900/90 border-slate-800'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5 text-rose-400" />
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.maintenanceMode}
              disabled={!canEdit || saving}
              onClick={() => void handleToggleSwitch('maintenanceMode')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-40 ${
                config.maintenanceMode ? 'bg-rose-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                  config.maintenanceMode ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Maintenance Mode</h3>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  config.maintenanceMode
                    ? 'bg-rose-500/25 text-rose-200'
                    : 'bg-slate-800 text-slate-400'
                }`}
              >
                {config.maintenanceMode ? 'ACTIVE' : 'OFF'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Emergency global brake. Halts non-essential background writes and displays maintenance status during platform upgrades.
            </p>
          </div>
        </div>

        {/* Global Daily IG/FB Auto-Post */}
        <div
          className={`rounded-2xl p-5 border transition flex flex-col justify-between gap-4 ${
            config.globalAutopostEnabled
              ? 'bg-slate-900/90 border-indigo-500/30'
              : 'bg-amber-500/10 border-amber-500/40'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center shrink-0">
              <Share2 className="w-5 h-5 text-indigo-400" />
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.globalAutopostEnabled}
              disabled={!canEdit || saving}
              onClick={() => void handleToggleSwitch('globalAutopostEnabled')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-40 ${
                config.globalAutopostEnabled ? 'bg-indigo-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                  config.globalAutopostEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Global Daily IG/FB Auto-Post</h3>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  config.globalAutopostEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/25 text-amber-200'
                }`}
              >
                {config.globalAutopostEnabled ? 'ENABLED' : 'PAUSED'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Master switch for the daily Meta Graph API publishing cron across all customer businesses. Pause if Meta has an outage.
            </p>
          </div>
        </div>

        {/* Global AI Auto-Reply */}
        <div
          className={`rounded-2xl p-5 border transition flex flex-col justify-between gap-4 ${
            config.globalAutoreplyEnabled
              ? 'bg-slate-900/90 border-emerald-500/30'
              : 'bg-amber-500/10 border-amber-500/40'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <MessageSquareText className="w-5 h-5 text-emerald-400" />
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={config.globalAutoreplyEnabled}
              disabled={!canEdit || saving}
              onClick={() => void handleToggleSwitch('globalAutoreplyEnabled')}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition disabled:opacity-40 ${
                config.globalAutoreplyEnabled ? 'bg-emerald-600' : 'bg-slate-700'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                  config.globalAutoreplyEnabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Global AI Auto-Reply</h3>
              <span
                className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  config.globalAutoreplyEnabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-amber-500/25 text-amber-200'
                }`}
              >
                {config.globalAutoreplyEnabled ? 'ENABLED' : 'PAUSED'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-1 leading-relaxed">
              Controls automated Google Business Profile replies &amp; diplomatic bad-review drafting across all tenants.
            </p>
          </div>
        </div>
      </div>

      {/* AI Engine & Daily Image Quota Configuration */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center">
            <Sliders className="w-4 h-4 text-violet-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">AI Model Routing &amp; Daily Cost Guardrails</h3>
            <p className="text-xs text-slate-400">
              Configure default Gemini model and daily AI image generation cap per customer business.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Default Gemini Model</span>
            </label>
            <select
              value={config.defaultGeminiModel}
              disabled={!canEdit}
              onChange={e => setConfig({ ...config, defaultGeminiModel: e.target.value })}
              className="w-full bg-slate-950 border border-slate-700 focus:border-indigo-500 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-100 focus:outline-none disabled:opacity-50"
            >
              {GEMINI_MODELS.map(m => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500">
              Used by Edge Functions `generate-review` and `social-autopost` server-side.
            </p>
          </div>

          <div className="space-y-2">
            <label className="flex items-center justify-between text-xs font-bold text-slate-200">
              <span className="flex items-center gap-1.5">
                <Image className="w-3.5 h-3.5 text-violet-400" />
                <span>Max Daily AI Images per Business</span>
              </span>
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 border border-indigo-500/40 text-indigo-300 font-mono text-xs">
                {config.maxDailyAiImagesPerBiz} / day
              </span>
            </label>
            <div className="flex items-center gap-3 pt-1">
              <input
                type="range"
                min={1}
                max={20}
                disabled={!canEdit}
                value={config.maxDailyAiImagesPerBiz}
                onChange={e =>
                  setConfig({ ...config, maxDailyAiImagesPerBiz: Number(e.target.value) })
                }
                className="flex-1 accent-indigo-500 disabled:opacity-50"
              />
              <input
                type="number"
                min={1}
                max={50}
                disabled={!canEdit}
                value={config.maxDailyAiImagesPerBiz}
                onChange={e =>
                  setConfig({
                    ...config,
                    maxDailyAiImagesPerBiz: Math.max(1, Math.min(50, Number(e.target.value) || 1)),
                  })
                }
                className="w-20 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-100 text-center focus:outline-none focus:border-indigo-500 disabled:opacity-50"
              />
            </div>
            <p className="text-[11px] text-slate-500">
              Prevents runaway Imagen API spend if a customer repeatedly clicks Regenerate.
            </p>
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-slate-800">
          <button
            type="button"
            disabled={!canEdit || saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold shadow-lg shadow-indigo-950/50 transition disabled:opacity-40"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving Configuration...' : 'Save Platform Configuration'}</span>
          </button>
        </div>
      </div>

      {/* API Health Ping Diagnostics */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center">
              <Activity className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">API Health Ping Diagnostics</h3>
              <p className="text-xs text-slate-400">
                Verify live reachability &amp; round-trip latency for each downstream integration.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={pingingAll}
            onClick={() => void handlePingAll()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/40 text-indigo-300 text-xs font-bold transition self-start sm:self-auto disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${pingingAll ? 'animate-spin' : ''}`} />
            <span>{pingingAll ? 'Pinging All...' : 'Ping All APIs'}</span>
          </button>
        </div>

        <div className="divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-slate-950/60 overflow-hidden">
          {pings.map(entry => (
            <div
              key={entry.key}
              className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-xs sm:text-sm font-bold text-slate-100">
                    {entry.label}
                  </span>
                  {entry.status === 'HEALTHY' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[10px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      HEALTHY
                    </span>
                  )}
                  {entry.status === 'DEGRADED' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[10px] font-bold">
                      <AlertTriangle className="w-3 h-3" />
                      DEGRADED
                    </span>
                  )}
                  {entry.status === 'DOWN' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-300 text-[10px] font-bold">
                      <XCircle className="w-3 h-3" />
                      DOWN
                    </span>
                  )}
                  {entry.latencyMs !== undefined && (
                    <span className="font-mono text-[11px] text-slate-400">
                      {entry.latencyMs}ms
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {entry.message || entry.description}
                </p>
              </div>

              <button
                type="button"
                disabled={entry.status === 'CHECKING'}
                onClick={() => void handlePingSingle(entry.key)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition shrink-0 disabled:opacity-50"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 text-indigo-400 ${
                    entry.status === 'CHECKING' ? 'animate-spin' : ''
                  }`}
                />
                <span>{entry.status === 'CHECKING' ? 'Pinging...' : 'Ping API'}</span>
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
