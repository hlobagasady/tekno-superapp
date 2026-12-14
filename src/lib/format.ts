export function formatRupiah(amount: number): string {
  if (!amount || amount <= 0) return 'Gratis';
  return 'Rp ' + Math.round(amount).toLocaleString('id-ID');
}

export function formatCompactRupiah(amount: number): string {
  if (!amount || amount <= 0) return 'Gratis';
  if (amount >= 1_000_000) {
    const jt = amount / 1_000_000;
    return `Rp ${jt % 1 === 0 ? jt.toFixed(0) : jt.toFixed(1)} jt`;
  }
  if (amount >= 1_000) {
    return `Rp ${Math.round(amount / 1_000)} rb`;
  }
  return formatRupiah(amount);
}

export function formatSoldCount(count: number): string {
  if (!count || count <= 0) return 'Baru';
  if (count >= 1000) {
    const k = count / 1000;
    return `${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}rb+ terjual`;
  }
  return `${count.toLocaleString('id-ID')} terjual`;
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function sanitizeFilename(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function getProductShareUrl(slugOrId: string): string {
  const path = `/produk/${encodeURIComponent(slugOrId)}`;
  if (typeof window === 'undefined') return path;
  return `${window.location.origin}${path}`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // fallback below
  }
  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
}
