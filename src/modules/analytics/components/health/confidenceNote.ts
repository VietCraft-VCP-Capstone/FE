import type { ListingHealth } from '../../healthTypes';
import { PART } from './whyText';

const COUNTED: string[] = ['scored', 'seller_missing'];

export function confidenceNote(data: ListingHealth): string | null {
  const c = data.confidence;
  if (!c || c.level === 'Cao') return null;
  const factors = data.factors ?? [];
  const image = factors.find(f => f.key === 'image');
  if (Number(image?.evidence?.unanalyzed ?? 0) > 0) {
    return 'Có ảnh chưa đọc được nên điểm có thể đổi khi hệ thống đọc lại ảnh.';
  }
  const missing = factors.filter(f => !COUNTED.includes(f.state));
  if (missing.length) {
    return missing.map(f => `Chưa chấm ${PART[f.key].label.toLowerCase()}${f.reason ? `: ${f.reason.toLowerCase()}` : ''}.`).join(' ');
  }
  if (c.peers < 10) {
    return `Mới có ${c.peers} sản phẩm cùng loại để so nên điểm có thể đổi khi sàn có thêm sản phẩm.`;
  }
  return null;
}
