import { useMemo, useState } from 'react';
import {
  ChevronRight,
  ExternalLink,
  FileText,
  Mail,
  Moon,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { formatRupiah, formatSoldCount } from '../lib/format';
import { ITEM_TYPE_META, isDigitalItem, type Product } from '../types';

interface ToolsStoreViewProps {
  darkMode: boolean;
  onToggleTheme: () => void;
  onSelectProduct: (product: Product) => void;
}

type DigitalFilter = 'all' | 'tool' | 'website' | 'digital';

export function ToolsStoreView({
  darkMode,
  onToggleTheme,
  onSelectProduct,
}: ToolsStoreViewProps) {
  const { products } = useData();
  const [filter, setFilter] = useState<DigitalFilter>('all');
  const [freeOnly, setFreeOnly] = useState(false);
  const [search, setSearch] = useState('');

  const digitalItems = useMemo(
    () => products.filter((p) => p.status === 'published' && isDigitalItem(p)),
    [products]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return digitalItems.filter((p) => {
      if (filter !== 'all' && p.itemType !== filter) return false;
      if (freeOnly && p.priceIdr > 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.spec.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [digitalItems, filter, freeOnly, search]);

  return (
    <div className="pb-24 md:pb-14">
      {/* === STICKY TOP BRAND + SEARCH BAR === */}
      <div className="sticky top-0 z-30 bg-gradient-to-b from-[#2B9CF0] to-[#1E8EE5] px-4 pb-3 pt-3.5 text-white shadow-xs md:static md:bg-gradient-to-b md:from-[#1E8EE5] md:to-[#1E8EE5] md:pb-3 md:pt-5 md:shadow-none">
        <div className="mx-auto max-w-6xl md:px-2">
          <div className="flex items-center justify-between md:hidden">
            <div className="flex items-center gap-2.5">
              <img
                src="/icons/mascot.png"
                alt="TeknoTemu"
                className="h-9 w-9 rounded-full bg-white object-cover shadow-sm ring-2 ring-white/80"
              />
              <div>
                <h1 className="text-base font-extrabold leading-none">Tools & Digital</h1>
                <p className="mt-0.5 text-[10px] text-sky-100">
                  Tools AI, Website & Produk Digital TeknoTemu
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white"
              aria-label="Ganti tema"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-200" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          {/* White Pill Search */}
          <div className="relative mt-3 md:mx-auto md:mt-0 md:max-w-2xl">
            <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400 md:top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari tools AI, website, Notion, skill Claude..."
              className="w-full rounded-full bg-white py-2.5 pl-10 pr-9 text-xs font-medium text-slate-800 shadow-md outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-sky-400 md:py-3 md:text-sm"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-2.5 text-slate-400 md:top-3"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* === SCROLLABLE PILL SUB-TABS === */}
      <div className="bg-gradient-to-b from-[#1E8EE5] to-[#0E74D1] px-4 pb-8 pt-1 text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:justify-center md:px-2">
          {[
            { id: 'all' as const, label: 'Semua' },
            { id: 'tool' as const, label: 'Tools AI' },
            { id: 'website' as const, label: 'Website' },
            { id: 'digital' as const, label: 'Digital' },
          ].map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
                  active
                    ? 'bg-white text-[#0E74D1] shadow-sm'
                    : 'bg-white/20 text-white hover:bg-white/30'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setFreeOnly((v) => !v)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-[11px] font-bold transition ${
              freeOnly
                ? 'bg-emerald-400 text-slate-950 shadow-sm'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            Gratis
          </button>
        </div>
      </div>

      {/* === OVERLAPPING CURVED SURFACE === */}
      <div className="relative z-10 -mt-4 rounded-t-[28px] bg-[#F4F7FB] px-4 pt-5 md:pt-7 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl space-y-4 md:space-y-6 md:px-2">
        {/* Highlight Banner (like Screen 5's Special Offers card, in TeknoTemu Sky Blue) */}
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-gradient-to-r from-[#2B9CF0] to-[#0E74D1] p-4 text-white shadow-md shadow-sky-500/20">
          <div className="space-y-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-100">
              KARYA AI & STUDIO
            </span>
            <h2 className="text-sm font-extrabold leading-snug">
              Tools, Website & Template Siap Pakai
            </h2>
            <p className="text-[11px] text-sky-100">
              Sekali beli atau gratis unduh langsung.
            </p>
          </div>
          <a
            href="mailto:hello@teknotemu.id?subject=Custom%20Tools%20%26%20Website"
            className="shrink-0 rounded-full bg-white px-3.5 py-2 text-[11px] font-extrabold text-sky-700 shadow-sm"
          >
            Order Custom →
          </a>
        </div>

        {/* Product List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
              Belum ada produk yang cocok.
            </p>
            <button
              type="button"
              onClick={() => {
                setFilter('all');
                setFreeOnly(false);
                setSearch('');
              }}
              className="mt-3 rounded-full bg-sky-500 px-4 py-2 text-xs font-bold text-white"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
            {filtered.map((item) => {
              const meta = ITEM_TYPE_META[item.itemType];
              return (
                <article
                  key={item.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white p-2.5 shadow-sm transition active:scale-[0.99] dark:border-slate-800 dark:bg-slate-900"
                >
                  <div
                    onClick={() => onSelectProduct(item)}
                    className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-xl bg-[#F4F7FB] dark:bg-slate-800"
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-2 text-center text-xs font-extrabold text-sky-700 dark:text-sky-300">
                        {item.brand || 'TeknoTemu'}
                      </div>
                    )}
                    <span
                      className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-extrabold shadow-xs ${meta.badgeClass}`}
                    >
                      {meta.shortLabel}
                    </span>
                  </div>

                  <div
                    onClick={() => onSelectProduct(item)}
                    className="mt-2.5 flex flex-1 cursor-pointer flex-col"
                  >
                    <h3 className="line-clamp-2 text-xs font-bold leading-snug text-slate-900 dark:text-white">
                      {item.name}
                    </h3>
                    <div className="mt-1 text-[10px] text-slate-400">
                      {formatSoldCount(item.soldCount)}
                    </div>
                    <div className="mt-auto flex items-center justify-between gap-1 pt-2">
                      <span className="text-[13px] font-extrabold text-slate-900 dark:text-white">
                        {formatRupiah(item.priceIdr)}
                      </span>
                      {(item.documentUrl || item.documentName) && (
                        <FileText className="h-3.5 w-3.5 text-emerald-500" />
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5">
                    {item.affiliateUrl ? (
                      <a
                        href={item.affiliateUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1 rounded-full bg-sky-500 py-1.5 text-[10px] font-extrabold text-white transition hover:bg-sky-600"
                      >
                        <span>{meta.ctaLabel}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectProduct(item)}
                        className="w-full rounded-full bg-sky-50 py-1.5 text-[10px] font-extrabold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                      >
                        Lihat Detail
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Custom Project Footer Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs font-extrabold text-slate-900 dark:text-white">
            Punya ide tools AI atau website khusus?
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
            Diskusikan langsung kebutuhan aplikasi atau landing page bisnismu bareng TeknoTemu.
          </p>
          <a
            href="mailto:teknotemu.team@gmail.com?subject=Konsultasi%20Custom%20Project"
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1C8BE3] py-2.5 text-xs font-bold text-white md:w-auto md:px-6"
          >
            <Mail className="h-3.5 w-3.5" />
            Hubungi TeknoTemu
            <ChevronRight className="h-3.5 w-3.5" />
          </a>
        </div>
        </div>
      </div>
    </div>
  );
}
