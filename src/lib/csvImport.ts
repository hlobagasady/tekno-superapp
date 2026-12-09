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
    '',
    '',
    'https://shopee.co.id/list/Mouse',
    'published',
  ];

  const notes = [
    '# PETUNJUK: Jangan ubah baris header pertama.',
    '# category & collection_name: pisahkan dengan tanda | jika lebih dari satu.',
    '# image_files & video_file: boleh dikosongkan atau diisi - (nanti bisa upload di aplikasi).',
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

function detectDelimiter(text: string): ',' | ';' {
  const firstLine = text.split(/\r?\n/, 1)[0] ?? '';
  const commas = (firstLine.match(/,/g) ?? []).length;
  const semicolons = (firstLine.match(/;/g) ?? []).length;
  return semicolons > commas ? ';' : ',';
}

/**
 * RFC-4180 compliant CSV parser:
 * - Preserves newlines inside quoted "..." cells (such as multi-line specs).
 * - Handles escaped quotes ("") and auto-detects comma vs semicolon delimiters.
 */
function parseCsvRecords(rawText: string): string[][] {
  const text = rawText.replace(/^\uFEFF/, '');
  const delimiter = detectDelimiter(text);
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"') {
        if (next === '"') {
          currentCell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell.trim());
      rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }

  if (currentCell.length > 0 || currentRow.length > 0) {
    currentRow.push(currentCell.trim());
    rows.push(currentRow);
  }

  return rows.filter((row) => {
    const hasContent = row.some((cell) => cell.trim() !== '');
    if (!hasContent) return false;
    const first = (row[0] ?? '').trim();
    return !first.startsWith('#');
  });
}

export async function parseBulkImportFiles(
  files: FileList | File[],
  userId?: string
): Promise<Array<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>>> {
  const fileArray = Array.from(files);
  const dataFile = fileArray.find((f) => /\.(csv|txt)$/i.test(f.name));
  if (!dataFile) {
    throw new Error('Pilih satu file CSV (.csv/.txt) untuk diimport.');
  }

  const mediaMap = new Map<string, File>();
  fileArray.forEach((f) => {
    if (f !== dataFile) {
      mediaMap.set(f.name.toLowerCase(), f);
    }
  });

  const text = await dataFile.text();
  const records = parseCsvRecords(text);

  if (records.length < 2) {
    throw new Error('File CSV tidak memiliki baris data produk.');
  }

  const headers = records[0].map((h) => h.trim().toLowerCase());
  const required = ['name', 'brand', 'price_idr', 'category', 'spec', 'affiliate_url'];
  const missing = required.filter((col) => !headers.includes(col));
  if (missing.length > 0) {
    throw new Error(`Kolom wajib tidak ditemukan di CSV: ${missing.join(', ')}`);
  }

  const parsedProducts: Array<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>> = [];

  for (let idx = 1; idx < records.length; idx++) {
    const cols = records[idx];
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
      const entries = imageRef.split('|').map((s) => s.trim()).filter(Boolean);
      for (const entry of entries) {
        if (/^https?:\/\//i.test(entry)) {
          galleryUrls.push(entry);
          continue;
        }
        const media = mediaMap.get(entry.toLowerCase());
        if (!media) {
          throw new Error(`File gambar "${entry}" (produk #${idx}: ${name}) belum ikut dipilih.`);
        }
        const uploaded = await uploadAssetFile(media, 'image', userId);
        galleryUrls.push(uploaded.url);
      }
    }

    let videoUrl = '';
    const videoRef = (row.video_file || '').trim();
    if (videoRef && videoRef !== '-') {
      if (/^https?:\/\//i.test(videoRef)) {
        videoUrl = videoRef;
      } else {
        const media = mediaMap.get(videoRef.toLowerCase());
        if (!media) {
          throw new Error(`File video "${videoRef}" (produk #${idx}: ${name}) belum ikut dipilih.`);
        }
        const uploaded = await uploadAssetFile(media, 'video', userId);
        videoUrl = uploaded.url;
      }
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
