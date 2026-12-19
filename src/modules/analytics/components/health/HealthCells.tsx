import { decimal, NA } from '../../format';
import type { HealthRow } from '../../healthTypes';

export const detailLink = (id: string) => `/seller/insights/listings/${id}`;

export function PriorityCell({ row, max }: { row: HealthRow; max: number }) {
  if (row.priority <= 0) return <>{NA}</>;
  const width = max > 0 ? Math.max(6, (row.priority / max) * 100) : 0;
  return (
    <div className="flex flex-col items-end gap-1 text-[13px] tabular-nums">
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-stone-100" aria-hidden>
        <span className="block h-full rounded-full bg-[#007700]" style={{ width: `${width}%` }} />
      </span>
      <span className="text-[11px] text-stone-500">{decimal(row.views_30d / 30, 1)} lượt xem/ngày</span>
    </div>
  );
}
