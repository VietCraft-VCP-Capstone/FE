import type { HealthStatus } from '../../types';
import type { HealthFactorV3 } from '../../healthTypes';
import type { Tone } from '../ui';
import { healthTier } from './tier';

export const STATUS_INFO: Record<HealthStatus, { label: string; tone: Tone }> = {
  good: { label: 'Tốt', tone: 'good' },
  needs_improvement: { label: 'Cần cải thiện', tone: 'warn' },
  poor: { label: 'Kém', tone: 'bad' },
};

export function statusInfo(status: HealthStatus | null | undefined): { label: string; tone: Tone } {
  return (status && STATUS_INFO[status]) || { label: 'Chưa có điểm', tone: 'neutral' };
}

export const AI_HINT = 'AI đoán, có thể nhầm nên không trừ điểm. Bạn xem lại mục này.';

function tagFactorChip(f: HealthFactorV3): { label: string; tone: Tone } {
  const ev = f.evidence ?? {};
  const approved = typeof ev.approved === 'number' ? ev.approved : 0;
  const matched = typeof ev.matched_opportunities === 'number' ? ev.matched_opportunities : null;
  const total = typeof ev.total_opportunities === 'number' ? ev.total_opportunities : null;

  if (approved === 0) return { label: 'Chưa gắn tag', tone: 'warn' };
  if (matched !== null && total !== null && total > 0) {
    const good = matched >= total || (f.sub_score !== null && f.sub_score >= 70);
    return { label: `Đã gắn ${matched}/${total} từ khoá gợi ý`, tone: good ? 'good' : 'warn' };
  }
  if (f.sub_score !== null && f.sub_score >= 70) {
    return { label: `${approved} tag`, tone: 'good' };
  }
  return { label: 'Cần bổ sung tag', tone: 'warn' };
}

export function factorStateChip(f: HealthFactorV3): { label: string; tone: Tone } {
  switch (f.state) {
    case 'scored':
      return f.key === 'tags' ? tagFactorChip(f) : healthTier(f.sub_score);
    case 'seller_missing':
      return f.key === 'tags' ? { label: 'Chưa gắn tag', tone: 'warn' } : { label: 'Chưa điền', tone: 'warn' };
    case 'not_applicable':
      return f.key === 'review' ? { label: 'Chưa có đánh giá', tone: 'neutral' } : { label: 'Không áp dụng', tone: 'neutral' };
    case 'technical_failure':
      return { label: 'Chưa đánh giá được', tone: 'neutral' };
  }
}

export const coverageText = (c: { evaluated: number; total: number }) =>
  `${c.evaluated === c.total ? 'Chấm đủ' : 'Chấm'} ${c.evaluated}/${c.total} tiêu chí`;

export const isExcluded = (f: HealthFactorV3) => f.state === 'not_applicable' || f.state === 'technical_failure';

export const SCORE_MEANING = 'Điểm cho biết trang sản phẩm đã đủ những gì khách cần xem và ô tìm kiếm cần đọc: ảnh rõ, từ khoá khách hay gõ, mô tả, đánh giá, giá. Điểm không đo sản phẩm bán chạy hay không, phần đó xem ở tab Xếp hạng bán hàng trong shop.';
