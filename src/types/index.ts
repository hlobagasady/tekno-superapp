export type ProductStatus = 'published' | 'draft' | 'archived';

// 'product' = Etalase Affiliate (Beranda)
// 'tool' | 'website' | 'digital' = Menu Khusus Tools, Website & Produk Digital
export type ItemType = 'product' | 'tool' | 'website' | 'digital';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

export type NavTab = 'home' | 'digital' | 'compare' | 'about';

export interface SiteServiceItem {
  title: string;
  description: string;
}

export interface SiteSettings {
  id: string;
  userId?: string;
  brandName: string;
  tagline: string;
  aboutTitle: string;
  aboutDescription: string;
  email: string;
  whatsapp: string;
  instagram: string;
  threads: string;
  website: string;
  location: string;
  services: SiteServiceItem[];
  updatedAt: string;
}

export type AdminUserRole = 'super_admin' | 'editor';

export interface AdminUserRecord {
  id: string;
  userId?: string;
  name: string;
  email: string;
  role: AdminUserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  userId?: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface Collection {
  id: string;
  userId?: string;
  name: string;
  description: string;
  imageUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  userId?: string;
  slug: string;
  name: string;
  brand: string;
  itemType: ItemType;
  priceIdr: number;
  soldCount: number;
  category: string;
  categoryNames: string[];
  collectionName: string;
  collectionNames: string[];
  spec: string;
  imageUrl: string;
  galleryUrls: string[];
  videoUrl: string;
  documentUrl: string;
  documentName: string;
  affiliateUrl: string;
  isTop: boolean;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CompareList {
  id: string;
  userId?: string;
  title: string;
  productIds: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export const ITEM_TYPE_META: Record<
  ItemType,
  { label: string; shortLabel: string; badgeClass: string; ctaLabel: string }
> = {
  product: {
    label: 'Produk Affiliate',
    shortLabel: 'Affiliate',
    badgeClass: 'bg-sky-100 text-sky-800 dark:bg-sky-900/50 dark:text-sky-300',
    ctaLabel: 'Buka di Shopee',
  },
  tool: {
    label: 'Tools & Aplikasi AI',
    shortLabel: 'Tools AI',
    badgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-300',
    ctaLabel: 'Akses / Beli Tool',
  },
  website: {
    label: 'Website & Sistem',
    shortLabel: 'Website',
    badgeClass: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-900/50 dark:text-cyan-300',
    ctaLabel: 'Lihat Demo / Order',
  },
  digital: {
    label: 'Produk Digital & Template',
    shortLabel: 'Digital',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/50 dark:text-emerald-300',
    ctaLabel: 'Beli / Unduh Produk',
  },
};

export const STATUS_META: Record<ProductStatus, { label: string; badgeClass: string }> = {
  published: {
    label: 'Terbit',
    badgeClass: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  draft: {
    label: 'Draf',
    badgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  },
  archived: {
    label: 'Arsip',
    badgeClass: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-400',
  },
};

export function isDigitalItem(item: Pick<Product, 'itemType'>): boolean {
  return item.itemType === 'tool' || item.itemType === 'website' || item.itemType === 'digital';
}
