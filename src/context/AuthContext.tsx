import React, { createContext, useContext, useEffect, useState } from 'react';
import { createClient, type User } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthContextValue {
  user: User | null;
  isDemoAdmin: boolean;
  isAdminAuthenticated: boolean;
  isLoading: boolean;
  isSupabaseConfigured: boolean;
  authError: string | null;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  provisionAuthUser: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  signInDemoAdmin: () => void;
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

  /**
   * Used by Admin inside "Kelola Data User" to register a new team member
   * in Supabase Auth without replacing the current admin's active session.
   */
  const provisionAuthUser = async (
    email: string,
    password: string
  ): Promise<{ ok: boolean; message: string }> => {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
    const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

    if (!isSupabaseConfigured || !supabaseUrl || !supabaseAnonKey) {
      return {
        ok: true,
        message: 'User ditambahkan ke daftar lokal (Mode Demo).',
      };
    }

    const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { data, error } = await tempClient.auth.signUp({ email, password });
    if (error) {
      return { ok: false, message: error.message };
    }
    if (!data.session) {
      return {
        ok: true,
        message: 'User berhasil dibuat! (Jika Confirm Email aktif, user perlu cek emailnya).',
      };
    }
    return { ok: true, message: 'User berhasil dibuat dan siap login!' };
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
        provisionAuthUser,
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
