import { useEffect, useState, type RefObject } from 'react';
import { ArrowUpRight, Star } from 'lucide-react';
import { decimal } from '../../format';
import type { HealthFactorV3 } from '../../healthTypes';
import reviewService, { type ProductReviewsResponse } from '../../../product/services/reviewService';
import { FOCUS } from './healthStats';
import { Chip } from '../ui';
import { factorStateChip } from './factorState';
import { ReviewList } from './ReviewList';

const CARD = 'rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6';
const PAGE_SIZE = 3;

const num = (v: unknown): number | null => {
  const n = typeof v === 'number' ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};

export function ReviewInsightsCard({
  factor,
  productId,
  sectionRef,
}: {
  factor?: HealthFactorV3;
  productId: string;
  sectionRef?: RefObject<HTMLElement>;
}) {
  const ev = factor?.evidence ?? {};
  const good = num(ev.good) ?? 0;
  const total = num(ev.total) ?? 0;
  const p0 = num(ev.p0);
  const m = num(ev.m);
  const chip = factor ? factorStateChip(factor) : null;

  const [reviewsData, setReviewsData] = useState<ProductReviewsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [page, setPage] = useState(1);
  const [rating, setRating] = useState<number | null>(null);

  useEffect(() => {
    if (!productId || total === 0) return;
    let cancelled = false;
    setLoading(true);
    setLoadFailed(false);
    reviewService
      .getProductReviews(productId, { page, limit: PAGE_SIZE, rating: rating ?? undefined })
      .then(res => {
        if (!cancelled) setReviewsData(res);
      })
      .catch(() => {
        if (!cancelled) setLoadFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [productId, total, page, rating]);

  const pickRating = (star: number | null) => {
    setRating(star);
    setPage(1);
  };

  const goodPct = total > 0 ? Math.round((good / total) * 100) : null;
  const avgRating = reviewsData?.summary?.averageRating;
  const breakdown = reviewsData?.summary?.breakdown;
  const totalVisible = reviewsData?.summary?.totalReviews ?? 0;
  const totalPages = reviewsData?.pagination?.totalPages ?? 1;

  return (
    <section ref={sectionRef} className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <Star size={17} className="text-[#007700]" aria-hidden />
          <h2 className="m-0 text-base font-bold text-stone-900">Chi tiết đánh giá sản phẩm</h2>
          {chip && <Chip tone={chip.tone}>{chip.label}</Chip>}
        </div>
        <a
          href={`/products/${productId}#reviews`}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-1 text-xs font-semibold text-[#007700] no-underline hover:underline ${FOCUS}`}
        >
          <span>Xem đánh giá trên sàn</span>
          <ArrowUpRight size={13} aria-hidden />
        </a>
      </div>

      {factor?.state === 'scored' && total > 0 ? (
        <div className="mt-4 space-y-4 text-xs text-stone-700">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2.5">
              <div className="text-[11px] text-stone-500">Đánh giá tốt (≥ 4★)</div>
              <div className="mt-0.5 text-base font-bold tabular-nums text-stone-900">
                {good}/{total} {goodPct !== null ? `(${goodPct}%)` : ''}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2.5">
              <div className="text-[11px] text-stone-500">Điểm sao trung bình</div>
              <div className="mt-0.5 text-base font-bold tabular-nums text-amber-600">
                {avgRating ? `${decimal(avgRating, 1)} ★` : loading ? 'Đang tải...' : '—'}
              </div>
            </div>
            <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2.5">
              <div className="text-[11px] text-stone-500">Điểm mục Đánh giá</div>
              <div className="mt-0.5 text-base font-bold tabular-nums text-[#007700]">
                {Math.round(factor.sub_score ?? 0)}%
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-5">
              {breakdown && totalVisible > 0 && (
                <div className="space-y-1 rounded-xl border border-stone-200/80 bg-white p-3.5">
                  <div className="mb-1.5 text-xs font-bold text-stone-800">
                    Phân bố theo số sao ({totalVisible} đánh giá) <span className="font-normal text-stone-500">· bấm để lọc</span>
                  </div>
                  {[5, 4, 3, 2, 1].map(star => {
                    const cnt = breakdown[String(star)] ?? 0;
                    const pct = totalVisible > 0 ? Math.round((cnt / totalVisible) * 100) : 0;
                    const active = rating === star;
                    return (
                      <button
                        key={star}
                        type="button"
                        disabled={cnt === 0}
                        aria-pressed={active}
                        onClick={() => pickRating(active ? null : star)}
                        className={`grid w-full grid-cols-[44px_1fr_56px] items-center gap-2 rounded-md border-0 px-1.5 py-1 text-left text-xs disabled:cursor-default disabled:opacity-60 ${
                          active ? 'bg-emerald-50 ring-1 ring-[#007700]' : 'cursor-pointer bg-transparent hover:bg-stone-50'
                        } ${FOCUS}`}
                      >
                        <span className="font-semibold text-stone-700">{star} sao</span>
                        <span className="h-2 overflow-hidden rounded-full bg-stone-100">
                          <span
                            className="block h-full rounded-full"
                            style={{ width: `${pct}%`, background: star >= 4 ? '#007700' : star === 3 ? '#b45309' : '#BA1A1A' }}
                          />
                        </span>
                        <span className="text-right tabular-nums text-stone-500">{cnt} ({pct}%)</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {p0 !== null && m !== null && (
                <p className="m-0 rounded-xl bg-stone-50 px-3 py-2 text-xs leading-relaxed text-stone-600">
                  Vì sao {good}/{total} đạt <b>{Math.round(factor.sub_score ?? 0)}%</b>? Hệ thống làm mượt theo mặt bằng toàn sàn (<b>{Math.round(p0 * 100)}%</b> tốt, độ neo m={m}) để sản phẩm mới có ít đơn không bị nhảy điểm quá gắt: ({good} + {m}×{decimal(p0, 2)}) / ({total} + {m}).
                </p>
              )}
            </div>

            <div className="lg:col-span-7">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-stone-800">Đánh giá của khách</span>
                {rating !== null && (
                  <>
                    <Chip tone="neutral">{rating} sao</Chip>
                    <button
                      type="button"
                      onClick={() => pickRating(null)}
                      className={`cursor-pointer border-0 bg-transparent p-0 text-xs font-semibold text-[#007700] hover:underline ${FOCUS}`}
                    >
                      Bỏ lọc
                    </button>
                  </>
                )}
              </div>
              {loadFailed ? (
                <p className="m-0 text-xs text-stone-500">Không tải được chi tiết bình luận đánh giá.</p>
              ) : (
                <ReviewList
                  items={reviewsData?.items ?? []}
                  page={page}
                  totalPages={totalPages}
                  loading={loading}
                  onPage={setPage}
                />
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="m-0 mt-3 text-sm leading-relaxed text-stone-600">
          {factor?.state === 'scored' && p0 !== null
            ? `Sản phẩm chưa có đánh giá từ đơn hàng thật nên mục này tạm tính bằng tỉ lệ đánh giá tốt chung của sàn (${Math.round(p0 * 100)}%). Mỗi đánh giá tốt thêm sẽ nâng điểm.`
            : 'Sàn chưa có đánh giá nào nên mục này chưa tính vào điểm.'}{' '}
          Mời khách đã nhận hàng để lại đánh giá sẽ giúp tăng độ tin cậy khi khách mới xem trang.
        </p>
      )}
    </section>
  );
}
