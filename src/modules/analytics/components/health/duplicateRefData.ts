import type { HealthCheck, ImageEvidence } from '../../healthTypes';
import { editLink } from '../HealthParts';

export interface DuplicateRef {
  url: string;
  label: string;
  shop?: string;
  href?: string;
  imageIndex?: number;
  similar?: boolean;
}

interface Match {
  product_id?: string;
  url?: string;
  level?: string;
  same_shop?: boolean;
  shop_name?: string;
  title?: string;
}

function matchesOf(check?: HealthCheck): Match[] {
  const raw = check?.evidence?.matches;
  return Array.isArray(raw) ? (raw as Match[]) : [];
}

function fromMatch(m: Match & { url: string; product_id: string }): DuplicateRef {
  const kind = m.level === 'similar' ? 'Gần giống ảnh' : 'Trùng ảnh';
  const product = m.title ? `“${m.title}”` : 'sản phẩm khác';
  const shop = m.same_shop ? 'Shop của bạn' : m.shop_name ? `Shop ${m.shop_name}` : 'Shop khác';
  const href = m.same_shop ? editLink(m.product_id) : `/product/${m.product_id}`;
  return { url: m.url, label: `${kind} của ${product} · ${shop}`, shop, href, similar: m.level === 'similar' };
}

export function duplicateRefs(img: ImageEvidence, list: ImageEvidence[], checks: (HealthCheck | undefined)[]): DuplicateRef[] {
  const refs: DuplicateRef[] = [];
  const own = img.dup_of;
  if (img.duplicate && typeof own === 'number' && list[own]) {
    refs.push({ url: list[own].url, label: `Ảnh #${own + 1} của sản phẩm này`, shop: 'Trong bài này', imageIndex: own });
  }
  const seen = new Set<string>();
  for (const m of checks.flatMap(matchesOf)) {
    if (!m.url || !m.product_id || seen.has(m.url)) continue;
    if (!m.same_shop && m.level === 'similar') continue;
    seen.add(m.url);
    refs.push(fromMatch({ ...m, url: m.url, product_id: m.product_id }));
  }
  return refs;
}
