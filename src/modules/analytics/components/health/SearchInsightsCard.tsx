import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, Copy, Info, Search } from 'lucide-react';
import { Tooltip } from 'antd';
import { useInsight } from '../../hooks/useInsight';
import type { SearchInsights, ZeroResultQuery } from '../../healthTypes';
import { analyticsApi, seasonalSaveError } from '../../services/analyticsApi';
import { InsightBlock } from '../InsightBlock';
import { editLink } from '../HealthParts';
import { Chip } from '../ui';
import { SearchQueryGroups } from './SearchQueryGroups';

const CARD = 'rounded-2xl border border-stone-200/90 bg-white p-5 shadow-2xs sm:p-6';
const LIMIT =
  'Vị trí là chỗ sản phẩm của bạn hiện ra khi khách gõ đúng từ đó trên ô tìm kiếm của sàn. Trang đầu là 48 kết quả đầu tiên. Thêm từ vào tên hoặc tag thì sản phẩm được xếp cao hơn, nhưng lên tới đâu còn tuỳ sản phẩm của shop khác.';

function ZeroResults({ items, onCopy }: { items: ZeroResultQuery[]; onCopy: (query: string) => void }) {
  if (items.length === 0) return null;
  return (
    <div className="mt-4 rounded-xl border border-stone-200/80 bg-stone-50/70 p-3">
      <p className="m-0 text-xs font-bold text-stone-700">Khách tìm nhưng chưa có sản phẩm khớp</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {items.map(z => (
          <button
            key={z.query}
            type="button"
            onClick={() => onCopy(z.query)}
            title="Nhấn để sao chép từ khoá"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 transition-colors hover:border-[#007700] hover:text-[#007700]"
          >
            <span>{z.query}</span>
            <span className="text-[11px] text-stone-400">· {z.searches} lượt</span>
            <Copy size={11} className="text-stone-400" aria-hidden />
          </button>
        ))}
      </div>
    </div>
  );
}

function SearchBody({
  data,
  productId,
  attachedMap,
  attachingQuery,
  notice,
  onAttach,
  onCopy,
}: {
  data: SearchInsights;
  productId: string;
  attachedMap: Record<string, boolean>;
  attachingQuery: string | null;
  notice: string | null;
  onAttach: (query: string) => void;
  onCopy: (query: string) => void;
}) {
  const queries = data.queries ?? [];
  const zeroResult = data.zero_result ?? [];
  const hasGap = queries.some(q => !q.covered && !attachedMap[q.query]) || zeroResult.length > 0;
  const empty = queries.length === 0 && zeroResult.length === 0;

  return (
    <>
      <p className="m-0 text-xs leading-relaxed text-stone-600">
        {data.category
          ? `${data.days} ngày qua, khách gõ các từ này rồi bấm vào sản phẩm cùng danh mục "${data.category}".`
          : 'Sản phẩm chưa có danh mục nên chưa xem được tìm kiếm của danh mục.'}
      </p>

      {notice && (
        <div className="mt-3 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
          <Check size={14} className="shrink-0 text-emerald-700" aria-hidden />
          <span>{notice}</span>
        </div>
      )}

      {empty && data.category && (
        <p className="m-0 mt-3 text-sm text-stone-500">Chưa có lượt tìm nào dẫn tới sản phẩm cùng danh mục.</p>
      )}

      {queries.length > 0 && (
        <SearchQueryGroups queries={queries} attachedMap={attachedMap} attachingQuery={attachingQuery} onAttach={onAttach} />
      )}

      <ZeroResults items={zeroResult} onCopy={onCopy} />

      {hasGap && (
        <div className="mt-3 border-t border-stone-100 pt-3">
          <Link
            to={editLink(productId, 'tags')}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#007700] no-underline hover:underline"
          >
            Sửa tên và tag sản phẩm
            <ChevronRight size={14} aria-hidden />
          </Link>
        </div>
      )}
    </>
  );
}

export function SearchInsightsCard({
  productId,
  onTagAttached,
}: {
  productId: string;
  onTagAttached?: () => void;
}) {
  const { state, reload } = useInsight<SearchInsights>(`/listings/${productId}/search-insights`);
  const [attachedMap, setAttachedMap] = useState<Record<string, boolean>>({});
  const [attachingQuery, setAttachingQuery] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const queries = state.kind === 'ready' ? state.data.queries ?? [] : [];
  const covered = queries.filter(q => q.covered || attachedMap[q.query]).length;

  const copyQuery = (text: string) => {
    navigator.clipboard?.writeText(text);
    setNotice(`Đã sao chép từ khoá «${text}».`);
    setTimeout(() => setNotice(null), 2600);
  };

  const attachQuery = async (query: string) => {
    setAttachingQuery(query);
    try {
      const res = await analyticsApi.attachListingTag(productId, query);
      setAttachedMap(prev => ({ ...prev, [query]: true }));
      setNotice(
        res.modified_count > 0
          ? `Đã gắn thẻ «${query}» vào sản phẩm.`
          : `Thẻ «${query}» đã có sẵn trên sản phẩm.`,
      );
      setTimeout(() => setNotice(null), 3500);
      reload();
      onTagAttached?.();
    } catch (err) {
      setNotice(`${seasonalSaveError(err, `Không thể gắn thẻ «${query}» tự động.`)} Đã sao chép vào bộ nhớ tạm.`);
      navigator.clipboard?.writeText(query);
      setTimeout(() => setNotice(null), 3500);
    } finally {
      setAttachingQuery(null);
    }
  };

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
        <h2 className="m-0 inline-flex items-center gap-2 text-base font-bold text-stone-900">
          <Search size={17} className="text-[#007700]" aria-hidden />
          Từ khách gõ khi tìm
          <Tooltip title={LIMIT}>
            <Info size={14} className="cursor-help text-stone-400" aria-label="Vị trí là gì" />
          </Tooltip>
        </h2>
        {queries.length > 0 && (
          <Chip tone={covered === queries.length ? 'good' : 'warn'}>
            Đã có {covered}/{queries.length} từ
          </Chip>
        )}
      </div>
      <div className="mt-3">
        <InsightBlock state={state} onRetry={reload} compact>
          {data => (
            <SearchBody
              data={data}
              productId={productId}
              attachedMap={attachedMap}
              attachingQuery={attachingQuery}
              notice={notice}
              onAttach={attachQuery}
              onCopy={copyQuery}
            />
          )}
        </InsightBlock>
      </div>
    </section>
  );
}
