import { useEffect, useState } from 'react';
import { Table, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { Link } from 'react-router-dom';
import type { RankMetric } from '../../rankingTypes';
import { cleanTitle } from '../../format';
import { detailLink } from '../health/HealthCells';
import { FOCUS } from '../health/healthStats';
import { Thumb } from '../health/Thumb';
import { CategoryTag, InsightList, MarketRank, MetricCell, RankBadge, RankingRowActions, ScoreTag } from './RankingCells';
import { metricOf, valueOf, type RankedRow } from './rankingMetrics';

export function RankingTable({
  rows,
  total,
  metric,
  category,
  multiCategory,
  onCategory,
}: {
  rows: RankedRow[];
  total: number;
  metric: RankMetric;
  category: string;
  multiCategory: boolean;
  onCategory: (c: string) => void;
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setPage(1);
  }, [rows.length, metric, category]);

  const m = metricOf(metric);
  const rankByCategory = Boolean(category) || !multiCategory;

  const columns: ColumnsType<RankedRow> = [
    {
      title: (
        <Tooltip
          title={
            rankByCategory
              ? 'Thứ hạng trong mục sản phẩm này tại shop'
              : 'Thứ hạng chung trong toàn shop'
          }
        >
          {rankByCategory ? 'Hạng mục' : 'Hạng shop'}
        </Tooltip>
      ),
      key: 'rank',
      width: 82,
      align: 'center',
      render: (_, r) => {
        const active = (valueOf(r, metric) ?? 0) > 0;
        if (rankByCategory) {
          return (
            <RankBadge
              rank={r.categoryRank}
              active={active}
              tooltip={multiCategory && r.rank !== r.categoryRank ? `Hạng chung toàn shop: #${r.rank}` : undefined}
            />
          );
        }
        return (
          <RankBadge
            rank={r.rank}
            active={active}
            tooltip={multiCategory ? `Hạng trong mục "${r.category}": #${r.categoryRank}` : undefined}
          />
        );
      },
    },
    {
      title: 'Sản phẩm',
      key: 'title',
      width: 280,
      render: (_, r) => {
        const title = cleanTitle(r.title);
        return (
          <div className="flex min-w-0 items-center gap-3 py-0.5">
            <span className="shrink-0">
              <Thumb src={r.thumbnail} size={40} />
            </span>
            <div className="min-w-0 flex-1">
              <Link
                to={detailLink(r.product_id)}
                className={`line-clamp-1 text-xs font-bold text-stone-900 no-underline transition-colors hover:text-[#007700] ${FOCUS}`}
                title={title}
              >
                {title}
              </Link>
              <ScoreTag score={r.score} />
            </div>
          </div>
        );
      },
    },
    ...(!category && multiCategory
      ? [
          {
            title: 'Mục sản phẩm',
            key: 'category',
            width: 135,
            render: (_: unknown, r: RankedRow) => (
              <CategoryTag category={r.category} onClick={() => onCategory(r.category)} />
            ),
          },
        ]
      : []),
    {
      title: <Tooltip title={m.hint}>{m.column}</Tooltip>,
      key: 'metric',
      width: 155,
      render: (_, r) => <MetricCell item={r} metric={m} total={total} />,
    },
    {
      title: (
        <Tooltip title="Vị trí so với tất cả sản phẩm cùng mục trên toàn sàn VietCraft">
          Vị thế toàn sàn
        </Tooltip>
      ),
      key: 'market',
      width: 165,
      render: (_, r) => (
        <MarketRank
          rank={r.market[metric]}
          category={r.category}
          active={(valueOf(r, metric) ?? 0) > 0}
          metric={metric}
          views={r.metrics.views}
        />
      ),
    },
    {
      title: 'Gợi ý',
      key: 'insights',
      render: (_, r) => <InsightList item={r} />,
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 112,
      align: 'right',
      render: (_, r) => (
        <RankingRowActions id={r.product_id} title={cleanTitle(r.title)} field={r.insights.find(i => i.field)?.field} />
      ),
    },
  ];

  return (
    <Table<RankedRow>
      rowKey="product_id"
      size="small"
      tableLayout="fixed"
      columns={columns}
      dataSource={rows}
      scroll={{ x: 1060 }}
      pagination={{
        current: page,
        pageSize,
        onChange: (p, ps) => {
          setPage(p);
          setPageSize(ps);
        },
        hideOnSinglePage: true,
        showSizeChanger: true,
        pageSizeOptions: ['10', '20', '50'],
        showTotal: (t, range) => (
          <span className="text-xs text-stone-500">
            {range[0]}–{range[1]} / {t} sản phẩm
          </span>
        ),
        className: '!px-4 !py-3 !m-0 border-t border-stone-100 flex items-center justify-between',
      }}
      locale={{ emptyText: 'Không có sản phẩm nào khớp bộ lọc.' }}
    />
  );
}
