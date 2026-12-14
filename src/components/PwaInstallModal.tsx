import { useEffect, useRef, useState } from 'react';
import { Download, Maximize2, Sparkles, X, Zap } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface PwaInstallModalProps {
  onToast: (msg: string) => void;
}

const DISMISS_KEY = 'teknotemu_pwa_dismissed_at';
const DISMISS_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000; // 3 hari

function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    nav.standalone === true
  );
}

function isIosDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /iPhone|iPad|iPod/i.test(window.navigator.userAgent);
}

export function PwaInstallModal({ onToast }: PwaInstallModalProps) {
  const [open, setOpen] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);
  const [installing, setInstalling] = useState(false);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    if (isStandaloneMode()) return;

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
    };

    const onAppInstalled = () => {
      deferredPromptRef.current = null;
      setOpen(false);
      onToast('Aplikasi TeknoTemu berhasil dipasang!');
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);

    const dismissedAt = Number(localStorage.getItem(DISMISS_KEY) || '0');
    const isInCooldown = dismissedAt > 0 && Date.now() - dismissedAt < DISMISS_COOLDOWN_MS;

    let timer: number | undefined;
    if (!isInCooldown) {
      timer = window.setTimeout(() => {
        if (!isStandaloneMode()) {
          setOpen(true);
        }
      }, 700);
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      if (timer) window.clearTimeout(timer);
    };
  }, [onToast]);

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, String(Date.now()));
    setOpen(false);
    setShowManualGuide(false);
  };

  const handleInstall = async () => {
    const promptEvent = deferredPromptRef.current;
    if (promptEvent) {
      setInstalling(true);
      try {
        await promptEvent.prompt();
        const choice = await promptEvent.userChoice;
        deferredPromptRef.current = null;
        if (choice.outcome === 'accepted') {
          setOpen(false);
          onToast('Memasang aplikasi TeknoTemu...');
        } else {
          dismiss();
        }
      } catch {
        setShowManualGuide(true);
      } finally {
        setInstalling(false);
      }
      return;
    }

    // Fallback untuk iOS Safari atau browser yang tidak memicu beforeinstallprompt
    setShowManualGuide(true);
  };

  if (!open) return null;

  const ios = isIosDevice();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-sm overflow-y-auto rounded-3xl bg-white p-6 text-center shadow-2xl dark:bg-slate-900">
        {/* Tombol Tutup */}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Tutup"
          className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Ikon Aplikasi */}
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl bg-[#1C8BE3]/10 shadow-md ring-1 ring-slate-200/80 dark:ring-slate-700">
          <img
            src="/icons/icon-192.png"
            alt="TeknoTemu"
            className="h-full w-full object-cover"
          />
        </div>

        {/* Badge Pill */}
        <div
          id="pwa-install-title"
          className="mx-auto inline-block rounded-full bg-[#F4C542] px-4 py-1 text-[11px] font-extrabold uppercase tracking-wider text-slate-900 shadow-xs"
        >
          Aplikasi Web TeknoTemu
        </div>

        {/* Subjudul */}
        <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Simpan TeknoTemu di layar utama biar lebih praktis cek rekomendasi gadget &amp; tools!
        </p>

        {/* 3 Keunggulan */}
        <div className="mt-4 space-y-2.5 text-left">
          <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1C8BE3] text-white shadow-xs">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                Akses Instan Sekali Tap
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                Langsung buka katalog dari homescreen tanpa perlu cari ulang link di bio.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1C8BE3] text-white shadow-xs">
              <Maximize2 className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                Tampilan Lega &amp; Nyaman
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                Cek spek produk dan fitur bandingkan dalam mode layar penuh tanpa gangguan.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#1C8BE3] text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                Katalog &amp; Tools Selalu Siap
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                Cepat akses kurasi produk terbaru, tools AI, dan daftar perbandinganmu.
              </p>
            </div>
          </div>
        </div>

        {/* Panduan Manual jika browser belum memicu prompt native */}
        {showManualGuide && (
          <div className="mt-3 rounded-2xl border border-sky-200 bg-sky-50 p-3 text-left text-[11px] leading-relaxed text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/50 dark:text-sky-200">
            {ios ? (
              <>
                <span className="font-extrabold">Cara pasang di iPhone / iPad:</span> Ketuk ikon{' '}
                <span className="font-bold">Bagikan (Share)</span> di bar Safari, lalu pilih{' '}
                <span className="font-bold">Tambah ke Layar Utama (Add to Home Screen)</span>.
              </>
            ) : (
              <>
                <span className="font-extrabold">Cara pasang manual:</span> Buka menu browser (
                <span className="font-bold">⋮</span>) di pojok kanan atas, lalu pilih{' '}
                <span className="font-bold">Install aplikasi</span> atau{' '}
                <span className="font-bold">Tambahkan ke layar utama</span>.
              </>
            )}
          </div>
        )}

        {/* Tombol Utama */}
        <button
          type="button"
          disabled={installing}
          onClick={handleInstall}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-[#1C8BE3] px-4 py-3 text-xs font-extrabold text-white shadow-lg shadow-[#1C8BE3]/25 transition hover:bg-[#0E74D1] disabled:opacity-60"
        >
          <Download className="h-4 w-4 text-[#F4C542]" />
          <span>{installing ? 'Memproses...' : 'Pasang di Layar Utama (Gratis)'}</span>
        </button>

        {/* Tombol Nanti Saja */}
        <button
          type="button"
          onClick={dismiss}
          className="mt-3 inline-block text-xs font-bold text-slate-400 transition hover:text-slate-600 dark:text-slate-500 dark:hover:text-slate-300"
        >
          Lain Kali Saja
        </button>
      </div>
    </div>
  );
}
