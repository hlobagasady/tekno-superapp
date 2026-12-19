import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  FileText,
  Link2,
  Mail,
  Play,
  Scale,
  ShieldAlert,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import {
  copyToClipboard,
  formatRupiah,
  formatSoldCount,
  getProductShareUrl,
  sanitizeRichHtml,
  stripHtml,
} from '../lib/format';
import { ITEM_TYPE_META, isDigitalItem, type Product } from '../types';

interface ProductDetailSheetProps {
  product: Product | null;
  onSelectProduct: (product: Product) => void;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function ProductDetailSheet({
  product,
  onSelectProduct,
  onClose,
  onToast,
}: ProductDetailSheetProps) {
  const { products, compareIds, toggleCompare } = useData();
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [showingVideo, setShowingVideo] = useState(false);

  useEffect(() => {
    setActiveMediaIdx(0);
    setShowingVideo(false);
  }, [product?.id]);

  const mediaList = useMemo(() => {
    if (!product) return [];
    return Array.from(new Set([product.imageUrl, ...product.galleryUrls].filter(Boolean)));
  }, [product]);

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter(
        (p) =>
          p.status === 'published' &&
          p.id !== product.id &&
          p.itemType === product.itemType &&
          (p.category === product.category || p.categoryNames.includes(product.category))
      )
      .slice(0, 4);
  }, [product, products]);

  if (!product) return null;

  const isCompared = compareIds.includes(product.id);
  const isDigital = isDigitalItem(product);
  const typeMeta = ITEM_TYPE_META[product.itemType];
  const currentImg = mediaList[activeMediaIdx] ?? mediaList[0] ?? '';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm md:p-6">
      <div className="flex h-full w-full flex-col bg-white shadow-2xl md:h-auto md:max-h-[90vh] md:max-w-4xl md:overflow-hidden md:rounded-3xl dark:bg-slate-950">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto pb-6">
          <div className="md:grid md:grid-cols-12 md:gap-6 md:p-6">
          {/* Top Gallery Area with Floating Circular Controls */}
          <div className="relative bg-[#F4F7FB] pb-4 pt-3 md:col-span-5 md:rounded-2xl md:p-4 dark:bg-slate-900">
            <div className="flex items-center justify-between px-4">
              <button
                type="button"
                onClick={onClose}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm dark:bg-slate-800 dark:text-slate-200"
                aria-label="Kembali"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const url = getProductShareUrl(product.slug || product.id);
                    const ok = await copyToClipboard(url);
                    onToast(ok ? 'Link produk disalin!' : 'Gagal menyalin link.');
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm transition hover:text-[#1C8BE3] dark:bg-slate-800 dark:text-slate-200"
                  aria-label="Salin link produk"
                  title="Salin link produk"
                >
                  <Link2 className="h-4 w-4" />
                </button>

                {!isDigital && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = toggleCompare(product.id);
                      onToast(res.message);
                    }}
                    className={`flex h-9 w-9 items-center justify-center rounded-full shadow-sm transition ${
                      isCompared
                        ? 'bg-sky-500 text-white'
                        : 'bg-white text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                    aria-label="Bandingkan"
                  >
                    <Scale className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Main Media */}
            <div className="mx-auto mt-2 aspect-square max-h-72 w-full max-w-[290px] overflow-hidden rounded-2xl bg-white shadow-sm dark:bg-slate-800">
              {showingVideo && product.videoUrl ? (
                <video
                  src={product.videoUrl}
                  poster={currentImg || undefined}
                  controls
                  autoPlay
                  className="h-full w-full bg-black object-contain"
                />
              ) : currentImg ? (
                <img src={currentImg} alt={product.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-2xl font-extrabold text-sky-700/70 dark:text-sky-300">
                  {product.brand || 'TeknoTemu'}
                </div>
              )}
            </div>

            {/* Centered Thumbnail Strip (Screen 6) */}
            {(mediaList.length > 1 || product.videoUrl) && (
              <div className="mt-3 flex justify-center gap-2 overflow-x-auto px-4">
                {mediaList.map((url, idx) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => {
                      setShowingVideo(false);
                      setActiveMediaIdx(idx);
                    }}
                    className={`h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition ${
                      !showingVideo && activeMediaIdx === idx
                        ? 'border-sky-500 shadow-sm'
                        : 'border-transparent opacity-65'
                    }`}
                  >
                    <img src={url} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
                {product.videoUrl && (
                  <button
                    type="button"
                    onClick={() => setShowingVideo(true)}
                    className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border-2 bg-slate-900 text-white ${
                      showingVideo ? 'border-sky-500' : 'border-transparent opacity-80'
                    }`}
                  >
                    <Play className="h-4 w-4 fill-white" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Product Details */}
          <div className="space-y-4 px-4 pt-4 md:col-span-7 md:px-0 md:pt-0">
            <div>
              {(isDigital || product.isTop) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {isDigital && (
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${typeMeta.badgeClass}`}>
                      {typeMeta.label}
                    </span>
                  )}
                  {product.isTop && (
                    <span className="rounded-full bg-sky-500 px-2.5 py-0.5 text-[10px] font-extrabold text-white">
                      TOP PILIHAN
                    </span>
                  )}
                </div>
              )}

              <h1 className="mt-2 text-lg font-extrabold leading-snug text-slate-900 dark:text-white">
                {product.name}
              </h1>
              <p className="mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {product.brand || 'TeknoTemu'} · {formatSoldCount(product.soldCount)}
              </p>

              <div className="mt-3 flex items-center gap-2.5">
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatRupiah(product.priceIdr)}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  <CheckCircle2 className="h-3 w-3" />
                  Tersedia
                </span>
              </div>
            </div>

            {/* Specs Card */}
            <div className="rounded-2xl bg-[#F4F7FB] p-3.5 dark:bg-slate-900">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Spesifikasi & Detail
              </div>
              {stripHtml(product.spec) ? (
                <div
                  className="rich-content mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200"
                  dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(product.spec) }}
                />
              ) : (
                <p className="mt-1.5 text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                  Spesifikasi lengkap tersedia di halaman tujuan.
                </p>
              )}
            </div>

            {/* Document Download */}
            {(product.documentUrl || product.documentName) && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900/50 dark:bg-emerald-950/30">
                <div className="flex min-w-0 items-center gap-2.5">
                  <FileText className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                      {product.documentName || 'Dokumen Lampiran'}
                    </div>
                    <div className="text-[10px] text-slate-500 dark:text-slate-400">
                      {product.documentUrl ? 'File siap diunduh' : 'Upload file asli di Admin'}
                    </div>
                  </div>
                </div>
                {product.documentUrl && (
                  <a
                    href={product.documentUrl}
                    download={product.documentName || 'dokumen-teknotemu'}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh
                  </a>
                )}
              </div>
            )}

            {/* Affiliate Disclosure */}
            {!isDigital && (
              <div className="flex items-start gap-2 rounded-2xl bg-sky-50/80 p-3 text-[11px] leading-relaxed text-sky-900 dark:bg-slate-900 dark:text-slate-300">
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                <span>
                  Harga dan stok dapat berubah. 
                </span>
              </div>
            )}

            {/* Related Products */}
            {related.length > 0 && (
              <div className="space-y-2.5 pt-1">
                <h2 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Rekomendasi Sejenis
                </h2>
                <div className="grid grid-cols-2 gap-2.5 md:grid-cols-4">
                  {related.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveMediaIdx(0);
                        setShowingVideo(false);
                        onSelectProduct(item);
                      }}
                      className="flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-[#F4F7FB] p-2 text-left dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="aspect-square w-full overflow-hidden rounded-xl bg-white dark:bg-slate-800">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs font-bold text-sky-600">
                            {item.brand}
                          </div>
                        )}
                      </div>
                      <div className="mt-2 line-clamp-2 text-[11px] font-bold text-slate-900 dark:text-white">
                        {item.name}
                      </div>
                      <div className="mt-1 text-xs font-extrabold text-sky-600 dark:text-sky-400">
                        {formatRupiah(item.priceIdr)}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {/* Custom Project CTA Card */}
            <div className="rounded-2xl border border-slate-200 bg-[#F4F7FB] p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                Punya ide tools AI atau website khusus?
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                Diskusikan langsung kebutuhan aplikasi atau landing page bisnismu bareng TeknoTemu.
              </p>
              <a
                href={`mailto:teknotemu.team@gmail.com?subject=${encodeURIComponent(`Tanya ${product.name} / Custom Project`)}`}
                className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1C8BE3] py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0E74D1]"
              >
                <Mail className="h-3.5 w-3.5" />
                Hubungi TeknoTemu
                <ChevronRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
          </div>
        </div>

        {/* Sticky Pill Action Bar (Screen 6 pattern) */}
        <div className="sticky bottom-0 flex items-center gap-2 border-t border-slate-100 bg-white/95 p-3 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/95">
          {!isDigital && (
            <button
              type="button"
              onClick={() => {
                const res = toggleCompare(product.id);
                onToast(res.message);
              }}
              className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-4 py-3 text-xs font-extrabold transition ${
                isCompared
                  ? 'border-sky-500 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300'
                  : 'border-slate-200 bg-white text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <Scale className="h-4 w-4" />
              {isCompared ? 'Dipilih' : '+ Banding'}
            </button>
          )}

          {product.affiliateUrl && (
            <a
              href={product.affiliateUrl}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-sky-500 px-4 py-3 text-xs font-extrabold text-white shadow-md shadow-sky-500/25 transition hover:bg-sky-600"
            >
              <span>{typeMeta.ctaLabel}</span>
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
