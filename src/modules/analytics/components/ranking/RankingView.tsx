import { useState } from 'react';
import { Button, Card, Input, Segmented, Select } from 'antd';
import { ArrowRight, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { cleanTitle } from '../../format';
import { count } from '../../../../shared/utils/format';
import { useInsight } from '../../hooks/useInsight';
import type { ListingRanking, RankMetric } from '../../rankingTypes';
import { InsightBlock } from '../InsightBlock';
import { RankingTable } from './RankingTable';
import {
  MARKET_FILTERS,
  METRICS,
  matchesMarketFilter,
  metricOf,
  rankItems,
  valueOf,
  type MarketPositionFilter,
} from './rankingMetrics';

const VALID_POS = new Set<MarketPositionFilter>(['top', 'mid', 'low', 'unranked']);

export function RankingView({
  params,
  setParam,
  patchParams,
}: {
  params: URLSearchParams;
  setParam: (key: string, value: string) => void;
  patchParams?: (patch: Record<string, string>) => void;
}) {
  const metric = metricOf(params.get('metric') || '').key;
  const rawCategory = params.get('cat') || '';
  const rawPos = (params.get('pos') || '') as MarketPositionFilter;
  const pos: MarketPositionFilter = VALID_POS.has(rawPos) ? rawPos : '';
  const [search, setSearch] = useState('');
  const ranking = useInsight<ListingRanking>('/listings/ranking');

  const setMetric = (m: RankMetric) => setParam('metric', m === 'units' ? '' : m);
  const updateMany = (patch: Record<string, string>) => {
    if (patchParams) {
      patchParams(patch);
      return;
    }
    Object.entries(patch).forEach(([k, v]) => setParam(k, v));
  };

  return (
    <InsightBlock state={ranking.state} onRetry={ranking.reload}>
      {data => {
        const category = data.categories.some(c => c.name === rawCategory) ? rawCategory : '';
        const multiCategory = data.categories.length > 1;
        const rankedAll = rankItems(data.items, metric);
        const categoryItems = category ? rankedAll.filter(i => i.category === category) : rankedAll;
        const total = data.items.reduce((s, r) => s + (valueOf(r, metric) ?? 0), 0);

        const posCount = (key: MarketPositionFilter) =>
          key === ''
            ? categoryItems.length
            : categoryItems.filter(i => matchesMarketFilter(i.market[metric], (valueOf(i, metric) ?? 0) > 0, key)).length;

        const q = search.trim().toLowerCase();
        const rows = categoryItems.filter(
          i =>
            matchesMarketFilter(i.market[metric], (valueOf(i, metric) ?? 0) > 0, pos) &&
            (!q || cleanTitle(i.title).toLowerCase().includes(q)),
        );

        const hasActiveFilters = Boolean(category || pos || q);
        const resetFilters = () => {
          setSearch('');
          updateMany({ cat: '', pos: '' });
        };

        return (
          <Card
            styles={{ body: { padding: 0 } }}
            className="!rounded-xl !border-stone-200/90 shadow-2xs overflow-hidden"
          >
            <div className="space-y-3 border-b border-stone-100 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Segmented<RankMetric>
                  value={metric}
                  onChange={setMetric}
                  options={METRICS.map(m => ({ label: m.label, value: m.key }))}
                />
                <div className="flex items-center gap-3 text-xs text-stone-400">
                  <span>{data.window_days} ngày gần nhất</span>
                  <Link
                    to="/seller/insights/competitors"
                    className="inline-flex items-center gap-1 font-semibold text-[#007700] hover:underline"
                  >
                    So sánh đối thủ <ArrowRight size={12} />
                  </Link>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Select
                  showSearch
                  optionFilterProp="label"
                  value={category}
                  onChange={v => setParam('cat', v)}
                  aria-label="Lọc theo mục sản phẩm"
                  className="w-56"
                  options={[
                    { value: '', label: `Tất cả mục (${data.items.length})` },
                    ...data.categories.map(c => ({
                      value: c.name,
                      label: `${c.name} (${c.n_mine}/${count(c.n_market)} sàn)`,
                    })),
                  ]}
                />
                <Select
                  value={pos}
                  onChange={v => setParam('pos', v)}
                  aria-label="Lọc theo vị thế toàn sàn"
                  className="w-48"
                  options={MARKET_FILTERS.map(f => ({
                    value: f.key,
                    label: `${f.label} (${posCount(f.key)})`,
                  }))}
                />
                <Input
                  prefix={<Search size={13} className="text-stone-400" />}
                  placeholder="Tìm sản phẩm..."
                  allowClear
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="!w-52"
                />
                {hasActiveFilters && (
                  <Button type="link" size="small" onClick={resetFilters}>
                    Xoá lọc
                  </Button>
                )}
              </div>
            </div>

            <RankingTable
              rows={rows}
              total={total}
              metric={metric}
              category={category}
              multiCategory={multiCategory}
              onCategory={c => setParam('cat', c)}
            />
          </Card>
        );
      }}
    </InsightBlock>
  );
}
