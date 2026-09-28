import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sparkles, ArrowRight, ShieldCheck, Mail, Lock, User, AlertCircle, CheckCircle2 } from 'lucide-react';

interface AuthPageProps {
  initialMode?: 'login' | 'signup' | 'forgot' | 'reset';
}

export const AuthPage: React.FC<AuthPageProps> = ({ initialMode }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signIn, signUp, resetPassword, updatePassword } = useAuth();

  // Determine mode from route or prop
  const getModeFromPath = (): 'login' | 'signup' | 'forgot' | 'reset' => {
    if (initialMode) return initialMode;
    if (location.pathname.includes('signup')) return 'signup';
    if (location.pathname.includes('forgot')) return 'forgot';
    if (location.pathname.includes('reset')) return 'reset';
    return 'login';
  };

  const [mode, setMode] = useState<'login' | 'signup' | 'forgot' | 'reset'>(getModeFromPath());
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // If already logged in and on login/signup, navigate to dashboard
  useEffect(() => {
    if (user && mode !== 'reset') {
      navigate('/dashboard', { replace: true });
    }
  }, [user, mode, navigate]);

  useEffect(() => {
    setMode(getModeFromPath());
    setErrorMsg('');
    setSuccessMsg('');
  }, [location.pathname, initialMode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');
    setLoading(true);

    try {
      if (mode === 'login') {
        if (!email.trim() || !password.trim()) {
          throw new Error('Please enter both email and password.');
        }
        await signIn(email.trim(), password);
        navigate('/dashboard');
      } else if (mode === 'signup') {
        if (!fullName.trim() || !email.trim() || !password.trim()) {
          throw new Error('Please fill in all registration fields.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long.');
        }
        await signUp(email.trim(), password, fullName.trim());
        navigate('/dashboard');
      } else if (mode === 'forgot') {
        if (!email.trim()) {
          throw new Error('Please enter your account email.');
        }
        await resetPassword(email.trim());
        setSuccessMsg('Password reset link sent! Check your inbox.');
      } else if (mode === 'reset') {
        if (!password.trim() || password !== confirmPassword) {
          throw new Error('Passwords do not match or are empty.');
        }
        await updatePassword(password);
        setSuccessMsg('Your password has been updated. You can now log in.');
        setTimeout(() => navigate('/login'), 2000);
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Authentication error. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const [showInfoModal, setShowInfoModal] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const { signInWithGoogleBusiness, signUpWithGoogleBusiness } = useAuth();

  const handleGoogleAuth = async () => {
    setErrorMsg('');
    setGoogleLoading(true);
    try {
      if (mode === 'signup') {
        await signUpWithGoogleBusiness();
      } else {
        await signInWithGoogleBusiness();
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to connect with Google Business Profile.');
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-3.5 sm:p-4">
      <div className="max-w-md w-full bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-slate-200 shadow-xl space-y-5 sm:space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex w-12 h-12 bg-indigo-600 rounded-2xl items-center justify-center text-white mx-auto shadow-md shadow-indigo-100">
            <Sparkles className="w-6 h-6" />
          </Link>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            {mode === 'login' && 'Sign In to Your Dashboard'}
            {mode === 'signup' && 'Create Business Account'}
            {mode === 'forgot' && 'Reset Your Password'}
            {mode === 'reset' && 'Set New Password'}
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            {mode === 'login' && 'Manage your multi-location QR codes, questions, and Google review conversions.'}
            {mode === 'signup' && 'Start empowering your customers to write authentic, genuine reviews.'}
            {mode === 'forgot' && 'Enter your email and we will send you instructions to reset your password.'}
            {mode === 'reset' && 'Enter your new secure password below.'}
          </p>
        </div>

        {/* Tab switch between Login and Signup */}
        {(mode === 'login' || mode === 'signup') && (
          <div className="flex bg-slate-100 p-1 rounded-xl text-xs font-semibold text-slate-600">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`flex-1 py-2 rounded-lg transition ${
                mode === 'login' ? 'bg-white text-indigo-700 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              Log In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg('');
                setSuccessMsg('');
              }}
              className={`flex-1 py-2 rounded-lg transition ${
                mode === 'signup' ? 'bg-white text-indigo-700 shadow-sm' : 'hover:text-slate-900'
              }`}
            >
              Sign Up
            </button>
          </div>
        )}

        {/* Google Business Profile One-Click Sign In (For Login / Signup) */}
        {(mode === 'login' || mode === 'signup') && (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={googleLoading || loading}
              className="w-full py-3 px-4 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm rounded-xl border border-slate-300 shadow-sm transition flex items-center justify-center space-x-3 group relative cursor-pointer hover:border-slate-400"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
              </svg>
              <span>{googleLoading ? 'Connecting Google...' : 'Continue with Google Business Profile'}</span>
            </button>

            <div className="flex items-center justify-between px-1 text-[11px] text-slate-500">
              <span className="inline-flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Auto-syncs locations & place IDs</span>
              </span>
              <button
                type="button"
                onClick={() => setShowInfoModal(true)}
                className="text-indigo-600 hover:text-indigo-800 font-semibold underline underline-offset-2"
              >
                Why do we need this?
              </button>
            </div>

            <div className="relative my-3">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200"></div>
              </div>
              <div className="relative flex justify-center text-[10px] uppercase">
                <span className="bg-white px-3 text-slate-400 font-bold tracking-wider">or continue with email</span>
              </div>
            </div>
          </div>
        )}

        {/* Permissions & Security Modal */}
        {showInfoModal && (
          <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-base">Google Business Profile Integration</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowInfoModal(false)}
                  className="text-slate-400 hover:text-slate-600 text-lg leading-none p-1"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-600 leading-relaxed">
                <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-900 space-y-1">
                  <div className="font-bold flex items-center space-x-1.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>What ReviewFlow Accesses:</span>
                  </div>
                  <ul className="list-disc list-inside space-y-0.5 text-emerald-800 pl-1">
                    <li>List of verified Google Business locations you manage</li>
                    <li>Store names, addresses, primary categories, and Place IDs</li>
                    <li>Official direct Google Review destination links</li>
                  </ul>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
                  <div className="font-bold text-slate-800">What ReviewFlow NEVER Does:</div>
                  <ul className="list-disc list-inside space-y-0.5 text-slate-600 pl-1">
                    <li>We NEVER post fake reviews or auto-publish on your behalf</li>
                    <li>We NEVER access personal emails, documents, or photos</li>
                    <li>We NEVER sell or share your business data</li>
                  </ul>
                </div>

                <div className="p-3 bg-indigo-50/70 rounded-xl border border-indigo-100 space-y-1">
                  <div className="font-bold text-indigo-900">100% Privacy for Your Customers:</div>
                  <p className="text-indigo-800">
                    Customers who scan your QR codes <strong>never log in or share Google credentials</strong>. They answer quick prompts, copy their natural drafted text, and paste it into Google Reviews under their own standard Google accounts.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowInfoModal(false)}
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition"
                >
                  Understood & Close
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">

          {mode === 'signup' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Farhan Mohammad"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Work Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="email"
                  required
                  placeholder="owner@yourbusiness.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode !== 'forgot' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('forgot');
                      setErrorMsg('');
                    }}
                    className="text-xs text-indigo-600 hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {mode === 'reset' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Confirm New Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full text-sm border border-slate-300 rounded-xl pl-9 pr-3 py-2.5 focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="text-xs text-rose-700 bg-rose-50 p-3 rounded-xl border border-rose-200 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="text-xs text-emerald-700 bg-emerald-50 p-3 rounded-xl border border-emerald-200 flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md shadow-indigo-100 transition flex items-center justify-center space-x-2"
          >
            <span>
              {loading
                ? 'Processing...'
                : mode === 'login'
                ? 'Sign In to Dashboard'
                : mode === 'signup'
                ? 'Create SaaS Account'
                : mode === 'forgot'
                ? 'Send Reset Link'
                : 'Update Password'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {mode === 'forgot' && (
          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className="text-xs text-indigo-600 font-semibold hover:underline"
            >
              ← Back to Sign In
            </button>
          </div>
        )}

        <div className="pt-4 border-t border-slate-100 text-center text-xs text-slate-400 flex items-center justify-center space-x-1.5 leading-snug">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Protected by Supabase Auth with Row Level Security</span>
        </div>
      </div>
    </div>
  );
};
