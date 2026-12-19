import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  AtSign,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Globe,
  HardDrive,
  Instagram,
  Laptop,
  LayoutGrid,
  Mail,
  MessageCircle,
  Monitor,
  Moon,
  Mouse,
  Plug,
  Printer,
  Scale,
  Smartphone,
  Sparkles,
  Sun,
  Tag,
  Wifi,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { SearchAutocomplete } from './SearchAutocomplete';
import { formatRupiah, formatSoldCount } from '../lib/format';
import type { Product } from '../types';

interface HomeViewProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onSelectProduct: (product: Product) => void;
  onGoToCompare: () => void;
  onGoToDigital: () => void;
  onToast: (msg: string) => void;
}

const HERO_SLIDES = [
  {
    line1: 'Kurasi Gadget & Tools',
    line2: 'Biar Kerja Lebih Rapi',
    subtitle:
      'Etalase produk affiliate pilihan, pembanding spek objektif, dan mini-tools gratis dalam satu tempat.',
    cta: 'Lihat Setup WFH',
    collection: 'WFH',
  },
  {
    line1: 'Upgrade Setup Gaming',
    line2: 'Sesuai Budget Kamu',
    subtitle:
      'Rekomendasi monitor, periferal, dan komponen PC terbaik yang sudah dikurasi khusus untuk performa maksimal.',
    cta: 'Jelajahi Gaming',
    collection: 'Gaming',
  },
  {
    line1: 'Bandingkan Spek & Harga',
    line2: 'Sebelum Checkout',
    subtitle:
      'Cek perbandingan detail beberapa produk sekaligus dalam satu layar supaya tidak salah pilih barang.',
    cta: 'Jelajahi Katalog',
    collection: '',
  },
  {
    line1: 'Gadget Praktis Harian',
    line2: 'Untuk Kuliah & Remote',
    subtitle:
      'Laptop ringan, charger GaN ringkas, dan aksesoris esensial yang bikin aktivitas harian makin sat-set.',
    cta: 'Pilihan Mahasiswa',
    collection: 'Mahasiswa',
  },
];

const HERO_CARDS = [
  {
    label: 'Setup WFH',
    sub: 'Kerja Rapi',
    collection: 'WFH',
    image: '/assets/hero/hero.jpeg',
  },
  {
    label: 'Gaming Setup',
    sub: 'Performa Maksimal',
    collection: 'Gaming',
    image: '/assets/hero/hero2.jfif',
  },
  {
    label: 'Tech Picks',
    sub: 'Bandingkan Spek',
    collection: '',
    image: '/assets/hero/hero3.jfif',
  },
  {
    label: 'Smart Living',
    sub: 'Pilihan Mahasiswa',
    collection: 'Mahasiswa',
    image: '/assets/hero/hero4.jfif',
  },
];

const PAGE_SIZE = 8;

function getCategoryIcon(name: string) {
  const n = name.toLowerCase();
  if (n.includes('laptop') || n.includes('komputer')) return Laptop;
  if (n.includes('periferal') || n.includes('mouse')) return Mouse;
  if (n.includes('monitor') || n.includes('display')) return Monitor;
  if (n.includes('penyimpanan') || n.includes('ssd')) return HardDrive;
  if (n.includes('aksesori') || n.includes('kabel')) return Plug;
  if (n.includes('komponen') || n.includes('pc')) return Cpu;
  if (n.includes('jaringan') || n.includes('wifi')) return Wifi;
  if (n.includes('printer')) return Printer;
  if (n.includes('smartphone') || n.includes('tablet')) return Smartphone;
  return Tag;
}

function getShortCategoryLabel(name: string): string {
  const n = name.toLowerCase();
  if (n.includes('laptop')) return 'Laptop';
  if (n.includes('monitor')) return 'Monitor';
  if (n.includes('komponen')) return 'Komponen';
  if (n.includes('aksesori')) return 'Aksesori';
  if (n.includes('printer')) return 'Printer';
  if (n.includes('smartphone')) return 'Tablet/HP';
  return name;
}

export function HomeView({
  darkMode,
  onToggleTheme,
  onSelectProduct,
  onGoToCompare,
  onGoToDigital,
  onToast,
}: HomeViewProps) {
  const { products, categories, collections, compareIds, siteSettings, toggleCompare, clearCompare } =
    useData();

  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [activeCollection, setActiveCollection] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    if (heroPaused) return;
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4200);
    return () => clearInterval(timer);
  }, [heroPaused]);

  const activeSlide = HERO_SLIDES[heroIdx];

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status === 'published' && p.itemType === 'product'),
    [products]
  );

  const affiliateCategories = useMemo(() => {
    const usedNames = new Set<string>();
    publishedProducts.forEach((p) => {
      if (p.category) usedNames.add(p.category);
      p.categoryNames.forEach((c) => usedNames.add(c));
    });
    return categories.filter((c) => usedNames.has(c.name));
  }, [categories, publishedProducts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return publishedProducts.filter((p) => {
      if (
        activeCategory &&
        p.category !== activeCategory &&
        !p.categoryNames.includes(activeCategory)
      ) {
        return false;
      }
      if (
        activeCollection &&
        p.collectionName !== activeCollection &&
        !p.collectionNames.includes(activeCollection)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.spec.toLowerCase().includes(q) ||
        p.categoryNames.some((c) => c.toLowerCase().includes(q))
      );
    });
  }, [publishedProducts, activeCategory, activeCollection, search]);

  const visibleProducts = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const comparedProducts = useMemo(
    () => compareIds.map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[],
    [compareIds, products]
  );

  const handleSelectCategory = (catName: string) => {
    setActiveCategory((prev) => (prev === catName ? '' : catName));
    setActiveCollection('');
    setVisibleCount(PAGE_SIZE);
  };

  const handleSelectCollection = (colName: string) => {
    setActiveCollection((prev) => (prev === colName ? '' : colName));
    setActiveCategory('');
    setVisibleCount(PAGE_SIZE);
    document.getElementById('products-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="pb-28 md:pb-14">
      {/* === STICKY TOP BRAND + SEARCH BAR (Mobile Brand + Responsive Search) === */}
      <div className="sticky top-0 z-30 bg-gradient-to-b from-[#2B9CF0] to-[#1E8EE5] px-4 pb-3 pt-3.5 text-white dark:from-[#176AA8] dark:to-[#0F4F86] md:top-[59px] md:-mt-px md:bg-none md:bg-[#1C8BE3] md:pb-3.5 md:pt-2.5 md:dark:bg-[#0F4F86]">
        <div className="mx-auto max-w-6xl md:px-2">
          {/* Top Brand Row (Mobile Only — Desktop uses App Header) */}
          <div className="flex items-center justify-between md:hidden">
            <div className="flex items-center gap-2.5">
              <img
                src="/icons/mascot.png"
                alt="TeknoTemu"
                className="h-9 w-9 rounded-full bg-white object-cover shadow-sm ring-2 ring-white/80"
              />
              <div>
                <div className="text-base font-extrabold leading-none tracking-tight text-white">
                  TeknoTemu
                </div>
                <div className="mt-0.5 text-[10px] font-medium text-sky-100">
                  Tools, Gadget & Kerja Rapi
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onGoToCompare}
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/30"
                aria-label="Bandingkan produk"
              >
                <Scale className="h-4 w-4" />
                {compareIds.length > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-extrabold text-sky-600 shadow-xs">
                    {compareIds.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/30"
                aria-label="Ganti tema"
              >
                {darkMode ? <Sun className="h-4 w-4 text-amber-200" /> : <Moon className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Crisp White Pill Search Bar with Autosuggest */}
          <SearchAutocomplete
            value={search}
            onChange={(val) => {
              setSearch(val);
              setVisibleCount(PAGE_SIZE);
            }}
            items={publishedProducts}
            onSelectProduct={onSelectProduct}
            placeholder="Cari laptop, mouse, monitor, SSD..."
            className="mt-3 md:mx-auto md:mt-0 md:max-w-2xl"
          />
        </div>
      </div>

      {/* === INTERACTIVE CENTERED HERO SECTION (Expressive SVG Wave + Soft Blue Fade) === */}
      <div className="relative -mt-px overflow-hidden bg-[#1E8EE5] md:bg-[#1C8BE3] dark:bg-[#0F4F86]">
        <svg
          viewBox="0 0 1440 100"
          preserveAspectRatio="none"
          className="block h-10 w-full fill-[#E8F4FD] dark:fill-[#0B233D] md:h-16"
          aria-hidden="true"
        >
          <path d="M0,58 C170,18 400,-8 670,42 C950,96 1200,96 1440,10 L1440,100 L0,100 Z" />
        </svg>
      </div>
      <section
        onMouseEnter={() => setHeroPaused(true)}
        onMouseLeave={() => setHeroPaused(false)}
        className="relative -mt-2 overflow-hidden bg-[#F4F7FB] px-4 pb-3 pt-0 text-slate-900 dark:bg-slate-950 dark:text-slate-100 md:-mt-4 md:pb-12 md:pt-1"
      >
        {/* Soft Top Blue Fade Transition Flowing from the Wave */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#E8F4FD] via-[#E8F4FD]/40 to-transparent dark:from-[#0B233D] dark:via-[#0B233D]/35 dark:to-transparent md:h-32" />

        {/* Soft Center Radial Glow (Subtle Yellow in Light Mode, Blue in Dark Mode) */}
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F4C542]/10 blur-3xl dark:bg-[#1C8BE3]/20" />

        {/* Subtle Dotted Connector Lines (Desktop) */}
        <svg
          className="pointer-events-none absolute inset-0 hidden h-full w-full opacity-30 dark:opacity-20 md:block"
          viewBox="0 0 1200 520"
          fill="none"
          preserveAspectRatio="none"
        >
          <path
            d="M190 95 L430 140 L570 110 M1010 95 L770 140 L630 110 M170 250 L430 140 M1030 250 L770 140"
            stroke="#64748B"
            strokeWidth="1.5"
            strokeDasharray="4 6"
          />
        </svg>

        <div className="relative mx-auto max-w-6xl">
          {/* Desktop Floating Top-Left Mini Card (Setup WFH) */}
          <button
            type="button"
            onClick={() => handleSelectCollection('WFH')}
            className="group absolute left-2 top-2 hidden items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white/95 p-2 pr-3.5 shadow-lg shadow-slate-900/5 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[#1C8BE3]/40 dark:border-slate-700/80 dark:bg-slate-900/90 lg:flex"
          >
            <img
              src={HERO_CARDS[0].image}
              alt={HERO_CARDS[0].label}
              className="h-10 w-10 rounded-xl object-cover"
            />
            <div className="text-left">
              <div className="text-[11px] font-extrabold text-slate-800 dark:text-white">
                {HERO_CARDS[0].label}
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {HERO_CARDS[0].sub}
              </div>
            </div>
          </button>

          {/* Desktop Floating Top-Right Mini Card (Gaming Setup) */}
          <button
            type="button"
            onClick={() => handleSelectCollection('Gaming')}
            className="group absolute right-2 top-2 hidden items-center gap-2.5 rounded-2xl border border-slate-200/90 bg-white/95 p-2 pl-3.5 shadow-lg shadow-slate-900/5 backdrop-blur-sm transition hover:-translate-y-0.5 hover:border-[#1C8BE3]/40 dark:border-slate-700/80 dark:bg-slate-900/90 lg:flex"
          >
            <div className="text-right">
              <div className="text-[11px] font-extrabold text-slate-800 dark:text-white">
                {HERO_CARDS[1].label}
              </div>
              <div className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                {HERO_CARDS[1].sub}
              </div>
            </div>
            <img
              src={HERO_CARDS[1].image}
              alt={HERO_CARDS[1].label}
              className="h-10 w-10 rounded-xl object-cover"
            />
          </button>

          {/* Desktop Floating Bottom-Left Tilted Preview Card (Tech Picks / Compare) */}
          <div
            onClick={onGoToCompare}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onGoToCompare()}
            className="absolute -bottom-2 left-2 hidden w-56 -rotate-6 cursor-pointer rounded-2xl border border-slate-200/90 bg-white/95 p-2.5 shadow-xl shadow-slate-900/10 backdrop-blur-sm transition hover:rotate-0 hover:scale-[1.02] dark:border-slate-700/80 dark:bg-slate-900/95 lg:block"
          >
            <div className="mb-2 flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 text-[#1C8BE3] dark:text-sky-400">
                <Scale className="h-3 w-3" /> Bandingkan Spek
              </span>
              <span className="rounded-full bg-sky-50 px-1.5 py-0.5 text-[9px] font-bold text-sky-700 dark:bg-sky-900/40 dark:text-sky-300">
                Objektif
              </span>
            </div>
            <img
              src={HERO_CARDS[2].image}
              alt={HERO_CARDS[2].label}
              className="h-24 w-full rounded-xl object-cover"
            />
            <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-200">
              <span>{HERO_CARDS[2].label}</span>
              <span className="text-emerald-600 dark:text-emerald-400">Hemat Budget →</span>
            </div>
          </div>

          {/* Desktop Floating Bottom-Right Tilted Preview Card (Smart Living / Tools) */}
          <div
            onClick={() => handleSelectCollection('Mahasiswa')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && handleSelectCollection('Mahasiswa')}
            className="absolute -bottom-2 right-2 hidden w-56 rotate-6 cursor-pointer rounded-2xl border border-slate-200/90 bg-white/95 p-2.5 shadow-xl shadow-slate-900/10 backdrop-blur-sm transition hover:rotate-0 hover:scale-[1.02] dark:border-slate-700/80 dark:bg-slate-900/95 lg:block"
          >
            <div className="mb-2 flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                <Sparkles className="h-3 w-3" /> {HERO_CARDS[3].label}
              </span>
              <span className="rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-bold text-amber-700 dark:bg-amber-900/40 dark:text-amber-300">
                Top Picks
              </span>
            </div>
            <img
              src={HERO_CARDS[3].image}
              alt={HERO_CARDS[3].label}
              className="h-24 w-full rounded-xl object-cover"
            />
            <div className="mt-2 flex items-center justify-between text-[10px] font-bold text-slate-700 dark:text-slate-200">
              <span>{HERO_CARDS[3].sub}</span>
              <span className="text-[#1C8BE3] dark:text-sky-400">Lihat Setup →</span>
            </div>
          </div>

          {/* === CENTER HERO CONTENT === */}
          <div className="relative z-10 mx-auto flex max-w-2xl flex-col items-center text-center">
            {/* Center Mascot Badge */}
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-lg shadow-slate-900/10 dark:border-slate-700 dark:bg-slate-900">
              <img
                src="/icons/mascot.png"
                alt="TeknoTemu"
                className="h-full w-full rounded-xl object-cover"
              />
            </div>

            {/* Rotating Big Centered Headline + Subtitle */}
            <div key={heroIdx} className="animate-hero-fade">
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-4xl md:text-[42px] md:leading-[1.12]">
                <span className="text-[#1C8BE3] dark:text-sky-400">{activeSlide.line1}</span>
                <span className="mt-1 block text-[#EAB308] dark:text-[#F4C542]">
                  {activeSlide.line2}
                </span>
              </h1>

              <p className="mx-auto mt-3 max-w-lg text-xs leading-relaxed text-slate-600 dark:text-slate-300 sm:text-sm">
                {activeSlide.subtitle}
              </p>
            </div>

            {/* Subtle Slide Indicator Dots */}
            <div className="mt-3 flex items-center justify-center gap-1.5">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.line1}
                  type="button"
                  onClick={() => setHeroIdx(idx)}
                  aria-label={`Slide ${idx + 1}: ${s.line1}`}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === heroIdx
                      ? 'w-6 bg-[#F4C542]'
                      : 'w-1.5 bg-slate-300 hover:bg-slate-400 dark:bg-slate-700 dark:hover:bg-slate-500'
                  }`}
                />
              ))}
            </div>

            {/* Social Proof Row */}
            <div className="mt-3.5 inline-flex items-center gap-2 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-xs backdrop-blur-sm dark:border-slate-700/80 dark:bg-slate-900/80 dark:text-slate-300">
              <div className="flex -space-x-1.5">
                {HERO_CARDS.map((card) => (
                  <img
                    key={card.label}
                    src={card.image}
                    alt={card.label}
                    className="h-5 w-5 rounded-full object-cover ring-2 ring-white dark:ring-slate-900"
                  />
                ))}
              </div>
              <span className="inline-flex items-center gap-1">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                {publishedProducts.length}+ produk &amp; tools terkurasi
              </span>
            </div>

            {/* Primary CTA Buttons */}
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (activeSlide.collection) {
                    handleSelectCollection(activeSlide.collection);
                  } else {
                    document
                      .getElementById('products-section')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#1C8BE3] to-[#2563EB] px-6 py-3 text-xs font-extrabold text-white shadow-lg shadow-sky-500/25 transition hover:brightness-105 active:scale-95 sm:text-sm"
              >
                {activeSlide.cta}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onGoToDigital}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-5 py-3 text-xs font-bold text-slate-700 shadow-xs transition hover:border-[#1C8BE3]/40 hover:text-[#1C8BE3] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:text-sky-400 sm:text-sm"
              >
                <Sparkles className="h-4 w-4 text-[#1C8BE3]" />
                Tools &amp; Web Gratis
              </button>
            </div>

            <p className="mt-2.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Gratis digunakan · Tanpa perlu daftar akun
            </p>

            {/* Floating Social & Contact Icon Cards (synced with siteSettings) */}
            <div className="mt-6 flex items-center justify-center gap-3 sm:gap-4">
              {[
                siteSettings.instagram
                  ? {
                      icon: Instagram,
                      label: `Instagram (${siteSettings.instagram})`,
                      href: `https://instagram.com/${siteSettings.instagram.replace(/^@/, '')}`,
                      rotate: '-rotate-6',
                      color: 'text-pink-600 dark:text-pink-400',
                      external: true,
                    }
                  : null,
                siteSettings.threads
                  ? {
                      icon: AtSign,
                      label: `Threads (${siteSettings.threads})`,
                      href: `https://threads.net/@${siteSettings.threads.replace(/^@/, '')}`,
                      rotate: 'rotate-3',
                      color: 'text-slate-900 dark:text-white',
                      external: true,
                    }
                  : null,
                siteSettings.whatsapp
                  ? {
                      icon: MessageCircle,
                      label: 'WhatsApp',
                      href: `https://wa.me/${siteSettings.whatsapp.replace(/[^\d]/g, '')}`,
                      rotate: '-rotate-3',
                      color: 'text-emerald-600 dark:text-emerald-400',
                      external: true,
                    }
                  : null,
                siteSettings.email
                  ? {
                      icon: Mail,
                      label: `Email (${siteSettings.email})`,
                      href: `mailto:${siteSettings.email}`,
                      rotate: 'rotate-6',
                      color: 'text-[#1C8BE3] dark:text-sky-400',
                      external: false,
                    }
                  : null,
                siteSettings.website
                  ? {
                      icon: Globe,
                      label: siteSettings.website,
                      href: siteSettings.website.startsWith('http')
                        ? siteSettings.website
                        : `https://${siteSettings.website}`,
                      rotate: '-rotate-6',
                      color: 'text-amber-500 dark:text-[#F4C542]',
                      external: true,
                    }
                  : null,
              ]
                .filter((item): item is Exclude<typeof item, null> => item !== null)
                .map((social) => {
                  const SocialIcon = social.icon;
                  return (
                    <a
                      key={social.label}
                      href={social.href}
                      target={social.external ? '_blank' : undefined}
                      rel={social.external ? 'noopener noreferrer' : undefined}
                      title={social.label}
                      aria-label={social.label}
                      className={`flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/90 bg-white shadow-md shadow-slate-900/5 transition hover:-translate-y-1 hover:rotate-0 dark:border-slate-700 dark:bg-slate-900 ${social.rotate}`}
                    >
                      <SocialIcon className={`h-4 w-4 ${social.color}`} />
                    </a>
                  );
                })}
            </div>

            {/* Mobile-only Compact Visual Strip of Hero Images */}
            <div className="mt-4 grid w-full grid-cols-2 gap-2.5 lg:hidden">
              {HERO_CARDS.map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => {
                    if (card.collection) {
                      handleSelectCollection(card.collection);
                    } else {
                      onGoToCompare();
                    }
                  }}
                  className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/95 p-2 text-left shadow-xs dark:border-slate-800 dark:bg-slate-900/90"
                >
                  <img
                    src={card.image}
                    alt={card.label}
                    className="h-10 w-10 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-extrabold text-slate-800 dark:text-white">
                      {card.label}
                    </div>
                    <div className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                      {card.sub}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* === CONTENT SHEET === */}
      <div className="relative z-10 bg-[#F4F7FB] pt-2 md:pt-7 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl space-y-5 md:space-y-8 md:px-2">
        {/* SINGLE UNIFIED CIRCULAR CATEGORY BAR */}
        <section className="flex gap-3.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:justify-center md:gap-6">
          <button
            type="button"
            onClick={() => {
              setActiveCategory('');
              setActiveCollection('');
              setVisibleCount(PAGE_SIZE);
            }}
            className="flex shrink-0 flex-col items-center gap-1.5"
          >
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-full shadow-sm transition active:scale-95 ${
                !activeCategory && !activeCollection
                  ? 'bg-[#F4C542] text-slate-950 shadow-amber-500/30'
                  : 'border border-sky-100 bg-white text-[#1C8BE3] dark:border-slate-800 dark:bg-slate-900 dark:text-sky-400'
              }`}
            >
              <LayoutGrid className="h-5 w-5" />
            </div>
            <span
              className={`text-[11px] font-bold ${
                !activeCategory && !activeCollection
                  ? 'text-[#1C8BE3] dark:text-sky-400'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Semua
            </span>
          </button>

          {affiliateCategories.map((cat) => {
            const Icon = getCategoryIcon(cat.name);
            const active = activeCategory === cat.name;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.name)}
                className="flex shrink-0 flex-col items-center gap-1.5"
              >
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-full shadow-sm transition active:scale-95 ${
                    active
                      ? 'bg-[#F4C542] text-slate-950 shadow-amber-500/30'
                      : 'border border-sky-100 bg-white text-[#1C8BE3] dark:border-slate-800 dark:bg-slate-900 dark:text-sky-400'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <span
                  className={`max-w-[68px] truncate text-[11px] font-bold ${
                    active
                      ? 'text-[#1C8BE3] dark:text-sky-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {getShortCategoryLabel(cat.name)}
                </span>
              </button>
            );
          })}
        </section>

        {/* Koleksi Pilihan (Photo Cards) */}
        {collections.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between px-4">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Koleksi Pilihan
              </h2>
              {activeCollection && (
                <button
                  type="button"
                  onClick={() => setActiveCollection('')}
                  className="text-[11px] font-bold text-[#1C8BE3] dark:text-sky-400"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="overflow-hidden px-4">
              <div className="animate-collection-marquee gap-3 py-1">
                {[...collections, ...collections].map((col, idx) => {
                  const selected = activeCollection === col.name;
                  const isClone = idx >= collections.length;
                  return (
                    <button
                      key={`${col.id}-${idx}`}
                      type="button"
                      aria-hidden={isClone ? 'true' : undefined}
                      tabIndex={isClone ? -1 : undefined}
                      onClick={() => handleSelectCollection(col.name)}
                      className={`relative h-24 w-44 shrink-0 overflow-hidden rounded-2xl text-left shadow-sm transition hover:scale-[1.01] active:scale-[0.98] md:h-32 md:w-72 ${
                        selected
                          ? 'ring-2 ring-[#F4C542] ring-offset-2 dark:ring-offset-slate-950'
                          : ''
                      }`}
                    >
                      {col.imageUrl ? (
                        <img
                          src={col.imageUrl}
                          alt={isClone ? '' : col.name}
                          className="absolute inset-0 h-full w-full object-cover"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-gradient-to-br from-[#2B9CF0] to-[#0E74D1]" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/85 via-slate-900/30 to-transparent" />
                      <div className="relative flex h-full flex-col justify-end p-3 text-white md:p-4">
                        <div className="text-xs font-extrabold md:text-sm">{col.name}</div>
                        <div className="line-clamp-1 text-[10px] text-sky-100/90 md:text-xs">
                          {col.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Produk Affiliate Pilihan */}
        <section id="products-section" className="space-y-3 px-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                Rekomendasi Pilihan
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {filtered.length} produk
                {activeCollection ? ` · ${activeCollection}` : ''}
                {activeCategory ? ` · ${activeCategory}` : ''}
              </p>
            </div>
            {(activeCategory || activeCollection || search) && (
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('');
                  setActiveCollection('');
                  setSearch('');
                }}
                className="text-[11px] font-bold text-[#1C8BE3] dark:text-sky-400"
              >
                Lihat Semua →
              </button>
            )}
          </div>

          {/* 2-Column Clean White Product Grid */}
          {visibleProducts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                Produk tidak ditemukan.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setActiveCategory('');
                  setActiveCollection('');
                }}
                className="mt-3 rounded-full bg-[#1C8BE3] px-4 py-2 text-xs font-bold text-white"
              >
                Reset Filter
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
                {visibleProducts.map((product) => {
                  const isCompared = compareIds.includes(product.id);
                  return (
                    <article
                      key={product.id}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-2.5 shadow-sm transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900"
                    >
                      {/* Square Product Photo Box */}
                      <div
                        onClick={() => onSelectProduct(product)}
                        className="relative aspect-square w-full cursor-pointer overflow-hidden rounded-xl bg-[#F4F7FB] dark:bg-slate-800"
                      >
                        {product.imageUrl ? (
                          <img
                            src={product.imageUrl}
                            alt={product.name}
                            loading="lazy"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center p-2 text-center text-sm font-extrabold text-sky-700/70 dark:text-sky-300">
                            {product.brand || 'TeknoTemu'}
                          </div>
                        )}

                        {product.isTop && (
                          <span className="absolute left-2 top-2 rounded-full bg-[#1C8BE3] px-2 py-0.5 text-[9px] font-extrabold text-white shadow-sm">
                            TOP
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const res = toggleCompare(product.id);
                            onToast(res.message);
                          }}
                          className={`absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition ${
                            isCompared
                              ? 'bg-[#1C8BE3] text-white'
                              : 'bg-white/90 text-slate-600 hover:text-[#1C8BE3] dark:bg-slate-900/90 dark:text-slate-300'
                          }`}
                          title="Bandingkan produk"
                          aria-label="Bandingkan produk"
                        >
                          <Scale className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {/* Info */}
                      <div
                        onClick={() => onSelectProduct(product)}
                        className="mt-2.5 flex flex-1 cursor-pointer flex-col"
                      >
                        <h3 className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 dark:text-white">
                          {product.name}
                        </h3>
                        <div className="mt-1 text-[10px] font-medium text-slate-400">
                          {product.brand} · {formatSoldCount(product.soldCount)}
                        </div>
                        <div className="mt-auto flex items-center justify-between gap-1 pt-2">
                          <span className="text-[13px] font-extrabold text-slate-900 dark:text-white">
                            {formatRupiah(product.priceIdr)}
                          </span>
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[9px] font-extrabold text-[#1C8BE3] dark:bg-sky-950/60 dark:text-sky-300">
                            Shopee
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {hasMore && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="w-full rounded-full border border-sky-200 bg-white py-2.5 text-xs font-extrabold text-[#1C8BE3] shadow-xs transition hover:bg-sky-50 dark:border-slate-800 dark:bg-slate-900 dark:text-sky-400"
                >
                  Muat lagi ({filtered.length - visibleCount} lainnya)
                </button>
              )}
            </>
          )}
        </section>

        {/* Solusi Digital Promo Card */}
        <section className="px-4">
          <div className="relative flex flex-col justify-between gap-4 overflow-hidden rounded-2xl bg-gradient-to-r from-[#2B9CF0] to-[#0E74D1] p-4 text-white shadow-md shadow-sky-500/20 dark:from-[#176AA8] dark:to-[#6B581A] md:flex-row md:items-center md:rounded-3xl md:p-6">
            <div className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full bg-[#F4C542]/35 blur-2xl" />
            <div>
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-sky-100 md:text-[11px]">
                SOLUSI DIGITAL TEKNOTEMU
              </span>
              <h3 className="mt-1 text-sm font-extrabold md:text-lg">
                Butuh Tools AI atau Website Custom?
              </h3>
              <p className="mt-1 text-[11px] leading-relaxed text-sky-100 md:text-xs">
                Sistem katalog, dashboard, landing page, hingga tools kerja rapi sesuai alur timmu.
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={onGoToDigital}
                className="inline-flex flex-1 items-center justify-center gap-1 rounded-full bg-white px-4 py-2 text-[11px] font-extrabold text-[#0E74D1] shadow-xs md:flex-none md:px-5 md:py-2.5 md:text-xs"
              >
                Lihat Tools & Web
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <a
                href="mailto:teknotemu.team@gmail.com"
                className="inline-flex items-center justify-center gap-1 rounded-full bg-white/20 px-3.5 py-2 text-[11px] font-bold text-white md:px-4 md:py-2.5 md:text-xs"
              >
                <Mail className="h-3.5 w-3.5" />
                Kontak
              </a>
            </div>
          </div>
        </section>
        </div>
      </div>

      {/* Floating Compare Pill */}
      {comparedProducts.length > 0 && (
        <div className="fixed bottom-[72px] left-1/2 z-30 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-full bg-[#0E74D1]/95 p-2 pl-3 text-white shadow-xl backdrop-blur-md md:bottom-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#0E74D1]">
                <Scale className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[11px] font-bold">
                {comparedProducts.length} produk siap dibanding
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={clearCompare}
                className="rounded-full px-2 py-1 text-[10px] font-semibold text-sky-100 hover:bg-white/15"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={onGoToCompare}
                className="rounded-full bg-white px-3.5 py-1.5 text-[11px] font-extrabold text-[#0E74D1]"
              >
                Bandingkan →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
