import type { ReactNode } from 'react';
import { Check, Plus } from 'lucide-react';
import type { SearchQueryInsight } from '../../healthTypes';

const TOP_RANK = 3;

function Volume({ searches, max }: { searches: number; max: number }) {
  const width = Math.max(6, Math.round((searches / max) * 100));
  return (
    <div className="mt-1 flex items-center gap-2">
      <span className="h-1.5 w-20 overflow-hidden rounded-full bg-stone-100">
        <span className="block h-full rounded-full bg-[#007700]/60" style={{ width: `${width}%` }} />
      </span>
      <span className="text-[11px] tabular-nums text-stone-500">{searches.toLocaleString('vi-VN')} lượt tìm</span>
    </div>
  );
}

function RankBadge({ rank }: { rank: number | null }) {
  if (rank === null) return <span className="shrink-0 text-[11px] text-stone-400">chưa lên trang đầu</span>;
  const tone = rank <= TOP_RANK ? 'bg-emerald-50 text-emerald-700' : 'bg-stone-100 text-stone-700';
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${tone}`}>Vị trí #{rank}</span>;
}

function Group({ title, count, hint, badge, children }: {
  title: string;
  count: number;
  hint: string;
  badge: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-stone-200/80 px-3.5 pb-1 pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
        <h3 className="m-0 inline-flex items-center gap-1.5 text-sm font-bold text-stone-900">
          {title}
          <span className={`rounded-full px-1.5 text-[11px] font-bold ${badge}`}>{count}</span>
        </h3>
        <span className="text-[11px] text-stone-500">{hint}</span>
      </div>
      <ul className="m-0 mt-1 list-none divide-y divide-stone-100 p-0">{children}</ul>
    </div>
  );
}

function Row({ q, max, children }: { q: SearchQueryInsight; max: number; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-semibold text-stone-900">{q.query}</div>
        <Volume searches={q.searches} max={max} />
      </div>
      {children}
    </li>
  );
}

export function SearchQueryGroups({ queries, attachedMap, attachingQuery, onAttach }: {
  queries: SearchQueryInsight[];
  attachedMap: Record<string, boolean>;
  attachingQuery: string | null;
  onAttach: (query: string) => void;
}) {
  const max = Math.max(1, ...queries.map(q => q.searches));
  const missing = queries.filter(q => !q.covered);
  const covered = queries.filter(q => q.covered);
  return (
    <div className="mt-4 grid items-start gap-4 lg:grid-cols-2">
      <Group title="Nên gắn thêm" count={missing.length} hint="Chỉ gắn từ đúng với sản phẩm" badge="bg-amber-50 text-amber-800">
        {missing.length === 0 && <li className="py-2.5 text-xs text-stone-500">Từ khách hay gõ đều đã có trong tên hoặc tag.</li>}
        {missing.map(q => (
          <Row key={q.query} q={q} max={max}>
            {attachedMap[q.query] ? (
              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-emerald-700">
                <Check size={13} aria-hidden />
                Vừa gắn
              </span>
            ) : (
              <button
                type="button"
                disabled={attachingQuery === q.query}
                onClick={() => onAttach(q.query)}
                title={`Gắn «${q.query}» vào tag sản phẩm`}
                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#007700] bg-white px-2.5 text-[11px] font-bold text-[#007700] transition-colors hover:bg-emerald-50 disabled:opacity-60"
              >
                <Plus size={12} aria-hidden />
                {attachingQuery === q.query ? 'Đang gắn...' : 'Gắn vào tag'}
              </button>
            )}
          </Row>
        ))}
      </Group>
      <Group title="Đã có trong tên/tag" count={covered.length} hint="Vị trí khi khách gõ đúng từ này" badge="bg-emerald-50 text-emerald-700">
        {covered.length === 0 && <li className="py-2.5 text-xs text-stone-500">Chưa có từ nào trong tên hoặc tag.</li>}
        {covered.map(q => (
          <Row key={q.query} q={q} max={max}>
            <RankBadge rank={q.actual_rank} />
          </Row>
        ))}
      </Group>
    </div>
  );
}
