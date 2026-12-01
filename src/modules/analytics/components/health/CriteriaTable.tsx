import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUpRight, Banknote, ChevronDown, FileText, HelpCircle, Image, Star, Tag, type LucideIcon } from 'lucide-react';
import type { ContentSnapshot, HealthCheck, HealthFactorKey, HealthFactorV3 } from '../../healthTypes';
import { decimal, vnd } from '../../format';
import { TIER_COLOR } from './tier';
import { Chip, InfoTip } from '../ui';
import { factorStateChip, isExcluded } from './factorState';
import { evaluateImages, type ImageEvaluationSummary } from './imageEvaluation';
import { FOCUS } from './healthStats';

const GROUPS: { title: string; keys: HealthFactorKey[] }[] = [
  { title: 'Phần bạn sửa được ngay', keys: ['image', 'description', 'tags'] },
  { title: 'Uy tín và giá', keys: ['review', 'price'] },
];

const ICON: Record<HealthFactorKey, LucideIcon> = { image: Image, description: FileText, tags: Tag, review: Star, price: Banknote };

const LINK_BTN = `inline-flex cursor-pointer items-center gap-0.5 rounded border-0 bg-transparent p-0 text-xs font-semibold text-[#007700] hover:underline ${FOCUS}`;

const IMAGE_CRITERIA_TIP =
  'Mỗi ảnh đạt cần: cạnh ngắn ≥ 500px, rõ nét, đủ sáng, không trùng trong bài hay sản phẩm khác của shop. Điểm tính theo số ảnh đạt so với sản phẩm cùng loại.';

function imageSummaryText(ev: ImageEvaluationSummary, fallback: string): string {
  if (!ev.items.length) return fallback;
  const parts = [`Đạt ${ev.passed.length}/${ev.items.length}`];
  if (ev.failed.length) parts.push(`${ev.failed.length} chưa đạt`);
  if (ev.warned.length) parts.push(`${ev.warned.length} kiểm tra`);
  if (ev.unknown.length) parts.push(`${ev.unknown.length} chưa đọc`);
  return parts.join(' · ');
}

const PRICE_REASON_LABEL: Record<string, string> = {
  process: 'làm tay',
  origin: 'làng nghề / xuất xứ',
  warranty: 'bảo hành / chứng nhận',
  size: 'kích thước cụ thể',
};

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

function PriceDropdown({ f, snapshot }: {
  f: HealthFactorV3;
  snapshot?: ContentSnapshot | null;
}) {
  const ev = f.evidence ?? {};
  const pct = num(ev.pct);
  const n = num(ev.n);
  const p10 = num(ev.p10);
  const p90 = num(ev.p90);
  const factor = num(ev.factor);
  const peers = num(ev.peers);
  const reasons = Array.isArray(ev.reasons) ? ev.reasons.map(r => PRICE_REASON_LABEL[String(r)] ?? String(r)) : [];
  const currentPrice = snapshot?.price ?? null;
  const materials = snapshot?.materials ?? [];
  const chip = factorStateChip(f);

  return (
    <div className="mt-2.5 space-y-2 rounded-xl border border-stone-200 bg-stone-50/80 p-3 text-xs text-stone-700">
      {f.state === 'scored' && pct !== null && n !== null ? (
        <>
          <div className="rounded-lg border border-stone-200/80 bg-white">
            <div className="grid grid-cols-1 divide-y divide-stone-100 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="px-3 py-2">
                <div className="text-[11px] text-stone-500">Giá của bạn</div>
                <div className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                  {currentPrice ? vnd(currentPrice) : '—'}
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[11px] text-stone-500">Khoảng phổ biến ({n} SP)</div>
                <div className="mt-0.5 text-sm font-bold tabular-nums text-stone-900">
                  {p10 !== null && p90 !== null ? `${vnd(p10)} – ${vnd(p90)}` : '—'}
                </div>
              </div>
              <div className="px-3 py-2">
                <div className="text-[11px] text-stone-500">Vị thế giá</div>
                <div className="mt-0.5 text-sm font-bold tabular-nums" style={{ color: TIER_COLOR[chip.tone] }}>
                  {pct < 50 ? `Rẻ hơn ${Math.round(100 - pct)}%` : `Đắt hơn ${Math.round(pct)}%`}
                </div>
              </div>
            </div>

            <div className="border-t border-stone-100 px-3 py-2.5">
              <div className="relative h-2 rounded-full bg-stone-100">
                <div
                  className="absolute inset-y-0 rounded-full bg-stone-200/90"
                  style={{ left: '10%', width: '80%' }}
                  aria-hidden
                />
                <span
                  className="absolute inset-y-0 w-px bg-stone-400/70"
                  style={{ left: '50%' }}
                  aria-hidden
                />
                <span
                  className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-white"
                  style={{ left: `${Math.min(98, Math.max(2, pct))}%`, background: TIER_COLOR[chip.tone] }}
                  aria-hidden
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between text-[11px] text-stone-400">
                <span>Rẻ hơn (0%)</span>
                <span>Vùng phổ biến (P10–P90)</span>
                <span>Đắt hơn (100%)</span>
              </div>
            </div>
          </div>

          {((factor !== null && factor !== 1) || reasons.length > 0 || pct > 50) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {factor !== null && factor !== 1 && (
                <Chip tone="neutral" wrap>
                  Quy đổi chất liệu ×{decimal(factor, 2)}
                  {materials.length > 0 ? ` (${materials.join(', ')})` : ''}
                </Chip>
              )}
              {reasons.length > 0 ? (
                <Chip tone="good" wrap>
                  Đã nêu lý do giá: {reasons.join(', ')}
                </Chip>
              ) : pct > 50 ? (
                <Chip tone="neutral" wrap>
                  Nên ghi lý do giá cao trong mô tả (làm tay, xuất xứ, kích thước), không đổi điểm
                </Chip>
              ) : null}
            </div>
          )}
        </>
      ) : f.state === 'not_applicable' ? (
        <p className="m-0 text-stone-600">
          Mới có <b>{peers ?? 0}</b> SP cùng loại từ shop khác — tạm chưa tính điểm mục này.
        </p>
      ) : (
        <p className="m-0 text-stone-600">Chưa có giá ở biến thể đang bán (0%).</p>
      )}
    </div>
  );
}

function FactorRow({ f, imageSummary, onJump, snapshot, priceCompetitorHref, priceLinkNewTab }: {
  f: HealthFactorV3;
  imageSummary?: ImageEvaluationSummary;
  onJump?: () => void;
  snapshot?: ContentSnapshot | null;
  priceCompetitorHref?: string;
  priceLinkNewTab?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const chip = factorStateChip(f);
  const Icon = ICON[f.key] ?? FileText;
  const excluded = isExcluded(f);
  const share = excluded || !f.weight ? 0 : Math.min(100, (f.points / f.weight) * 100);
  const hasImageDetail = f.key === 'image' && Boolean(imageSummary?.items.length);
  const hasPriceDetail = f.key === 'price';
  const showJump = Boolean(onJump) && (f.key !== 'image' || hasImageDetail);
  const summaryLine = hasImageDetail && imageSummary ? imageSummaryText(imageSummary, f.reason) : f.reason;

  return (
    <li className="py-2">
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3">
        <span className="flex size-8 items-center justify-center rounded-lg" style={{ background: `${TIER_COLOR[chip.tone]}14`, color: TIER_COLOR[chip.tone] }}>
          <Icon size={16} aria-hidden />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span className="text-sm font-semibold text-stone-900">{f.label}</span>
            {f.key === 'image' && <InfoTip text={IMAGE_CRITERIA_TIP} label="Tiêu chí chấm điểm ảnh" wide />}
            <Chip tone={chip.tone}>{chip.label}</Chip>
            {showJump && (
              <button type="button" onClick={onJump} className={LINK_BTN}>
                Chi tiết
                <ArrowDown size={12} aria-hidden />
              </button>
            )}
            {hasPriceDetail && (
              <button type="button" aria-expanded={open} onClick={() => setOpen(v => !v)} className={LINK_BTN}>
                {open ? 'Thu gọn' : 'Chi tiết'}
                <ChevronDown size={12} className={`transition-transform duration-150 ${open ? 'rotate-180' : ''}`} aria-hidden />
              </button>
            )}
            {hasPriceDetail && priceCompetitorHref && (
              <Link
                to={priceCompetitorHref}
                target={priceLinkNewTab ? '_blank' : undefined}
                rel={priceLinkNewTab ? 'noreferrer' : undefined}
                className={`${LINK_BTN} no-underline hover:underline`}
              >
                Giá đối thủ
                <ArrowUpRight size={12} aria-hidden />
              </Link>
            )}
          </div>
          <p className="m-0 mt-0.5 truncate text-xs text-stone-500" title={summaryLine}>{summaryLine}</p>
        </div>
        <div className="w-24 text-right sm:w-32">
          <span className="text-sm tabular-nums text-stone-500">
            {excluded ? 'Chưa tính' : <>Đạt <b className="font-bold text-stone-900">{Math.round(share)}%</b></>}
          </span>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-stone-100">
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${share}%`, background: TIER_COLOR[chip.tone] }} />
          </div>
        </div>
      </div>
      {open && hasPriceDetail && (
        <PriceDropdown f={f} snapshot={snapshot} />
      )}
    </li>
  );
}

export function CriteriaTable({
  factors,
  checks,
  snapshot,
  onExplain,
  onJumpToImages,
  onJumpToDescription,
  onJumpToTags,
  onJumpToReviews,
  priceCompetitorHref,
  priceLinkNewTab,
}: {
  factors?: HealthFactorV3[];
  checks?: HealthCheck[];
  snapshot?: ContentSnapshot | null;
  onExplain?: () => void;
  onJumpToImages?: () => void;
  onJumpToDescription?: () => void;
  onJumpToTags?: () => void;
  onJumpToReviews?: () => void;
  priceCompetitorHref?: string;
  priceLinkNewTab?: boolean;
}) {
  const jumps: Partial<Record<HealthFactorKey, () => void>> = {
    image: onJumpToImages, description: onJumpToDescription, tags: onJumpToTags, review: onJumpToReviews,
  };
  const imageSummary = factors?.length ? evaluateImages(factors, checks) : undefined;

  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 text-base font-bold text-stone-900">Tiêu chí</h2>
        {onExplain && (
          <button
            type="button"
            onClick={onExplain}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-stone-500 transition-colors hover:text-[#007700]"
          >
            <HelpCircle size={13} aria-hidden />
            <span>Cách tính điểm</span>
          </button>
        )}
      </div>
      {factors?.length ? (
        GROUPS.map(g => {
          const rows = factors.filter(f => g.keys.includes(f.key));
          return rows.length ? (
            <div key={g.title} className="mt-2">
              <p className="m-0 text-xs font-semibold uppercase tracking-wide text-stone-400">{g.title}</p>
              <ul className="m-0 list-none divide-y divide-stone-100 p-0">
                {rows.map(f => (
                  <FactorRow
                    key={f.key}
                    f={f}
                    imageSummary={f.key === 'image' ? imageSummary : undefined}
                    onJump={jumps[f.key]}
                    snapshot={f.key === 'price' ? snapshot : undefined}
                    priceCompetitorHref={f.key === 'price' ? priceCompetitorHref : undefined}
                    priceLinkNewTab={f.key === 'price' ? priceLinkNewTab : undefined}
                  />
                ))}
              </ul>
            </div>
          ) : null;
        })
      ) : (
        <p className="m-0 mt-2 text-sm text-stone-500">Chưa có chi tiết tiêu chí. Lưu lại sản phẩm để tính lại điểm theo 5 tiêu chí.</p>
      )}
    </div>
  );
}
