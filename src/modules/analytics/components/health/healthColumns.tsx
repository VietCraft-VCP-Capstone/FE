import { Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { CheckCircle2, ChevronRight, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import { decimal, plainText, scoreText, cleanTitle } from '../../format';
import type { HealthRow } from '../../healthTypes';
import { PriorityCell, detailLink } from './HealthCells';
import { coverageText } from './factorState';
import { TIER_INFO, tierOf } from './healthTiers';
import { cleanTodoText } from './visibleTodos';
import { editLink } from '../HealthParts';
import { Thumb } from './Thumb';
import { Chip } from '../ui';

const PRIORITY_TIP = 'Ưu tiên = điểm có thể tăng × lượt xem; sản phẩm nhiều người xem mà ít bỏ giỏ (so với các sản phẩm khác trong shop) được đẩy lên';

function TodoCell({ row }: { row: HealthRow }) {
  if (!row.top_todo) {
    return (
      <div className="inline-flex items-center gap-1.5 text-[13px] text-stone-500">
        <CheckCircle2 size={14} className="text-[#007700]" aria-hidden />
        <span>Không còn việc cần làm</span>
      </div>
    );
  }
  return (
    <div className="flex max-w-full items-center gap-2 text-[13px] text-stone-800" title={plainText(row.top_todo)}>
      <span className="truncate">{cleanTodoText(row.top_todo.split(/\.\s/)[0])}</span>
    </div>
  );
}

const PriorityTitle = (
  <Tooltip title={PRIORITY_TIP}>
    <span tabIndex={0} className="inline-flex cursor-help items-center gap-1">
      Ưu tiên <Info size={13} className="text-stone-400" aria-hidden />
    </span>
  </Tooltip>
);

function ProductCell({ row }: { row: HealthRow }) {
  return (
    <div className="flex min-w-0 items-center gap-3 py-1">
      <span className="shrink-0">
        <Thumb src={row.thumbnail} size={44} />
      </span>
      <div className="min-w-0">
        <Link
          to={detailLink(row.product_id)}
          className="block truncate text-[13px] font-semibold text-stone-900 no-underline hover:text-[#007700]"
          onClick={e => e.stopPropagation()}
          title={row.title}
        >
          {cleanTitle(row.title)}
        </Link>
        <div className="mt-1.5 md:hidden">
          <TodoCell row={row} />
          {row.priority > 0 && (
            <p className="m-0 mt-1 text-[11px] text-stone-500">Ưu tiên: {decimal(row.views_30d / 30, 1)} lượt xem/ngày</p>
          )}
        </div>
      </div>
    </div>
  );
}

export const columnsFor = (maxPriority: number): ColumnsType<HealthRow> => [
  { title: 'Sản phẩm', key: 'title', render: (_, row) => <ProductCell row={row} /> },
  {
    title: 'Độ hoàn thiện',
    key: 'score',
    width: 150,
    align: 'right',
    render: (_, row) => (
      <div className="flex flex-col items-end">
        {row.score === null
          ? <span className="text-xs text-stone-400">Đang chấm</span>
          : <span className="text-lg font-extrabold tabular-nums text-stone-900">{scoreText(row.score)}</span>}
        <span className="whitespace-nowrap text-[11px] tabular-nums text-stone-500">
          {row.coverage ? coverageText(row.coverage) : '—'}
        </span>
        {row.stale && <span className="mt-0.5 whitespace-nowrap text-[11px] font-medium text-amber-700">đang cập nhật</span>}
      </div>
    ),
  },
  {
    title: 'Mức',
    key: 'tier',
    width: 150,
    render: (_, row) => {
      const tier = tierOf(row);
      return (
        <div className="flex flex-col items-start gap-1">
          {tier && <Chip tone={TIER_INFO[tier].tone}>{TIER_INFO[tier].label}</Chip>}
          {row.blockers.length > 0 && TIER_INFO[tier ?? 'good'].label !== TIER_INFO.blocked.label && <Chip tone="bad">{TIER_INFO.blocked.label}</Chip>}
        </div>
      );
    },
  },
  {
    title: PriorityTitle,
    key: 'priority',
    width: 150,
    align: 'right',
    responsive: ['md'],
    render: (_, row) => <PriorityCell row={row} max={maxPriority} />,
  },
  { title: 'Việc nên làm trước', key: 'todo', width: 300, responsive: ['md'], render: (_, row) => <TodoCell row={row} /> },
  {
    key: 'actions',
    responsive: ['md'],
    width: 70,
    align: 'right',
    render: (_, row) => (
      <Link
        to={editLink(row.product_id, row.top_field)}
        onClick={e => e.stopPropagation()}
        aria-label={`Sửa ${row.title}`}
        className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-[#007700] no-underline hover:underline"
      >
        Sửa
        <ChevronRight size={14} aria-hidden />
      </Link>
    ),
  },
];
