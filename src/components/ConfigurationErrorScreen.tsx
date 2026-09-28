import React from 'react';
import { AlertTriangle, Server, Key, ExternalLink } from 'lucide-react';

export const ConfigurationErrorScreen: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 antialiased text-white">
      <div className="max-w-md w-full bg-slate-800 border border-slate-700 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="w-14 h-14 bg-amber-500/20 border border-amber-500/30 text-amber-400 rounded-2xl flex items-center justify-center mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>

        <div className="text-center space-y-2">
          <h1 className="text-xl font-bold tracking-tight text-white">Supabase Configuration Required</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            This production build is running in strict SaaS mode and requires valid Supabase credentials. Silent local demo fallbacks are disabled in production for security.
          </p>
        </div>

        <div className="bg-slate-900/80 rounded-2xl p-4 border border-slate-700/80 space-y-3 text-xs">
          <div className="flex items-center space-x-2 text-indigo-400 font-semibold">
            <Server className="w-4 h-4 shrink-0" />
            <span>Required Environment Variables:</span>
          </div>
          <div className="font-mono text-[11px] text-slate-300 space-y-1.5 pl-6">
            <div className="bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              VITE_SUPABASE_URL
            </div>
            <div className="bg-slate-800 px-2.5 py-1.5 rounded-lg border border-slate-700/60">
              VITE_SUPABASE_ANON_KEY
            </div>
          </div>
        </div>

        <div className="space-y-2.5 text-xs text-slate-400 leading-relaxed">
          <div className="flex items-start space-x-2">
            <Key className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
            <span>
              Configure these in your hosting platform (Vercel, Netlify, Cloudflare Pages, Docker, etc.) or your production <code className="text-slate-300 bg-slate-800 px-1 py-0.5 rounded">.env</code>.
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-slate-700/80 flex items-center justify-between text-xs">
          <a
            href="https://supabase.com/docs"
            target="_blank"
            rel="noreferrer"
            className="text-indigo-400 hover:text-indigo-300 font-semibold inline-flex items-center space-x-1"
          >
            <span>Supabase Docs</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            onClick={() => window.location.reload()}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition text-xs"
          >
            Retry Connection
          </button>
        </div>
      </div>
    </div>
  );
};
