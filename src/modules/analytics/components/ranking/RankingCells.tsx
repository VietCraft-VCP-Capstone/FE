import { Button, Tag, Tooltip } from 'antd';
import { ArrowRight, Eye, PencilLine, TrendingDown, TrendingUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { Rank, RankMetric, RankingItem } from '../../rankingTypes';
import { count } from '../../../../shared/utils/format';
import { cleanAdviceAction, cleanAdviceTitle, scoreText } from '../../format';
import { editLink } from '../HealthParts';
import { detailLink } from '../health/HealthCells';
import { marketTierInfo, nextLink, valueOf, type MarketTier, type MetricDef } from './rankingMetrics';

export function RankBadge({ rank, active, tooltip }: { rank: number; active: boolean; tooltip?: string }) {
  if (!active || rank <= 0) {
    return (
      <Tooltip title="Chưa phát sinh số liệu trong kỳ">
        <span className="text-xs text-stone-300 select-none">—</span>
      </Tooltip>
    );
  }

  const content = rank <= 3 ? (
    <Tag color={rank === 1 ? 'green' : 'default'} className="!m-0 !font-bold tabular-nums">
      #{rank}
    </Tag>
  ) : (
    <span className="text-xs font-semibold text-stone-500 tabular-nums">#{rank}</span>
  );

  return tooltip ? <Tooltip title={tooltip}>{content}</Tooltip> : content;
}

export function CategoryTag({ category, onClick }: { category: string; onClick?: () => void }) {
  const tag = (
    <Tag
      onClick={onClick}
      className={`!m-0 max-w-full truncate ${onClick ? 'cursor-pointer hover:!border-[#007700] hover:!text-[#007700]' : ''}`}
    >
      {category}
    </Tag>
  );
  return onClick ? <Tooltip title={`Lọc mục "${category}"`}>{tag}</Tooltip> : tag;
}

function Change({ now, before, points }: { now: number; before: number | null; points?: boolean }) {
  if (!before || !now) return null;
  const diff = points ? Math.round((now - before) * 10) / 10 : Math.round(((now - before) / before) * 100);
  if (Math.abs(diff) < (points ? 1 : 5)) return null;
  const isUp = diff > 0;
  const Icon = isUp ? TrendingUp : TrendingDown;
  return (
    <Tooltip title={`So với 30 ngày trước (${points ? before : count(before)})`}>
      <span
        className={`inline-flex cursor-help items-center gap-0.5 text-[11px] font-semibold tabular-nums ${isUp ? 'text-emerald-700' : 'text-rose-600'
          }`}
      >
        <Icon size={11} aria-hidden />
        {isUp ? '+' : ''}
        {diff}
        {points ? '' : '%'}
      </span>
    </Tooltip>
  );
}

export function MetricCell({ item, metric, total }: { item: RankingItem; metric: MetricDef; total: number }) {
  const value = valueOf(item, metric.key);
  if (value === null) {
    return <span className="text-xs text-stone-400">Chưa đủ dữ liệu</span>;
  }
  const before = metric.key === 'likes' ? null : item.prev[metric.key];
  const share = metric.share && total && value > 0 ? Math.round((value / total) * 100) : null;

  const subParts: string[] = [];
  if (value > 0 && metric.key === 'units') subParts.push(`${count(item.metrics.orders)} đơn`);
  if (metric.key === 'cart_rate') subParts.push(`${count(item.metrics.carts)}/${count(item.metrics.views)} xem`);
  if (share !== null) subParts.push(`${share}% shop`);

  return (
    <div className="min-w-0">
      <div className="flex flex-wrap items-baseline gap-1.5">
        <span className={`text-[13px] font-bold tabular-nums ${value > 0 ? 'text-stone-900' : 'text-stone-400'}`}>
          {metric.format(value)}
        </span>
        <Change now={value} before={before} points={metric.key === 'cart_rate'} />
      </div>
      {subParts.length > 0 && (
        <div className="text-[11px] text-stone-400 tabular-nums">{subParts.join(' · ')}</div>
      )}
    </div>
  );
}

const TIER_TAG_COLOR: Record<MarketTier, string> = {
  top: 'green',
  mid: 'blue',
  low: 'orange',
  solo: 'default',
  unranked: 'default',
};

export function MarketRank({
  rank,
  category,
  active,
  metric,
  views,
}: {
  rank: Rank | null;
  category: string;
  active: boolean;
  metric: RankMetric;
  views: number;
}) {
  const info = marketTierInfo(rank, active, metric, views);

  if (info.tier === 'unranked' || info.tier === 'solo' || !rank) {
    const tip = info.tier === 'solo'
      ? `Chỉ có 1 sản phẩm thuộc mục "${category}" có dữ liệu trên toàn sàn.`
      : metric === 'cart_rate' && rank === null
        ? `Cần tối thiểu 20 lượt xem trong 30 ngày để xếp hạng (hiện ${count(views)} xem).`
        : `Chưa có số liệu trong kỳ để xếp hạng${rank && rank.of > 1 ? ` (mục "${category}" có ${count(rank.of)} SP)` : ''}.`;

    return (
      <Tooltip title={tip}>
        <Tag color={TIER_TAG_COLOR[info.tier]} className="!m-0 cursor-help">
          {info.badge}
        </Tag>
      </Tooltip>
    );
  }

  return (
    <Tooltip title={`Hạng ${rank.rank}/${rank.of} sản phẩm cùng mục "${category}" trên toàn sàn. Cùng số liệu thì cùng hạng.`}>
      <div className="inline-flex cursor-help items-center gap-1.5 whitespace-nowrap">
        <span className="text-xs font-semibold tabular-nums text-stone-800">
          <span className={info.tier === 'top' ? 'font-extrabold text-[#007700]' : 'font-bold text-stone-900'}>
            #{rank.rank}
          </span>
          <span className="text-[11px] text-stone-400 font-normal">/{count(rank.of)}</span>
        </span>
        <Tag color={TIER_TAG_COLOR[info.tier]} className="!m-0 !text-[11px] !leading-tight !px-1.5">
          {info.badge}
        </Tag>
      </div>
    </Tooltip>
  );
}

function shortInsightLabel(rawTitle: string): string {
  const clean = cleanAdviceTitle(rawTitle);
  const colonIdx = clean.indexOf(':');
  const base = colonIdx > 0 ? clean.slice(0, colonIdx).trim() : clean;
  if (base.startsWith('Trang sản phẩm đã hoàn thiện')) {
    return base.includes('chưa ai xem') ? 'Chưa có lượt xem' : 'Hoàn thiện tốt, bán chậm';
  }
  return base;
}

export function InsightList({ item }: { item: RankingItem }) {
  const primary = item.insights?.[0];
  if (!primary) {
    return <span className="text-xs text-stone-300">—</span>;
  }

  const extra = item.insights.length - 1;
  const link = nextLink(item, primary.next);
  const label = shortInsightLabel(primary.title);
  const dot = primary.tone === 'bad' ? 'bg-rose-500' : primary.tone === 'warn' ? 'bg-amber-500' : 'bg-emerald-600';
  const tipContent = (
    <div className="space-y-1.5 text-xs">
      {item.insights.map(ins => (
        <div key={ins.title}>
          <div className="font-semibold">{cleanAdviceTitle(ins.title)}</div>
          <div className="opacity-85">{cleanAdviceAction(ins.action)}</div>
        </div>
      ))}
    </div>
  );

  return (
    <div className="flex items-center gap-1.5 text-xs min-w-0">
      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
      <Tooltip title={tipContent}>
        <span className="truncate font-medium text-stone-700 cursor-help">{label}</span>
      </Tooltip>
      {extra > 0 && (
        <Tooltip title={tipContent}>
          <span className="shrink-0 text-[11px] text-stone-400 cursor-help">+{extra}</span>
        </Tooltip>
      )}
      {link && (
        <Link
          to={link.to}
          className="shrink-0 inline-flex items-center gap-0.5 text-[11.5px] font-semibold text-[#007700] hover:underline"
        >
          {link.label} <ArrowRight size={10} aria-hidden />
        </Link>
      )}
    </div>
  );
}

export function ScoreTag({ score }: { score: number | null }) {
  if (score === null) return null;
  return (
    <span className="text-[11px] text-stone-400 tabular-nums">
      Điểm {scoreText(score)}/100
    </span>
  );
}

export function RankingRowActions({ id, title, field }: { id: string; title: string; field?: string | null }) {
  const navigate = useNavigate();
  return (
    <div className="flex items-center justify-end gap-1.5 shrink-0">
      <Tooltip title="Xem chi tiết">
        <Button
          size="small"
          icon={<Eye size={14} />}
          onClick={() => navigate(detailLink(id))}
          aria-label={`Xem chi tiết ${title}`}
        />
      </Tooltip>
      <Tooltip title={field ? 'Đi tới mục cần tối ưu' : 'Chỉnh sửa sản phẩm'}>
        <Button
          type="primary"
          size="small"
          icon={<PencilLine size={13} />}
          onClick={() => navigate(editLink(id, field))}
          aria-label={`Sửa ${title}`}
        >
          Sửa
        </Button>
      </Tooltip>
    </div>
  );
}
