import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase, isSupabaseConfigured, safeStorage, isProduction, isLocalFallbackAllowed } from '../lib/supabase';
import { initiateGoogleBusinessOAuth } from '../lib/googleBusiness';

export interface User {
  id: string;
  email: string;
  fullName?: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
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

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(() => {
    // In production, NEVER provide a hardcoded mock user
    if (isProduction) return null;

    const saved = safeStorage.getItem(LOCAL_AUTH_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        // fallback
      }
    }
    // Only in local development fallback mode
    if (isLocalFallbackAllowed) {
      return {
        id: 'owner_user_001',
        email: 'owner@limrarestaurant.com',
        fullName: 'Mohammad Farhan',
      };
    }
    return null;
  });
  const [loading, setLoading] = useState(isSupabaseConfigured);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          const authUser: User = {
            id: session.user.id,
            email: session.user.email || '',
            fullName: session.user.user_metadata?.full_name || session.user.email?.split('@')[0],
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

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        if (session?.user) {
          const authUser: User = {
            id: session.user.id,
            email: session.user.email || '',
            fullName: session.user.user_metadata?.full_name || session.user.email?.split('@')[0],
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

  const signIn = async (email: string, password?: string) => {
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        if (password) {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          if (data.user) {
            const authUser: User = {
              id: data.user.id,
              email: data.user.email || '',
              fullName: data.user.user_metadata?.full_name,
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
          };
          setUser(authUser);
          safeStorage.setItem(LOCAL_AUTH_KEY, JSON.stringify(authUser));
        }
      } else if (isLocalFallbackAllowed) {
        const authUser: User = {
          id: `usr_${Date.now()}`,
          email,
          fullName,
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

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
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
