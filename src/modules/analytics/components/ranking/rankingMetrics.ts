import { count, money } from '../../../../shared/utils/format';
import { competitorPriceLink } from '../HealthParts';
import type { Rank, RankMetric, RankingItem } from '../../rankingTypes';

export interface MetricDef {
  key: RankMetric;
  label: string;
  best: string;
  column: string;
  hint: string;
  share: string | null;
  format: (v: number) => string;
}

export type MarketTier = 'top' | 'mid' | 'low' | 'solo' | 'unranked';
export type MarketPositionFilter = '' | 'top' | 'mid' | 'low' | 'unranked';

export interface RankedRow extends RankingItem {
  rank: number;
  categoryRank: number;
  categoryTotal: number;
}

export const MARKET_FILTERS: { key: MarketPositionFilter; label: string; hint: string }[] = [
  { key: '', label: 'Vị thế: Tất cả', hint: 'Hiển thị mọi sản phẩm' },
  { key: 'top', label: 'Vị thế: Dẫn đầu', hint: 'Hạng 1 hoặc nằm trong top 25% sản phẩm cùng mục trên toàn sàn' },
  { key: 'mid', label: 'Vị thế: Nhóm giữa', hint: 'Nằm ở khoảng 25%–60% sản phẩm cùng mục trên toàn sàn' },
  { key: 'low', label: 'Vị thế: Nhóm sau', hint: 'Xếp dưới 60% trong mục sản phẩm trên toàn sàn' },
  { key: 'unranked', label: 'Vị thế: Chưa xếp hạng', hint: 'Chưa có số liệu, chưa đủ 20 lượt xem hoặc chưa có đối thủ cùng mục' },
];

export const METRICS: MetricDef[] = [
  { key: 'units', label: 'Bán chạy', best: 'Bán chạy nhất shop', column: 'Đã bán (30 ngày)', hint: 'Số món bán được trong 30 ngày, giống "Đã bán" trên trang sản phẩm. Đơn huỷ không tính.', share: 'số món shop bán', format: v => `${count(v)} món` },
  { key: 'revenue', label: 'Doanh thu', best: 'Doanh thu cao nhất shop', column: 'Doanh thu (30 ngày)', hint: 'Tiền bán được trong 30 ngày, đơn huỷ không tính.', share: 'doanh thu shop', format: money },
  { key: 'views', label: 'Lượt xem', best: 'Được xem nhiều nhất shop', column: 'Lượt xem (30 ngày)', hint: 'Số lần khách mở trang sản phẩm trong 30 ngày.', share: 'lượt xem của shop', format: v => `${count(v)} lượt` },
  { key: 'cart_rate', label: 'Tương tác', best: 'Tương tác tốt nhất shop', column: 'Thêm vào giỏ', hint: 'Cứ 100 người xem thì bao nhiêu người thêm vào giỏ. Cần từ 20 lượt xem mới tính.', share: null, format: v => `${v}/100 người xem` },
  { key: 'likes', label: 'Yêu thích', best: 'Được thích nhiều nhất shop', column: 'Lượt thích', hint: 'Số người đang lưu sản phẩm vào danh sách yêu thích.', share: 'lượt thích của shop', format: v => `${count(v)} lượt thích` },
];

export const metricOf = (key: string) => METRICS.find(m => m.key === key) ?? METRICS[0];

export const valueOf = (item: RankingItem, key: RankMetric): number | null => item.metrics[key];

export function ranked(items: RankingItem[], key: RankMetric): RankingItem[] {
  return [...items].sort((a, b) => (valueOf(b, key) ?? -1) - (valueOf(a, key) ?? -1));
}

export function rankItems(items: RankingItem[], key: RankMetric): RankedRow[] {
  const sorted = ranked(items, key);
  const catTotals = new Map<string, number>();
  for (const item of sorted) {
    catTotals.set(item.category, (catTotals.get(item.category) ?? 0) + 1);
  }
  const catSeen = new Map<string, number>();
  return sorted.map((item, idx) => {
    const nextCatRank = (catSeen.get(item.category) ?? 0) + 1;
    catSeen.set(item.category, nextCatRank);
    return {
      ...item,
      rank: idx + 1,
      categoryRank: nextCatRank,
      categoryTotal: catTotals.get(item.category) ?? 1,
    };
  });
}

export function marketTier(rank: Rank | null, active: boolean): MarketTier {
  if (!active || !rank) return 'unranked';
  if (rank.of <= 1) return 'solo';
  const ratio = rank.rank / rank.of;
  if (rank.rank === 1 || ratio <= 0.25) return 'top';
  if (rank.rank === rank.of || (rank.of >= 4 && ratio > 0.6)) return 'low';
  return 'mid';
}

export function matchesMarketFilter(rank: Rank | null, active: boolean, filter: MarketPositionFilter): boolean {
  if (!filter) return true;
  const tier = marketTier(rank, active);
  if (filter === 'unranked') return tier === 'unranked' || tier === 'solo';
  return tier === filter;
}

export function marketTierInfo(
  rank: Rank | null,
  active: boolean,
  metric: RankMetric,
  views: number,
): { tier: MarketTier; badge: string; detail: string; fillPct: number } {
  const tier = marketTier(rank, active);
  if (tier === 'unranked') {
    if (metric === 'cart_rate' && rank === null) {
      return { tier, badge: 'Chưa đủ lượt xem', detail: `${count(views)}/20 xem`, fillPct: 0 };
    }
    return {
      tier,
      badge: 'Chưa xếp hạng',
      detail: '',
      fillPct: 0,
    };
  }
  if (tier === 'solo' || !rank) {
    return { tier: 'solo', badge: 'Duy nhất (1/1)', detail: '', fillPct: 0 };
  }
  const topPct = Math.max(1, Math.ceil((rank.rank / rank.of) * 100));
  const fillPct = Math.max(8, Math.round(((rank.of - rank.rank + 1) / rank.of) * 100));
  if (tier === 'top') {
    return {
      tier,
      badge: rank.rank === 1 ? 'Dẫn đầu' : `Top ${topPct}%`,
      detail: '',
      fillPct,
    };
  }
  if (tier === 'mid') {
    return {
      tier,
      badge: rank.of >= 4 ? `Top ${topPct}%` : 'Nhóm giữa',
      detail: '',
      fillPct,
    };
  }
  return {
    tier,
    badge: 'Nhóm sau',
    detail: '',
    fillPct,
  };
}

export function nextLink(item: RankingItem, next: 'pricing' | 'tags' | null): { to: string; label: string } | null {
  if (next === 'pricing') return { to: competitorPriceLink(item.category), label: 'Xem giá' };
  if (next === 'tags') return { to: `/seller/insights/tag-gap?categoryId=${encodeURIComponent(item.category)}`, label: 'Xem tag' };
  return null;
}
