import { useMemo, useState } from 'react';
import {
  Award,
  Bookmark,
  Copy,
  ExternalLink,
  Eye,
  Flame,
  Plus,
  Scale,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import {
  formatRupiah,
  formatShortDate,
  formatSoldCount,
  sanitizeRichHtml,
  stripHtml,
} from '../lib/format';
import type { Product } from '../types';

interface CompareViewProps {
  onSelectProduct: (product: Product) => void;
  onToast: (msg: string) => void;
}

export function CompareView({ onSelectProduct, onToast }: CompareViewProps) {
  const {
    products,
    compareIds,
    compareLists,
    setCompareIds,
    clearCompare,
    saveCompareList,
    deleteCompareList,
  } = useData();

  const [addingId, setAddingId] = useState('');
  const [showSave, setShowSave] = useState(false);
  const [saveTitle, setSaveTitle] = useState('');
  const [saveNotes, setSaveNotes] = useState('');

  const publishedProducts = useMemo(
    () => products.filter((p) => p.status === 'published' && p.itemType === 'product'),
    [products]
  );

  const selected = useMemo(
    () => compareIds.map((id) => products.find((p) => p.id === id)).filter(Boolean) as Product[],
    [compareIds, products]
  );

  const paidPrices = selected.filter((p) => p.priceIdr > 0).map((p) => p.priceIdr);
  const lowestPrice = paidPrices.length >= 2 ? Math.min(...paidPrices) : null;
  const highestSold =
    selected.length >= 2 ? Math.max(...selected.map((p) => p.soldCount)) : null;

  const handleAddProduct = (id: string) => {
    if (!id) return;
    if (compareIds.length >= 4) {
      onToast('Maksimal 4 produk sekaligus.');
      return;
    }
    setCompareIds([...compareIds, id]);
    setAddingId('');
  };

  const handleRemove = (id: string) => {
    setCompareIds(compareIds.filter((cid) => cid !== id));
  };

  const handleQuickPreset = () => {
    const laptops = publishedProducts
      .filter((p) => p.category === 'Laptop & Komputer')
      .slice(0, 3);
    const chosen = laptops.length >= 2 ? laptops : publishedProducts.slice(0, 3);
    setCompareIds(chosen.map((p) => p.id));
    onToast(`Memuat ${chosen.length} produk untuk dibandingkan!`);
  };

  const handleCopySummary = async () => {
    if (selected.length === 0) return;
    const text = [
      '📊 PERBANDINGAN PRODUK — TeknoTemu',
      '----------------------------------',
      ...selected.map((p, i) =>
        [
          `${i + 1}. ${p.name} (${p.brand || 'TeknoTemu'})`,
          `   • Harga: ${formatRupiah(p.priceIdr)} | ${formatSoldCount(p.soldCount)}`,
          `   • Spek: ${stripHtml(p.spec) || '-'}`,
          p.affiliateUrl ? `   • Link: ${p.affiliateUrl}` : '',
        ]
          .filter(Boolean)
          .join('\n')
      ),
    ].join('\n\n');

    try {
      await navigator.clipboard.writeText(text);
      onToast('Ringkasan perbandingan disalin!');
    } catch {
      onToast('Gagal menyalin otomatis.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selected.length < 2) return;
    await saveCompareList(
      saveTitle || selected.map((p) => p.brand || p.name.split(' ')[0]).join(' vs '),
      saveNotes
    );
    setSaveTitle('');
    setSaveNotes('');
    setShowSave(false);
    onToast('Daftar perbandingan disimpan!');
  };

  return (
    <div className="pb-24 md:pb-14">
      {/* TeknoTemu Bright Sky-Blue Header */}
      <div className="bg-gradient-to-b from-[#2B9CF0] via-[#1C8BE3] to-[#0E74D1] px-4 pb-8 pt-4 text-white dark:from-[#176AA8] dark:via-[#0F4F86] dark:to-[#0A3F70] md:pb-10 md:pt-6">
        <div className="mx-auto flex max-w-6xl items-start justify-between gap-2 md:px-2">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-100">
              PERBANDINGAN PRODUK
            </span>
            <h1 className="mt-0.5 text-lg font-extrabold text-white md:text-2xl">
              Bandingkan Pilihanmu
            </h1>
            <p className="text-xs text-sky-100 md:text-sm">
              Lihat hingga 4 produk dalam satu layar sebelum klik beli.
            </p>
          </div>

          {selected.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              aria-label="Hapus semua produk dari perbandingan"
              title="Hapus semua"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white/20 px-3 py-2 text-[11px] font-bold text-white hover:bg-white/30"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hapus Semua
            </button>
          )}
        </div>
      </div>

      {/* Curved Content Sheet */}
      <div className="relative z-10 -mt-4 rounded-t-[28px] bg-[#F4F7FB] px-4 pt-5 md:pt-7 dark:bg-slate-950">
        <div className="mx-auto max-w-6xl space-y-4 md:space-y-6 md:px-2">

      {/* Quick Add Picker */}
      {selected.length < 4 && (
        <div className="w-full min-w-0">
          <select
            value={addingId}
            onChange={(e) => handleAddProduct(e.target.value)}
            className="w-full min-w-0 max-w-full truncate rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 shadow-sm outline-none focus:border-sky-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="">+ Tambah produk untuk dibandingkan ({selected.length}/4)...</option>
            {publishedProducts.map((p) => {
              const shortName = p.name.length > 55 ? `${p.name.slice(0, 55)}…` : p.name;
              return (
                <option key={p.id} value={p.id} disabled={compareIds.includes(p.id)}>
                  {shortName} ({formatRupiah(p.priceIdr)})
                </option>
              );
            })}
          </select>
        </div>
      )}

      {/* Action Buttons when >= 2 */}
      {selected.length >= 2 && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Copy className="h-3.5 w-3.5" />
            Salin Ringkasan
          </button>
          <button
            type="button"
            onClick={() => setShowSave((v) => !v)}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-sky-600 py-2.5 text-xs font-bold text-white shadow-sm"
          >
            <Bookmark className="h-3.5 w-3.5" />
            Simpan
          </button>
        </div>
      )}

      {/* Save Form */}
      {showSave && selected.length >= 2 && (
        <form
          onSubmit={handleSave}
          className="space-y-2.5 rounded-2xl border border-sky-200 bg-sky-50/70 p-3.5 dark:border-sky-900/50 dark:bg-sky-950/30"
        >
          <input
            type="text"
            value={saveTitle}
            onChange={(e) => setSaveTitle(e.target.value)}
            placeholder="Judul perbandingan (misal: Laptop Kuliah 7–8 Juta)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <input
            type="text"
            value={saveNotes}
            onChange={(e) => setSaveNotes(e.target.value)}
            placeholder="Catatan singkat (opsional)"
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            className="w-full rounded-xl bg-sky-600 py-2 text-xs font-bold text-white"
          >
            Simpan ke Daftar Tersimpan
          </button>
        </form>
      )}

      {/* Empty State or Swipeable Comparison Cards */}
      {selected.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-sky-300 bg-white p-8 text-center dark:border-sky-900 dark:bg-slate-900">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-100 text-sky-600 dark:bg-sky-950/70 dark:text-sky-400">
            <Scale className="h-6 w-6" />
          </div>
          <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
            Belum ada produk dibandingkan
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tap tombol <strong>Banding</strong> di katalog beranda, pilih lewat dropdown di atas,
            atau coba preset cepat ini.
          </p>
          <button
            type="button"
            onClick={handleQuickPreset}
            className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-sky-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Coba Bandingkan 3 Laptop Pilihan
          </button>
        </div>
      ) : (
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-3 xl:grid-cols-4">
          {selected.map((product) => {
            const isCheapest = lowestPrice !== null && product.priceIdr === lowestPrice;
            const isBestSeller = highestSold !== null && product.soldCount === highestSold && product.soldCount > 0;
            const diff =
              lowestPrice !== null && product.priceIdr > lowestPrice
                ? product.priceIdr - lowestPrice
                : 0;

            return (
              <article
                key={product.id}
                className="relative flex w-60 shrink-0 flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm md:w-full dark:border-slate-800 dark:bg-slate-900"
              >
                <button
                  type="button"
                  onClick={() => handleRemove(product.id)}
                  className="absolute right-2.5 top-2.5 z-10 rounded-full bg-slate-950/60 p-1.5 text-white backdrop-blur-sm hover:bg-rose-600"
                  aria-label={`Hapus ${product.name}`}
                >
                  <X className="h-3.5 w-3.5" />
                </button>

                {/* Cover */}
                <div className="flex h-36 w-full items-center justify-center bg-gradient-to-br from-sky-50 to-sky-100 dark:from-slate-800 dark:to-slate-800/70">
                  {product.imageUrl ? (
                    <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                  ) : (
                    <span className="text-xl font-extrabold text-sky-700/80 dark:text-sky-300">
                      {product.brand || 'TeknoTemu'}
                    </span>
                  )}
                </div>

                {/* Comparison Rows */}
                <div className="flex flex-1 flex-col divide-y divide-slate-100 p-3.5 text-xs dark:divide-slate-800">
                  <div className="pb-3">
                    <div className="mb-1.5 flex flex-wrap gap-1">
                      {isCheapest && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300">
                          <Award className="h-3 w-3" />
                          Paling Hemat
                        </span>
                      )}
                      {isBestSeller && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-300">
                          <Flame className="h-3 w-3" />
                          Terlaris
                        </span>
                      )}
                    </div>
                    <h3 className="line-clamp-2 text-sm font-extrabold leading-snug text-slate-900 dark:text-white">
                      {product.name}
                    </h3>
                  </div>

                  <div className="py-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Harga</div>
                    <div className="mt-0.5 text-base font-extrabold text-sky-600 dark:text-sky-400">
                      {formatRupiah(product.priceIdr)}
                    </div>
                    {diff > 0 && (
                      <div className="text-[10px] font-semibold text-rose-500">
                        +{formatRupiah(diff)} dari termurah
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 py-2.5">
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Merek</div>
                      <div className="mt-0.5 font-bold text-slate-800 dark:text-slate-200">
                        {product.brand || '-'}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-bold uppercase text-slate-400">Terjual</div>
                      <div className="mt-0.5 font-bold text-slate-800 dark:text-slate-200">
                        {formatSoldCount(product.soldCount)}
                      </div>
                    </div>
                  </div>

                  <div className="py-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Kategori</div>
                    <div className="mt-0.5 font-semibold text-slate-700 dark:text-slate-300">
                      {product.categoryNames.join(', ') || product.category || '-'}
                    </div>
                  </div>

                  <div className="flex-1 py-2.5">
                    <div className="text-[10px] font-bold uppercase text-slate-400">Spesifikasi</div>
                    {stripHtml(product.spec) ? (
                      <div
                        className="rich-content mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300"
                        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(product.spec) }}
                      />
                    ) : (
                      <p className="mt-1 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                        Belum ada spesifikasi.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5 pt-3">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 py-2 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Lihat Detail
                    </button>
                    {product.affiliateUrl && (
                      <a
                        href={product.affiliateUrl}
                        target="_blank"
                        rel="sponsored nofollow noopener noreferrer"
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-sky-600 py-2 text-[11px] font-extrabold text-white"
                      >
                        Buka di Aplikasi
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Saved Compare Lists */}
      {compareLists.length > 0 && (
        <section className="space-y-2.5">
          <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Perbandingan Tersimpan ({compareLists.length})
          </h2>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {compareLists.map((preset) => (
              <div
                key={preset.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                    {preset.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {preset.productIds.length} produk · {formatShortDate(preset.createdAt)}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCompareIds(preset.productIds);
                      onToast(`Memuat "${preset.title}"`);
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 dark:bg-sky-950/60 dark:text-sky-300"
                  >
                    <Plus className="h-3 w-3" />
                    Buka
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteCompareList(preset.id)}
                    className="rounded-xl p-1.5 text-slate-400 hover:text-rose-500"
                    aria-label="Hapus"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
        </div>
      </div>
    </div>
  );
}
