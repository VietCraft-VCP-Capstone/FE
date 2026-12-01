import type { Ref } from 'react';
import { AlertTriangle, Check, Info, Minus, Sparkles, type LucideIcon } from 'lucide-react';
import type { AiFinding, ListingHealth } from '../../healthTypes';
import { InfoTip, type Tone } from '../ui';
import { TIER_COLOR } from './tier';
import { evaluateImages, type ImageEvaluationSummary } from './imageEvaluation';
import { ImageCriteriaLegend, ImageVerdictPills, ImageVerdicts } from './ImageVerdicts';

const CARD = 'rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6';
const ABOUT = 'Gồm kiểm tra chất lượng từng ảnh (kích thước, độ nét, sáng, trùng lặp) và 4 mô hình AI đọc ảnh, tên, mô tả. Rê chuột vào (i) để xem chi tiết.';
const IMAGE_AI_MODELS = new Set(['i_dupes/v1', 'image_match/v1']);

const LOOK: Record<AiFinding['status'], { tone: Tone; icon: LucideIcon; label: string }> = {
  pass: { tone: 'good', icon: Check, label: 'Ổn' },
  warn: { tone: 'warn', icon: AlertTriangle, label: 'Cần xử lý' },
  info: { tone: 'info', icon: Info, label: 'Gợi ý' },
  na: { tone: 'neutral', icon: Minus, label: 'Chưa áp dụng' },
};

function Detail({ item }: { item: AiFinding }) {
  const sure = item.confidence !== null ? ` (tin cậy ${Math.round(item.confidence * 100)}%)` : '';
  return (
    <div className="space-y-1">
      <p className="m-0">{item.finding}{sure}.</p>
      {item.status !== 'na' && <p className="m-0 opacity-75">{item.trained_on}. {item.metric}.</p>}
    </div>
  );
}

function Row({ item }: { item: AiFinding }) {
  const { tone, icon: Icon, label } = LOOK[item.status];
  const color = TIER_COLOR[tone];
  const muted = item.status === 'na';
  const alert = item.status === 'warn';
  return (
    <li className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 py-2.5">
      <span className="flex size-8 items-center justify-center rounded-lg" style={{ background: `${color}14`, color }}>
        <Icon size={16} aria-hidden />
      </span>
      <span className="inline-flex min-w-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-stone-900">
        {item.title}
        <InfoTip text={<Detail item={item} />} label={`Chi tiết mục ${item.title}`} wide />
      </span>
      <span className={`max-w-[14rem] truncate text-right text-sm ${alert ? 'font-semibold' : ''}`} style={{ color: alert || muted ? color : '#292524' }}>
        {item.short ?? label}
      </span>
    </li>
  );
}

function Summary({ items, images }: { items: AiFinding[]; images: ImageEvaluationSummary }) {
  const aiWarns = items.filter(i => i.status === 'warn');
  const otherAiWarns = aiWarns.filter(i => !IMAGE_AI_MODELS.has(i.model)).length;
  const parts: string[] = [];

  if (images.failed.length > 0) parts.push(`${images.failed.length} ảnh chưa đạt`);
  else if (images.warned.length > 0) parts.push(`${images.warned.length} ảnh cần kiểm tra`);

  if (otherAiWarns > 0) parts.push(`${otherAiWarns} mục AI cần xử lý`);
  else if (!parts.length && aiWarns.length > 0) parts.push(`${aiWarns.length} mục cần xử lý`);

  if (parts.length > 0) {
    const color = images.failed.length > 0 ? TIER_COLOR.bad : TIER_COLOR.warn;
    return <span className="text-sm font-semibold" style={{ color }}>{parts.join(' · ')}</span>;
  }

  if (!items.some(i => i.status === 'pass') && !images.passed.length) return null;
  return <span className="text-sm font-semibold" style={{ color: TIER_COLOR.good }}>Không có lỗi ở các mục AI kiểm</span>;
}

export function AiInsights({ data, productId, sectionRef }: { data: ListingHealth; productId?: string; sectionRef?: Ref<HTMLElement> }) {
  const items = data.ai ?? [];
  const imageSummary = evaluateImages(data.factors, data.checks);
  const hasImages = imageSummary.items.length > 0;
  if (!items.length && !hasImages) return null;
  const split = hasImages && items.length > 0;
  return (
    <section ref={sectionRef} className={`${CARD} scroll-mt-6`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 inline-flex items-center gap-2 text-base font-bold text-stone-900">
          <Sparkles size={18} className="text-[#007700]" aria-hidden />
          Kiểm tra ảnh &amp; phân tích của AI
          <InfoTip text={ABOUT} label="Giải thích phần kiểm tra ảnh và AI" />
        </h2>
        <Summary items={items} images={imageSummary} />
      </div>

      {hasImages && (
        <div className="mt-3">
          <ImageCriteriaLegend target={imageSummary.target} />
        </div>
      )}

      <div className={`mt-4 grid grid-cols-1 items-start gap-6 ${split ? 'lg:grid-cols-12' : ''}`}>
        {hasImages && (
          <div className={`space-y-2.5 ${split ? 'lg:col-span-7' : ''}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              {split && <p className="m-0 text-xs font-semibold uppercase tracking-wide text-stone-400">Chất lượng &amp; kiểm tra từng ảnh</p>}
              <ImageVerdictPills summary={imageSummary} />
            </div>
            <ImageVerdicts data={data} productId={productId} showLegend={false} />
          </div>
        )}
        {items.length > 0 && (
          <div className={split ? 'lg:col-span-5 lg:border-l lg:border-stone-100 lg:pl-6' : ''}>
            {split && <p className="m-0 mb-2 text-xs font-semibold uppercase tracking-wide text-stone-400">Nhận diện nội dung bởi AI</p>}
            <ul className="m-0 -my-2 list-none divide-y divide-stone-100 p-0">
              {items.map(item => <Row key={item.model} item={item} />)}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
