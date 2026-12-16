import { useState } from 'react';
import { Table, Input, Segmented } from 'antd';
import { Search, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { HealthRow } from '../../healthTypes';
import { detailLink } from './HealthCells';
import { columnsFor } from './healthColumns';
import { TIER_INFO, byPriority, byScore, inTier, type TierFilter } from './healthTiers';

export { TIERS, TIER_INFO, inTier, tierOf, type Tier, type TierFilter } from './healthTiers';

const SORTS = [
  { label: 'Nên sửa trước', value: 'priority' },
  { label: 'Điểm', value: 'score' },
] as const;

export function HealthList({
  items,
  filter,
  onFilter,
  activeIssue,
  onClearIssue,
  issueLabel,
}: {
  items: HealthRow[];
  filter: TierFilter;
  onFilter: (t: TierFilter) => void;
  activeIssue?: string;
  onClearIssue?: () => void;
  issueLabel?: string;
}) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<(typeof SORTS)[number]['value']>('priority');

  const filtered = items
    .filter(i => inTier(i, filter))
    .filter(i => !search.trim() || (i.title || '').toLowerCase().includes(search.trim().toLowerCase()))
    .sort(sort === 'priority' ? byPriority : byScore);

  const chips = [
    ...(filter ? [{ label: `Mức điểm: ${TIER_INFO[filter].label}`, clear: () => onFilter('') }] : []),
    ...(activeIssue && onClearIssue ? [{ label: issueLabel || activeIssue, clear: onClearIssue }] : []),
  ];

  return (
    <section className="rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6">
      <div className="mb-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="m-0 text-base font-bold text-stone-900">
            {search.trim() ? `Đang hiển thị ${filtered.length} / ${items.length} sản phẩm` : `Shop đang có ${items.length} sản phẩm`}
          </h2>
          {chips.map(c => (
            <button
              key={c.label}
              type="button"
              onClick={c.clear}
              aria-label={`Bỏ lọc ${c.label}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-stone-900 px-2.5 py-0.5 text-xs font-semibold text-white transition hover:bg-stone-700"
            >
              <span>{c.label}</span>
              <X size={12} aria-hidden />
            </button>
          ))}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <span className="text-xs text-stone-500">Xếp:</span>
          <Segmented size="small" options={[...SORTS]} value={sort} onChange={v => setSort(v as typeof sort)} aria-label="Sắp xếp" />
          <div className="w-full sm:w-64">
            <Input
              prefix={<Search size={14} className="text-stone-400" />}
              placeholder="Tìm theo tên sản phẩm"
              allowClear
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="!rounded-xl !border-stone-200 !text-[13px]"
            />
          </div>
        </div>
      </div>

      <Table
        rowKey="product_id"
        columns={columnsFor(Math.max(0, ...items.map(i => i.priority)))}
        dataSource={filtered}
        size="small"
        tableLayout="fixed"
        pagination={{
          pageSize: 10,
          hideOnSinglePage: true,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50'],
          showTotal: (total, range) => (
            <span className="text-xs text-stone-500">
              {range[0]} đến {range[1]} trên {total} sản phẩm
            </span>
          ),
          className: '!px-4 !py-3 !m-0 border-t border-stone-100 flex items-center justify-between',
        }}
        onRow={row => ({
          onClick: () => navigate(detailLink(row.product_id)),
          className: 'cursor-pointer hover:!bg-stone-50/60 transition-colors',
        })}
        locale={{ emptyText: 'Không có sản phẩm nào khớp bộ lọc.' }}
      />
    </section>
  );
}
