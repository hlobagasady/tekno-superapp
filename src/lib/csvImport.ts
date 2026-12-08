import { slugify } from './format';
import { uploadAssetFile } from './storage';
import type { Product, ProductStatus } from '../types';

export const IMPORT_HEADERS = [
  'name',
  'brand',
  'price_idr',
  'category',
  'collection_name',
  'spec',
  'image_files',
  'video_file',
  'affiliate_url',
  'status',
] as const;

export function downloadImportTemplateCsv(): void {
  const sampleRow = [
    'Logitech Pebble 2 M350s',
    'Logitech',
    '349000',
    'Periferal',
    'WFH|Mahasiswa',
    'Bluetooth · Silent Click · 3 Device · Baterai 24 Bulan',
    '-',
    '-',
    'https://shopee.co.id/list/Mouse',
    'published',
  ];

  const notes = [
    '# PETUNJUK: Jangan ubah baris header pertama.',
    '# category & collection_name: pisahkan dengan tanda | jika lebih dari satu.',
    '# image_files: nama file gambar (pisah | jika banyak) atau isi -.',
    '# video_file: nama 1 file video (mp4/webm) atau isi -.',
    '# status: published, draft, atau archived.',
  ];

  const csvLines = [
    IMPORT_HEADERS.join(','),
    sampleRow.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','),
    ...notes,
  ];

  const blob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'template-import-teknotemu.csv';
  a.click();
  URL.revokeObjectURL(url);
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export async function parseBulkImportFiles(
  files: FileList | File[],
  userId?: string
): Promise<Array<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>> {
  const fileArray = Array.from(files);
  const dataFile = fileArray.find((f) => /\.(csv|txt)$/i.test(f.name));
  if (!dataFile) {
    throw new Error('Pilih satu file CSV (.csv/.txt) dari template import (bisa sekalian pilih gambar/videonya).');
  }

  const mediaMap = new Map<string, File>();
  fileArray.forEach((f) => {
    if (f !== dataFile) {
      mediaMap.set(f.name.toLowerCase(), f);
    }
  });

  const text = (await dataFile.text()).replace(/^\uFEFF/, '');
  const rawLines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (rawLines.length < 2) {
    throw new Error('File CSV tidak memiliki baris data produk.');
  }

  const headers = parseCsvLine(rawLines[0]).map((h) => h.toLowerCase());
  const required = ['name', 'brand', 'price_idr', 'category', 'spec', 'affiliate_url'];
  const missing = required.filter((col) => !headers.includes(col));
  if (missing.length > 0) {
    throw new Error(`Kolom wajib tidak ditemukan di CSV: ${missing.join(', ')}`);
  }

  const parsedProducts: Array<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>> = [];

  for (let idx = 1; idx < rawLines.length; idx++) {
    const cols = parseCsvLine(rawLines[idx]);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = cols[i] ?? '';
    });

    const name = row.name?.trim();
    if (!name) continue;

    const categoryNames = (row.category || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);
    const collectionNames = (row.collection_name || '')
      .split('|')
      .map((s) => s.trim())
      .filter(Boolean);

    const galleryUrls: string[] = [];
    const imageRef = (row.image_files || '').trim();
    if (imageRef && imageRef !== '-') {
      const names = imageRef.split('|').map((s) => s.trim()).filter(Boolean);
      for (const imgName of names) {
        const media = mediaMap.get(imgName.toLowerCase());
        if (!media) {
          throw new Error(`File gambar "${imgName}" (baris ${idx + 1}) belum ikut dipilih.`);
        }
        const uploaded = await uploadAssetFile(media, 'image', userId);
        galleryUrls.push(uploaded.url);
      }
    }

    let videoUrl = '';
    const videoRef = (row.video_file || '').trim();
    if (videoRef && videoRef !== '-') {
      const media = mediaMap.get(videoRef.toLowerCase());
      if (!media) {
        throw new Error(`File video "${videoRef}" (baris ${idx + 1}) belum ikut dipilih.`);
      }
      const uploaded = await uploadAssetFile(media, 'video', userId);
      videoUrl = uploaded.url;
    }

    const rawStatus = (row.status || 'published').toLowerCase();
    const status: ProductStatus =
      rawStatus === 'draft' || rawStatus === 'archived' ? rawStatus : 'published';

    parsedProducts.push({
      userId,
      slug: slugify(name),
      name,
      brand: row.brand?.trim() || '',
      itemType: 'product',
      priceIdr: Math.max(0, Number(String(row.price_idr || '0').replace(/[^\d]/g, '')) || 0),
      soldCount: 0,
      category: categoryNames[0] || 'Laptop & Komputer',
      categoryNames: categoryNames.length > 0 ? categoryNames : ['Laptop & Komputer'],
      collectionName: collectionNames[0] || '',
      collectionNames,
      spec: row.spec?.trim() || '',
      imageUrl: galleryUrls[0] || '',
      galleryUrls,
      videoUrl,
      documentUrl: '',
      documentName: '',
      affiliateUrl: row.affiliate_url?.trim() || '',
      isTop: false,
      status,
    });
  }

  return parsedProducts;
}
