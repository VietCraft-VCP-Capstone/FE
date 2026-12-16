import { AlertTriangle, CheckCircle2, Clock, Eye } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ListingHealth } from '../../healthTypes';
import type { Verdict } from '../../types';
import { statusInfo } from './factorState';

const STYLE: Record<Verdict['tone'], { icon: LucideIcon; box: string; iconBox: string }> = {
  good: { icon: CheckCircle2, box: 'border-[#007700]/25 bg-[#F3F8EE]', iconBox: 'bg-[#007700] text-white' },
  neutral: { icon: Clock, box: 'border-stone-200 bg-stone-50', iconBox: 'bg-stone-700 text-white' },
  warn: { icon: Eye, box: 'border-amber-200 bg-amber-50', iconBox: 'bg-amber-500 text-white' },
  bad: { icon: AlertTriangle, box: 'border-red-200 bg-red-50', iconBox: 'bg-red-600 text-white' },
};

function fallback(health: ListingHealth, failed?: boolean): Verdict {
  const info = statusInfo(health.status);
  return {
    tone: health.status === 'good' && !health.blockers?.length ? 'good' : 'neutral',
    title: `Độ hoàn thiện tin đăng: ${info.label}`,
    advice: failed ? 'Không tải được dữ liệu bán hàng' : 'Chưa có dữ liệu bán hàng để kết luận thêm',
  };
}

export function VerdictBanner({ verdict, health, loading, failed, onRetry }: {
  verdict?: Verdict | null;
  health: ListingHealth;
  loading?: boolean;
  failed?: boolean;
  onRetry?: () => void;
}) {
  if (loading) {
    return (
      <section aria-label="Kết luận" aria-busy className="flex animate-pulse items-center gap-4 rounded-2xl border border-stone-200 bg-stone-50 px-5 py-4">
        <span className="size-10 shrink-0 rounded-full bg-stone-200" />
        <div className="flex-1 space-y-2"><div className="h-4 w-2/3 rounded bg-stone-200" /><div className="h-3 w-1/3 rounded bg-stone-100" /></div>
      </section>
    );
  }
  const v = verdict?.title ? verdict : fallback(health, failed);
  const { icon: Icon, box, iconBox } = STYLE[v.tone];
  return (
    <section aria-label="Kết luận" aria-live="polite" className={`flex items-center gap-4 rounded-2xl border px-5 py-4 ${box}`}>
      <span className={`flex size-10 shrink-0 items-center justify-center rounded-full ${iconBox}`} aria-hidden>
        <Icon size={20} strokeWidth={2.25} />
      </span>
      <div className="min-w-0">
        <p className="m-0 text-[15px] font-bold leading-snug text-stone-900">{v.title}</p>
        {v.advice && <p className="m-0 mt-0.5 text-sm text-stone-600">{v.advice}</p>}
      </div>
      {failed && onRetry && (
        <button type="button" onClick={onRetry} className="ml-auto shrink-0 cursor-pointer rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:border-stone-500">Thử lại</button>
      )}
    </section>
  );
}
