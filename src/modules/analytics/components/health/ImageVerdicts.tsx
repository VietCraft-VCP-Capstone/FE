import { useState } from 'react';
import { Image, Tooltip } from 'antd';
import { AlertTriangle, Check, HelpCircle, X, ZoomIn } from 'lucide-react';
import { analyticsApi } from '../../services/analyticsApi';
import type { FeedbackVerdict, ListingHealth } from '../../healthTypes';
import { Chip, Note } from '../ui';
import { evaluateImages, type EvaluatedImage, type ImageEvaluationSummary, type ImageOutcome, type ReasonChip } from './imageEvaluation';
import { FOCUS } from './healthStats';
import { TIER_COLOR } from './tier';
import { FEEDBACK_DONE, FEEDBACK_ERROR, FEEDBACK_OPTIONS } from './imageVerdictText';
import { DuplicateRefs } from './DuplicateRefs';
import { cdnThumb } from './cdnImage';

const BTN = `h-6 cursor-pointer rounded border px-2 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${FOCUS}`;
const PICKED = 'border-[#007700] bg-[#007700]/[0.08] text-[#005B00]';
const IDLE = 'border-stone-300 bg-white text-stone-700 hover:bg-stone-50';

const OUTCOME_ICON: Record<ImageOutcome, typeof Check> = {
  pass: Check,
  fail: X,
  warn: AlertTriangle,
  unknown: HelpCircle,
};

export const IMAGE_SCORING_RULES: { label: string; tip: string; hintOnly?: boolean }[] = [
  { label: '≥ 500px', tip: 'Cạnh ngắn tối thiểu 500px để ảnh không bị vỡ nét.' },
  { label: 'Rõ nét', tip: 'Ảnh không bị mờ hoặc mất nét.' },
  { label: 'Đủ sáng', tip: 'Không quá tối hoặc cháy sáng.' },
  { label: 'Không trùng', tip: 'Không trùng ảnh khác trong bài hoặc sản phẩm khác của shop.' },
  { label: 'Khớp tên (gợi ý)', tip: 'AI đối chiếu ảnh với tên sản phẩm (nhóm thời trang, gia dụng, thể thao — hiện chỉ gợi ý, chưa trừ điểm).', hintOnly: true },
];

export function analysedImages(data: ListingHealth): EvaluatedImage[] {
  return evaluateImages(data.factors, data.checks).items;
}

export function ImageCriteriaLegend({ target }: { target: number | null }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-lg border border-stone-200/80 bg-stone-50 px-3 py-2">
      <span className="text-[11px] font-bold text-stone-600">Tiêu chí đạt:</span>
      <div className="flex flex-wrap items-center gap-1">
        {IMAGE_SCORING_RULES.map(rule => (
          <Tooltip key={rule.label} title={rule.tip}>
            <span
              className={`inline-flex cursor-help items-center rounded px-1.5 py-0.5 text-[11px] font-medium ${
                rule.hintOnly ? 'bg-amber-50 text-amber-800' : 'bg-white text-stone-700 ring-1 ring-stone-200/80'
              }`}
            >
              {rule.label}
            </span>
          </Tooltip>
        ))}
      </div>
      <span className="text-[11px] text-stone-500">
        · Tính điểm theo số ảnh đạt so với sản phẩm cùng loại{target !== null ? ` (mục tiêu ≥ ${target})` : ''}
      </span>
    </div>
  );
}

export function ImageReasonChips({ chips }: { chips: ReasonChip[] }) {
  return (
    <div className="flex flex-wrap gap-1">
      {chips.map(c => {
        const Icon = c.tone === 'bad' ? X : c.tone === 'warn' ? AlertTriangle : HelpCircle;
        return (
          <Tooltip key={c.label} title={c.tip}>
            <span className="inline-flex cursor-help items-center">
              <Chip tone={c.tone} icon={<Icon size={11} aria-hidden />}>{c.label}</Chip>
            </span>
          </Tooltip>
        );
      })}
    </div>
  );
}

export function ImageLightbox({ items, activeIndex, onChange }: {
  items: EvaluatedImage[];
  activeIndex: number | null;
  onChange: (index: number | null) => void;
}) {
  return (
    <Image.PreviewGroup
      items={items.map(i => ({ src: i.url, alt: `Ảnh ${i.index + 1} - ${i.statusLabel}` }))}
      preview={{
        open: activeIndex !== null,
        current: activeIndex ?? 0,
        onOpenChange: open => {
          if (!open) onChange(null);
        },
        onChange: current => onChange(current),
      }}
    />
  );
}

function ImageCard({ image, productId, initial, onPreview, onPreviewIndex }: {
  image: EvaluatedImage;
  productId?: string;
  initial?: FeedbackVerdict;
  onPreview: () => void;
  onPreviewIndex: (index: number) => void;
}) {
  const [picked, setPicked] = useState(initial);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<'done' | 'error' | null>(null);

  const color = TIER_COLOR[image.tone];
  const Icon = OUTCOME_ICON[image.outcome];
  const impact = image.outcome === 'warn' ? 'Gợi ý' : image.outcome === 'unknown' ? 'Tạm tính' : null;

  const send = async (next: FeedbackVerdict) => {
    if (!productId) return;
    setSending(true);
    setResult(null);
    try {
      await analyticsApi.healthFeedback(productId, { image_url: image.url, verdict: next });
      setPicked(next);
      setResult('done');
    } catch {
      setResult('error');
    } finally {
      setSending(false);
    }
  };

  const tipTitle = (
    <div className="space-y-1 text-xs">
      <p className="m-0 font-semibold">Ảnh {image.index + 1}: {image.statusLabel}</p>
      {image.chips.length > 0
        ? image.chips.map(c => <p key={c.label} className="m-0">• {c.label}: {c.tip}</p>)
        : <p className="m-0">Đạt: ≥ 500px · Rõ nét · Đủ sáng · Không trùng</p>}
    </div>
  );

  return (
    <li
      className="flex flex-col overflow-hidden rounded-xl border bg-white"
      style={{ borderColor: `${color}55` }}
    >
      <Tooltip trigger={['hover', 'focus']} title={tipTitle}>
        <button
          type="button"
          onClick={onPreview}
          aria-label={`Xem lớn ảnh ${image.index + 1}`}
          className={`group relative block aspect-square w-full cursor-zoom-in overflow-hidden border-0 bg-stone-100 p-0 text-left ${FOCUS}`}
        >
          <img
            src={cdnThumb(image.url, 240)}
            loading="lazy"
            alt={`Ảnh ${image.index + 1} - ${image.statusLabel}`}
            className="block h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
          />
          <span className="absolute left-1.5 top-1.5 rounded bg-stone-900/75 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
            #{image.index + 1}
          </span>
          <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-stone-900/65 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
            <ZoomIn size={13} aria-hidden />
          </span>
          <span
            className="absolute bottom-1.5 left-1.5 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white"
            style={{ background: color }}
          >
            <Icon size={11} className="shrink-0" aria-hidden />
            <span>{image.statusLabel}</span>
          </span>
          {impact && (
            <span className="absolute bottom-1.5 right-1.5 rounded bg-stone-900/75 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
              {impact}
            </span>
          )}
        </button>
      </Tooltip>

      <div className="flex flex-1 flex-col justify-between gap-1.5 p-2">
        {image.chips.length > 0 ? (
          <ImageReasonChips chips={image.chips} />
        ) : (
          <div className="flex items-center gap-1 text-[11.5px] font-medium text-[#005B00]">
            <Check size={12} aria-hidden />
            <span>Đủ tiêu chí</span>
          </div>
        )}
        <DuplicateRefs refs={image.dupRefs} onPreview={onPreviewIndex} />

        {productId && image.supportsFeedback && (
          <div className="flex flex-wrap items-center gap-1 border-t border-stone-100 pt-1.5">
            {FEEDBACK_OPTIONS.map(o => (
              <button key={o.verdict} type="button" aria-pressed={picked === o.verdict} disabled={sending}
                onClick={() => send(o.verdict)} className={`${BTN} ${picked === o.verdict ? PICKED : IDLE}`}>
                {o.label}
              </button>
            ))}
            <span role="status" aria-live="polite" className="w-full">
              {result && <Note tone={result === 'error' ? 'warn' : 'neutral'}>{result === 'done' ? FEEDBACK_DONE : FEEDBACK_ERROR}</Note>}
            </span>
          </div>
        )}
      </div>
    </li>
  );
}

export function ImageVerdictPills({ summary }: { summary: ImageEvaluationSummary }) {
  const { items, passed, failed, warned, unknown } = summary;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Chip tone="good" icon={<Check size={12} aria-hidden />}>Đạt {passed.length}/{items.length}</Chip>
      {failed.length > 0 && <Chip tone="bad" icon={<X size={12} aria-hidden />}>Chưa đạt {failed.length}</Chip>}
      {warned.length > 0 && <Chip tone="warn" icon={<AlertTriangle size={12} aria-hidden />}>Kiểm tra {warned.length}</Chip>}
      {unknown.length > 0 && <Chip tone="neutral">Chưa đọc {unknown.length}</Chip>}
    </div>
  );
}

export function ImageVerdicts({ data, productId, showLegend = true }: { data: ListingHealth; productId?: string; showLegend?: boolean }) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const summary = evaluateImages(data.factors, data.checks);
  const { items, target } = summary;
  if (!items.length) return null;

  const colsClass = items.length === 1
    ? 'grid-cols-1 max-w-[180px]'
    : items.length === 2
      ? 'grid-cols-2 max-w-[360px]'
      : items.length === 3
        ? 'grid-cols-2 sm:grid-cols-3'
        : 'grid-cols-2 sm:grid-cols-4';

  return (
    <div className="space-y-2.5">
      {showLegend && <ImageCriteriaLegend target={target} />}

      <ul className={`m-0 grid list-none gap-2.5 p-0 ${colsClass}`}>
        {items.map((image, idx) => (
          <ImageCard
            key={`${image.url}#${image.index}`}
            image={image}
            productId={productId}
            initial={data.feedback?.find(f => f.image_url === image.url)?.verdict}
            onPreview={() => setPreviewIndex(idx)}
            onPreviewIndex={setPreviewIndex}
          />
        ))}
      </ul>

      <ImageLightbox items={items} activeIndex={previewIndex} onChange={setPreviewIndex} />
    </div>
  );
}
