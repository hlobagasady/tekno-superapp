import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from './AuthContext';
import { slugify } from '../lib/format';
import {
  createDefaultSiteSettings,
  createSeedAdminUsers,
  createSeedCategories,
  createSeedCollections,
  createSeedProducts,
} from '../data/seedCatalog';
import type {
  AdminUserRecord,
  AdminUserRole,
  Category,
  Collection,
  CompareList,
  Product,
  SiteServiceItem,
  SiteSettings,
  SyncStatus,
} from '../types';

const PRODUCTS_KEY = 'teknotemu_products_v4';
const CATEGORIES_KEY = 'teknotemu_categories_v4';
const COLLECTIONS_KEY = 'teknotemu_collections_v4';
const COMPARE_IDS_KEY = 'teknotemu_compare_ids_v4';
const COMPARE_LISTS_KEY = 'teknotemu_compare_lists_v4';
const SITE_SETTINGS_KEY = 'teknotemu_site_settings_v1';
const ADMIN_USERS_KEY = 'teknotemu_admin_users_v1';

interface DbProductRow {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  brand: string;
  item_type: Product['itemType'];
  price_idr: number;
  sold_count: number;
  category: string;
  category_names: string[];
  collection_name: string;
  collection_names: string[];
  spec: string;
  image_url: string;
  gallery_urls: string[];
  video_url: string;
  document_url: string;
  document_name: string;
  affiliate_url: string;
  is_top: boolean;
  status: Product['status'];
  created_at: string;
  updated_at: string;
}

interface DbCategoryRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

interface DbCollectionRow {
  id: string;
  user_id: string;
  name: string;
  description: string;
  image_url: string;
  created_at: string;
  updated_at: string;
}

interface DbCompareListRow {
  id: string;
  user_id: string;
  title: string;
  product_ids: string[];
  notes: string;
  created_at: string;
  updated_at: string;
}

interface DbSiteSettingsRow {
  id: string;
  user_id: string;
  brand_name: string;
  tagline: string;
  about_title: string;
  about_description: string;
  email: string;
  whatsapp: string;
  instagram: string;
  threads: string;
  website: string;
  location: string;
  services: SiteServiceItem[];
  updated_at: string;
}

function rowToProduct(row: DbProductRow): Product {
  return {
    id: row.id,
    userId: row.user_id,
    slug: row.slug || slugify(row.name),
    name: row.name,
    brand: row.brand ?? '',
    itemType: row.item_type ?? 'product',
    priceIdr: Number(row.price_idr ?? 0),
    soldCount: Number(row.sold_count ?? 0),
    category: row.category ?? '',
    categoryNames: Array.isArray(row.category_names) && row.category_names.length > 0
      ? row.category_names
      : row.category
        ? [row.category]
        : [],
    collectionName: row.collection_name ?? '',
    collectionNames: Array.isArray(row.collection_names) ? row.collection_names : [],
    spec: row.spec ?? '',
    imageUrl: row.image_url ?? '',
    galleryUrls: Array.isArray(row.gallery_urls) ? row.gallery_urls : [],
    videoUrl: row.video_url ?? '',
    documentUrl: row.document_url ?? '',
    documentName: row.document_name ?? '',
    affiliateUrl: row.affiliate_url ?? '',
    isTop: Boolean(row.is_top),
    status: row.status ?? 'published',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function productToRow(p: Product, userId: string): DbProductRow {
  return {
    id: p.id,
    user_id: userId,
    slug: p.slug || slugify(p.name),
    name: p.name,
    brand: p.brand,
    item_type: p.itemType,
    price_idr: Math.round(p.priceIdr || 0),
    sold_count: Math.round(p.soldCount || 0),
    category: p.category,
    category_names: p.categoryNames,
    collection_name: p.collectionName,
    collection_names: p.collectionNames,
    spec: p.spec,
    image_url: p.imageUrl,
    gallery_urls: p.galleryUrls,
    video_url: p.videoUrl,
    document_url: p.documentUrl,
    document_name: p.documentName,
    affiliate_url: p.affiliateUrl,
    is_top: p.isTop,
    status: p.status,
    created_at: p.createdAt,
    updated_at: p.updatedAt,
  };
}

function loadLocal<T>(key: string, fallbackFactory: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw) as T;
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  const fresh = fallbackFactory();
  try {
    localStorage.setItem(key, JSON.stringify(fresh));
  } catch {
    // ignore
  }
  return fresh;
}

interface DataContextValue {
  products: Product[];
  categories: Category[];
  collections: Collection[];
  compareIds: string[];
  compareLists: CompareList[];
  siteSettings: SiteSettings;
  adminUsers: AdminUserRecord[];
  syncStatus: SyncStatus;
  syncError: string | null;
  upsertProduct: (
    payload: Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'> & { id?: string; slug?: string }
  ) => Promise<Product>;
  bulkAddProducts: (items: Array<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>) => Promise<number>;
  archiveProduct: (id: string) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  upsertCategory: (payload: { id?: string; name: string; description: string }) => Promise<void>;
  deleteCategory: (id: string) => Promise<{ ok: boolean; message: string }>;
  upsertCollection: (payload: {
    id?: string;
    name: string;
    description: string;
    imageUrl: string;
  }) => Promise<void>;
  deleteCollection: (id: string) => Promise<{ ok: boolean; message: string }>;
  updateSiteSettings: (payload: Omit<SiteSettings, 'id' | 'userId' | 'updatedAt'>) => Promise<void>;
  upsertAdminUser: (payload: {
    id?: string;
    name: string;
    email: string;
    role: AdminUserRole;
    isActive: boolean;
  }) => Promise<void>;
  deleteAdminUser: (id: string) => Promise<{ ok: boolean; message: string }>;
  toggleCompare: (id: string) => { added: boolean; message: string };
  setCompareIds: (ids: string[]) => void;
  clearCompare: () => void;
  saveCompareList: (title: string, notes: string) => Promise<void>;
  deleteCompareList: (id: string) => Promise<void>;
  syncNow: () => Promise<void>;
  resetDemoData: () => void;
}

const DataContext = createContext<DataContextValue | undefined>(undefined);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>(() =>
    loadLocal(PRODUCTS_KEY, createSeedProducts)
  );
  const [categories, setCategories] = useState<Category[]>(() =>
    loadLocal(CATEGORIES_KEY, createSeedCategories)
  );
  const [collections, setCollections] = useState<Collection[]>(() =>
    loadLocal(COLLECTIONS_KEY, createSeedCollections)
  );
  const [compareIds, setCompareIdsState] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_IDS_KEY);
      if (raw) return (JSON.parse(raw) as string[]).slice(0, 4);
    } catch {
      // ignore
    }
    return [];
  });
  const [compareLists, setCompareLists] = useState<CompareList[]>(() => {
    try {
      const raw = localStorage.getItem(COMPARE_LISTS_KEY);
      if (raw) return JSON.parse(raw) as CompareList[];
    } catch {
      // ignore
    }
    return [];
  });
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => {
    try {
      const raw = localStorage.getItem(SITE_SETTINGS_KEY);
      if (raw) return JSON.parse(raw) as SiteSettings;
    } catch {
      // ignore
    }
    return createDefaultSiteSettings();
  });
  const [adminUsers, setAdminUsers] = useState<AdminUserRecord[]>(() =>
    loadLocal(ADMIN_USERS_KEY, createSeedAdminUsers)
  );

  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    isSupabaseConfigured && supabase ? 'syncing' : 'idle'
  );
  const [syncError, setSyncError] = useState<string | null>(null);

  const persistProducts = useCallback((next: Product[]) => {
    setProducts(next);
    try {
      localStorage.setItem(PRODUCTS_KEY, JSON.stringify(next));
    } catch {
      setSyncError('Penyimpanan lokal penuh. Hubungkan Supabase Storage untuk media berukuran besar.');
    }
  }, []);

  const persistCategories = useCallback((next: Category[]) => {
    setCategories(next);
    try {
      localStorage.setItem(CATEGORIES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const persistCollections = useCallback((next: Collection[]) => {
    setCollections(next);
    try {
      localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const setCompareIds = useCallback((ids: string[]) => {
    const unique = Array.from(new Set(ids)).slice(0, 4);
    setCompareIdsState(unique);
    try {
      localStorage.setItem(COMPARE_IDS_KEY, JSON.stringify(unique));
    } catch {
      // ignore
    }
  }, []);

  const persistCompareLists = useCallback((next: CompareList[]) => {
    setCompareLists(next);
    try {
      localStorage.setItem(COMPARE_LISTS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const persistSiteSettings = useCallback((next: SiteSettings) => {
    setSiteSettings(next);
    try {
      localStorage.setItem(SITE_SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const persistAdminUsers = useCallback((next: AdminUserRecord[]) => {
    setAdminUsers(next);
    try {
      localStorage.setItem(ADMIN_USERS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) return;
    setSyncStatus('syncing');
    setSyncError(null);

    try {
      const [catRes, colRes, prodRes, settingsRes] = await Promise.all([
        supabase.from('categories').select('*').order('name'),
        supabase.from('collections').select('*').order('name'),
        supabase.from('products').select('*').order('updated_at', { ascending: false }),
        supabase.from('site_settings').select('*').limit(1),
      ]);

      if (catRes.error) throw new Error(catRes.error.message);
      if (colRes.error) throw new Error(colRes.error.message);
      if (prodRes.error) throw new Error(prodRes.error.message);

      if (!settingsRes.error && settingsRes.data && settingsRes.data.length > 0) {
        const s = settingsRes.data[0] as DbSiteSettingsRow;
        persistSiteSettings({
          id: s.id,
          userId: s.user_id,
          brandName: s.brand_name,
          tagline: s.tagline,
          aboutTitle: s.about_title,
          aboutDescription: s.about_description,
          email: s.email,
          whatsapp: s.whatsapp,
          instagram: s.instagram,
          threads: s.threads,
          website: s.website,
          location: s.location,
          services: Array.isArray(s.services) ? s.services : [],
          updatedAt: s.updated_at,
        });
      }

      if (catRes.data && catRes.data.length > 0) {
        persistCategories(
          (catRes.data as DbCategoryRow[]).map((r) => ({
            id: r.id,
            userId: r.user_id,
            name: r.name,
            description: r.description ?? '',
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          }))
        );
      } else if (user) {
        await supabase.from('categories').upsert(
          categories.map((c) => ({
            id: c.id || crypto.randomUUID(),
            user_id: user.id,
            name: c.name,
            description: c.description,
            created_at: c.createdAt,
            updated_at: c.updatedAt,
          }))
        );
      }

      if (colRes.data && colRes.data.length > 0) {
        persistCollections(
          (colRes.data as DbCollectionRow[]).map((r) => ({
            id: r.id,
            userId: r.user_id,
            name: r.name,
            description: r.description ?? '',
            imageUrl: r.image_url ?? '',
            createdAt: r.created_at,
            updatedAt: r.updated_at,
          }))
        );
      } else if (user) {
        await supabase.from('collections').upsert(
          collections.map((c) => ({
            id: c.id || crypto.randomUUID(),
            user_id: user.id,
            name: c.name,
            description: c.description,
            image_url: c.imageUrl,
            created_at: c.createdAt,
            updated_at: c.updatedAt,
          }))
        );
      }

      if (prodRes.data && prodRes.data.length > 0) {
        persistProducts((prodRes.data as DbProductRow[]).map(rowToProduct));
      } else if (user) {
        await supabase
          .from('products')
          .upsert(products.map((p) => productToRow({ ...p, id: p.id || crypto.randomUUID() }, user.id)));
      }

      if (user) {
        const [listRes, usersRes] = await Promise.all([
          supabase.from('compare_lists').select('*').order('updated_at', { ascending: false }),
          supabase.from('admin_users').select('*').order('created_at', { ascending: true }),
        ]);
        if (listRes.error) throw new Error(listRes.error.message);
        if (listRes.data) {
          persistCompareLists(
            (listRes.data as DbCompareListRow[]).map((r) => ({
              id: r.id,
              userId: r.user_id,
              title: r.title,
              productIds: r.product_ids ?? [],
              notes: r.notes ?? '',
              createdAt: r.created_at,
              updatedAt: r.updated_at,
            }))
          );
        }
        if (!usersRes.error && usersRes.data && usersRes.data.length > 0) {
          persistAdminUsers(
            usersRes.data.map((r) => ({
              id: r.id,
              userId: r.user_id,
              name: r.name,
              email: r.email,
              role: r.role,
              isActive: Boolean(r.is_active),
              createdAt: r.created_at,
              updatedAt: r.updated_at,
            }))
          );
        }
      }

      setSyncStatus('synced');
    } catch (err) {
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Gagal sinkronisasi dengan Supabase.');
    }
  }, [categories, collections, persistCategories, persistCollections, persistCompareLists, persistProducts, products, user]);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      void syncNow();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const upsertProduct = async (
    payload: Omit<Product, 'id' | 'slug' | 'createdAt' | 'updatedAt'> & { id?: string; slug?: string }
  ): Promise<Product> => {
    const now = new Date().toISOString();
    const existing = payload.id ? products.find((p) => p.id === payload.id) : undefined;
    const categoryNames = payload.categoryNames.length > 0 ? payload.categoryNames : [payload.category].filter(Boolean);
    const collectionNames = payload.collectionNames;

    const nextProduct: Product = {
      ...payload,
      id: existing ? existing.id : crypto.randomUUID(),
      userId: user?.id ?? existing?.userId,
      slug: payload.slug || slugify(payload.name),
      category: categoryNames[0] || '',
      categoryNames,
      collectionName: collectionNames[0] || '',
      collectionNames,
      imageUrl: payload.imageUrl || payload.galleryUrls[0] || '',
      galleryUrls: Array.from(new Set([payload.imageUrl, ...payload.galleryUrls].filter(Boolean))),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    const nextList = existing
      ? products.map((p) => (p.id === nextProduct.id ? nextProduct : p))
      : [nextProduct, ...products];
    persistProducts(nextList);

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('products').upsert(productToRow(nextProduct, user.id));
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menyimpan produk ke cloud: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }

    return nextProduct;
  };

  const bulkAddProducts = async (
    items: Array<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>
  ): Promise<number> => {
    if (items.length === 0) return 0;
    const now = new Date().toISOString();
    const created: Product[] = items.map((item) => ({
      ...item,
      id: crypto.randomUUID(),
      userId: user?.id,
      createdAt: now,
      updatedAt: now,
    }));

    persistProducts([...created, ...products]);

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase
        .from('products')
        .upsert(created.map((p) => productToRow(p, user.id)));
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal import ke cloud: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }

    return created.length;
  };

  const archiveProduct = async (id: string) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;
    await upsertProduct({ ...target, status: 'archived' });
  };

  const deleteProduct = async (id: string) => {
    persistProducts(products.filter((p) => p.id !== id));
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((cid) => cid !== id));
    }

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('products').delete().eq('id', id);
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menghapus produk di cloud: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }
  };

  const upsertCategory = async (payload: { id?: string; name: string; description: string }) => {
    const now = new Date().toISOString();
    const existing = payload.id ? categories.find((c) => c.id === payload.id) : undefined;
    const nextCat: Category = {
      id: existing ? existing.id : crypto.randomUUID(),
      userId: user?.id ?? existing?.userId,
      name: payload.name.trim(),
      description: payload.description.trim(),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    const nextList = existing
      ? categories.map((c) => (c.id === nextCat.id ? nextCat : c))
      : [...categories, nextCat].sort((a, b) => a.name.localeCompare(b.name));
    persistCategories(nextList);

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('categories').upsert({
        id: nextCat.id,
        user_id: user.id,
        name: nextCat.name,
        description: nextCat.description,
        created_at: nextCat.createdAt,
        updated_at: nextCat.updatedAt,
      });
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menyimpan kategori: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }
  };

  const deleteCategory = async (id: string): Promise<{ ok: boolean; message: string }> => {
    const target = categories.find((c) => c.id === id);
    if (!target) return { ok: false, message: 'Kategori tidak ditemukan.' };

    const used = products.some(
      (p) => p.category === target.name || p.categoryNames.includes(target.name)
    );
    if (used) {
      return { ok: false, message: 'Tidak bisa dihapus karena masih dipakai produk.' };
    }

    persistCategories(categories.filter((c) => c.id !== id));

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menghapus kategori di cloud: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }

    return { ok: true, message: `Kategori "${target.name}" dihapus.` };
  };

  const upsertCollection = async (payload: {
    id?: string;
    name: string;
    description: string;
    imageUrl: string;
  }) => {
    const now = new Date().toISOString();
    const existing = payload.id ? collections.find((c) => c.id === payload.id) : undefined;
    const nextCol: Collection = {
      id: existing ? existing.id : crypto.randomUUID(),
      userId: user?.id ?? existing?.userId,
      name: payload.name.trim(),
      description: payload.description.trim(),
      imageUrl: payload.imageUrl.trim(),
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    const nextList = existing
      ? collections.map((c) => (c.id === nextCol.id ? nextCol : c))
      : [...collections, nextCol].sort((a, b) => a.name.localeCompare(b.name));
    persistCollections(nextList);

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('collections').upsert({
        id: nextCol.id,
        user_id: user.id,
        name: nextCol.name,
        description: nextCol.description,
        image_url: nextCol.imageUrl,
        created_at: nextCol.createdAt,
        updated_at: nextCol.updatedAt,
      });
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menyimpan koleksi: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }
  };

  const deleteCollection = async (id: string): Promise<{ ok: boolean; message: string }> => {
    const target = collections.find((c) => c.id === id);
    if (!target) return { ok: false, message: 'Koleksi tidak ditemukan.' };

    const used = products.some(
      (p) => p.collectionName === target.name || p.collectionNames.includes(target.name)
    );
    if (used) {
      return { ok: false, message: 'Tidak bisa dihapus karena masih dipakai produk.' };
    }

    persistCollections(collections.filter((c) => c.id !== id));

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('collections').delete().eq('id', id);
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menghapus koleksi di cloud: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }

    return { ok: true, message: `Koleksi "${target.name}" dihapus.` };
  };

  const toggleCompare = (id: string): { added: boolean; message: string } => {
    if (compareIds.includes(id)) {
      setCompareIds(compareIds.filter((cid) => cid !== id));
      return { added: false, message: 'Dihapus dari daftar perbandingan.' };
    }
    if (compareIds.length >= 4) {
      return { added: false, message: 'Maksimal 4 produk sekaligus untuk dibandingkan.' };
    }
    setCompareIds([...compareIds, id]);
    return { added: true, message: 'Ditambahkan ke Bandingkan!' };
  };

  const clearCompare = () => setCompareIds([]);

  const saveCompareList = async (title: string, notes: string) => {
    if (compareIds.length < 2) return;
    const now = new Date().toISOString();
    const entry: CompareList = {
      id: crypto.randomUUID(),
      userId: user?.id,
      title: title.trim() || 'Perbandingan TeknoTemu',
      productIds: [...compareIds],
      notes: notes.trim(),
      createdAt: now,
      updatedAt: now,
    };

    persistCompareLists([entry, ...compareLists]);

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('compare_lists').upsert({
        id: entry.id,
        user_id: user.id,
        title: entry.title,
        product_ids: entry.productIds,
        notes: entry.notes,
        created_at: entry.createdAt,
        updated_at: entry.updatedAt,
      });
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menyimpan perbandingan: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }
  };

  const deleteCompareList = async (id: string) => {
    persistCompareLists(compareLists.filter((c) => c.id !== id));

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('compare_lists').delete().eq('id', id);
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menghapus perbandingan: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }
  };

  const updateSiteSettings = async (
    payload: Omit<SiteSettings, 'id' | 'userId' | 'updatedAt'>
  ) => {
    const now = new Date().toISOString();
    const next: SiteSettings = {
      ...payload,
      id: siteSettings.id || crypto.randomUUID(),
      userId: user?.id ?? siteSettings.userId,
      updatedAt: now,
    };
    persistSiteSettings(next);

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('site_settings').upsert(
        {
          id: next.id,
          user_id: user.id,
          brand_name: next.brandName,
          tagline: next.tagline,
          about_title: next.aboutTitle,
          about_description: next.aboutDescription,
          email: next.email,
          whatsapp: next.whatsapp,
          instagram: next.instagram,
          threads: next.threads,
          website: next.website,
          location: next.location,
          services: next.services,
          updated_at: next.updatedAt,
        },
        { onConflict: 'user_id' }
      );
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menyimpan Tentang & Kontak: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }
  };

  const upsertAdminUser = async (payload: {
    id?: string;
    name: string;
    email: string;
    role: AdminUserRole;
    isActive: boolean;
  }) => {
    const now = new Date().toISOString();
    const existing = payload.id ? adminUsers.find((u) => u.id === payload.id) : undefined;
    const nextUser: AdminUserRecord = {
      id: existing ? existing.id : crypto.randomUUID(),
      userId: user?.id ?? existing?.userId,
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      isActive: payload.isActive,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    };

    const nextList = existing
      ? adminUsers.map((u) => (u.id === nextUser.id ? nextUser : u))
      : [...adminUsers, nextUser];
    persistAdminUsers(nextList);

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      setSyncError(null);
      const { error } = await supabase.from('admin_users').upsert({
        id: nextUser.id,
        user_id: user.id,
        name: nextUser.name,
        email: nextUser.email,
        role: nextUser.role,
        is_active: nextUser.isActive,
        created_at: nextUser.createdAt,
        updated_at: nextUser.updatedAt,
      });
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menyimpan user ke cloud: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }
  };

  const deleteAdminUser = async (id: string): Promise<{ ok: boolean; message: string }> => {
    if (adminUsers.length <= 1) {
      return { ok: false, message: 'Minimal harus ada 1 user admin tersisa.' };
    }
    const target = adminUsers.find((u) => u.id === id);
    if (!target) return { ok: false, message: 'User tidak ditemukan.' };
    if (user?.email && target.email.toLowerCase() === user.email.toLowerCase()) {
      return { ok: false, message: 'Tidak bisa menghapus akun yang sedang aktif login.' };
    }

    persistAdminUsers(adminUsers.filter((u) => u.id !== id));

    if (isSupabaseConfigured && supabase && user) {
      setSyncStatus('syncing');
      const { error } = await supabase.from('admin_users').delete().eq('id', id);
      if (error) {
        setSyncStatus('error');
        setSyncError(`Gagal menghapus user di cloud: ${error.message}`);
      } else {
        setSyncStatus('synced');
      }
    }

    return { ok: true, message: `User "${target.name}" dihapus.` };
  };

  const resetDemoData = () => {
    persistCategories(createSeedCategories());
    persistCollections(createSeedCollections());
    persistProducts(createSeedProducts());
    persistSiteSettings(createDefaultSiteSettings());
    persistAdminUsers(createSeedAdminUsers());
    setCompareIds([]);
  };

  return (
    <DataContext.Provider
      value={{
        products,
        categories,
        collections,
        compareIds,
        compareLists,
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
        toggleCompare,
        setCompareIds,
        clearCompare,
        saveCompareList,
        deleteCompareList,
        syncNow,
        resetDemoData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
