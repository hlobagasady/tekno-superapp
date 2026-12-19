import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Archive,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Film,
  Image as ImageIcon,
  Info,
  Layers,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  SlidersHorizontal,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { AdminLoginGate } from './AdminLoginGate';
import { RichTextEditor } from './RichTextEditor';
import { uploadAssetFile } from '../lib/storage';
import { downloadImportTemplateCsv, parseBulkImportFiles } from '../lib/csvImport';
import { copyToClipboard, formatRupiah, getProductShareUrl } from '../lib/format';
import {
  ITEM_TYPE_META,
  STATUS_META,
  type AdminUserRole,
  type ItemType,
  type Product,
  type ProductStatus,
  type SiteServiceItem,
} from '../types';

interface AdminViewProps {
  onBackToSite: () => void;
  onToast: (msg: string) => void;
}

type AdminSubTab = 'dashboard' | 'products' | 'master' | 'users' | 'about';

interface ProductFormState {
  id?: string;
  name: string;
  brand: string;
  itemType: ItemType;
  priceIdr: string;
  soldCount: string;
  categoryNames: string[];
  collectionNames: string[];
  spec: string;
  galleryUrls: string[];
  videoUrl: string;
  documentUrl: string;
  documentName: string;
  affiliateUrl: string;
  isTop: boolean;
  status: ProductStatus;
}

const EMPTY_PRODUCT_FORM: ProductFormState = {
  name: '',
  brand: '',
  itemType: 'product',
  priceIdr: '0',
  soldCount: '0',
  categoryNames: [],
  collectionNames: [],
  spec: '',
  galleryUrls: [],
  videoUrl: '',
  documentUrl: '',
  documentName: '',
  affiliateUrl: '',
  isTop: false,
  status: 'published',
};

export function AdminView({ onBackToSite, onToast }: AdminViewProps) {
  const { user, isAdminAuthenticated, isSupabaseConfigured, provisionAuthUser, signOut } = useAuth();
  const {
    products,
    categories,
    collections,
    siteSettings,
    adminUsers,
    syncStatus,
    syncError,
    upsertProduct,
    bulkAddProducts,
    archiveProduct,
    deleteProduct,
    upsertCategory,
    deleteCategory,
    upsertCollection,
    deleteCollection,
    updateSiteSettings,
    upsertAdminUser,
    deleteAdminUser,
    syncNow,
    resetDemoData,
  } = useData();

  const [subTab, setSubTab] = useState<AdminSubTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Products filter & pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ProductStatus | ''>('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'affiliate' | 'digital'>('all');
  const [catFilter, setCatFilter] = useState('');
  const [page, setPage] = useState(1);
  const perPage = 10;

  // Product modal form
  const [showProductForm, setShowProductForm] = useState(false);
  const [form, setForm] = useState<ProductFormState>(EMPTY_PRODUCT_FORM);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  // Master Data modals
  const [catModal, setCatModal] = useState<{
    open: boolean;
    id?: string;
    name: string;
    description: string;
  }>({ open: false, name: '', description: '' });

  const [colModal, setColModal] = useState<{
    open: boolean;
    id?: string;
    name: string;
    description: string;
    imageUrl: string;
  }>({ open: false, name: '', description: '', imageUrl: '' });

  const [userModal, setUserModal] = useState<{
    open: boolean;
    id?: string;
    name: string;
    email: string;
    password: string;
    role: AdminUserRole;
    isActive: boolean;
  }>({
    open: false,
    name: '',
    email: '',
    password: '',
    role: 'editor',
    isActive: true,
  });
  const [savingUser, setSavingUser] = useState(false);

  // About & Contact settings form
  const [aboutForm, setAboutForm] = useState({
    brandName: siteSettings.brandName,
    tagline: siteSettings.tagline,
    aboutTitle: siteSettings.aboutTitle,
    aboutDescription: siteSettings.aboutDescription,
    email: siteSettings.email,
    whatsapp: siteSettings.whatsapp,
    instagram: siteSettings.instagram,
    threads: siteSettings.threads,
    website: siteSettings.website,
    location: siteSettings.location,
    services: siteSettings.services as SiteServiceItem[],
  });

  useEffect(() => {
    setAboutForm({
      brandName: siteSettings.brandName,
      tagline: siteSettings.tagline,
      aboutTitle: siteSettings.aboutTitle,
      aboutDescription: siteSettings.aboutDescription,
      email: siteSettings.email,
      whatsapp: siteSettings.whatsapp,
      instagram: siteSettings.instagram,
      threads: siteSettings.threads,
      website: siteSettings.website,
      location: siteSettings.location,
      services: siteSettings.services,
    });
  }, [siteSettings]);

  const stats = useMemo(() => {
    const published = products.filter((p) => p.status === 'published').length;
    const affiliate = products.filter((p) => p.itemType === 'product').length;
    const digital = products.filter((p) => p.itemType !== 'product').length;
    return { total: products.length, published, affiliate, digital };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (statusFilter && p.status !== statusFilter) return false;
      if (typeFilter === 'affiliate' && p.itemType !== 'product') return false;
      if (typeFilter === 'digital' && p.itemType === 'product') return false;
      if (catFilter && p.category !== catFilter && !p.categoryNames.includes(catFilter)) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, statusFilter, typeFilter, catFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / perPage));
  const pagedProducts = filteredProducts.slice((page - 1) * perPage, page * perPage);

  if (!isAdminAuthenticated) {
    return <AdminLoginGate onBackToSite={onBackToSite} />;
  }

  const openAddProduct = () => {
    setForm({
      ...EMPTY_PRODUCT_FORM,
      categoryNames: categories[0] ? [categories[0].name] : [],
    });
    setFormError(null);
    setShowProductForm(true);
  };

  const openEditProduct = (p: Product) => {
    setForm({
      id: p.id,
      name: p.name,
      brand: p.brand,
      itemType: p.itemType,
      priceIdr: String(p.priceIdr),
      soldCount: String(p.soldCount),
      categoryNames: p.categoryNames.length > 0 ? p.categoryNames : p.category ? [p.category] : [],
      collectionNames: p.collectionNames,
      spec: p.spec,
      galleryUrls: Array.from(new Set([p.imageUrl, ...p.galleryUrls].filter(Boolean))),
      videoUrl: p.videoUrl,
      documentUrl: p.documentUrl,
      documentName: p.documentName,
      affiliateUrl: p.affiliateUrl,
      isTop: p.isTop,
      status: p.status,
    });
    setFormError(null);
    setShowProductForm(true);
  };

  const toggleMultiValue = (field: 'categoryNames' | 'collectionNames', name: string) => {
    setForm((prev) => {
      const list = prev[field];
      return {
        ...prev,
        [field]: list.includes(name) ? list.filter((x) => x !== name) : [...list, name],
      };
    });
  };

  const handleUploadPhotos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingMedia(true);
    setFormError(null);
    try {
      const remaining = Math.max(0, 12 - form.galleryUrls.length);
      const selectedFiles = Array.from(files).slice(0, remaining);
      const urls: string[] = [];
      for (const file of selectedFiles) {
        const res = await uploadAssetFile(file, 'image', user?.id);
        urls.push(res.url);
      }
      setForm((prev) => ({ ...prev, galleryUrls: [...prev.galleryUrls, ...urls] }));
      onToast(`${urls.length} foto berhasil diupload!`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal upload foto.');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleUploadVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    setFormError(null);
    try {
      const res = await uploadAssetFile(file, 'video', user?.id);
      setForm((prev) => ({ ...prev, videoUrl: res.url }));
      onToast('Video berhasil diupload!');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal upload video.');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleUploadDoc = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    setFormError(null);
    try {
      const res = await uploadAssetFile(file, 'document', user?.id);
      setForm((prev) => ({ ...prev, documentUrl: res.url, documentName: res.fileName }));
      onToast('Dokumen berhasil diupload!');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal upload dokumen.');
    } finally {
      setUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!form.name.trim()) {
      setFormError('Nama produk wajib diisi.');
      return;
    }
    if (form.categoryNames.length === 0) {
      setFormError('Pilih minimal satu kategori.');
      return;
    }

    await upsertProduct({
      id: form.id,
      name: form.name.trim(),
      brand: form.brand.trim(),
      itemType: form.itemType,
      priceIdr: Math.max(0, Number(form.priceIdr) || 0),
      soldCount: Math.max(0, Number(form.soldCount) || 0),
      category: form.categoryNames[0],
      categoryNames: form.categoryNames,
      collectionName: form.collectionNames[0] || '',
      collectionNames: form.collectionNames,
      spec: form.spec.trim(),
      imageUrl: form.galleryUrls[0] || '',
      galleryUrls: form.galleryUrls,
      videoUrl: form.videoUrl.trim(),
      documentUrl: form.documentUrl.trim(),
      documentName: form.documentName.trim(),
      affiliateUrl: form.affiliateUrl.trim(),
      isTop: form.isTop,
      status: form.status,
    });

    setShowProductForm(false);
    onToast(form.id ? 'Produk berhasil diperbarui!' : 'Produk baru berhasil ditambahkan!');
  };

  const handleBulkImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setImporting(true);
    try {
      const parsed = await parseBulkImportFiles(files, user?.id);
      const count = await bulkAddProducts(parsed);
      onToast(`Berhasil import ${count} produk!`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal import CSV.');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  const handleUploadCollectionImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await uploadAssetFile(file, 'image', user?.id);
      setColModal((prev) => ({ ...prev, imageUrl: res.url }));
      onToast('Gambar koleksi berhasil diupload!');
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Gagal upload gambar koleksi.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSaveAbout = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSiteSettings({
      ...aboutForm,
      services: aboutForm.services.filter((s) => s.title.trim() || s.description.trim()),
    });
    onToast('Halaman Tentang & Kontak berhasil diperbarui!');
  };

  const sidebarItems: Array<{ id: AdminSubTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Produk & Digital', icon: Package },
    { id: 'master', label: 'Kategori & Koleksi', icon: Layers },
    { id: 'users', label: 'Kelola Data User', icon: Users },
    { id: 'about', label: 'Tentang & Kontak', icon: Info },
  ];

  return (
    <div className="flex min-h-screen w-full bg-[#F4F7FB] text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* === DESKTOP LEFT SIDEBAR === */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900 lg:flex">
        <div className="space-y-6">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2 pt-1">
            <img
              src="/icons/mascot.png"
              alt="TeknoTemu"
              className="h-10 w-10 rounded-full object-cover shadow-sm ring-2 ring-[#1C8BE3]/30"
            />
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
                TeknoTemu
              </div>
              <div className="text-[11px] font-bold text-[#1C8BE3] dark:text-sky-400">
                Admin Panel (Desktop)
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1">
            <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Menu Utama
            </div>
            {sidebarItems.map((item) => {
              const Icon = item.icon;
              const active = subTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSubTab(item.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                    active
                      ? 'bg-[#1C8BE3] text-white shadow-sm shadow-sky-500/20'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar */}
        <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
            <div className="truncate font-bold text-slate-800 dark:text-slate-200">
              {user ? user.email : 'Mode Demo Lokal'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              {user ? `Supabase Cloud · ${syncStatus}` : 'Penyimpanan lokal'}
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToSite}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Lihat Website Publik
          </button>

          <button
            type="button"
            onClick={async () => {
              await signOut();
              onToast('Berhasil keluar dari Admin.');
            }}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" />
            Keluar Admin
          </button>
        </div>
      </aside>

      {/* === MAIN WORKSPACE (Mobile + Desktop) === */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/95">
          <div className="flex items-center justify-between gap-2 px-4 py-3 lg:px-8 lg:py-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Buka menu admin"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <img
                src="/icons/mascot.png"
                alt="TeknoTemu"
                className="h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-[#1C8BE3]/30 lg:hidden"
              />
              <div className="min-w-0">
                <h1 className="truncate text-base font-extrabold text-slate-900 dark:text-white lg:text-lg">
                  {sidebarItems.find((i) => i.id === subTab)?.label}
                </h1>
                <p className="hidden text-xs text-slate-500 dark:text-slate-400 lg:block">
                  Kelola etalase affiliate, produk digital/website, master data &amp; informasi
                  TeknoTemu
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 lg:gap-2">
              {isSupabaseConfigured && user && (
                <button
                  type="button"
                  onClick={() => void syncNow()}
                  title="Sync Cloud"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 lg:px-3.5"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                  />
                  <span className="hidden sm:inline">Sync Cloud</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSubTab('products');
                  openAddProduct();
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-[#1C8BE3] px-3 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0E74D1] lg:gap-1.5 lg:px-4"
              >
                <Plus className="h-4 w-4" />
                <span className="sm:hidden">Tambah</span>
                <span className="hidden sm:inline">Tambah Produk</span>
              </button>
            </div>
          </div>
        </header>

        {/* Mobile Hamburger Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col justify-between bg-white p-4 shadow-2xl dark:bg-slate-900">
              <div className="space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/icons/mascot.png"
                      alt="TeknoTemu"
                      className="h-9 w-9 rounded-full object-cover ring-2 ring-[#1C8BE3]/30"
                    />
                    <div>
                      <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                        TeknoTemu
                      </div>
                      <div className="text-[11px] font-bold text-[#1C8BE3] dark:text-sky-400">
                        Admin Panel
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <nav className="space-y-1">
                  <div className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                    Menu Utama
                  </div>
                  {sidebarItems.map((item) => {
                    const Icon = item.icon;
                    const active = subTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setSubTab(item.id);
                          setMobileMenuOpen(false);
                        }}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-bold transition ${
                          active
                            ? 'bg-[#1C8BE3] text-white shadow-sm shadow-sky-500/20'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/70">
                  <div className="truncate font-bold text-slate-800 dark:text-slate-200">
                    {user ? user.email : 'Mode Demo Lokal'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {user ? `Supabase Cloud · ${syncStatus}` : 'Penyimpanan lokal'}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onBackToSite();
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Lihat Website Publik
                </button>

                <button
                  type="button"
                  onClick={async () => {
                    setMobileMenuOpen(false);
                    await signOut();
                    onToast('Berhasil keluar dari Admin.');
                  }}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-rose-700 transition hover:bg-rose-100 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Keluar Admin
                </button>
              </div>
            </aside>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-5 p-4 lg:space-y-6 lg:p-8">
          {syncError && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{syncError}</span>
            </div>
          )}

          {/* === TAB 1: DASHBOARD === */}
          {subTab === 'dashboard' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-semibold text-slate-500">Total Item Katalog</div>
                  <div className="mt-1.5 text-3xl font-extrabold text-slate-900 dark:text-white">
                    {stats.total}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-semibold text-slate-500">Produk Affiliate</div>
                  <div className="mt-1.5 text-3xl font-extrabold text-[#1C8BE3]">
                    {stats.affiliate}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-semibold text-slate-500">Tools, Web & Digital</div>
                  <div className="mt-1.5 text-3xl font-extrabold text-indigo-600 dark:text-indigo-400">
                    {stats.digital}
                  </div>
                </div>
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                  <div className="text-xs font-semibold text-slate-500">Kategori / Koleksi</div>
                  <div className="mt-1.5 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">
                    {categories.length} / {collections.length}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Pintasan Cepat Pengelolaan
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Kelola produk affiliate, tambah produk digital/website, atau perbarui halaman
                    Tentang & Kontak.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSubTab('products')}
                    className="rounded-xl bg-[#1C8BE3] px-4 py-2 text-xs font-bold text-white"
                  >
                    Kelola Produk
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubTab('about')}
                    className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Edit Tentang & Kontak
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      resetDemoData();
                      onToast('Data demo TeknoTemu dimuat ulang.');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Demo
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* === TAB 2: PRODUCTS & DIGITAL TABLE === */}
          {subTab === 'products' && (
            <div className="space-y-4">
              {/* Mobile Compact Search + Filter Icon Button */}
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900 md:hidden">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari produk..."
                  className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(true)}
                  aria-label="Filter & Import"
                  className="relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  {(typeFilter !== 'all' || statusFilter !== '' || catFilter !== '') && (
                    <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#1C8BE3] px-1 text-[9px] font-extrabold text-white">
                      {(typeFilter !== 'all' ? 1 : 0) +
                        (statusFilter !== '' ? 1 : 0) +
                        (catFilter !== '' ? 1 : 0)}
                    </span>
                  )}
                </button>
              </div>

              {/* Mobile Filter & Import Popup */}
              {mobileFilterOpen && (
                <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:items-center md:hidden">
                  <div className="w-full max-w-md space-y-4 rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        Filter &amp; Aksi Produk
                      </h3>
                      <button
                        type="button"
                        onClick={() => setMobileFilterOpen(false)}
                        className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <label className="mb-1.5 block text-[11px] font-bold text-slate-500">
                          Tipe Produk
                        </label>
                        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                          {[
                            { id: 'all' as const, label: 'Semua' },
                            { id: 'affiliate' as const, label: 'Affiliate' },
                            { id: 'digital' as const, label: 'Digital' },
                          ].map((tf) => (
                            <button
                              key={tf.id}
                              type="button"
                              onClick={() => {
                                setTypeFilter(tf.id);
                                setPage(1);
                              }}
                              className={`rounded-lg py-2 text-xs font-bold transition ${
                                typeFilter === tf.id
                                  ? 'bg-white text-[#1C8BE3] shadow-xs dark:bg-slate-700 dark:text-sky-400'
                                  : 'text-slate-500 dark:text-slate-400'
                              }`}
                            >
                              {tf.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-500">
                            Status
                          </label>
                          <select
                            value={statusFilter}
                            onChange={(e) => {
                              setStatusFilter(e.target.value as ProductStatus | '');
                              setPage(1);
                            }}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            <option value="">Semua Status</option>
                            <option value="published">Terbit</option>
                            <option value="draft">Draf</option>
                            <option value="archived">Arsip</option>
                          </select>
                        </div>

                        <div>
                          <label className="mb-1 block text-[11px] font-bold text-slate-500">
                            Kategori
                          </label>
                          <select
                            value={catFilter}
                            onChange={(e) => {
                              setCatFilter(e.target.value);
                              setPage(1);
                            }}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          >
                            <option value="">Semua Kategori</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.name}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={downloadImportTemplateCsv}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Download className="h-3.5 w-3.5" />
                          Unduh Template
                        </button>

                        <label className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2.5 text-xs font-bold text-[#0E74D1] dark:border-sky-900/50 dark:bg-sky-950/50 dark:text-sky-300">
                          <FileSpreadsheet className="h-3.5 w-3.5" />
                          <span>{importing ? 'Importing...' : 'Import Data'}</span>
                          <input
                            type="file"
                            multiple
                            accept=".csv,.txt,image/jpeg,image/png,image/webp,video/mp4,video/webm"
                            onChange={handleBulkImport}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setTypeFilter('all');
                          setStatusFilter('');
                          setCatFilter('');
                          setPage(1);
                        }}
                        className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300"
                      >
                        Reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setMobileFilterOpen(false)}
                        className="flex-1 rounded-xl bg-[#1C8BE3] py-2.5 text-xs font-bold text-white"
                      >
                        Terapkan
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Single-Row Desktop Toolbar */}
              <div className="hidden items-center gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900 md:flex">
                <div className="flex shrink-0 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                  {[
                    { id: 'all' as const, label: 'Semua' },
                    { id: 'affiliate' as const, label: 'Affiliate' },
                    { id: 'digital' as const, label: 'Digital' },
                  ].map((tf) => (
                    <button
                      key={tf.id}
                      type="button"
                      onClick={() => {
                        setTypeFilter(tf.id);
                        setPage(1);
                      }}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-bold whitespace-nowrap transition ${
                        typeFilter === tf.id
                          ? 'bg-white text-[#1C8BE3] shadow-xs dark:bg-slate-700 dark:text-sky-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {tf.label}
                    </button>
                  ))}
                </div>

                <input
                  type="text"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari produk..."
                  className="min-w-[140px] flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />

                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value as ProductStatus | '');
                    setPage(1);
                  }}
                  className="shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Status</option>
                  <option value="published">Terbit</option>
                  <option value="draft">Draf</option>
                  <option value="archived">Arsip</option>
                </select>

                <select
                  value={catFilter}
                  onChange={(e) => {
                    setCatFilter(e.target.value);
                    setPage(1);
                  }}
                  className="max-w-[140px] shrink-0 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="">Kategori</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>

                <div className="mx-0.5 h-6 w-px shrink-0 bg-slate-200 dark:bg-slate-700" />

                <button
                  type="button"
                  onClick={downloadImportTemplateCsv}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Download className="h-3.5 w-3.5" />
                  Unduh Template
                </button>

                <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-[#0E74D1] hover:bg-sky-100 dark:border-sky-900/50 dark:bg-sky-950/50 dark:text-sky-300">
                  <FileSpreadsheet className="h-3.5 w-3.5" />
                  <span>{importing ? 'Importing...' : 'Import Data'}</span>
                  <input
                    type="file"
                    multiple
                    accept=".csv,.txt,image/jpeg,image/png,image/webp,video/mp4,video/webm"
                    onChange={handleBulkImport}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Mobile Product Cards */}
              <div className="space-y-3 md:hidden">
                {pagedProducts.map((p) => {
                  const sMeta = STATUS_META[p.status];
                  const tMeta = ITEM_TYPE_META[p.itemType];
                  return (
                    <div
                      key={p.id}
                      className="space-y-3 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
                    >
                      <div className="flex items-start gap-3">
                        {p.imageUrl ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-14 w-14 shrink-0 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-xs font-extrabold text-[#1C8BE3] dark:bg-sky-950/50">
                            {(p.brand || 'TT').slice(0, 3).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="line-clamp-2 text-xs font-extrabold text-slate-900 dark:text-white">
                            {p.name}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            {p.brand} {p.isTop ? '· TOP' : ''} · {p.categoryNames.join(', ')}
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-extrabold text-[#1C8BE3] dark:text-sky-400">
                              {formatRupiah(p.priceIdr)}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tMeta.badgeClass}`}
                            >
                              {tMeta.shortLabel}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${sMeta.badgeClass}`}
                            >
                              {sMeta.label}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800">
                        {p.status === 'published' && (
                          <button
                            type="button"
                            onClick={async () => {
                              const ok = await copyToClipboard(
                                getProductShareUrl(p.slug || p.id)
                              );
                              onToast(
                                ok
                                  ? `Link "${p.name}" disalin!`
                                  : 'Gagal menyalin link produk.'
                              );
                            }}
                            className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-sky-200 px-2.5 py-2 text-[11px] font-bold text-[#0E74D1] dark:border-sky-900/50 dark:text-sky-300"
                          >
                            <Link2 className="h-3.5 w-3.5" />
                            Link
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:text-slate-200"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        {p.status !== 'archived' && (
                          <button
                            type="button"
                            onClick={async () => {
                              await archiveProduct(p.id);
                              onToast(`"${p.name}" diarsipkan.`);
                            }}
                            className="inline-flex items-center justify-center gap-1 rounded-xl border border-amber-200 px-2.5 py-2 text-[11px] font-bold text-amber-700 dark:border-amber-900/50 dark:text-amber-300"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteProduct(p.id);
                            onToast(`"${p.name}" dihapus.`);
                          }}
                          className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 px-2.5 py-2 text-[11px] font-bold text-rose-600 dark:border-rose-900/50 dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Data Table */}
              <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900 md:block">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                      <th className="px-4 py-3">Produk</th>
                      <th className="px-4 py-3">Tipe</th>
                      <th className="px-4 py-3">Kategori</th>
                      <th className="px-4 py-3">Harga</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {pagedProducts.map((p) => {
                      const sMeta = STATUS_META[p.status];
                      const tMeta = ITEM_TYPE_META[p.itemType];
                      return (
                        <tr
                          key={p.id}
                          className="transition hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              {p.imageUrl ? (
                                <img
                                  src={p.imageUrl}
                                  alt={p.name}
                                  className="h-10 w-10 shrink-0 rounded-lg object-cover"
                                />
                              ) : (
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-[10px] font-extrabold text-[#1C8BE3] dark:bg-sky-950/50">
                                  {(p.brand || 'TT').slice(0, 3).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {p.name}
                                </div>
                                <div className="text-[11px] text-slate-500">
                                  {p.brand} {p.isTop ? '· TOP' : ''}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${tMeta.badgeClass}`}
                            >
                              {tMeta.shortLabel}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                            {p.categoryNames.join(', ')}
                          </td>
                          <td className="px-4 py-3 font-extrabold text-slate-900 dark:text-white">
                            {formatRupiah(p.priceIdr)}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${sMeta.badgeClass}`}
                            >
                              {sMeta.label}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {p.status === 'published' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const ok = await copyToClipboard(
                                      getProductShareUrl(p.slug || p.id)
                                    );
                                    onToast(
                                      ok
                                        ? `Link "${p.name}" disalin!`
                                        : 'Gagal menyalin link produk.'
                                    );
                                  }}
                                  title="Salin link produk"
                                  className="inline-flex items-center gap-1 rounded-lg border border-sky-200 px-2.5 py-1.5 font-bold text-[#0E74D1] hover:bg-sky-50 dark:border-sky-900/50 dark:text-sky-300"
                                >
                                  <Link2 className="h-3 w-3" />
                                  Link
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => openEditProduct(p)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                              >
                                <Pencil className="h-3 w-3" />
                                Edit
                              </button>
                              {p.status !== 'archived' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await archiveProduct(p.id);
                                    onToast(`"${p.name}" diarsipkan.`);
                                  }}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 px-2.5 py-1.5 font-bold text-amber-700 hover:bg-amber-50 dark:border-amber-900/50 dark:text-amber-300"
                                >
                                  <Archive className="h-3 w-3" />
                                  Arsip
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteProduct(p.id);
                                  onToast(`"${p.name}" dihapus.`);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400"
                              >
                                <Trash2 className="h-3 w-3" />
                                Hapus
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="flex flex-col items-center justify-between gap-2.5 sm:flex-row">
                  <span className="text-xs text-slate-500">
                    Menampilkan {pagedProducts.length} dari {filteredProducts.length} item
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
                    >
                      Sebelumnya
                    </button>
                    <span className="whitespace-nowrap px-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      Hal {page} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
                    >
                      Berikutnya
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* === TAB 3: MASTER DATA (2-COLUMN DESKTOP GRID) === */}
          {subTab === 'master' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Categories */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Kategori ({categories.length})
                    </h2>
                    <p className="text-xs text-slate-500">Dipakai untuk filter katalog produk</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCatModal({ open: true, name: '', description: '' })}
                    className="inline-flex items-center gap-1 rounded-xl bg-[#1C8BE3] px-3 py-2 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {categories.map((cat) => (
                    <div key={cat.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {cat.name}
                        </div>
                        {cat.description && (
                          <div className="truncate text-[11px] text-slate-500">
                            {cat.description}
                          </div>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setCatModal({
                              open: true,
                              id: cat.id,
                              name: cat.name,
                              description: cat.description,
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1C8BE3]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await deleteCategory(cat.id);
                            onToast(res.message);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Collections */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      Koleksi Pilihan ({collections.length})
                    </h2>
                    <p className="text-xs text-slate-500">Kartu koleksi di halaman Beranda</p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setColModal({ open: true, name: '', description: '', imageUrl: '' })
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-[#1C8BE3] px-3 py-2 text-xs font-bold text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah
                  </button>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {collections.map((col) => (
                    <div key={col.id} className="flex items-center justify-between gap-2 py-2.5">
                      <div className="flex min-w-0 items-center gap-3">
                        {col.imageUrl ? (
                          <img
                            src={col.imageUrl}
                            alt={col.name}
                            className="h-10 w-10 shrink-0 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-[10px] font-extrabold text-[#1C8BE3]">
                            {col.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {col.name}
                          </div>
                          <div className="truncate text-[11px] text-slate-500">
                            {col.description || 'Tanpa deskripsi'}
                          </div>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setColModal({
                              open: true,
                              id: col.id,
                              name: col.name,
                              description: col.description,
                              imageUrl: col.imageUrl,
                            })
                          }
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#1C8BE3]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await deleteCollection(col.id);
                            onToast(res.message);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* === TAB 4: TENTANG & KONTAK EDITOR === */}
          {subTab === 'about' && (
            <form
              onSubmit={handleSaveAbout}
              className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Kelola Halaman "Tentang" & Kontak Publik
                  </h2>
                  <p className="text-xs text-slate-500">
                    Perubahan di sini otomatis langsung tampil di tab <strong>Tentang</strong> pada
                    aplikasi mobile publik.
                  </p>
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C8BE3] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#0E74D1]"
                >
                  <Save className="h-4 w-4" />
                  Simpan Perubahan
                </button>
              </div>

              {/* Brand & Story */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Nama Brand
                  </label>
                  <input
                    type="text"
                    required
                    value={aboutForm.brandName}
                    onChange={(e) => setAboutForm({ ...aboutForm, brandName: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tagline Singkat
                  </label>
                  <input
                    type="text"
                    value={aboutForm.tagline}
                    onChange={(e) => setAboutForm({ ...aboutForm, tagline: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Judul Bagian Tentang
                  </label>
                  <input
                    type="text"
                    value={aboutForm.aboutTitle}
                    onChange={(e) => setAboutForm({ ...aboutForm, aboutTitle: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Lokasi
                  </label>
                  <input
                    type="text"
                    value={aboutForm.location}
                    onChange={(e) => setAboutForm({ ...aboutForm, location: e.target.value })}
                    placeholder="Indonesia"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Deskripsi / Cerita TeknoTemu
                  </label>
                  <textarea
                    rows={4}
                    value={aboutForm.aboutDescription}
                    onChange={(e) =>
                      setAboutForm({ ...aboutForm, aboutDescription: e.target.value })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Contact Fields */}
              <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Informasi Kontak & Media Sosial
                </h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Email Kontak
                    </label>
                    <input
                      type="email"
                      value={aboutForm.email}
                      onChange={(e) => setAboutForm({ ...aboutForm, email: e.target.value })}
                      placeholder="hello@teknotemu.id"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Nomor WhatsApp (Format 628xxx)
                    </label>
                    <input
                      type="text"
                      value={aboutForm.whatsapp}
                      onChange={(e) => setAboutForm({ ...aboutForm, whatsapp: e.target.value })}
                      placeholder="6281234567890"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Instagram
                    </label>
                    <input
                      type="text"
                      value={aboutForm.instagram}
                      onChange={(e) => setAboutForm({ ...aboutForm, instagram: e.target.value })}
                      placeholder="@teknotemu"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Threads
                    </label>
                    <input
                      type="text"
                      value={aboutForm.threads}
                      onChange={(e) => setAboutForm({ ...aboutForm, threads: e.target.value })}
                      placeholder="@teknotemu"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                      Website / Link Utama
                    </label>
                    <input
                      type="text"
                      value={aboutForm.website}
                      onChange={(e) => setAboutForm({ ...aboutForm, website: e.target.value })}
                      placeholder="https://teknotemu.id"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                  </div>
                </div>
              </div>

              {/* Services List Editor */}
              <div className="space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Daftar Layanan / Fokus TeknoTemu
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setAboutForm((prev) => ({
                        ...prev,
                        services: [...prev.services, { title: '', description: '' }],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Tambah Poin
                  </button>
                </div>

                <div className="space-y-2.5">
                  {aboutForm.services.map((srv, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="grid flex-1 grid-cols-1 gap-2 md:grid-cols-2">
                        <input
                          type="text"
                          value={srv.title}
                          onChange={(e) =>
                            setAboutForm((prev) => ({
                              ...prev,
                              services: prev.services.map((s, i) =>
                                i === idx ? { ...s, title: e.target.value } : s
                              ),
                            }))
                          }
                          placeholder="Judul layanan"
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <input
                          type="text"
                          value={srv.description}
                          onChange={(e) =>
                            setAboutForm((prev) => ({
                              ...prev,
                              services: prev.services.map((s, i) =>
                                i === idx ? { ...s, description: e.target.value } : s
                              ),
                            }))
                          }
                          placeholder="Penjelasan singkat"
                          className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setAboutForm((prev) => ({
                            ...prev,
                            services: prev.services.filter((_, i) => i !== idx),
                          }))
                        }
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </form>
          )}

          {/* === TAB 4: KELOLA DATA USER === */}
          {subTab === 'users' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    Kelola Data User Admin ({adminUsers.length})
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Pendaftaran publik dinonaktifkan. Hanya admin yang dapat menambah atau mengelola
                    akun tim.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setUserModal({
                      open: true,
                      name: '',
                      email: '',
                      password: '',
                      role: 'editor',
                      isActive: true,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#1C8BE3] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#0E74D1]"
                >
                  <Plus className="h-4 w-4" />
                  Tambah User
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50">
                      <th className="px-4 py-3">Nama</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {adminUsers.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                        <td className="px-4 py-3 font-bold text-slate-900 dark:text-white">
                          {u.name}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{u.email}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              u.role === 'super_admin'
                                ? 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300'
                                : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300'
                            }`}
                          >
                            {u.role === 'super_admin' ? 'Super Admin' : 'Editor'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              u.isActive
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
                                : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {u.isActive ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setUserModal({
                                  open: true,
                                  id: u.id,
                                  name: u.name,
                                  email: u.email,
                                  password: '',
                                  role: u.role,
                                  isActive: u.isActive,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const res = await deleteAdminUser(u.id);
                                onToast(res.message);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900/50 dark:text-rose-400"
                            >
                              <Trash2 className="h-3 w-3" />
                              Hapus
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* USER MODAL */}
      {userModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!userModal.name.trim() || !userModal.email.trim()) return;
              setSavingUser(true);
              try {
                if (!userModal.id && userModal.password.trim().length >= 6) {
                  const authRes = await provisionAuthUser(
                    userModal.email.trim(),
                    userModal.password.trim()
                  );
                  if (!authRes.ok) {
                    onToast(`Gagal buat akun login: ${authRes.message}`);
                    setSavingUser(false);
                    return;
                  }
                  onToast(authRes.message);
                } else {
                  onToast(userModal.id ? 'Data user diperbarui!' : 'User ditambahkan!');
                }

                await upsertAdminUser({
                  id: userModal.id,
                  name: userModal.name,
                  email: userModal.email,
                  role: userModal.role,
                  isActive: userModal.isActive,
                });
                setUserModal({
                  open: false,
                  name: '',
                  email: '',
                  password: '',
                  role: 'editor',
                  isActive: true,
                });
              } finally {
                setSavingUser(false);
              }
            }}
            className="w-full max-w-md space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {userModal.id ? 'Edit Data User' : 'Tambah User Admin Baru'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setUserModal({
                    open: false,
                    name: '',
                    email: '',
                    password: '',
                    role: 'editor',
                    isActive: true,
                  })
                }
              >
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Nama Lengkap *
              </label>
              <input
                type="text"
                required
                value={userModal.name}
                onChange={(e) => setUserModal({ ...userModal, name: e.target.value })}
                placeholder="Misal: Tim Konten TeknoTemu"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                Email Login *
              </label>
              <input
                type="email"
                required
                disabled={Boolean(userModal.id)}
                value={userModal.email}
                onChange={(e) => setUserModal({ ...userModal, email: e.target.value })}
                placeholder="editor@teknotemu.id"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#1C8BE3] disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {!userModal.id && (
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Password Awal (min. 6 karakter)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={userModal.password}
                  onChange={(e) => setUserModal({ ...userModal, password: e.target.value })}
                  placeholder="Minimal 6 karakter"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Role
                </label>
                <select
                  value={userModal.role}
                  onChange={(e) =>
                    setUserModal({ ...userModal, role: e.target.value as AdminUserRole })
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="super_admin">Super Admin</option>
                  <option value="editor">Editor</option>
                </select>
              </div>

              <label className="mt-5 flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={userModal.isActive}
                  onChange={(e) => setUserModal({ ...userModal, isActive: e.target.checked })}
                  className="h-4 w-4 rounded text-[#1C8BE3]"
                />
                Akun Aktif
              </label>
            </div>

            <button
              type="submit"
              disabled={savingUser}
              className="w-full rounded-xl bg-[#1C8BE3] py-2.5 text-xs font-bold text-white hover:bg-[#0E74D1] disabled:opacity-50"
            >
              {savingUser ? 'Menyimpan...' : userModal.id ? 'Simpan Perubahan' : 'Tambah User'}
            </button>
          </form>
        </div>
      )}

      {/* === PRODUCT MODAL (DESKTOP 2-COLUMN FORM) === */}
      {showProductForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5 dark:border-slate-800 sm:px-6 sm:py-4">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white sm:text-base">
                {form.id ? 'Edit Produk / Item Digital' : 'Tambah Produk / Item Digital Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setShowProductForm(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-6">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Nama Produk / Tools / Website *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Contoh: Logitech MX Master 3S atau TeknoInvoice Web App"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Merek / Brand
                  </label>
                  <input
                    type="text"
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="Logitech / TeknoTemu Studio"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Tipe Penempatan
                  </label>
                  <select
                    value={form.itemType}
                    onChange={(e) => setForm({ ...form, itemType: e.target.value as ItemType })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="product">Produk Affiliate (Tampil di Beranda)</option>
                    <option value="tool">Tools & Aplikasi AI (Tampil di Tools & Web)</option>
                    <option value="website">Website & Sistem (Tampil di Tools & Web)</option>
                    <option value="digital">Produk Digital & Template (Tampil di Tools & Web)</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Harga (Rp — 0 jika Gratis)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.priceIdr}
                    onChange={(e) => setForm({ ...form, priceIdr: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                    Jumlah Terjual / Diunduh
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.soldCount}
                    onChange={(e) => setForm({ ...form, soldCount: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Multi-Select Categories */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Kategori * (bisa pilih lebih dari satu)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {categories.map((cat) => {
                    const checked = form.categoryNames.includes(cat.name);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleMultiValue('categoryNames', cat.name)}
                        className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                          checked
                            ? 'bg-[#1C8BE3] text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Multi-Select Collections */}
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Koleksi Pilihan (opsional)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {collections.map((col) => {
                    const checked = form.collectionNames.includes(col.name);
                    return (
                      <button
                        key={col.id}
                        type="button"
                        onClick={() => toggleMultiValue('collectionNames', col.name)}
                        className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                          checked
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {col.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  Spesifikasi & Deskripsi
                </label>
                <RichTextEditor
                  value={form.spec}
                  onChange={(html) => setForm({ ...form, spec: html })}
                  placeholder="Tulis spesifikasi, poin fitur, kutipan, atau deskripsi lengkap..."
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {form.itemType === 'product'
                    ? 'URL Shopee Affiliate'
                    : 'Link Checkout / Order / Demo (Lynk.id, Mayar, WA, Website)'}
                </label>
                <input
                  type="url"
                  value={form.affiliateUrl}
                  onChange={(e) => setForm({ ...form, affiliateUrl: e.target.value })}
                  placeholder={
                    form.itemType === 'product'
                      ? 'https://shopee.co.id/...'
                      : 'https://lynk.id/... atau https://...'
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm outline-none focus:border-[#1C8BE3] dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              {/* Media Uploaders */}
              <div className="space-y-3 rounded-2xl border border-sky-200 bg-sky-50/50 p-4 dark:border-sky-900/50 dark:bg-sky-950/20">
                <div className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                  Upload Multi-Foto, Video & Dokumen
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-sky-400 bg-white py-2.5 text-xs font-bold text-[#0E74D1] dark:border-sky-700 dark:bg-slate-900 dark:text-sky-300">
                    <ImageIcon className="h-4 w-4" />
                    <span>Foto ({form.galleryUrls.length}/12)</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleUploadPhotos}
                      className="hidden"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-indigo-400 bg-white py-2.5 text-xs font-bold text-indigo-700 dark:border-indigo-700 dark:bg-slate-900 dark:text-indigo-300">
                    <Film className="h-4 w-4" />
                    <span>{form.videoUrl ? 'Ganti Video' : 'Video MP4/WebM'}</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      onChange={handleUploadVideo}
                      className="hidden"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-emerald-400 bg-white py-2.5 text-xs font-bold text-emerald-700 dark:border-emerald-700 dark:bg-slate-900 dark:text-emerald-300">
                    <FileText className="h-4 w-4" />
                    <span>{form.documentName ? 'Ganti File' : 'Dokumen / PDF'}</span>
                    <input
                      type="file"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.zip,.json,.md,.txt,.csv"
                      onChange={handleUploadDoc}
                      className="hidden"
                    />
                  </label>
                </div>

                {form.galleryUrls.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {form.galleryUrls.map((url, idx) => (
                      <div key={idx} className="relative h-14 w-14 overflow-hidden rounded-lg">
                        <img src={url} alt="" className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              galleryUrls: prev.galleryUrls.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute right-0.5 top-0.5 rounded-full bg-slate-950/75 p-0.5 text-white"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {form.documentName && (
                  <div className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs dark:bg-slate-900">
                    <span className="truncate font-semibold text-emerald-700 dark:text-emerald-300">
                      📎 {form.documentName}
                    </span>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, documentUrl: '', documentName: '' })}
                      className="text-slate-400 hover:text-rose-500"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-4">
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ProductStatus })}
                    className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="published">Terbit</option>
                    <option value="draft">Draf</option>
                    <option value="archived">Arsip</option>
                  </select>

                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
                    <input
                      type="checkbox"
                      checked={form.isTop}
                      onChange={(e) => setForm({ ...form, isTop: e.target.checked })}
                      className="h-4 w-4 rounded text-[#1C8BE3]"
                    />
                    Tandai Produk TOP
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={uploadingMedia}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#1C8BE3] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:bg-[#0E74D1] disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  {form.id ? 'Simpan Perubahan' : 'Publikasikan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY MODAL */}
      {catModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!catModal.name.trim()) return;
              await upsertCategory({
                id: catModal.id,
                name: catModal.name,
                description: catModal.description,
              });
              setCatModal({ open: false, name: '', description: '' });
              onToast('Kategori disimpan!');
            }}
            className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {catModal.id ? 'Edit Kategori' : 'Tambah Kategori'}
              </h3>
              <button
                type="button"
                onClick={() => setCatModal({ open: false, name: '', description: '' })}
              >
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <input
              type="text"
              required
              value={catModal.name}
              onChange={(e) => setCatModal({ ...catModal, name: e.target.value })}
              placeholder="Nama kategori"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={catModal.description}
              onChange={(e) => setCatModal({ ...catModal, description: e.target.value })}
              placeholder="Deskripsi singkat (opsional)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-[#1C8BE3] py-2.5 text-xs font-bold text-white"
            >
              Simpan Kategori
            </button>
          </form>
        </div>
      )}

      {/* COLLECTION MODAL */}
      {colModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!colModal.name.trim()) return;
              await upsertCollection({
                id: colModal.id,
                name: colModal.name,
                description: colModal.description,
                imageUrl: colModal.imageUrl,
              });
              setColModal({ open: false, name: '', description: '', imageUrl: '' });
              onToast('Koleksi disimpan!');
            }}
            className="w-full max-w-sm space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                {colModal.id ? 'Edit Koleksi' : 'Tambah Koleksi'}
              </h3>
              <button
                type="button"
                onClick={() =>
                  setColModal({ open: false, name: '', description: '', imageUrl: '' })
                }
              >
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <input
              type="text"
              required
              value={colModal.name}
              onChange={(e) => setColModal({ ...colModal, name: e.target.value })}
              placeholder="Nama koleksi (misal: WFH)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={colModal.description}
              onChange={(e) => setColModal({ ...colModal, description: e.target.value })}
              placeholder="Deskripsi singkat"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-sky-400 bg-sky-50/50 py-2.5 text-xs font-bold text-[#0E74D1] dark:border-sky-700 dark:bg-sky-950/30 dark:text-sky-300">
              <Upload className="h-4 w-4" />
              <span>{colModal.imageUrl ? 'Ganti Gambar Koleksi' : 'Upload Gambar Koleksi'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleUploadCollectionImage}
                className="hidden"
              />
            </label>
            {colModal.imageUrl && (
              <img
                src={colModal.imageUrl}
                alt="Preview"
                className="h-24 w-full rounded-xl object-cover"
              />
            )}
            <button
              type="submit"
              className="w-full rounded-xl bg-[#1C8BE3] py-2.5 text-xs font-bold text-white"
            >
              Simpan Koleksi
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
