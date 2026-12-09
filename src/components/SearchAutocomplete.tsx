import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Search, X } from 'lucide-react';
import { formatRupiah } from '../lib/format';
import type { Product } from '../types';

interface SearchAutocompleteProps {
  value: string;
  onChange: (val: string) => void;
  items: Product[];
  onSelectProduct: (product: Product) => void;
  placeholder: string;
  className?: string;
}

export function SearchAutocomplete({
  value,
  onChange,
  items,
  onSelectProduct,
  placeholder,
  className = '',
}: SearchAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  const suggestions = useMemo(() => {
    const q = value.trim().toLowerCase();
    if (!q) return [];
    return items
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.brand.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.spec.toLowerCase().includes(q) ||
          p.categoryNames.some((c) => c.toLowerCase().includes(q))
      )
      .slice(0, 6);
  }, [items, value]);

  useEffect(() => {
    setActiveIdx(-1);
  }, [value]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  const handlePick = (product: Product) => {
    setOpen(false);
    onSelectProduct(product);
  };

  const showDropdown = open && value.trim().length > 0;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-2.5 h-4 w-4 text-slate-400 md:top-3.5" />
      <input
        type="text"
        value={value}
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
        }}
        onKeyDown={(e) => {
          if (!showDropdown || suggestions.length === 0) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActiveIdx((i) => (i + 1) % suggestions.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActiveIdx((i) => (i <= 0 ? suggestions.length - 1 : i - 1));
          } else if (e.key === 'Enter' && activeIdx >= 0 && suggestions[activeIdx]) {
            e.preventDefault();
            handlePick(suggestions[activeIdx]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        placeholder={placeholder}
        className="w-full rounded-full bg-white py-2.5 pl-10 pr-9 text-xs font-medium text-slate-800 shadow-md shadow-sky-900/15 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-white/80 md:py-3 md:text-sm"
        autoComplete="off"
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange('');
            setOpen(false);
          }}
          className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 md:top-3.5"
          aria-label="Hapus pencarian"
        >
          <X className="h-4 w-4" />
        </button>
      )}

      {/* Autosuggest Dropdown */}
      {showDropdown && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-700 dark:bg-slate-900 dark:text-white">
          {suggestions.length === 0 ? (
            <div className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
              Tidak ada hasil untuk "<span className="font-bold">{value}</span>"
            </div>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {suggestions.map((item, idx) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handlePick(item);
                    }}
                    className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition ${
                      idx === activeIdx
                        ? 'bg-sky-50 dark:bg-slate-800'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        className="h-10 w-10 shrink-0 rounded-xl bg-slate-100 object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-[10px] font-extrabold text-[#1C8BE3] dark:bg-sky-950/60">
                        {(item.brand || 'TT').slice(0, 3).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                        {item.name}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {item.brand || 'TeknoTemu'} · {item.category}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className="text-xs font-extrabold text-[#1C8BE3] dark:text-sky-400">
                        {formatRupiah(item.priceIdr)}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-slate-400" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
