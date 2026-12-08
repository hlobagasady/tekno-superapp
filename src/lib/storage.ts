import { supabase, isSupabaseConfigured } from './supabase';
import { sanitizeFilename } from './format';

export type AssetKind = 'image' | 'video' | 'document';

export interface UploadResult {
  url: string;
  fileName: string;
  mode: 'supabase' | 'local';
}

const LOCAL_LIMITS: Record<AssetKind, number> = {
  image: 1.5 * 1024 * 1024, // 1.5 MB
  video: 4 * 1024 * 1024, // 4 MB
  document: 2 * 1024 * 1024, // 2 MB
};

const BUCKETS: Record<AssetKind, string> = {
  image: 'tekno-media',
  video: 'tekno-videos',
  document: 'tekno-docs',
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Gagal membaca file lokal.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadAssetFile(
  file: File,
  kind: AssetKind,
  userId?: string
): Promise<UploadResult> {
  const bucket = BUCKETS[kind];
  const safeName = sanitizeFilename(file.name);

  if (isSupabaseConfigured && supabase && userId) {
    const filePath = `${userId}/${Date.now()}-${safeName}`;
    const { error } = await supabase.storage.from(bucket).upload(filePath, file, {
      cacheControl: '3600',
      upsert: true,
    });

    if (error) {
      throw new Error(`Gagal upload ke Supabase Storage (${bucket}): ${error.message}`);
    }

    const { data } = supabase.storage.from(bucket).getPublicUrl(filePath);
    return {
      url: data.publicUrl,
      fileName: file.name,
      mode: 'supabase',
    };
  }

  // Fallback for Guest / Local Mode
  const limit = LOCAL_LIMITS[kind];
  if (file.size > limit) {
    const mb = (limit / (1024 * 1024)).toFixed(1);
    throw new Error(
      `Di Guest/Local Mode, ukuran ${kind} maks ${mb} MB. Hubungkan Supabase Storage untuk upload lebih besar.`
    );
  }

  const dataUrl = await fileToDataUrl(file);
  return {
    url: dataUrl,
    fileName: file.name,
    mode: 'local',
  };
}
