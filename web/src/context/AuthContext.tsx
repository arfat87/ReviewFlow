import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, safeStorage, isProduction, isLocalFallbackAllowed } from '../lib/supabase';
import { initiateGoogleBusinessOAuth } from '../lib/googleBusiness';
import type { UserRole } from '../types';

export interface User {
  id: string;
  email: string;
  fullName?: string;
  role: UserRole;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isCompanyStaff: boolean;
  switchDevRole: (role: UserRole) => void;
  signIn: (email: string, password?: string) => Promise<void>;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signInWithGoogleBusiness: (redirectPath?: string) => Promise<void>;
  signUpWithGoogleBusiness: (redirectPath?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const LOCAL_AUTH_KEY = 'air_auth_user';

async function fetchUserRoleFromSupabase(userId: string): Promise<UserRole> {
  if (!isSupabaseConfigured || !supabase) return 'CUSTOMER';
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('role')
      .eq('user_id', userId)
      .maybeSingle();
    if (!error && data?.role) {
      const r = String(data.role).toUpperCase();
      if (r === 'SUPER_ADMIN' || r === 'SUPPORT_AGENT' || r === 'CUSTOMER') {
        return r as UserRole;
      }
    }
  } catch {
    // default safely to CUSTOMER
  }
  return 'CUSTOMER';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    // In production, NEVER provide a hardcoded mock user
    if (isProduction) return null;

    const saved = safeStorage.getItem(LOCAL_AUTH_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return {
          ...parsed,
          role: parsed.role || (isLocalFallbackAllowed ? 'SUPER_ADMIN' : 'CUSTOMER'),
        };
      } catch {
        // fallback
      }
    }
    // Only in local development fallback mode — default to SUPER_ADMIN so both Customer & Admin views work smoothly
    if (isLocalFallbackAllowed) {
      return {
        id: 'owner_user_001',
        email: 'owner@limrarestaurant.com',
        fullName: 'Mohammad Farhan',
        role: 'SUPER_ADMIN',
      };
    }
    return null;
  });
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(async ({ data: { session } }) => {
        if (session?.user) {
          const role = await fetchUserRoleFromSupabase(session.user.id);
          const authUser: User = {
            id: session.user.id,
            email: session.user.email || '',
            fullName: session.user.user_metadata?.full_name || session.user.email?.split('@')[0],
            role,
          };
          setUser(authUser);
          safeStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(authUser));
        } else {
          setUser(null);
          safeStorage.removeItem(LOCAL_AUTH_KEY);
        }
        setLoading(false);
      }).catch(() => {
        setLoading(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
        if (session?.user) {
          const role = await fetchUserRoleFromSupabase(session.user.id);
          const authUser: User = {
            id: session.user.id,
            email: session.user.email || '',
            fullName: session.user.user_metadata?.full_name || session.user.email?.split('@')[0],
            role,
          };
          setUser(authUser);
          safeStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(authUser));
        } else {
          setUser(null);
          safeStorage.removeItem(LOCAL_AUTH_KEY);
        }
        setLoading(false);
      });

      return () => subscription.unsubscribe();
    } else {
      setLoading(false);
    }
  }, []);

  const switchDevRole = (role: UserRole) => {
    if (isProduction) return;
    setUser(prev => {
      if (!prev) return prev;
      const updated: User = { ...prev, role };
      safeStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const signIn = async (email: string, password?: string) => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        if (password) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          if (data.user) {
            const role = await fetchUserRoleFromSupabase(data.user.id);
            const authUser: User = {
              id: data.user.id,
              email: data.user.email || '',
              fullName: data.user.user_metadata?.full_name,
              role,
            };
            setUser(authUser);
            safeStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(authUser));
          }
        } else {
          const { error } = await supabase.auth.signInWithOtp({ email });
          if (error) throw error;
        }
      } else if (isLocalFallbackAllowed) {
        // Local dev fallback authentication
        const authUser: User = {
          id: `usr_${Date.now()}`,
          email,
          fullName: email.split('@')[0],
          role: 'SUPER_ADMIN',
        };
        setUser(authUser);
        safeStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(authUser));
      } else {
        throw new Error('Supabase configuration is required in production mode. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      }
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
            },
          },
        });
        if (error) throw error;
        if (data.user) {
          const authUser: User = {
            id: data.user.id,
            email: data.user.email || '',
            fullName,
            role: 'CUSTOMER',
          };
          setUser(authUser);
          safeStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(authUser));
        }
      } else if (isLocalFallbackAllowed) {
        const authUser: User = {
          id: `usr_${Date.now()}`,
          email,
          fullName,
          role: 'SUPER_ADMIN',
        };
        setUser(authUser);
        safeStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(authUser));
      } else {
        throw new Error('Supabase configuration is required in production mode. Please configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
      }
    } finally {
      setLoading(false);
    }
  };

  const signInWithGoogleBusiness = async (redirectPath?: string) => {
    setLoading(true);
    try {
      await initiateGoogleBusinessOAuth({ redirectPath, isSignUp: false });
    } finally {
      setLoading(false);
    }
  };

  const signUpWithGoogleBusiness = async (redirectPath?: string) => {
    setLoading(true);
    try {
      await initiateGoogleBusinessOAuth({ redirectPath, isSignUp: true });
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (email: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
    }
  };

  const updatePassword = async (newPassword: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
    }
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    safeStorage.removeItem(LOCAL_AUTH_KEY);
  };

  const isCompanyStaff = user?.role === 'SUPER_ADMIN' || user?.role === 'SUPPORT_AGENT';

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isCompanyStaff,
        switchDevRole,
        signIn,
        signUp,
        signInWithGoogleBusiness,
        signUpWithGoogleBusiness,
        resetPassword,
        updatePassword,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
