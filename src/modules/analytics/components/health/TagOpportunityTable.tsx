import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  HelpCircle,
  Info,
  Maximize2,
  Minimize2,
  Tag,
} from 'lucide-react';
import type { ListingTagOpportunity } from '../../healthTypes';
import type { Evidence } from '../../types/evidence';
import { analyticsApi, seasonalSaveError } from '../../services/analyticsApi';
import { editLink } from '../HealthParts';
import {
  KeywordCompetitionCell,
  KeywordExpandedRow,
  KeywordScoreBadge,
  KeywordScorePopover,
  KeywordVolumeCell,
  sortOpportunityKeywords,
  type ScoreTooltipState,
} from '../keywords/KeywordTableParts';

interface Props {
  keywords: ListingTagOpportunity[];
  currentTags?: string[];
  productId?: string;
  onTagAttached?: () => void;
  onOpenEvidence?: (evidence: Evidence) => void;
  className?: string;
}

export const TagOpportunityTable: React.FC<Props> = ({
  keywords = [],
  currentTags = [],
  productId,
  onTagAttached,
  onOpenEvidence,
  className = '',
}) => {
  const [selectedIds, setSelectedIds] = useState<Record<string, boolean>>({});
  const [isExpanded, setIsExpanded] = useState(false);
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [attachingTag, setAttachingTag] = useState<string | null>(null);
  const [attachedTags, setAttachedTags] = useState<Record<string, boolean>>({});
  const [scoreTooltip, setScoreTooltip] = useState<ScoreTooltipState<ListingTagOpportunity> | null>(null);

  useEffect(() => {
    if (!scoreTooltip) return;
    const clear = () => setScoreTooltip(null);
    window.addEventListener('scroll', clear, true);
    window.addEventListener('resize', clear);
    return () => {
      window.removeEventListener('scroll', clear, true);
      window.removeEventListener('resize', clear);
    };
  }, [scoreTooltip]);

  const openScoreTooltip = (
    el: HTMLElement,
    kind: 'row' | 'header',
    kw?: ListingTagOpportunity,
  ) => {
    const rect = el.getBoundingClientRect();
    const tooltipWidth = 288;
    const placeBelow = rect.top < 210;
    const rawLeft = rect.left + rect.width / 2 - tooltipWidth / 2;
    const clampedLeft = Math.max(12, Math.min(window.innerWidth - tooltipWidth - 12, rawLeft));
    setScoreTooltip({
      kind,
      kw,
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      left: clampedLeft,
      placeBelow,
    });
  };

  const sortedKeywords = useMemo(() => sortOpportunityKeywords(keywords), [keywords]);
  const selectedList = sortedKeywords.filter(k => selectedIds[k.id]);
  const displayKeywords = isExpanded ? sortedKeywords : sortedKeywords.slice(0, 7);

  const isTagAttached = (kw: ListingTagOpportunity) =>
    Boolean(kw.already_tagged || attachedTags[kw.tag]);

  const attachedCount = sortedKeywords.filter(isTagAttached).length;

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleSelectAll = () => {
    const allSelected = sortedKeywords.length > 0 && sortedKeywords.every(k => selectedIds[k.id]);
    const next: Record<string, boolean> = {};
    if (!allSelected) {
      sortedKeywords.forEach(k => {
        next[k.id] = true;
      });
    }
    setSelectedIds(next);
  };

  const copyTags = (tagsToCopy: string[]) => {
    if (!tagsToCopy.length) return;
    navigator.clipboard?.writeText(tagsToCopy.join(', '));
    setNotice(`Đã sao chép ${tagsToCopy.length} thẻ tag! Bạn có thể dán trực tiếp vào mục Thẻ sản phẩm.`);
    setTimeout(() => setNotice(null), 2800);
  };

  const handleAttach = async (kw: ListingTagOpportunity) => {
    if (!productId) {
      copyTags([kw.tag]);
      return;
    }
    setAttachingTag(kw.tag);
    try {
      const res = await analyticsApi.attachListingTag(productId, kw.tag);
      setAttachedTags(prev => ({ ...prev, [kw.tag]: true }));
      setNotice(
        res.modified_count > 0
          ? `Đã gắn thẻ «${kw.tag}» vào sản phẩm và đang cập nhật lại điểm.`
          : `Thẻ «${kw.tag}» đã có sẵn trên sản phẩm.`,
      );
      setTimeout(() => setNotice(null), 4000);
      onTagAttached?.();
    } catch (err) {
      setNotice(`${seasonalSaveError(err, `Không thể gắn thẻ «${kw.tag}» tự động.`)} Đã sao chép thẻ vào bộ nhớ tạm.`);
      navigator.clipboard?.writeText(kw.tag);
      setTimeout(() => setNotice(null), 4000);
    } finally {
      setAttachingTag(null);
    }
  };

  return (
    <section
      className={`rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs transition-all sm:p-6 ${
        isExpanded ? 'ring-2 ring-[#007700]/20 shadow-md' : ''
      } ${className}`}
    >
      <div className="flex flex-col gap-3 border-b border-stone-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Tag size={17} className="text-[#007700]" aria-hidden />
          <h2 className="m-0 text-base font-bold text-stone-900">Từ khóa &amp; Thẻ Tag gợi ý cho sản phẩm</h2>
          {sortedKeywords.length > 0 && (
            <span className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-stone-700">
              Đã gắn {attachedCount}/{sortedKeywords.length} thẻ
            </span>
          )}
        </div>

        {sortedKeywords.length > 0 && (
          <div className="flex items-center gap-2 shrink-0">
            {selectedList.length > 0 && (
              <button
                type="button"
                onClick={() => copyTags(selectedList.map(k => k.tag))}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-stone-800 shadow-xs"
              >
                <Copy size={13} />
                <span>Sao chép {selectedList.length} tag chọn</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => copyTags(sortedKeywords.slice(0, 13).map(k => k.tag))}
              title="Sao chép các thẻ tag gợi ý để dán vào sản phẩm"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 transition-colors hover:bg-stone-100"
            >
              <Copy size={13} />
              <span>Sao chép tag</span>
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              title={isExpanded ? 'Thu gọn' : 'Mở rộng toàn bộ'}
              className="cursor-pointer rounded-lg border border-stone-200 p-1.5 text-stone-600 transition-colors hover:bg-stone-50"
            >
              {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>
          </div>
        )}
      </div>

      {currentTags.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-semibold text-stone-600">Đang gắn ({currentTags.length}):</span>
          {currentTags.map(t => (
            <span
              key={t}
              className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-medium text-stone-800"
            >
              #{t}
            </span>
          ))}
        </div>
      )}

      {notice && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          <Check size={14} className="shrink-0 text-emerald-700" />
          <span>{notice}</span>
        </div>
      )}

      {sortedKeywords.length === 0 ? (
        <div className="pt-4 text-sm text-stone-600">
          <p className="m-0">
            Chưa đủ tín hiệu từ khóa thị trường cho sản phẩm này. Bạn nên gắn các thẻ mô tả đúng loại sản phẩm, chất liệu và công dụng.
          </p>
          {productId && (
            <Link
              to={editLink(productId, 'tags')}
              className="mt-2.5 inline-flex items-center gap-0.5 text-sm font-semibold text-[#007700] no-underline hover:underline"
            >
              Chỉnh sửa thẻ tag của sản phẩm
              <ChevronRight size={14} aria-hidden />
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[960px] table-fixed border-collapse text-left select-none">
              <colgroup>
                <col className="w-11" />
                <col />
                <col className="w-[156px]" />
                <col className="w-[148px]" />
                <col className="w-[112px]" />
                <col className="w-[168px]" />
                <col className="w-[176px]" />
              </colgroup>
              <thead>
                <tr className="whitespace-nowrap border-b border-stone-200 bg-stone-50/70 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  <th className="px-3 py-2.5 text-center">
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả từ khóa"
                      checked={sortedKeywords.length > 0 && sortedKeywords.every(k => selectedIds[k.id])}
                      onChange={toggleSelectAll}
                      className="cursor-pointer rounded border-stone-300 text-[#007700] focus:ring-[#007700]"
                    />
                  </th>
                  <th className="px-3 py-2.5">Từ khóa / Thẻ Tag</th>
                  <th className="px-3 py-2.5" title="Nhu cầu toàn ngành">Nhu cầu ngành</th>
                  <th className="px-3 py-2.5" title="Đối thủ toàn ngành">Đối thủ ngành</th>
                  <th className="px-3 py-2.5 text-center">
                    <span
                      tabIndex={0}
                      onMouseEnter={e => openScoreTooltip(e.currentTarget, 'header')}
                      onMouseLeave={() => setScoreTooltip(null)}
                      onFocus={e => openScoreTooltip(e.currentTarget, 'header')}
                      onBlur={() => setScoreTooltip(null)}
                      className="inline-flex cursor-help items-center gap-1"
                    >
                      <span>Điểm cơ hội</span>
                      <Info size={12} className="text-stone-400" />
                    </span>
                  </th>
                  <th className="px-3 py-2.5 text-center">Trạng thái trên SP</th>
                  <th className="px-3 py-2.5 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {displayKeywords.map(kw => {
                  const isSelected = Boolean(selectedIds[kw.id]);
                  const isRowExpanded = expandedRowId === kw.id;
                  const attached = isTagAttached(kw);
                  const isPending = attached && Boolean(kw.is_pending);
                  const busy = attachingTag === kw.tag;

                  return (
                    <React.Fragment key={kw.id}>
                      <tr className={`transition-colors hover:bg-stone-50/80 ${isSelected ? 'bg-emerald-50/40' : ''}`}>
                        <td className="px-3 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Chọn thẻ tag ${kw.tag}`}
                            checked={isSelected}
                            onChange={() => toggleSelect(kw.id)}
                            className="cursor-pointer rounded border-stone-300 text-[#007700] focus:ring-[#007700]"
                          />
                        </td>

                        <td className="px-3 py-3">
                          <button
                            type="button"
                            onClick={() => setExpandedRowId(isRowExpanded ? null : kw.id)}
                            title="Nhấn để xem tỉ lệ POD, cá nhân hóa và phân bố sản phẩm theo sàn"
                            className="flex max-w-full cursor-pointer items-center gap-1.5 text-left text-[13px] font-bold text-stone-900 transition-colors hover:text-[#007700]"
                          >
                            <span className="truncate">{kw.tag}</span>
                            {isRowExpanded ? (
                              <ChevronUp size={13} className="shrink-0 text-stone-400" />
                            ) : (
                              <ChevronDown size={13} className="shrink-0 text-stone-400" />
                            )}
                          </button>
                          {kw.origin_labels && kw.origin_labels.length > 0 && (
                            <div
                              className="mt-1 truncate text-[11px] text-stone-500"
                              title={kw.origin_labels.join(' · ')}
                            >
                              {kw.origin_labels.join(' · ')}
                            </div>
                          )}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <KeywordVolumeCell kw={kw} />
                        </td>

                        <td className="whitespace-nowrap px-3 py-3">
                          <KeywordCompetitionCell kw={kw} />
                        </td>

                        <td className="px-3 py-3 text-center">
                          <KeywordScoreBadge
                            kw={kw}
                            onOpenTooltip={openScoreTooltip}
                            onCloseTooltip={() => setScoreTooltip(null)}
                          />
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 text-center">
                          {attached ? (
                            <span
                              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                                isPending
                                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              <Check size={11} />
                              <span>{isPending ? 'Đã gắn (Chờ duyệt)' : 'Đã gắn'}</span>
                            </span>
                          ) : kw.matched_by ? (
                            <span className="inline-flex items-center rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">
                              Có trong {kw.matched_by}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                              Chưa gắn
                            </span>
                          )}
                          {kw.search_wow_pct != null && (
                            <div
                              className="mt-1 text-[10.5px] tabular-nums text-stone-500"
                              title="Thay đổi lượt tìm kiếm trong 4 tuần gần nhất"
                            >
                              4 tuần:{' '}
                              <span
                                className={`font-semibold ${
                                  kw.search_wow_pct > 0
                                    ? 'text-emerald-700'
                                    : kw.search_wow_pct < 0
                                    ? 'text-rose-600'
                                    : 'text-stone-500'
                                }`}
                              >
                                {kw.search_wow_pct > 0 ? '▲ ' : kw.search_wow_pct < 0 ? '▼ ' : ''}
                                {Math.abs(kw.search_wow_pct).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
                              </span>
                            </div>
                          )}
                        </td>

                        <td className="px-3 py-3 text-center">
                          <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                            {attached ? (
                              <span className="inline-flex h-7 w-[92px] items-center justify-center rounded-md border border-emerald-200 bg-emerald-100 px-2.5 text-[11px] font-bold text-emerald-800">
                                Đã gắn
                              </span>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleAttach(kw)}
                                title={
                                  productId
                                    ? `Gắn thẻ «${kw.tag}» vào sản phẩm này`
                                    : `Sao chép thẻ «${kw.tag}» để dán vào biểu mẫu`
                                }
                                className="inline-flex h-7 w-[92px] cursor-pointer items-center justify-center whitespace-nowrap rounded-md bg-[#007700] px-2.5 text-[11px] font-bold text-white transition-colors hover:bg-[#005B00] disabled:opacity-60"
                              >
                                {productId ? (busy ? 'Đang gắn...' : 'Gắn thẻ') : 'Sao chép'}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => copyTags([kw.tag])}
                              title="Sao chép thẻ này"
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-stone-400 transition-colors hover:text-stone-700"
                            >
                              <Copy size={13} />
                            </button>

                            {kw.evidence && onOpenEvidence ? (
                              <button
                                type="button"
                                onClick={() => onOpenEvidence(kw.evidence)}
                                title="Xem công thức & minh chứng"
                                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-stone-400 transition-colors hover:text-[#007700]"
                              >
                                <HelpCircle size={13} />
                              </button>
                            ) : (
                              <span className="inline-block h-7 w-7" />
                            )}
                          </div>
                        </td>
                      </tr>

                      {isRowExpanded && (
                        <KeywordExpandedRow
                          kw={kw}
                          colSpan={7}
                          onOpenEvidence={onOpenEvidence}
                        />
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex flex-col justify-between gap-2 border-t border-stone-100 pt-3 text-xs text-stone-500 sm:flex-row sm:items-center">
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Hiển thị <strong>{displayKeywords.length}</strong> / {sortedKeywords.length} từ khóa gợi ý
                {selectedList.length > 0 && ` · Đang chọn ${selectedList.length} thẻ tag`}
              </span>
              {productId && (
                <Link
                  to={editLink(productId, 'tags')}
                  className="inline-flex items-center gap-0.5 font-semibold text-[#007700] no-underline hover:underline"
                >
                  <span>Sửa thẻ tag trong trang sản phẩm</span>
                  <ChevronRight size={13} aria-hidden />
                </Link>
              )}
            </div>

            {sortedKeywords.length > 7 && (
              <button
                type="button"
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex cursor-pointer items-center gap-1 self-start text-xs font-bold text-[#007700] hover:underline sm:self-auto"
              >
                <span>{isExpanded ? 'Thu gọn top 7 từ khóa' : `Xem thêm ${sortedKeywords.length - 7} từ khóa khác`}</span>
                {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </button>
            )}
          </div>
        </>
      )}

      <KeywordScorePopover tooltip={scoreTooltip} />
    </section>
  );
};
