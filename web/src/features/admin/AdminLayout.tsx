import React, { useState, useEffect, useCallback } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  AlertOctagon,
  Headphones,
  Sliders,
  ArrowLeftRight,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  RefreshCw,
  Radio,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getAdminOverviewStats } from '../../lib/adminStore';
import { isProduction } from '../../lib/supabase';
import type { UserRole } from '../../types';

interface AdminLayoutProps {
  children?: React.ReactNode;
}

export const ADMIN_STATS_REFRESH_EVENT = 'reviewflow:admin-stats-refresh';

export function emitAdminStatsRefresh() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ADMIN_STATS_REFRESH_EVENT));
  }
}

export const AdminLayout: React.FC<AdminLayoutProps> = ({ children }) => {
  const { user, signOut, switchDevRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [unresolvedErrors, setUnresolvedErrors] = useState(0);
  const [criticalErrors, setCriticalErrors] = useState(0);
  const [openTickets, setOpenTickets] = useState(0);
  const [refreshingBadges, setRefreshingBadges] = useState(false);

  const loadBadges = useCallback(async () => {
    setRefreshingBadges(true);
    try {
      const stats = await getAdminOverviewStats();
      setUnresolvedErrors(stats.unresolvedErrors);
      setCriticalErrors(stats.criticalErrors);
      setOpenTickets(stats.openSupportTickets);
    } catch {
      // ignore transient badge fetch error
    } finally {
      setRefreshingBadges(false);
    }
  }, []);

  useEffect(() => {
    void loadBadges();
  }, [loadBadges, location.pathname]);

  useEffect(() => {
    const handler = () => {
      void loadBadges();
    };
    window.addEventListener(ADMIN_STATS_REFRESH_EVENT, handler);
    return () => window.removeEventListener(ADMIN_STATS_REFRESH_EVENT, handler);
  }, [loadBadges]);

  useEffect(() => {
    setMobileDrawerOpen(false);
  }, [location.pathname]);

  const navItems = [
    {
      label: 'Overview',
      path: '/admin',
      icon: Activity,
      exact: true,
      badge: null as number | null,
      badgeTone: 'indigo' as const,
    },
    {
      label: 'Customers',
      path: '/admin/customers',
      icon: Building2,
      exact: false,
      badge: null as number | null,
      badgeTone: 'indigo' as const,
    },
    {
      label: 'Error Monitor',
      path: '/admin/errors',
      icon: AlertOctagon,
      exact: false,
      badge: unresolvedErrors > 0 ? unresolvedErrors : null,
      badgeTone: criticalErrors > 0 ? ('rose' as const) : ('amber' as const),
    },
    {
      label: 'Support Desk',
      path: '/admin/support',
      icon: Headphones,
      exact: false,
      badge: openTickets > 0 ? openTickets : null,
      badgeTone: 'indigo' as const,
    },
    {
      label: 'System Controls',
      path: '/admin/settings',
      icon: Sliders,
      exact: false,
      badge: null as number | null,
      badgeTone: 'indigo' as const,
    },
  ];

  const isNavActive = (path: string, exact: boolean) => {
    if (exact) return location.pathname === path || location.pathname === `${path}/`;
    return location.pathname.startsWith(path);
  };

  const activeNav = navItems.find(item => isNavActive(item.path, item.exact)) || navItems[0];

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-950 text-slate-200 border-r border-slate-800/80">
      {/* Brand Header */}
      <div className="px-5 py-5 border-b border-slate-800/80 flex items-center justify-between">
        <Link to="/admin" className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-950/60 shrink-0">
            <ShieldCheck className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-white tracking-tight truncate">
              ReviewFlow <span className="text-indigo-400">Ops</span>
            </div>
            <div className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
              Company Super-Admin
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Live Telemetry Pill */}
      <div className="px-4 pt-4">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-900/90 border border-slate-800 text-[11px]">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            <span>Control Plane Live</span>
          </div>
          <button
            type="button"
            onClick={() => void loadBadges()}
            className="text-slate-400 hover:text-indigo-400 transition p-0.5"
            title="Refresh live counters"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshingBadges ? 'animate-spin text-indigo-400' : ''}`} />
          </button>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin Navigation">
        <div className="px-3 pb-1.5 text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Operations Console
        </div>
        {navItems.map(item => {
          const Icon = item.icon;
          const active = isNavActive(item.path, item.exact);
          const badgeClass =
            item.badgeTone === 'rose'
              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              : item.badgeTone === 'amber'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40';

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                active
                  ? 'bg-indigo-600/15 text-white border border-indigo-500/40 shadow-xs'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 border border-transparent'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 transition ${
                    active ? 'text-indigo-400' : 'text-slate-500 group-hover:text-slate-300'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.badge !== null && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold leading-none ${badgeClass}`}
                >
                  {item.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Switch to Business Portal & Staff Profile */}
      <div className="p-3.5 border-t border-slate-800/80 space-y-3 bg-slate-950/90">
        <Link
          to="/dashboard"
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-200 hover:text-white text-xs font-semibold transition"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-400" />
          <span>Switch to Business Portal</span>
        </Link>

        {!isProduction && user && (
          <div className="px-2.5 py-2 rounded-xl bg-slate-900/70 border border-slate-800">
            <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
              Dev Role Preview
            </label>
            <select
              value={user.role}
              onChange={e => switchDevRole(e.target.value as UserRole)}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-xs font-semibold text-indigo-300 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            >
              <option value="SUPER_ADMIN">SUPER_ADMIN (Full Access)</option>
              <option value="SUPPORT_AGENT">SUPPORT_AGENT (Helpdesk)</option>
              <option value="CUSTOMER">CUSTOMER (Test Access Denied)</option>
            </select>
          </div>
        )}

        {user && (
          <div className="flex items-center justify-between gap-2 px-2 pt-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-indigo-600/20 border border-indigo-500/40 text-indigo-300 flex items-center justify-center font-bold text-xs shrink-0">
                {(user.fullName || user.email || 'A').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-slate-200 truncate">
                  {user.fullName || 'Company Staff'}
                </div>
                <div className="text-[10px] font-mono text-indigo-400 truncate">{user.role}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition shrink-0"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileDrawerOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {renderSidebarContent()}
          </div>
        </div>
      )}

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* Top Console Header */}
        <header className="sticky top-0 z-20 h-16 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white transition"
              aria-label="Open navigation drawer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-sm sm:text-base font-bold text-white truncate">
                  {activeNav.label}
                </h1>
                <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-[10px] font-bold text-indigo-300 uppercase tracking-wider">
                  Internal Ops
                </span>
              </div>
              <p className="text-[11px] text-slate-400 hidden sm:block truncate">
                Multi-tenant SaaS monitoring, customer overrides &amp; support command center
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {unresolvedErrors > 0 && (
              <Link
                to="/admin/errors"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-xs font-semibold text-rose-300 transition"
              >
                <AlertOctagon className="w-3.5 h-3.5" />
                <span>{unresolvedErrors} Errors</span>
              </Link>
            )}
            {openTickets > 0 && (
              <Link
                to="/admin/support"
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-xs font-semibold text-indigo-300 transition"
              >
                <Headphones className="w-3.5 h-3.5" />
                <span>{openTickets} Tickets</span>
              </Link>
            )}
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-400" />
              <span className="hidden xs:inline">Business Portal</span>
            </Link>
          </div>
        </header>

        {/* Active Page Body */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {children ?? <Outlet />}
        </main>
      </div>
    </div>
  );
};
