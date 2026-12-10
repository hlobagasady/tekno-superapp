import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Cpu,
  HardDrive,
  Laptop,
  LayoutGrid,
  Mail,
  Monitor,
  Moon,
  Mouse,
  Plug,
  Printer,
  Scale,
  Smartphone,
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
    eyebrow: 'WORKSPACE ESSENTIALS',
    title: 'Perangkat Ruang Kerja Lebih Rapi',
    cta: 'Lihat Setup WFH',
    collection: 'WFH',
    image: '/assets/hero/hero.jpeg',
  },
  {
    eyebrow: 'GAMING SETUP',
    title: 'Upgrade Setup Sesuai Budget',
    cta: 'Jelajahi Gaming',
    collection: 'Gaming',
    image: '/assets/hero/hero2.jfif',
  },
  {
    eyebrow: 'TECH PICKS',
    title: 'Bandingkan Spek Sebelum Beli',
    cta: 'Temukan Pilihan',
    collection: '',
    image: '/assets/hero/hero3.jfif',
  },
  {
    eyebrow: 'SMART LIVING',
    title: 'Gadget Praktis Harianmu',
    cta: 'Pilihan Mahasiswa',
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
  const { products, categories, collections, compareIds, toggleCompare, clearCompare } = useData();

  const [heroIdx, setHeroIdx] = useState(0);
  const [heroPaused, setHeroPaused] = useState(false);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('');
  const [activeCollection, setActiveCollection] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    if (heroPaused) return;
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 4800);
    return () => clearInterval(timer);
  }, [heroPaused]);

  const nextHero = () => setHeroIdx((prev) => (prev + 1) % HERO_SLIDES.length);
  const prevHero = () =>
    setHeroIdx((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);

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
  const activeSlide = HERO_SLIDES[heroIdx];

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
      <div className="sticky top-0 z-30 bg-gradient-to-b from-[#2B9CF0] to-[#1E8EE5] px-4 pb-3 pt-3.5 text-white shadow-xs dark:from-[#176AA8] dark:to-[#0F4F86] md:top-[59px] md:-mt-px md:bg-none md:bg-[#1C8BE3] md:pb-3.5 md:pt-2.5 md:shadow-none md:dark:bg-[#0F4F86]">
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

      {/* === SCROLLABLE INTERACTIVE HERO BANNER ZONE === */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#1E8EE5] to-[#0E74D1] px-4 pb-10 pt-3 text-white dark:from-[#176AA8] dark:to-[#0A3F70] md:pb-12 md:pt-4">
        <div className="pointer-events-none absolute -right-16 top-12 h-12 w-[62%] -rotate-12 rounded-full bg-[#F4C542]/45 blur-2xl" />
        <div className="pointer-events-none absolute -right-8 top-16 h-1.5 w-[52%] -rotate-12 rounded-full bg-[#F4C542]/80 blur-sm" />
        <div className="mx-auto max-w-6xl md:px-2">
        {/* Interactive Swipe + Tilt + Floating Hero Card */}
        <div
          onMouseEnter={() => setHeroPaused(true)}
          onMouseLeave={() => {
            setHeroPaused(false);
            setTilt({ x: 0, y: 0 });
          }}
          onMouseMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;
            setTilt({ x: nx * 10, y: ny * -10 });
          }}
          onTouchStart={(e) => {
            setHeroPaused(true);
            setTouchStartX(e.touches[0]?.clientX ?? null);
          }}
          onTouchEnd={(e) => {
            const endX = e.changedTouches[0]?.clientX ?? null;
            if (touchStartX !== null && endX !== null) {
              const delta = endX - touchStartX;
              if (delta < -35) nextHero();
              else if (delta > 35) prevHero();
            }
            setTouchStartX(null);
            setHeroPaused(false);
          }}
          className="group relative select-none overflow-hidden rounded-2xl border border-white/25 bg-white/15 p-4 shadow-md backdrop-blur-md transition-transform duration-300 md:rounded-3xl md:p-7"
        >
          {/* Ambient Moving Glow Orb */}
          <div
            className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-white/20 blur-2xl transition-transform duration-500"
            style={{ transform: `translate(${tilt.x * 1.4}px, ${tilt.y * -1.4}px)` }}
          />

          <div className="relative flex items-center justify-between gap-3">
            <div key={`copy-${heroIdx}`} className="animate-hero-fade min-w-0 flex-1 space-y-1.5">
              <span className="inline-flex items-center gap-1.5 text-[9px] font-extrabold uppercase tracking-wider text-sky-100 md:text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F4C542] shadow-[0_0_10px_rgba(244,197,66,0.9)]" />
                {activeSlide.eyebrow}
              </span>
              <h1 className="text-base font-extrabold leading-snug text-white md:text-2xl lg:text-3xl">
                {activeSlide.title}
              </h1>
              <div className="pt-1 md:pt-2">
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
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-extrabold text-sky-600 shadow-sm transition hover:bg-sky-50 active:scale-95 md:px-5 md:py-2.5 md:text-xs"
                >
                  {activeSlide.cta}
                  <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5 md:h-3.5 md:w-3.5" />
                </button>
              </div>
            </div>

            <div
              key={`img-${heroIdx}`}
              onClick={nextHero}
              title="Tap atau geser untuk slide berikutnya"
              className="animate-hero-img relative h-24 w-28 shrink-0 cursor-pointer overflow-hidden rounded-xl border border-white/35 bg-white/10 shadow-lg md:h-40 md:w-60 md:rounded-2xl"
              style={{
                transform: `perspective(600px) rotateY(${tilt.x}deg) rotateX(${tilt.y}deg)`,
              }}
            >
              <img
                src={activeSlide.image}
                alt={activeSlide.title}
                className="h-full w-full object-cover"
              />
            </div>
          </div>

          {/* Interactive Story-Style Progress Dots */}
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              {HERO_SLIDES.map((s, idx) => (
                <button
                  key={s.eyebrow}
                  type="button"
                  onClick={() => setHeroIdx(idx)}
                  aria-label={`Slide ${idx + 1}`}
                  className={`relative h-1.5 overflow-hidden rounded-full transition-all ${
                    idx === heroIdx ? 'w-7 bg-white/35' : 'w-1.5 bg-white/35 hover:bg-white/60'
                  }`}
                >
                  {idx === heroIdx && (
                    <span
                      key={`bar-${heroIdx}-${heroPaused ? 'p' : 'r'}`}
                      className={`absolute inset-0 rounded-full bg-[#F4C542] ${
                        heroPaused ? '' : 'animate-hero-progress'
                      }`}
                    />
                  )}
                </button>
              ))}
            </div>
            <span className="text-[9px] font-semibold text-sky-100/80 md:text-[11px]">Geser / tap foto →</span>
          </div>
        </div>
        </div>
      </div>

      {/* === OVERLAPPING CURVED WHITE/ICE CONTENT SHEET === */}
      <div className="relative z-10 -mt-5 rounded-t-[28px] bg-[#F4F7FB] pt-5 md:pt-7 dark:bg-slate-950">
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
