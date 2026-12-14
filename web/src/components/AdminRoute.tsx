import React from 'react';
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, ShieldCheck, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { canAccessAdminPanel } from '../lib/adminStore';
import { isProduction } from '../lib/supabase';

interface AdminRouteProps {
  children?: React.ReactNode;
}

export const AdminRoute: React.FC<AdminRouteProps> = ({ children }) => {
  const { user, loading, switchDevRole } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6">
        <div className="flex flex-col items-center space-y-4">
          <div className="w-10 h-10 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin" />
          <div className="text-center">
            <p className="text-sm font-semibold text-slate-200">Verifying Company Staff Clearance</p>
            <p className="text-xs text-slate-500 mt-0.5">Checking RBAC permissions...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!canAccessAdminPanel(user.role)) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4 sm:p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center mx-auto mb-5">
            <ShieldAlert className="w-7 h-7 text-rose-400" />
          </div>

          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-[11px] font-bold text-rose-300 uppercase tracking-wider">
              <Lock className="w-3 h-3" />
              403 • Access Denied
            </span>
            <h1 className="text-xl font-bold text-white pt-1">Company Control Panel Restricted</h1>
            <p className="text-sm text-slate-400 leading-relaxed">
              This operations console is exclusively for ReviewFlow internal staff (
              <span className="text-slate-200 font-medium">SUPER_ADMIN</span> or{' '}
              <span className="text-slate-200 font-medium">SUPPORT_AGENT</span>).
            </p>
          </div>

          <div className="mt-6 rounded-xl bg-slate-950/70 border border-slate-800 p-3.5 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Signed in as</span>
              <span className="text-slate-200 font-medium truncate max-w-[200px]">{user.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Current Role</span>
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 font-mono font-semibold text-[11px]">
                {user.role}
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <Link
              to="/dashboard"
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition shadow-lg shadow-indigo-950/50"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Return to Business Portal</span>
            </Link>

            {!isProduction && (
              <button
                type="button"
                onClick={() => switchDevRole('SUPER_ADMIN')}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-indigo-300 text-xs font-semibold transition"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Dev Mode: Switch Role to SUPER_ADMIN</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return <>{children ?? <Outlet />}</>;
};
