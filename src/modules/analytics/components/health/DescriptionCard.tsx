import { useEffect, useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, FileText, X } from 'lucide-react';
import type { HealthFactorV3 } from '../../healthTypes';
import productsService from '../../../product/services/productsService';
import { editLink } from '../HealthParts';
import { Chip } from '../ui';
import { factorStateChip } from './factorState';
import { FOCUS } from './healthStats';

const CARD = 'rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6';
const LONG_TEXT = 600;
const INFO: [string, string][] = [['size', 'Kích thước'], ['material', 'Chất liệu'], ['not_title', 'Không chép lại tên']];

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

function useDescription(productId: string) {
  const [text, setText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    productsService
      .getById(productId)
      .then(p => !cancelled && setText(String(p?.description ?? '')))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [productId]);
  return { text, failed };
}

const PEER_SCOPE: Record<string, string> = { category: 'tin cùng danh mục', group: 'tin cùng nhóm hàng', all: 'tin toàn sàn' };

function Criteria({ factor }: { factor: HealthFactorV3 }) {
  const ev = factor.evidence ?? {};
  const checks = (ev.checks ?? {}) as Record<string, boolean>;
  const words = num(ev.words);
  const longer = num(ev.length_sub);
  const scope = PEER_SCOPE[String(ev.level)] ?? 'tin cùng nhóm hàng';
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2.5">
        <div className="text-[11px] text-stone-500">Độ dài (nửa điểm)</div>
        <div className="mt-0.5 text-sm text-stone-800">
          <b className="text-stone-900">{words ?? '—'}</b> từ khác nhau
          {longer !== null && <span className="text-stone-500"> · dài hơn {Math.round(longer)}% {scope}</span>}
        </div>
      </div>
      <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2.5">
        <div className="text-[11px] text-stone-500">Thông tin cần có (nửa điểm)</div>
        <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-1 text-sm">
          {INFO.map(([key, label]) => (
            <span key={key} className={`inline-flex items-center gap-1 ${checks[key] ? 'text-[#007700]' : 'text-red-700'}`}>
              {checks[key] ? <Check size={14} aria-hidden /> : <X size={14} aria-hidden />}
              {label}
            </span>
          ))}
        </div>
        {!checks.material && <p className="m-0 mt-1 text-[11px] text-stone-500">Ghi chất liệu vào tên hoặc mô tả. Ô Chất liệu trong form không hiện cho khách.</p>}
      </div>
    </div>
  );
}

function Original({ text, failed }: { text: string | null; failed: boolean }) {
  const [expanded, setExpanded] = useState(false);
  if (failed) return <p className="m-0 text-sm text-stone-500">Không tải được mô tả của sản phẩm.</p>;
  if (text === null) return <p className="m-0 text-sm text-stone-500">Đang tải mô tả...</p>;
  if (!text.trim()) return <p className="m-0 text-sm text-red-700">Sản phẩm chưa có mô tả.</p>;
  const long = text.length > LONG_TEXT;
  return (
    <div>
      <div className={`whitespace-pre-line rounded-xl border border-stone-200/80 bg-white px-4 py-3 text-sm leading-relaxed text-stone-700 ${long && !expanded ? 'max-h-60 overflow-hidden' : ''}`}>
        {text}
      </div>
      {long && (
        <button
          type="button"
          onClick={() => setExpanded(v => !v)}
          className={`mt-1.5 cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-[#007700] hover:underline ${FOCUS}`}
        >
          {expanded ? 'Thu gọn' : 'Xem hết mô tả'}
        </button>
      )}
    </div>
  );
}

export function DescriptionCard({ factor, productId, sectionRef }: {
  factor?: HealthFactorV3;
  productId: string;
  sectionRef?: RefObject<HTMLElement>;
}) {
  const { text, failed } = useDescription(productId);
  const chip = factor ? factorStateChip(factor) : null;
  return (
    <section ref={sectionRef} className={`${CARD} scroll-mt-6`}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <FileText size={17} className="text-[#007700]" aria-hidden />
          <h2 className="m-0 text-base font-bold text-stone-900">Mô tả sản phẩm</h2>
          {chip && <Chip tone={chip.tone}>{chip.label}</Chip>}
        </div>
        <Link to={editLink(productId, 'description')} className={`inline-flex items-center gap-0.5 text-xs font-semibold text-[#007700] no-underline hover:underline ${FOCUS}`}>
          Sửa mô tả
          <ChevronRight size={14} aria-hidden />
        </Link>
      </div>
      <div className="mt-4 space-y-4">
        {factor && Boolean(factor.evidence?.checks) && <Criteria factor={factor} />}
        <div>
          <h3 className="m-0 mb-2 text-xs font-bold text-stone-800">Mô tả hiện tại trên sàn</h3>
          <Original text={text} failed={failed} />
        </div>
      </div>
    </section>
  );
}
