import React from 'react';
import { ExternalLink } from 'lucide-react';
import type { OpportunityKeywordItem } from '../../types';
import type { Evidence } from '../../types/evidence';
import { money } from '../../../../shared/utils/format';

export type KeywordItemBase = Omit<OpportunityKeywordItem, 'action'> & {
  onsite_searches?: number;
};

export interface ScoreTooltipState<T extends KeywordItemBase = KeywordItemBase> {
  kind: 'row' | 'header';
  kw?: T;
  top: number;
  left: number;
  placeBelow: boolean;
}

export function getScoreExplanation(kw: KeywordItemBase) {
  const hasScore = kw.keyword_score !== null && kw.keyword_score !== undefined;
  const soldReal = kw.sold_count_real ?? 0;
  const etsyFav = kw.etsy_favorers ?? 0;
  const effectiveDemand =
    kw.effective_demand ??
    kw.score_breakdown?.effective_demand ??
    Number((soldReal + etsyFav / 10).toFixed(1));
  const salesPerShop =
    kw.sales_per_shop ??
    kw.score_breakdown?.sales_per_shop ??
    (kw.competition > 0 && effectiveDemand > 0
      ? Number((effectiveDemand / kw.competition).toFixed(1))
      : null);

  const demandPts =
    kw.score_breakdown?.demand_pts ??
    (kw.score_breakdown?.demand != null
      ? Number((kw.score_breakdown.demand * 0.5).toFixed(1))
      : null);
  const headroomPts =
    kw.score_breakdown?.headroom_pts ??
    (kw.score_breakdown?.headroom != null
      ? Number((kw.score_breakdown.headroom * 0.5).toFixed(1))
      : null);

  let demandSource = '';
  if (soldReal > 0 && etsyFav > 0) {
    demandSource = `${soldReal.toLocaleString('vi-VN')} lượt bán + ${etsyFav.toLocaleString('vi-VN')} thích Etsy ÷ 10 = ${effectiveDemand.toLocaleString('vi-VN')} cầu`;
  } else if (soldReal > 0) {
    demandSource = `${soldReal.toLocaleString('vi-VN')} lượt bán thực tế đo được`;
  } else if (etsyFav > 0) {
    demandSource = `${etsyFav.toLocaleString('vi-VN')} lượt thích Etsy ÷ 10 = ${effectiveDemand.toLocaleString('vi-VN')} cầu`;
  } else if (effectiveDemand > 0) {
    demandSource = `Tổng cầu quy đổi: ${effectiveDemand.toLocaleString('vi-VN')}`;
  }

  let headroomSource = '';
  if (salesPerShop != null && kw.competition > 0) {
    headroomSource = `~${salesPerShop.toLocaleString('vi-VN')} cầu/shop (${kw.competition.toLocaleString('vi-VN')} gian hàng)`;
  } else if (kw.competition > 0) {
    headroomSource = `Đang có ${kw.competition.toLocaleString('vi-VN')} gian hàng cạnh tranh`;
  }

  let takeaway = '';
  if (!hasScore) {
    takeaway = 'Chưa có lượt bán (Tiki/VietCraft) hoặc lượt thích trên Etsy trong 30 ngày qua.';
  } else if (demandPts != null && headroomPts != null) {
    if (demandPts >= 35 && headroomPts >= 35) {
      takeaway = 'Sức mua lớn và mỗi gian hàng còn nhiều dư địa — rất đáng ưu tiên.';
    } else if (demandPts >= 35 && headroomPts < 35) {
      takeaway = 'Nhu cầu cao nhưng có nhiều gian hàng cạnh tranh nên điểm dư địa bị giảm.';
    } else if (demandPts < 35 && headroomPts >= 35) {
      takeaway = 'Ngách ít đối thủ, mỗi shop bán tốt dù tổng cầu thị trường chưa quá lớn.';
    } else if (demandPts >= 20 && headroomPts >= 20) {
      takeaway = 'Sức cầu và mức cạnh tranh ở mức khá, phù hợp để thử nghiệm gắn thẻ.';
    } else {
      takeaway = 'Tổng sức cầu hiện còn nhỏ nên điểm cơ hội chưa cao.';
    }
  } else if (kw.keyword_score! >= 70) {
    takeaway = 'Nhu cầu tốt và dư địa mỗi shop cao.';
  } else if (kw.keyword_score! >= 45) {
    takeaway = 'Cơ hội ở mức trung bình, cần chọn góc sản phẩm khác biệt.';
  } else {
    takeaway = 'Sức cầu còn thấp hoặc cạnh tranh dày.';
  }

  return {
    hasScore,
    demandPts,
    headroomPts,
    demandSource,
    headroomSource,
    takeaway,
  };
}

export function sortOpportunityKeywords<T extends KeywordItemBase>(keywords: T[]): T[] {
  const isOccasionLinked = (k: T) => (k.origins ?? []).some(o => o !== 'catalog_general');
  return [...keywords].sort((a, b) => {
    const sa = a.keyword_score ?? -1;
    const sb = b.keyword_score ?? -1;
    if (sb !== sa) return sb - sa;
    const oa = isOccasionLinked(a) ? 1 : 0;
    const ob = isOccasionLinked(b) ? 1 : 0;
    if (ob !== oa) return ob - oa;
    const onsiteDiff = (b.onsite_searches ?? 0) - (a.onsite_searches ?? 0);
    if (onsiteDiff !== 0) return onsiteDiff;
    const soldDiff = (b.sold_count_real ?? 0) - (a.sold_count_real ?? 0);
    if (soldDiff !== 0) return soldDiff;
    return (b.etsy_favorers ?? 0) - (a.etsy_favorers ?? 0);
  });
}

export function KeywordVolumeCell({ kw }: { kw: KeywordItemBase }) {
  const volDotColor =
    kw.volume_level === 'high'
      ? 'bg-emerald-500 ring-emerald-100'
      : kw.volume_level === 'medium'
      ? 'bg-amber-500 ring-amber-100'
      : 'bg-rose-400 ring-rose-100';

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-baseline gap-1.5">
        <span className={`h-2 w-2 shrink-0 self-center rounded-full ring-4 ${volDotColor}`} />
        {(kw.sold_count_real ?? 0) > 0 ? (
          <>
            <span className="ml-1 font-bold tabular-nums text-stone-900">
              {Number(kw.sold_count_real).toLocaleString('vi-VN')}
            </span>
            <span className="text-[11px] text-stone-400">lượt bán</span>
          </>
        ) : (kw.etsy_favorers ?? 0) > 0 ? (
          <>
            <span className="ml-1 font-bold tabular-nums text-stone-900">
              {Number(kw.etsy_favorers).toLocaleString('vi-VN')}
            </span>
            <span className="text-[11px] text-stone-400">thích Etsy</span>
          </>
        ) : (kw.onsite_searches ?? 0) > 0 ? (
          <>
            <span className="ml-1 font-bold tabular-nums text-stone-900">
              {Number(kw.onsite_searches).toLocaleString('vi-VN')}
            </span>
            <span className="text-[11px] text-stone-400">lượt tìm</span>
          </>
        ) : kw.trend_match === 'exact' && kw.trend_index != null ? (
          <>
            <span className="ml-1 font-bold tabular-nums text-stone-900">
              {kw.trend_index}/100
            </span>
            <span className="text-[11px] text-stone-400">Trends</span>
          </>
        ) : (
          <span className="ml-1 text-[11px] text-stone-400">Chưa có dữ liệu</span>
        )}
      </div>
      {(kw.sold_count_real ?? 0) > 0 && (kw.etsy_favorers ?? 0) > 0 && (
        <span className="pl-[18px] text-[10.5px] tabular-nums text-stone-500">
          +{Number(kw.etsy_favorers).toLocaleString('vi-VN')} thích Etsy
        </span>
      )}
      {(kw.sold_count_real ?? 0) > 0 && (kw.onsite_searches ?? 0) > 0 && (
        <span className="pl-[18px] text-[10.5px] tabular-nums text-stone-500">
          +{Number(kw.onsite_searches).toLocaleString('vi-VN')} lượt tìm sàn
        </span>
      )}
    </div>
  );
}

export function KeywordCompetitionCell({ kw }: { kw: KeywordItemBase }) {
  const compDotColor =
    kw.competition_level === 'low'
      ? 'bg-emerald-500 ring-emerald-100'
      : kw.competition_level === 'medium'
      ? 'bg-amber-500 ring-amber-100'
      : 'bg-rose-500 ring-rose-100';

  return (
    <div className="flex flex-col gap-0.5">
      <div className="flex items-baseline gap-1.5">
        <span className={`h-2 w-2 shrink-0 self-center rounded-full ring-4 ${compDotColor}`} />
        {kw.competition > 0 ? (
          <>
            <span className="ml-1 font-bold tabular-nums text-stone-900">
              {kw.competition.toLocaleString('vi-VN')}
            </span>
            <span className="text-[11px] text-stone-400">gian hàng</span>
          </>
        ) : (
          <span className="ml-1 text-[11px] text-stone-400">Chưa đo được</span>
        )}
      </div>
      {kw.sales_per_shop != null && (
        <span className="pl-[18px] text-[10.5px] tabular-nums text-stone-500">
          ~{kw.sales_per_shop.toLocaleString('vi-VN')}{' '}
          {(kw.etsy_favorers ?? 0) > 0 && (kw.sold_count_real ?? 0) === 0 ? 'cầu/shop' : 'bán/shop'}
        </span>
      )}
    </div>
  );
}

export function KeywordScoreBadge<T extends KeywordItemBase>({
  kw,
  onOpenTooltip,
  onCloseTooltip,
}: {
  kw: T;
  onOpenTooltip: (el: HTMLElement, kind: 'row' | 'header', kw?: T) => void;
  onCloseTooltip: () => void;
}) {
  const hasScore = kw.keyword_score !== null && kw.keyword_score !== undefined;
  const scoreBadgeClass = !hasScore
    ? 'bg-stone-100 text-stone-400 font-semibold border border-stone-200/70'
    : kw.keyword_score! >= 70
    ? 'bg-emerald-100 text-emerald-800 font-extrabold'
    : kw.keyword_score! >= 45
    ? 'bg-amber-100 text-amber-800 font-bold'
    : 'bg-stone-100 text-stone-600 font-medium';

  return (
    <span
      tabIndex={0}
      onMouseEnter={e => onOpenTooltip(e.currentTarget, 'row', kw)}
      onMouseLeave={onCloseTooltip}
      onFocus={e => onOpenTooltip(e.currentTarget, 'row', kw)}
      onBlur={onCloseTooltip}
      className={`inline-flex min-w-[40px] justify-center rounded-md px-2.5 py-1 text-xs tabular-nums cursor-help transition-shadow hover:ring-2 hover:ring-stone-300/70 focus:outline-none focus:ring-2 focus:ring-[#007700]/40 ${scoreBadgeClass}`}
    >
      {hasScore ? kw.keyword_score : 'N/A'}
    </span>
  );
}

export function KeywordScorePopover<T extends KeywordItemBase>({
  tooltip,
}: {
  tooltip: ScoreTooltipState<T> | null;
}) {
  if (!tooltip) return null;

  return (
    <div
      role="tooltip"
      style={{
        top: tooltip.top,
        left: tooltip.left,
        transform: tooltip.placeBelow ? 'translateY(0)' : 'translateY(-100%)',
      }}
      className="fixed z-50 w-72 pointer-events-none rounded-xl border border-stone-200 bg-white p-3 text-left shadow-xl ring-1 ring-black/5"
    >
      {tooltip.kind === 'header' ? (
        <div className="space-y-1.5 text-[11px] leading-relaxed text-stone-600">
          <div className="font-bold text-stone-900">Cách tính Điểm cơ hội (0–100)</div>
          <p>
            <strong className="text-stone-800">50% Sức cầu</strong> (tối đa 50đ): Lượt bán Tiki/VietCraft + Lượt thích Etsy ÷ 10.
          </p>
          <p>
            <strong className="text-stone-800">50% Dư địa / Shop</strong> (tối đa 50đ): Tổng cầu chia đều cho số gian hàng đang bán.
          </p>
          <p className="text-[10px] text-stone-400 pt-0.5">
            Rê chuột vào từng con số bên dưới để xem lý do chi tiết.
          </p>
        </div>
      ) : tooltip.kw ? (() => {
        const kw = tooltip.kw;
        const info = getScoreExplanation(kw);
        const statusBadge = !info.hasScore
          ? { label: 'Chưa đủ dữ liệu', cls: 'bg-stone-100 text-stone-500' }
          : kw.keyword_score! >= 70
          ? { label: 'Cơ hội cao', cls: 'bg-emerald-100 text-emerald-800' }
          : kw.keyword_score! >= 45
          ? { label: 'Mức khá', cls: 'bg-amber-100 text-amber-800' }
          : { label: 'Còn thấp', cls: 'bg-stone-100 text-stone-600' };

        return (
          <div className="space-y-2 text-[11px]">
            <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-1.5">
              <span className="font-bold text-stone-900">
                {info.hasScore ? `Điểm cơ hội: ${kw.keyword_score}/100` : 'Chưa có điểm (N/A)'}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadge.cls}`}>
                {statusBadge.label}
              </span>
            </div>

            {info.hasScore && (info.demandPts != null || info.headroomPts != null) && (
              <div className="space-y-2">
                {info.demandPts != null && (
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-stone-700">
                      <span className="font-semibold">Sức cầu (50%)</span>
                      <span className="font-bold text-stone-900">{info.demandPts}/50đ</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{ width: `${Math.min(100, Math.max(4, (info.demandPts / 50) * 100))}%` }}
                      />
                    </div>
                    {info.demandSource && <div className="text-[10px] text-stone-500">{info.demandSource}</div>}
                  </div>
                )}

                {info.headroomPts != null && (
                  <div className="space-y-0.5">
                    <div className="flex items-center justify-between text-stone-700">
                      <span className="font-semibold">Dư địa / Shop (50%)</span>
                      <span className="font-bold text-stone-900">{info.headroomPts}/50đ</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className="h-full rounded-full bg-amber-500"
                        style={{ width: `${Math.min(100, Math.max(4, (info.headroomPts / 50) * 100))}%` }}
                      />
                    </div>
                    {info.headroomSource && <div className="text-[10px] text-stone-500">{info.headroomSource}</div>}
                  </div>
                )}
              </div>
            )}

            <p className="rounded-lg bg-stone-50 px-2 py-1.5 text-[11px] leading-snug text-stone-700 border border-stone-100">
              {info.takeaway}
            </p>
          </div>
        );
      })() : null}
    </div>
  );
}

export function KeywordExpandedRow({
  kw,
  colSpan,
  onOpenEvidence,
  extraContent,
}: {
  kw: KeywordItemBase;
  colSpan: number;
  onOpenEvidence?: (evidence: Evidence) => void;
  extraContent?: React.ReactNode;
}) {
  const sb = kw.source_breakdown;
  const totalListings = sb?.total_listings ?? 0;
  const byPlatform = sb?.by_platform ?? [];

  return (
    <tr className="bg-stone-50/60 border-b border-stone-200">
      <td colSpan={colSpan} className="p-3.5 pl-12 text-xs text-stone-600 space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-white p-3 rounded-xl border border-stone-200/80">
          <div>
            <span className="text-[11px] uppercase font-bold text-stone-400 block">Tỉ lệ phôi POD</span>
            {sb && totalListings > 0 ? (
              <>
                <span className="font-bold text-stone-800">{sb.pod_pct.toLocaleString('vi-VN')}%</span>
                <span className="block text-[10px] font-medium text-stone-500">
                  {sb.pod_count > 0
                    ? `${sb.pod_count}/${totalListings} sản phẩm là phôi POD`
                    : `0/${totalListings} SP (Hàng có sẵn / Thủ công)`}
                </span>
              </>
            ) : (
              <span className="font-semibold text-stone-800">
                {kw.listing_type === 'pod' ? 'Có phôi POD' : 'Hàng có sẵn / Thủ công'}
              </span>
            )}
          </div>
          <div>
            <span className="text-[11px] uppercase font-bold text-stone-400 block">Tỉ lệ SP cá nhân hóa</span>
            {sb && totalListings > 0 ? (
              <>
                <span className="font-bold text-stone-800">{sb.customizable_pct.toLocaleString('vi-VN')}%</span>
                <span className="block text-[10px] font-medium text-stone-500">
                  {sb.customizable_count > 0
                    ? `${sb.customizable_count}/${totalListings} SP cho tùy chỉnh / in tên`
                    : `0/${totalListings} SP không bật tùy chỉnh`}
                </span>
              </>
            ) : (
              <span className="font-semibold text-stone-800">
                {kw.customizable ? 'Có SP hỗ trợ tùy chỉnh' : 'Không bật tùy chỉnh'}
              </span>
            )}
          </div>
          <div>
            <span className="text-[11px] uppercase font-bold text-stone-400 block">Giá bán trung bình thị trường</span>
            <span className="font-bold text-[#007700]">
              {kw.avg_price_vnd ? money(kw.avg_price_vnd) : 'Chưa đủ dữ liệu'}
            </span>
          </div>
          <div>
            <span className="text-[11px] uppercase font-bold text-stone-400 block">Dư địa / Shop</span>
            <span className="font-bold text-stone-800">
              {kw.sales_per_shop != null
                ? `~${kw.sales_per_shop.toLocaleString('vi-VN')} ${(kw.etsy_favorers ?? 0) > 0 && (kw.sold_count_real ?? 0) === 0 ? 'cầu/shop' : 'bán/shop'}`
                : (kw.etsy_favorers ?? 0) > 0
                ? `${Number(kw.etsy_favorers).toLocaleString('vi-VN')} thích Etsy`
                : 'Chưa đủ dữ liệu'}
            </span>
          </div>
        </div>

        {(byPlatform.length > 0 || (kw.platforms && kw.platforms.length > 0)) && (
          <div className="bg-white border border-stone-200/80 rounded-lg px-3 py-2 text-[11px] text-stone-700 flex flex-wrap items-center gap-2">
            <span className="font-bold text-stone-500 uppercase text-[10px]">
              SP theo sàn dùng từ khóa này{totalListings > 0 ? ` (${totalListings} SP)` : ''}:
            </span>
            {byPlatform.length > 0
              ? byPlatform.map(item => {
                  const isPodPlat = item.platform.toLowerCase() === 'printify';
                  const isEtsy = item.platform.toLowerCase() === 'etsy';
                  const isTiki = item.platform.toLowerCase() === 'tiki';
                  const pillCls = isPodPlat
                    ? 'bg-sky-50 text-sky-800 border-sky-200'
                    : isEtsy
                    ? 'bg-orange-50 text-orange-800 border-orange-200'
                    : isTiki
                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200';
                  return (
                    <span
                      key={item.platform}
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${pillCls}`}
                    >
                      <span>{isPodPlat ? 'Printify (POD)' : item.platform}:</span>
                      <strong>{item.count.toLocaleString('vi-VN')} SP</strong>
                      <span className="opacity-75">({item.pct.toLocaleString('vi-VN')}%)</span>
                    </span>
                  );
                })
              : kw.platforms?.map(p => (
                  <span
                    key={p}
                    className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 px-2 py-0.5 text-[11px] font-medium text-stone-700"
                  >
                    {p}
                  </span>
                ))}
          </div>
        )}

        {kw.score_breakdown && (
          <div className="bg-stone-100/80 border border-stone-200/80 rounded-lg px-3 py-2 text-[11px] text-stone-700 space-y-1">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                <strong>Sức cầu (50%):</strong>{' '}
                {kw.score_breakdown.demand_pts != null ? `${kw.score_breakdown.demand_pts}/50đ` : 'N/A'}
              </span>
              <span>
                <strong>Dư địa/Shop (50%):</strong>{' '}
                {kw.score_breakdown.headroom_pts != null ? `${kw.score_breakdown.headroom_pts}/50đ` : 'N/A'}
              </span>
              {kw.score_breakdown.effective_demand != null && kw.score_breakdown.effective_demand > 0 && (
                <span className="text-stone-500">
                  (Tổng cầu quy đổi: {kw.score_breakdown.effective_demand.toLocaleString('vi-VN')})
                </span>
              )}
            </div>
          </div>
        )}

        {extraContent}

        {kw.evidence && (
          <div className="flex items-center justify-between text-[11px] text-stone-500 pt-1">
            <span>
              <strong>Căn cứ:</strong> {kw.evidence.definition}
            </span>
            {onOpenEvidence && (
              <button
                type="button"
                onClick={() => onOpenEvidence(kw.evidence)}
                className="font-bold text-[#007700] hover:underline flex items-center gap-1"
              >
                <span>Kiểm tra minh chứng chi tiết</span>
                <ExternalLink size={11} />
              </button>
            )}
          </div>
        )}
      </td>
    </tr>
  );
}
