import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBusiness } from '../context/BusinessContext';
import { verifyOAuthState } from '../lib/googleBusiness';
import { isSupabaseConfigured, supabase, isLocalFallbackAllowed } from '../lib/supabase';
import { CheckCircle2, AlertCircle, RefreshCw, ArrowRight } from 'lucide-react';

export const GoogleOAuthCallbackPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { businesses, reloadBusinessData } = useBusiness();

  const [status, setStatus] = useState<'verifying' | 'success' | 'error'>('verifying');
  const [message, setMessage] = useState('Verifying secure Google authorization...');

  useEffect(() => {
    let isMounted = true;

    async function handleCallback() {
      const errorParam = searchParams.get('error') || searchParams.get('error_description');
      const stateParam = searchParams.get('state');
      const isSimulated = searchParams.get('simulated') === 'true';

      // 1. Handle user cancellation or OAuth error
      if (errorParam) {
        if (!isMounted) return;
        setStatus('error');
        if (errorParam.includes('access_denied') || errorParam.includes('denied')) {
          setMessage('Google authorization was cancelled. No changes were made to your account.');
        } else {
          setMessage(`Google authorization error: ${errorParam}`);
        }
        return;
      }

      // 2. CSRF State Verification
      // If state is passed, verify against sessionStorage
      if (stateParam) {
        const isValidState = verifyOAuthState(stateParam);
        if (!isValidState && !isSimulated && !isLocalFallbackAllowed) {
          if (!isMounted) return;
          setStatus('error');
          setMessage('Invalid or expired security state token. Please initiate login again.');
          return;
        }
      }

      // 3. Simulated Dev Mode
      if (isSimulated && isLocalFallbackAllowed) {
        if (!isMounted) return;
        setStatus('success');
        setMessage('Simulated Google authorization verified! Loading business locations...');
        setTimeout(() => {
          if (isMounted) {
            navigate('/onboarding', { replace: true });
          }
        }, 800);
        return;
      }

      // 4. Supabase Session Check
      if (isSupabaseConfigured && supabase) {
        try {
          const { data: { session }, error: sessionError } = await supabase.auth.getSession();
          if (sessionError) {
            throw sessionError;
          }

          if (session?.user) {
            if (!isMounted) return;
            setStatus('success');
            setMessage('Google authorization successful! Checking business profiles...');
            
            // Reload businesses to see if this user is existing or new
            reloadBusinessData();

            setTimeout(() => {
              if (!isMounted) return;
              // If owner already has businesses configured, route to dashboard
              if (businesses && businesses.length > 0) {
                navigate('/dashboard', { replace: true });
              } else {
                navigate('/onboarding', { replace: true });
              }
            }, 1000);
            return;
          }

          // If session is still propagating, listen to onAuthStateChange with 6s timeout
          const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
            if (session?.user && isMounted) {
              setStatus('success');
              setMessage('Google authorization successful! Checking business profiles...');
              reloadBusinessData();
              setTimeout(() => {
                if (!isMounted) return;
                navigate(businesses && businesses.length > 0 ? '/dashboard' : '/onboarding', { replace: true });
              }, 1000);
            }
          });

          // Fallback timeout after 6s
          setTimeout(() => {
            if (isMounted && status === 'verifying') {
              authListener.subscription.unsubscribe();
              if (user) {
                navigate('/onboarding', { replace: true });
              } else {
                setStatus('error');
                setMessage('Google authentication session timed out. Please try logging in again.');
              }
            }
          }, 6000);

        } catch (err: any) {
          if (!isMounted) return;
          setStatus('error');
          setMessage(err.message || 'Failed to exchange Google OAuth session token.');
        }
        return;
      }

      // 5. Fallback for offline dev
      if (isLocalFallbackAllowed) {
        if (!isMounted) return;
        setStatus('success');
        setMessage('Connected! Navigating to onboarding...');
        setTimeout(() => {
          if (isMounted) navigate('/onboarding', { replace: true });
        }, 800);
        return;
      }

      if (!isMounted) return;
      setStatus('error');
      setMessage('OAuth configuration missing. Please ensure Supabase credentials are configured.');
    }

    handleCallback();

    return () => {
      isMounted = false;
    };
  }, [searchParams, navigate, businesses, reloadBusinessData, user]);

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-xl text-center space-y-6">
        {status === 'verifying' && (
          <>
            <div className="w-16 h-16 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <RefreshCw className="w-8 h-8 animate-spin" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900">Connecting Google Business Profile</h2>
              <p className="text-sm text-slate-500 leading-relaxed">{message}</p>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div className="bg-indigo-600 h-1.5 rounded-full animate-pulse w-3/4"></div>
            </div>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900">Google Account Connected</h2>
              <p className="text-sm text-slate-500 leading-relaxed">{message}</p>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900">Authentication Incomplete</h2>
              <p className="text-sm text-rose-600 leading-relaxed bg-rose-50 p-3 rounded-xl border border-rose-200 text-left">
                {message}
              </p>
            </div>
            <div className="pt-2 space-y-2">
              <Link
                to="/login"
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm rounded-xl shadow-md transition flex items-center justify-center space-x-2"
              >
                <span>Return to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
