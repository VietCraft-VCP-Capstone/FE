import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { ReviewItem } from '../../../product/services/reviewService';
import { FOCUS } from './healthStats';

const PAGER_BTN = `inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-stone-200 bg-white text-stone-600 hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-40 ${FOCUS}`;

export function ReviewList({ items, page, totalPages, loading, onPage }: {
  items: ReviewItem[];
  page: number;
  totalPages: number;
  loading: boolean;
  onPage: (page: number) => void;
}) {
  if (items.length === 0) {
    return <p className="m-0 text-xs text-stone-500">{loading ? 'Đang tải đánh giá...' : 'Chưa có nhận xét nào ở mức sao này.'}</p>;
  }
  return (
    <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      <ul className="m-0 list-none space-y-2 p-0">
        {items.map(rv => {
          const author = rv.buyer?.name || rv.name || 'Khách hàng';
          const body = rv.comment || rv.text;
          const when = rv.date || (rv.createdAt ? rv.createdAt.slice(0, 10) : '');
          return (
            <li key={rv.id || rv._id} className="rounded-xl border border-stone-200/80 bg-stone-50/50 px-3 py-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-stone-900">{author}</span>
                <span className="flex items-center gap-2">
                  <span className="font-bold text-amber-600">{'★'.repeat(Math.max(1, Math.min(5, rv.rating || 5)))}</span>
                  {when && <span className="text-[11px] text-stone-400">{when}</span>}
                </span>
              </div>
              {body
                ? <p className="m-0 mt-1 line-clamp-2 text-xs leading-relaxed text-stone-600" title={body}>{body}</p>
                : <p className="m-0 mt-1 text-xs italic text-stone-400">Khách chấm sao, không để lại nhận xét.</p>}
            </li>
          );
        })}
      </ul>
      {totalPages > 1 && (
        <div className="mt-2 flex items-center justify-end gap-2 text-xs text-stone-500">
          <button type="button" aria-label="Trang trước" disabled={page <= 1} onClick={() => onPage(page - 1)} className={PAGER_BTN}>
            <ChevronLeft size={14} aria-hidden />
          </button>
          <span className="tabular-nums">Trang {page}/{totalPages}</span>
          <button type="button" aria-label="Trang sau" disabled={page >= totalPages} onClick={() => onPage(page + 1)} className={PAGER_BTN}>
            <ChevronRight size={14} aria-hidden />
          </button>
        </div>
      )}
    </div>
  );
}
