import type { HealthStatus } from '../../types';
import type { Tone } from '../ui';

export const TIER_COLOR: Record<Tone, string> = {
  good: '#007700', warn: '#b45309', bad: '#BA1A1A', neutral: '#6B7280', info: '#0369a1', brand: '#007700',
};

export const STATUS_INFO: Record<HealthStatus, { label: string; tone: Tone }> = {
  good: { label: 'Tốt', tone: 'good' },
  needs_improvement: { label: 'Cần cải thiện', tone: 'warn' },
  poor: { label: 'Kém', tone: 'bad' },
};

export function statusTier(status: HealthStatus | null | undefined, score: number | null): { label: string; tone: Tone } {
  return status && STATUS_INFO[status] ? STATUS_INFO[status] : healthTier(score);
}

export function healthTier(score: number | null): { label: string; tone: Tone } {
  if (score === null) return { label: 'Thiếu dữ liệu', tone: 'neutral' };
  if (score >= 80) return { label: 'Tốt', tone: 'good' };
  if (score >= 50) return { label: 'Cần cải thiện', tone: 'warn' };
  return { label: 'Kém', tone: 'bad' };
}
