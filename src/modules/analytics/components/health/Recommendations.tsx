import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, ListChecks } from 'lucide-react';
import { analyticsApi } from '../../services/analyticsApi';
import { decimal } from '../../format';
import type { HealthRecommendation, ListingHealth, WhatIfChanges } from '../../healthTypes';
import { editLink } from '../HealthParts';
import { Chip } from '../ui';
import { Checkbox, Tooltip } from 'antd';
import { useEffect, useState } from 'react';
import { mergeChanges, useWhatIf } from './whatif';
import { WhatIfScore } from './WhatIfScore';
import { AI_HINT } from './factorState';
import { cleanTodoText } from './visibleTodos';
import { targetLine } from './recTarget';

const CARD = 'rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6';
export const TOP = 3;
const COUNTED = new Set(['scored', 'seller_missing']);

export function potentialGain(data: ListingHealth): number {
  const gainOf = scoreGain(data);
  const top = primaryRecs(data).slice(0, TOP);
  return Math.min(100 - (data.score ?? 0), top.reduce((s, r) => s + gainOf(r), 0));
}

export const primaryRecs = (data: ListingHealth) => (data.recommendations ?? []).filter(r => r.primary !== false);

function scoreGain(data: ListingHealth): (r: HealthRecommendation) => number {
  const budget = (data.factors ?? []).filter(f => COUNTED.has(f.state)).reduce((s, f) => s + f.weight, 0);
  return r => (budget ? (r.gain_points * 100) / budget : 0);
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007700]';

const isPriceRec = (r: HealthRecommendation) =>
  r.kind === 'price' || r.field === 'price' || r.field === 'variants.retail_price';

function RecommendationRow({ r, index, gain, productId, priceCompetitorHref, priceLinkNewTab, selected, onToggle, relaxed }: {
  r: HealthRecommendation;
  index: number;
  gain: number;
  productId?: string;
  priceCompetitorHref?: string;
  priceLinkNewTab?: boolean;
  selected?: boolean;
  onToggle?: () => void;
  relaxed?: boolean;
}) {
  const first = index === 0;
  const filled = first && !relaxed;
  const blocker = r.kind === 'blocker';
  const canEditInForm = Boolean(productId && r.field !== 'review');
  const canTry = Boolean(onToggle && r.whatif && r.gain_points > 0);
  const showPriceLink = Boolean(priceCompetitorHref && isPriceRec(r));
  const onOpen = () => {
    if (productId) analyticsApi.recordHealthAction(productId, { recommendation_id: r.id, action: 'open', kind: r.kind }).catch(() => undefined);
  };
  return (
    <li className={`flex flex-col gap-3 rounded-xl p-3 sm:flex-row sm:items-start ${first ? 'border border-[#007700]/20 bg-[#007700]/[0.04]' : ''}`}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
      <span className={`mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${blocker ? 'bg-red-100 text-red-700' : first ? 'bg-[#007700] text-white' : 'bg-stone-100 text-stone-600'}`}>
        {index + 1}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={`m-0 font-semibold text-stone-900 ${first ? 'text-[15px]' : 'text-sm'}`}>{cleanTodoText(r.title)}</p>
          {blocker && <Chip tone="bad">Phải sửa</Chip>}
          {gain >= 0.1 && <span className="text-xs font-semibold text-[#007700]">+{decimal(gain, 1)} điểm</span>}
        </div>
        <Tooltip title={r.action}>
          <p tabIndex={0} className={`m-0 mt-1 rounded text-xs leading-relaxed text-stone-500 ${FOCUS}`}>{targetLine(r) ?? r.why}</p>
        </Tooltip>
        {r.method === 'ml_unvalidated' && <div className="mt-1.5"><Tooltip title={AI_HINT}><span className="cursor-help"><Chip>AI đoán, nên xem lại</Chip></span></Tooltip></div>}
      </div>
      </div>
      {(canEditInForm || showPriceLink || canTry) && (
        <div className="flex flex-wrap items-center gap-2 pl-9 sm:shrink-0 sm:pl-0">
          {showPriceLink && priceCompetitorHref && (
            <Link
              to={priceCompetitorHref}
              target={priceLinkNewTab ? '_blank' : undefined}
              rel={priceLinkNewTab ? 'noreferrer' : undefined}
              onClick={onOpen}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 no-underline transition-colors hover:border-[#007700] hover:text-[#007700]"
            >
              <span>Xem giá đối thủ</span>
              <ArrowUpRight size={13} aria-hidden />
            </Link>
          )}
          {canTry && (
            <Checkbox checked={selected} onChange={onToggle} aria-label={`Thử việc ${cleanTodoText(r.title)}`} className="text-xs text-stone-600">
              Thử tính điểm
            </Checkbox>
          )}
          {canEditInForm && productId && (
            <Link
              to={editLink(productId, r.field)}
              onClick={onOpen}
              className={`inline-flex shrink-0 items-center gap-0.5 rounded-lg text-sm font-semibold no-underline ${FOCUS} ${filled ? 'bg-[#007700] px-3 py-1.5 text-white hover:bg-[#006200]' : 'px-1 py-1.5 text-[#007700]'}`}
            >
              {filled ? 'Sửa ngay' : 'Sửa'}
              <ChevronRight size={14} aria-hidden />
            </Link>
          )}
        </div>
      )}
    </li>
  );
}

export function Recommendations({ data, productId, priceCompetitorHref, priceLinkNewTab, title = 'Nên làm trước', relaxed }: {
  data: ListingHealth;
  productId?: string;
  priceCompetitorHref?: string;
  priceLinkNewTab?: boolean;
  title?: string;
  relaxed?: boolean;
}) {
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const all = data.recommendations ?? [];
  const idsKey = all.map(r => r.id).join('|');
  useEffect(() => setSelected(new Set()), [idsKey]);
  const picked = all.filter(r => selected.has(r.id) && r.whatif);
  const changes = mergeChanges(picked.map(r => r.whatif as WhatIfChanges));
  const whatIf = useWhatIf(productId ?? '', productId ? changes : {}, data.score);
  const labelOf = (key: string) => data.factors?.find(f => f.key === key)?.label ?? key;
  const toggle = (id: string) => setSelected(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const rowProps = (r: HealthRecommendation) => productId ? { selected: selected.has(r.id), onToggle: () => toggle(r.id) } : {};
  const primary = primaryRecs(data);
  const top = primary.slice(0, TOP);
  const more = (data.recommendations ?? []).filter(r => !top.includes(r));
  const gainOf = scoreGain(data);
  const total = potentialGain(data);
  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 inline-flex items-center gap-2 text-base font-bold text-stone-900">
          <ListChecks size={18} className="text-[#007700]" aria-hidden />
          {title}
        </h2>
        {picked.length > 0 ? (
          <div className="flex items-center gap-3">
            <WhatIfScore current={data.score ?? 0} status={data.status ?? null} result={whatIf.result} loading={whatIf.loading} message={whatIf.message} labelOf={labelOf} />
            <button type="button" onClick={() => setSelected(new Set())} className={`cursor-pointer rounded text-xs font-semibold text-stone-500 hover:text-stone-800 ${FOCUS}`}>Bỏ chọn</button>
          </div>
        ) : total >= 0.5 && (
          <span className="text-right text-sm text-stone-600">
            Cơ hội tăng khoảng <b className="text-base font-bold text-[#007700]">+{Math.round(total)} điểm</b>
            {productId && <span className="block text-xs text-stone-500">Chọn để xem điểm dự kiến</span>}
          </span>
        )}
      </div>
      {top.length === 0 ? (
        <p className="m-0 mt-2 text-sm text-stone-500">Chưa có khuyến nghị cho sản phẩm này.</p>
      ) : (
        <ol className="m-0 mt-3 list-none space-y-1 p-0">
          {top.map((r, i) => (
            <RecommendationRow
              key={r.id}
              r={r}
              index={i}
              gain={gainOf(r)}
              productId={productId}
              priceCompetitorHref={priceCompetitorHref}
              priceLinkNewTab={priceLinkNewTab}
              relaxed={relaxed}
              {...rowProps(r)}
            />
          ))}
        </ol>
      )}
      {more.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-semibold text-stone-700">Nên làm thêm ({more.length})</summary>
          <ol className="m-0 mt-2 list-none space-y-1 p-0">
            {more.map((r, i) => (
              <RecommendationRow
                key={r.id}
                r={r}
                index={top.length + i}
                gain={gainOf(r)}
                productId={productId}
                priceCompetitorHref={priceCompetitorHref}
                priceLinkNewTab={priceLinkNewTab}
                {...rowProps(r)}
              />
            ))}
          </ol>
        </details>
      )}
    </section>
  );
}
