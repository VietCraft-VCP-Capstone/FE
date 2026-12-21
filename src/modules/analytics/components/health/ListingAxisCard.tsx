import { ChevronRight } from 'lucide-react';
import { decimal, scoreText } from '../../format';
import type { HealthFactorV3, ListingHealth } from '../../healthTypes';
import { Chip } from '../ui';
import { statusInfo } from './factorState';

const SHORT: Record<string, string> = { image: 'Ảnh', description: 'Mô tả', tags: 'Tag', review: 'Đánh giá', price: 'Giá' };
const COUNTED = new Set(['scored', 'seller_missing']);

const barColor = (v: number) => (v >= 80 ? 'bg-[#007700]' : v >= 50 ? 'bg-amber-500' : 'bg-red-500');

function FactorBar({ f }: { f: HealthFactorV3 }) {
  const counted = COUNTED.has(f.state) && f.sub_score !== null;
  const value = counted ? Math.max(0, Math.min(100, f.sub_score ?? 0)) : 0;
  return (
    <li className="grid grid-cols-[4.5rem_1fr_3.75rem] items-center gap-3 text-sm">
      <span className="text-stone-600">{SHORT[f.key] ?? f.label}</span>
      <span className="h-2 overflow-hidden rounded-full bg-stone-100">
        {counted && <span className={`block h-full rounded-full ${barColor(value)}`} style={{ width: `${Math.max(3, value)}%` }} />}
      </span>
      <span className={`whitespace-nowrap text-right text-xs tabular-nums ${counted ? 'font-semibold text-stone-800' : 'text-stone-500'}`}>
        {counted ? decimal(value, 0) : 'chưa tính'}
      </span>
    </li>
  );
}

export function ListingAxisCard({ data, onOpenDetail }: { data: ListingHealth; onOpenDetail: () => void }) {
  const info = statusInfo(data.status);
  return (
    <section aria-labelledby="axis-listing" className="flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6">
      <h2 id="axis-listing" className="m-0 text-xs font-bold uppercase tracking-wider text-stone-500">Độ hoàn thiện tin đăng</h2>
      <div className="mt-2 flex items-end gap-3">
        <p className="m-0 leading-none">
          <span className="text-4xl font-extrabold tabular-nums text-stone-900">{data.score === null ? '—' : scoreText(data.score)}</span>
          <span className="ml-1 text-sm font-medium text-stone-500">/100</span>
        </p>
        <Chip tone={info.tone}>{info.label}</Chip>
      </div>
      <p className="m-0 mt-1 text-xs text-stone-500">Đo thông tin trên trang, không dự đoán số đơn</p>
      <ul className="m-0 mt-4 list-none space-y-2.5 p-0">
        {(data.factors ?? []).map(f => <FactorBar key={f.key} f={f} />)}
      </ul>
      <button type="button" onClick={onOpenDetail} className="mt-auto inline-flex cursor-pointer items-center gap-0.5 self-start pt-4 text-sm font-semibold text-[#007700] hover:underline">
        Chi tiết từng tiêu chí <ChevronRight size={15} aria-hidden />
      </button>
    </section>
  );
}
