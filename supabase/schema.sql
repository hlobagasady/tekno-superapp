-- ============================================================
-- TeknoTemu PWA (TeknoSuper) — Full Supabase Schema + Storage + RLS
-- Migrasi lengkap dari Laravel tekno-temu + fitur tambahan PWA.
-- Jalankan seluruh script ini di Supabase SQL Editor.
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Master Data: Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

-- 2. Master Data: Collections (Koleksi Pilihan di Landing Page)
CREATE TABLE IF NOT EXISTS public.collections (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

-- 3. Products & Curated Resources (Produk Affiliate + Tools/Template/Reels)
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  brand TEXT NOT NULL DEFAULT '',
  item_type TEXT NOT NULL DEFAULT 'product' CHECK (item_type IN ('product', 'tool', 'website', 'digital')),
  price_idr BIGINT NOT NULL DEFAULT 0,
  sold_count INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT '',
  category_names JSONB NOT NULL DEFAULT '[]'::jsonb,
  collection_name TEXT NOT NULL DEFAULT '',
  collection_names JSONB NOT NULL DEFAULT '[]'::jsonb,
  spec TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  gallery_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  video_url TEXT NOT NULL DEFAULT '',
  document_url TEXT NOT NULL DEFAULT '',
  document_name TEXT NOT NULL DEFAULT '',
  affiliate_url TEXT NOT NULL DEFAULT '',
  is_top BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Saved Compare Lists
CREATE TABLE IF NOT EXISTS public.compare_lists (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  product_ids UUID[] NOT NULL DEFAULT '{}',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Site Settings (Halaman Tentang & Kontak yang bisa diedit Admin)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL DEFAULT 'TeknoTemu',
  tagline TEXT NOT NULL DEFAULT 'Nemu tools & teknologi biar kerja lebih rapi',
  about_title TEXT NOT NULL DEFAULT 'Tentang TeknoTemu',
  about_description TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT 'hello@teknotemu.id',
  whatsapp TEXT NOT NULL DEFAULT '',
  instagram TEXT NOT NULL DEFAULT '@teknotemu',
  threads TEXT NOT NULL DEFAULT '@teknotemu',
  website TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT 'Indonesia',
  services JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Admin Users Management (Kelola Data User oleh Admin)
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'editor' CHECK (role IN ('super_admin', 'editor')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, email)
);

-- 7. Indexes
CREATE INDEX IF NOT EXISTS idx_categories_user_id ON public.categories(user_id);
CREATE INDEX IF NOT EXISTS idx_collections_user_id ON public.collections(user_id);
CREATE INDEX IF NOT EXISTS idx_products_user_id ON public.products(user_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_compare_lists_user_id ON public.compare_lists(user_id);
CREATE INDEX IF NOT EXISTS idx_admin_users_user_id ON public.admin_users(user_id);

-- 8. Enable Row Level Security (RLS)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.collections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.compare_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Policies: Owner full access
DROP POLICY IF EXISTS "Users can manage own categories" ON public.categories;
CREATE POLICY "Users can manage own categories"
  ON public.categories FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Public can read categories" ON public.categories;
CREATE POLICY "Public can read categories"
  ON public.categories FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can manage own collections" ON public.collections;
CREATE POLICY "Users can manage own collections"
  ON public.collections FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Public can read collections" ON public.collections;
CREATE POLICY "Public can read collections"
  ON public.collections FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can manage own products" ON public.products;
CREATE POLICY "Users can manage own products"
  ON public.products FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Public can read published products" ON public.products;
CREATE POLICY "Public can read published products"
  ON public.products FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS "Users can manage own compare_lists" ON public.compare_lists;
CREATE POLICY "Users can manage own compare_lists"
  ON public.compare_lists FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can manage own site_settings" ON public.site_settings;
CREATE POLICY "Users can manage own site_settings"
  ON public.site_settings FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Public can read site_settings" ON public.site_settings;
CREATE POLICY "Public can read site_settings"
  ON public.site_settings FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Users can manage own admin_users" ON public.admin_users;
CREATE POLICY "Users can manage own admin_users"
  ON public.admin_users FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 9. Mandatory GRANT block (prevent "permission denied for table ...")
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.categories, public.collections, public.products, public.site_settings TO anon;
GRANT ALL ON TABLE public.categories, public.collections, public.products, public.compare_lists, public.site_settings, public.admin_users TO authenticated;

-- 8. Supabase Storage Buckets (Images, Videos, Documents)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'tekno-media',
    'tekno-media',
    true,
    5242880, -- 5MB
    ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/svg+xml']
  ),
  (
    'tekno-videos',
    'tekno-videos',
    true,
    10485760, -- 10MB
    ARRAY['video/mp4', 'video/webm']
  ),
  (
    'tekno-docs',
    'tekno-docs',
    true,
    20971520, -- 20MB
    ARRAY[
      'application/pdf',
      'application/zip',
      'application/x-zip-compressed',
      'application/json',
      'text/plain',
      'text/markdown',
      'text/csv',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ]
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
DROP POLICY IF EXISTS "Public read tekno storage" ON storage.objects;
CREATE POLICY "Public read tekno storage"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('tekno-media', 'tekno-videos', 'tekno-docs'));

DROP POLICY IF EXISTS "Authenticated upload tekno storage" ON storage.objects;
CREATE POLICY "Authenticated upload tekno storage"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('tekno-media', 'tekno-videos', 'tekno-docs')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated update own tekno storage" ON storage.objects;
CREATE POLICY "Authenticated update own tekno storage"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('tekno-media', 'tekno-videos', 'tekno-docs')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Authenticated delete own tekno storage" ON storage.objects;
CREATE POLICY "Authenticated delete own tekno storage"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('tekno-media', 'tekno-videos', 'tekno-docs')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
