import type { HealthRow } from '../../healthTypes';
import type { HealthStatus } from '../../types';
import { STATUS_INFO } from './factorState';
import type { Tone } from '../ui';

export const TIERS = ['good', 'needs_improvement', 'poor', 'blocked'] as const;
export type Tier = (typeof TIERS)[number];
export type TierFilter = Tier | '';

export const TIER_INFO: Record<Tier, { label: string; tone: Tone }> = {
  ...STATUS_INFO,
  blocked: { label: 'Lỗi cần sửa ngay', tone: 'bad' },
};

export function tierOf(row: Pick<HealthRow, 'status' | 'score'>): HealthStatus | null {
  if (row.status) return row.status;
  if (row.score === null) return null;
  if (row.score >= 80) return 'good';
  return row.score >= 50 ? 'needs_improvement' : 'poor';
}

export const inTier = (row: HealthRow, filter: TierFilter) =>
  !filter || (filter === 'blocked' ? row.blockers.length > 0 : tierOf(row) === filter);

const FIX_ORDER: Record<string, number> = { poor: 1, needs_improvement: 2, good: 3 };
const fixRank = (row: HealthRow) => (row.blockers.length > 0 ? 0 : FIX_ORDER[tierOf(row) ?? ''] ?? 4);
const scoreAsc = (a: HealthRow, b: HealthRow) => (a.score ?? Number.MAX_SAFE_INTEGER) - (b.score ?? Number.MAX_SAFE_INTEGER);

export const byScore = (a: HealthRow, b: HealthRow) =>
  Number(b.blockers.length > 0) - Number(a.blockers.length > 0) || scoreAsc(a, b);

export const byPriority = (a: HealthRow, b: HealthRow) =>
  fixRank(a) - fixRank(b) || b.priority - a.priority || scoreAsc(a, b);
