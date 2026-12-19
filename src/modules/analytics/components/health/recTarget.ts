import { decimal } from '../../format';
import type { HealthRecommendation } from '../../healthTypes';

const MEDIAN: Record<string, string> = { group: 'Trung vị nhóm hàng', all: 'Trung vị toàn sàn' };
const SHARE_SCOPE: Record<string, string> = { group: 'cùng nhóm hàng', all: 'trên sàn' };

export function targetLine(r: HealthRecommendation): string | null {
  const { current_value: current, target, unit, level } = r.evidence;
  if (typeof target !== 'number' || !Number.isFinite(target)) return null;
  if (unit === 'share') return `${decimal(target, 0)}% sản phẩm ${SHARE_SCOPE[String(level)] ?? 'cùng danh mục'} có ghi`;
  const median = MEDIAN[String(level)] ?? 'Trung vị danh mục';
  return `Hiện: ${decimal(Number(current), 0)} ${unit ?? ''} · ${median}: ${decimal(target, 0)} ${unit ?? ''}`.trim();
}
