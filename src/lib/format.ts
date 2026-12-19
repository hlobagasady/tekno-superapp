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

const ALLOWED_RICH_TAGS = new Set([
  'B',
  'STRONG',
  'I',
  'EM',
  'U',
  'S',
  'P',
  'BR',
  'DIV',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'H3',
  'H4',
  'CODE',
  'SPAN',
]);

export function stripHtml(input: string): string {
  if (!input) return '';
  return input
    .replace(/<(br|\/p|\/div|\/li|\/blockquote)[^>]*>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\s+/g, ' ')
    .trim();
}

export function sanitizeRichHtml(input: string): string {
  if (!input) return '';
  if (!/<[a-z][\s\S]*>/i.test(input)) {
    return input
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/\n/g, '<br />');
  }
  if (typeof DOMParser === 'undefined') return input;
  const doc = new DOMParser().parseFromString(input, 'text/html');
  const walk = (node: Node): void => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        if (!ALLOWED_RICH_TAGS.has(el.tagName)) {
          if (el.tagName === 'SCRIPT' || el.tagName === 'STYLE' || el.tagName === 'IFRAME') {
            el.remove();
            continue;
          }
          const frag = doc.createDocumentFragment();
          while (el.firstChild) frag.appendChild(el.firstChild);
          walk(frag);
          el.replaceWith(frag);
          continue;
        }
        // Strip all attributes except clean class/style-free elements
        for (const attr of Array.from(el.attributes)) {
          el.removeAttribute(attr.name);
        }
        walk(el);
      }
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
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
