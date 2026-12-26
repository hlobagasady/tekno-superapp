import { useCallback, useEffect, useMemo, useState } from 'react';
import { AtSign, Home, Info, Instagram, Mail, MessageCircle, Moon, Scale, Sparkles, Sun } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { DataProvider, useData } from './context/DataContext';
import { HomeView } from './components/HomeView';
import { ToolsStoreView } from './components/ToolsStoreView';
import { CompareView } from './components/CompareView';
import { AboutView } from './components/AboutView';
import { AdminView } from './components/AdminView';
import { ProductDetailSheet } from './components/ProductDetailSheet';
import { PwaInstallModal } from './components/PwaInstallModal';
import { isDigitalItem, type NavTab, type Product } from './types';

const THEME_KEY = 'teknotemu_theme';

const ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || '/kelola-tekno-26').toLowerCase();

function isAdminPath(): boolean {
  const current = window.location.pathname.toLowerCase().replace(/\/+$/, '') || '/';
  const target = ADMIN_PATH.replace(/\/+$/, '') || '/kelola-tekno-26';
  return current === target || current.startsWith(`${target}/`);
}

function getProductSlugFromPath(): string | null {
  const match = window.location.pathname.match(/^\/produk\/([^/]+)\/?$/i);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    return match[1];
  }
}

function AppRouter() {
  const { products, compareIds, siteSettings, syncStatus } = useData();

  const [inAdminRoute, setInAdminRoute] = useState<boolean>(isAdminPath);
  const [routeSlug, setRouteSlug] = useState<string | null>(getProductSlugFromPath);
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    const initialSlug = getProductSlugFromPath();
    if (initialSlug) {
      const initialProduct = products.find(
        (p) => p.status === 'published' && (p.slug === initialSlug || p.id === initialSlug)
      );
      if (initialProduct && isDigitalItem(initialProduct)) return 'digital';
    }
    return 'home';
  });
  const [toast, setToast] = useState<string | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved) return saved === 'dark';
    return false;
  });

  const selectedProduct = useMemo(() => {
    if (!routeSlug) return null;
    return (
      products.find(
        (p) => p.status === 'published' && (p.slug === routeSlug || p.id === routeSlug)
      ) ?? null
    );
  }, [products, routeSlug]);

  useEffect(() => {
    const onPopState = () => {
      setInAdminRoute(isAdminPath());
      setRouteSlug(getProductSlugFromPath());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (inAdminRoute || !routeSlug) return;
    if (selectedProduct) {
      if (isDigitalItem(selectedProduct)) {
        setActiveTab((prev) => (prev === 'home' ? 'digital' : prev));
      }
      return;
    }
    if (syncStatus !== 'syncing') {
      window.history.replaceState({}, '', '/');
      setRouteSlug(null);
      setToast('Produk tidak ditemukan atau sudah diarsipkan.');
    }
  }, [inAdminRoute, routeSlug, selectedProduct, syncStatus]);

  useEffect(() => {
    if (selectedProduct) {
      document.title = `${selectedProduct.name} — ${siteSettings.brandName}`;
    } else {
      document.title = `${siteSettings.brandName} — ${siteSettings.tagline}`;
    }
  }, [selectedProduct, siteSettings.brandName, siteSettings.tagline]);

  const openProduct = useCallback((p: Product) => {
    const slug = p.slug || p.id;
    setRouteSlug(slug);
    const nextPath = `/produk/${encodeURIComponent(slug)}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }, []);

  const closeProduct = useCallback(() => {
    setRouteSlug(null);
    if (getProductSlugFromPath()) {
      window.history.pushState({}, '', '/');
    }
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
      localStorage.setItem(THEME_KEY, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(THEME_KEY, 'light');
    }
  }, [darkMode]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  const navigateToPublic = () => {
    window.history.pushState({}, '', '/');
    setInAdminRoute(false);
    setRouteSlug(null);
    setActiveTab('home');
  };

  // Dedicated Full-Width Desktop Admin Panel at /admin
  if (inAdminRoute) {
    return (
      <>
        <AdminView onBackToSite={navigateToPublic} onToast={setToast} />
        {toast && (
          <div className="fixed right-6 top-6 z-50 rounded-full bg-[#0E74D1] px-4 py-2 text-xs font-bold text-white shadow-xl">
            {toast}
          </div>
        )}
      </>
    );
  }

  const toggleTheme = () => setDarkMode((d) => !d);

  const navItems: Array<{
    id: NavTab;
    label: string;
    icon: typeof Home;
    badge?: number;
  }> = [
    { id: 'home', label: 'Beranda', icon: Home },
    { id: 'digital', label: 'Tools & Web', icon: Sparkles },
    {
      id: 'compare',
      label: 'Bandingkan',
      icon: Scale,
      badge: compareIds.length > 0 ? compareIds.length : undefined,
    },
    { id: 'about', label: 'Tentang', icon: Info },
  ];

  return (
    <div className="flex min-h-screen w-full flex-col overflow-x-clip bg-[#F4F7FB] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* === DESKTOP / TABLET TOP NAVBAR (Hidden on Mobile < md) === */}
      <header className="sticky top-0 z-40 hidden border-b-2 border-[#1C8BE3] bg-[#1C8BE3] text-white dark:border-[#0F4F86] dark:bg-[#0F4F86] md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="flex items-center gap-2.5 text-left"
          >
            <img
              src="/icons/mascot.png"
              alt="TeknoTemu"
              className="h-9 w-9 rounded-full bg-white object-cover shadow-sm ring-2 ring-white/80"
            />
            <div>
              <div className="text-base font-extrabold leading-none tracking-tight text-white">
                TeknoTemu
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-sky-100">
                Tools, Gadget & Kerja Rapi
              </div>
            </div>
          </button>

          {/* Desktop Center Nav Pills */}
          <nav className="flex items-center gap-1 rounded-full bg-white/15 p-1 backdrop-blur-sm">
            {navItems.map((nav) => {
              const Icon = nav.icon;
              const active = activeTab === nav.id;
              return (
                <button
                  key={nav.id}
                  type="button"
                  onClick={() => setActiveTab(nav.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-white text-[#0E74D1] shadow-xs'
                      : 'text-white/90 hover:bg-white/15'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{nav.label}</span>
                  {nav.badge !== undefined && (
                    <span
                      className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-extrabold ${
                        active ? 'bg-[#1C8BE3] text-white' : 'bg-white text-[#0E74D1]'
                      }`}
                    >
                      {nav.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/30"
            aria-label="Ganti tema"
          >
            {darkMode ? <Sun className="h-4 w-4 text-amber-200" /> : <Moon className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="min-w-0 flex-1">
        {activeTab === 'home' && (
          <HomeView
            darkMode={darkMode}
            onToggleTheme={toggleTheme}
            onSelectProduct={openProduct}
            onGoToCompare={() => setActiveTab('compare')}
            onGoToDigital={() => setActiveTab('digital')}
            onToast={setToast}
          />
        )}
        {activeTab === 'digital' && (
          <ToolsStoreView
            darkMode={darkMode}
            onToggleTheme={toggleTheme}
            onSelectProduct={openProduct}
          />
        )}
        {activeTab === 'compare' && (
          <CompareView
            onSelectProduct={openProduct}
            onToast={setToast}
          />
        )}
        {activeTab === 'about' && <AboutView />}
      </main>

      {/* === DESKTOP FOOTER (Hidden on Mobile < md) === */}
      <footer className="hidden border-t border-slate-200 bg-white text-slate-600 md:block dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <div className="grid grid-cols-12 gap-8">
            {/* Brand */}
            <div className="col-span-5 space-y-2.5">
              <div className="flex items-center gap-2.5">
                <img
                  src="/icons/mascot.png"
                  alt={siteSettings.brandName}
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-[#1C8BE3]/25"
                />
                <div>
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    {siteSettings.brandName}
                  </div>
                  <div className="text-[11px] font-medium text-[#1C8BE3] dark:text-sky-400">
                    {siteSettings.tagline}
                  </div>
                </div>
              </div>
              <p className="max-w-sm text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Etalase kurasi perangkat kerja, pembanding produk affiliate, serta tools AI &
                website siap pakai dari {siteSettings.brandName}.
              </p>
            </div>

            {/* Navigation */}
            <div className="col-span-3 space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Navigasi
              </div>
              <ul className="space-y-1.5 text-xs font-semibold">
                {navItems.map((nav) => (
                  <li key={nav.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab(nav.id);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="transition hover:text-[#1C8BE3] dark:hover:text-sky-400"
                    >
                      {nav.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact & Social */}
            <div className="col-span-4 space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Kontak & Sosial
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                {siteSettings.email && (
                  <a
                    href={`mailto:${siteSettings.email}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[#1C8BE3] hover:text-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Mail className="h-3.5 w-3.5" />
                    Email
                  </a>
                )}
                {siteSettings.whatsapp && (
                  <a
                    href={`https://wa.me/${siteSettings.whatsapp.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <MessageCircle className="h-3.5 w-3.5" />
                    WhatsApp
                  </a>
                )}
                {siteSettings.instagram && (
                  <a
                    href={`https://instagram.com/${siteSettings.instagram.replace(/^@/, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-amber-500 hover:text-amber-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Instagram className="h-3.5 w-3.5" />
                    {siteSettings.instagram}
                  </a>
                )}
                {siteSettings.threads && (
                  <a
                    href={`https://threads.net/@${siteSettings.threads.replace(/^@/, '')}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <AtSign className="h-3.5 w-3.5" />
                    Threads
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-[11px] text-slate-400 dark:border-slate-800">
            <span>
              © {new Date().getFullYear()} {siteSettings.brandName}. Semua hak cipta dilindungi.
            </span>
            <span>Harga & stok produk affiliate dapat berubah sewaktu-waktu di marketplace.</span>
          </div>
        </div>
      </footer>

      {/* === MOBILE BOTTOM NAVIGATION BAR (Hidden on Tablet/Desktop >= md) === */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-slate-200/80 bg-white/95 px-2 py-2 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-900/95">
        {navItems.map((nav) => {
          const Icon = nav.icon;
          const active = activeTab === nav.id;
          return (
            <button
              key={nav.id}
              type="button"
              onClick={() => setActiveTab(nav.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
                active
                  ? 'text-[#F4C542] dark:text-amber-300'
                  : 'text-slate-400 hover:text-slate-600 dark:text-slate-500'
              }`}
            >
              <div className="relative">
                <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : 'stroke-[1.9]'}`} />
                {nav.badge !== undefined && (
                  <span className="absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1C8BE3] px-1 text-[9px] font-extrabold text-white">
                    {nav.badge}
                  </span>
                )}
              </div>
              <span>{nav.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Product Detail Sheet / Desktop Modal */}
      <ProductDetailSheet
        product={selectedProduct}
        onSelectProduct={openProduct}
        onClose={closeProduct}
        onToast={setToast}
      />

      {/* PWA Install Prompt Modal (hanya saat buka halaman utama, bukan deep-link produk) */}
      {!routeSlug && !selectedProduct && <PwaInstallModal onToast={setToast} />}

      {/* Indikator singkat saat memuat detail produk dari link langsung */}
      {routeSlug && !selectedProduct && syncStatus === 'syncing' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 backdrop-blur-xs">
          <div className="rounded-2xl bg-white px-5 py-3 text-xs font-bold text-slate-700 shadow-xl dark:bg-slate-900 dark:text-slate-200">
            Memuat detail produk...
          </div>
        </div>
      )}

      {/* Toast */}
      {toast && (
        <div className="fixed left-1/2 top-4 z-50 -translate-x-1/2 rounded-full bg-[#0E74D1]/95 px-4 py-2 text-xs font-bold text-white shadow-xl backdrop-blur-sm md:top-20">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <AppRouter />
      </DataProvider>
    </AuthProvider>
  );
}
