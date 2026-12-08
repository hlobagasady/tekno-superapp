import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Mail,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AdminLoginGateProps {
  onBackToSite: () => void;
}

export function AdminLoginGate({ onBackToSite }: AdminLoginGateProps) {
  const {
    isSupabaseConfigured,
    authError,
    signInWithEmail,
    signUpWithEmail,
    signInWithGoogle,
    signInDemoAdmin,
    clearAuthError,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setInfoMsg(null);
    clearAuthError();
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        const msg = await signUpWithEmail(email, password);
        setInfoMsg(msg);
      }
    } catch {
      // handled in context
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB] p-6 dark:bg-slate-950">
      <div className="w-full max-w-md overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {/* Bright TeknoTemu Blue Banner */}
        <div className="bg-gradient-to-br from-[#2B9CF0] via-[#1C8BE3] to-[#0E74D1] px-6 py-7 text-center text-white">
          <img
            src="/icons/mascot.png"
            alt="TeknoTemu"
            className="mx-auto h-16 w-16 rounded-full bg-white object-cover shadow-md ring-4 ring-white/40"
          />
          <h1 className="mt-3 text-xl font-extrabold text-white">TeknoTemu Admin</h1>
          <p className="mt-1 text-xs text-sky-100">
            Panel desktop khusus admin untuk mengelola produk affiliate, tools AI, website, master
            data, dan halaman Tentang & Kontak.
          </p>
        </div>

        <div className="space-y-4 p-6">
          {!isSupabaseConfigured && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs leading-relaxed text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
              <strong>Supabase belum terhubung:</strong> Isi <code>.env.local</code> untuk login
              akun cloud asli, atau gunakan <strong>Masuk Mode Demo Lokal</strong> untuk testing.
            </div>
          )}

          {authError && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{authError}</span>
            </div>
          )}

          {infoMsg && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{infoMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`rounded-lg py-1.5 text-xs font-bold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Masuk Admin
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`rounded-lg py-1.5 text-xs font-bold transition ${
                mode === 'register'
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-700 dark:text-white'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              Daftar Admin
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Email Admin
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@teknotemu.id"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1C8BE3] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#1C8BE3] focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting || !isSupabaseConfigured}
              className="w-full rounded-xl bg-[#1C8BE3] py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#0E74D1] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? 'Memproses...'
                : mode === 'login'
                  ? 'Masuk ke Dashboard Admin'
                  : 'Daftar Akun Admin'}
            </button>
          </form>

          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="w-full rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Masuk dengan Google OAuth
            </button>
          )}

          {!isSupabaseConfigured && (
            <button
              type="button"
              onClick={() => signInDemoAdmin()}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2.5 text-xs font-extrabold text-white transition hover:bg-slate-800 dark:bg-[#1C8BE3]"
            >
              <Sparkles className="h-4 w-4" />
              Masuk Mode Demo Lokal (Testing)
            </button>
          )}

          <button
            type="button"
            onClick={onBackToSite}
            className="flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-semibold text-slate-500 hover:text-[#1C8BE3] dark:text-slate-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Kembali ke Website Publik
          </button>
        </div>
      </div>
    </div>
  );
}
