import type { InsightState } from '../../hooks/useInsight';
import type { DiagnosisAction, ListingConversion, MarketAssessment } from '../../types';

const pct = (v: number | null) => (v === null ? '—' : `${(v * 100).toLocaleString('vi-VN', { maximumFractionDigits: v * 100 < 1 && v > 0 ? 2 : 1 })}%`);
const num = (v: number) => v.toLocaleString('vi-VN');
const times = (v: number) => v.toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const decimalPct = (v: number) => `${Math.round(v * 100)}%`;
const STEP: Record<string, string> = {
  view_to_cart: 'Khách rớt nhiều ở bước xem → bỏ giỏ',
  cart_to_order: 'Khách rớt nhiều ở bước giỏ → đặt hàng',
};

const TIP_STATES = new Set(['low_conversion', 'low_exposure', 'low_data']);

function Bar({ label, value, max, mine, strong }: { label: string; value: number | null; max: number; mine?: boolean; strong?: boolean }) {
  const width = value && max ? Math.max(3, (value / max) * 100) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className={mine ? 'font-semibold text-stone-800' : 'text-stone-500'}>{label}</span>
        <span className={`tabular-nums ${mine ? 'text-lg font-extrabold text-stone-900' : 'font-semibold text-stone-500'}`}>{pct(value)}</span>
      </div>
      <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-stone-100">
        <div className={`h-full rounded-full ${!mine ? 'bg-stone-400' : strong ? 'bg-[#007700]' : 'bg-stone-700'}`} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function Verdict({ m }: { m: MarketAssessment }) {
  const ratio = m.rate !== null && m.category.v2o ? m.rate / m.category.v2o : null;
  const scope = m.scope_label ?? 'hàng cùng loại';
  if (m.state === 'new') return <Pill tone="neutral">Cần đủ 14 ngày đăng bán để đánh giá</Pill>;
  if (m.state === 'normal') return <Pill tone="neutral">Chưa khác biệt rõ so với {scope}</Pill>;
  if (ratio === null) return null;
  if (m.state === 'strong') return <Pill tone="good">Gấp {times(ratio)} lần trung bình {scope}</Pill>;
  if (m.state === 'low_conversion') return <Pill tone="bad">Chỉ bằng {decimalPct(ratio)} trung bình {scope}</Pill>;
  return null;
}

function Pill({ tone, children }: { tone: 'good' | 'bad' | 'neutral'; children: React.ReactNode }) {
  const cls = { good: 'bg-[#F3F8EE] text-[#005B00]', bad: 'bg-red-50 text-red-700', neutral: 'bg-stone-100 text-stone-600' }[tone];
  return <p className={`m-0 mt-4 rounded-xl px-3 py-2 text-sm font-semibold ${cls}`}>{children}</p>;
}

function Body({ m, tip, outside }: { m: MarketAssessment; tip?: ListingConversion['tips'][number]; outside: DiagnosisAction[] }) {
  const waiting = m.state === 'low_data' || m.state === 'low_exposure';
  const more = waiting ? Math.max(0, m.min_views - m.views) : 0;
  const max = Math.max(m.rate ?? 0, m.category.v2o ?? 0);
  const step = m.weak_step_confident && m.weak_step ? STEP[m.weak_step] : null;
  return (
    <>
      <div className="mt-4 space-y-4">
        <Bar label={`Tỉ lệ mua của bạn (${num(m.orders)}/${num(m.views)})`} value={m.rate} max={max} mine strong={m.state === 'strong'} />
        <Bar label={`Tỉ lệ chung ${m.scope_label ?? 'danh mục'} · ${m.peers} SP`} value={m.category.v2o} max={max} />
      </div>
      <Verdict m={m} />
      {tip && TIP_STATES.has(m.state) && (
        <p className="m-0 mt-3 text-xs text-stone-600">{tip.issue}{tip.basis && <span className="text-stone-500"> ({tip.basis})</span>}</p>
      )}
      {step && <p className="m-0 mt-1 text-xs font-medium text-amber-700">{step}</p>}
      {outside.length > 0 && (
        <ul className="m-0 mt-3 list-none space-y-1 p-0 text-xs text-stone-700">
          {outside.map((a, i) => <li key={`${a.source}-${i}`}>• <b>{a.title}</b> — {a.why}</li>)}
        </ul>
      )}
      <p className="m-0 mt-auto pt-4 text-xs text-stone-500">
        {num(m.views)} lượt xem · {num(m.orders)} đơn · {m.window_days} ngày
        {more > 0 && ` · cần thêm ~${num(more)} lượt xem để kết luận`}
      </p>
    </>
  );
}

export function MarketAxisCard({ state, onRetry }: { state: InsightState<ListingConversion>; onRetry?: () => void }) {
  const data = state.kind === 'ready' || state.kind === 'insufficient' ? state.data : undefined;
  const failed = state.kind === 'error' || state.kind === 'unavailable';
  const outside = (data?.diagnosis?.actions ?? []).filter(a => a.source !== 'f29').slice(0, 3);
  return (
    <section aria-labelledby="axis-market" className="flex h-full min-h-56 flex-col rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6">
      <div className="flex items-center gap-2">
        <h2 id="axis-market" className="m-0 text-xs font-bold uppercase tracking-wider text-stone-500">Bán hàng 30 ngày</h2>
        {data?.mode === 'seed_demo' && <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-medium text-stone-500">Dữ liệu mô phỏng</span>}
      </div>
      {state.kind === 'loading' ? (
        <div className="mt-4 animate-pulse space-y-4" aria-label="Đang tải dữ liệu bán hàng">
          <div className="h-10 rounded-lg bg-stone-100" />
          <div className="h-10 rounded-lg bg-stone-100" />
        </div>
      ) : data?.market ? <Body m={data.market} tip={data.tips?.[0]} outside={outside} /> : failed ? (
        <div className="mt-4 flex items-center gap-3 text-sm text-stone-600">
          Không tải được dữ liệu bán hàng
          {onRetry && <button type="button" onClick={onRetry} className="cursor-pointer rounded-lg border border-stone-300 px-2.5 py-1 text-xs font-semibold hover:border-stone-500">Thử lại</button>}
        </div>
      ) : (
        <p className="m-0 mt-4 text-sm text-stone-500">Chưa có dữ liệu bán hàng</p>
      )}
    </section>
  );
}
