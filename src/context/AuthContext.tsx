import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthContextValue {
  user: User | null;
  isDemoAdmin: boolean;
  isAdminAuthenticated: boolean;
  isLoading: boolean;
  isSupabaseConfigured: boolean;
  authError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string) => Promise<string>;
  signInWithGoogle: () => Promise<void>;
  signInDemoAdmin: (email?: string) => void;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
}

const DEMO_ADMIN_KEY = 'teknotemu_demo_admin_v1';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isDemoAdmin, setIsDemoAdmin] = useState<boolean>(() => {
    return sessionStorage.getItem(DEMO_ADMIN_KEY) === 'true';
  });
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) {
          setAuthError(error.message);
        } else {
          setUser(data.session?.user ?? null);
          if (data.session?.user) {
            setIsDemoAdmin(false);
            sessionStorage.removeItem(DEMO_ADMIN_KEY);
          }
        }
        setIsLoading(false);
      })
      .catch((err) => {
        if (!mounted) return;
        setAuthError(err instanceof Error ? err.message : 'Gagal memuat sesi.');
        setIsLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      if (session?.user) {
        setIsDemoAdmin(false);
        sessionStorage.removeItem(DEMO_ADMIN_KEY);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    setAuthError(null);
    if (!supabase) {
      setAuthError('Supabase belum dikonfigurasi (.env.local). Gunakan tombol Masuk Mode Demo Lokal.');
      throw new Error('Supabase belum dikonfigurasi.');
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
  };

  const signUpWithEmail = async (email: string, password: string): Promise<string> => {
    setAuthError(null);
    if (!supabase) {
      const msg = 'Supabase belum dikonfigurasi (.env.local). Gunakan tombol Masuk Mode Demo Lokal.';
      setAuthError(msg);
      throw new Error(msg);
    }
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
    if (!data.session) {
      return 'Akun dibuat! Cek email untuk konfirmasi (atau matikan Confirm Email di Supabase Auth untuk testing cepat).';
    }
    return 'Akun berhasil dibuat dan langsung masuk!';
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    if (!supabase) {
      setAuthError('Supabase belum dikonfigurasi (.env.local).');
      return;
    }
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) {
      setAuthError(error.message);
      throw error;
    }
  };

  const signInDemoAdmin = () => {
    setAuthError(null);
    setIsDemoAdmin(true);
    sessionStorage.setItem(DEMO_ADMIN_KEY, 'true');
  };

  const signOut = async () => {
    setAuthError(null);
    if (supabase && user) {
      const { error } = await supabase.auth.signOut();
      if (error) setAuthError(error.message);
    }
    setUser(null);
    setIsDemoAdmin(false);
    sessionStorage.removeItem(DEMO_ADMIN_KEY);
  };

  const isAdminAuthenticated = Boolean(user) || isDemoAdmin;

  return (
    <AuthContext.Provider
      value={{
        user,
        isDemoAdmin,
        isAdminAuthenticated,
        isLoading,
        isSupabaseConfigured,
        authError,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        signInDemoAdmin,
        signOut,
        clearAuthError: () => setAuthError(null),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
