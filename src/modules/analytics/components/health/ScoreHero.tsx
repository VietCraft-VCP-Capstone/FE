import { History, Info, TrendingUp } from 'lucide-react';
import { Popover } from 'antd';
import { scoreText } from '../../format';
import type { HealthBlocker, ListingHealth } from '../../healthTypes';
import type { HealthStatus } from '../../types';
import { ScoreRing } from './ScoreRing';
import { Chip } from '../ui';
import { coverageText, statusInfo } from './factorState';
import { potentialGain, TOP } from './Recommendations';
import { ScoreBreakdown } from './ScoreBreakdown';

const statusOf = (data: ListingHealth): HealthStatus | null => {
  if (data.status) return data.status;
  if (typeof data.score !== 'number') return null;
  if (data.score >= 80) return 'good';
  return data.score >= 50 ? 'needs_improvement' : 'poor';
};

function Blockers({ items }: { items: HealthBlocker[] }) {
  return (
    <div className="mt-3 w-full rounded-lg bg-red-50 p-3">
      <Chip tone="bad">Lỗi cần sửa ngay</Chip>
      <ul className="m-0 mt-2 list-none space-y-1 p-0 text-sm text-red-800">
        {items.map(b => <li key={b.message}>{b.message}</li>)}
      </ul>
    </div>
  );
}

export function ScoreHero({ data }: { data: ListingHealth }) {
  const status = statusOf(data);
  const info = statusInfo(status);
  const { coverage, confidence } = data;
  const blockers = data.blockers ?? [];
  const gain = potentialGain(data);
  const todoCount = Math.min(TOP, data.recommendations?.length ?? 0);
  return (
    <div className="flex h-full flex-col items-center text-center">
      <p className="m-0 mb-3 text-xs font-semibold text-stone-500">Độ hoàn thiện trang sản phẩm</p>
      <ScoreRing score={data.score} size={140} />
      <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
        <Chip tone={info.tone}>{info.label}</Chip>
        {status && status !== 'good' && <span className="text-xs text-stone-500">Tốt từ 80 điểm</span>}
      </div>
      {coverage && coverage.evaluated < coverage.total && <p className="m-0 mt-1.5 text-xs text-stone-500">{coverageText(coverage)}</p>}
      {confidence && confidence.level !== 'Cao' && (
        <p className="m-0 mt-1.5 text-xs text-amber-700">Điểm tạm tính (độ tin cậy {confidence.level}): ít tin để so hoặc còn thiếu dữ liệu.</p>
      )}
      {data.change && (
        <p className="m-0 mt-2 text-xs leading-snug text-stone-600">
          <History size={13} aria-hidden className="mr-1 inline align-[-2px]" />
          {data.change.text}
        </p>
      )}
      <Popover content={<ScoreBreakdown data={data} />} placement="bottom">
        <span className="mt-2 inline-flex cursor-help items-center gap-1 text-xs font-semibold text-stone-500 underline decoration-dotted underline-offset-2 hover:text-[#007700]">
          <Info size={13} aria-hidden />
          Vì sao {scoreText(data.score)} điểm?
        </span>
      </Popover>
      {gain >= 0.5 && (
        <div className="mt-4 w-full rounded-xl bg-[#007700]/[0.06] px-3 py-2.5 text-left">
          <p className="m-0 flex items-center gap-1.5 text-sm font-bold text-stone-900">
            <TrendingUp size={16} className="shrink-0 text-[#007700]" aria-hidden />
            Cơ hội tăng khoảng <span className="text-[#007700]">+{Math.round(gain)} điểm</span>
          </p>
          <p className="m-0 mt-0.5 text-xs leading-snug text-stone-600">Nếu làm {todoCount} việc ở mục «Nên làm trước» bên dưới. Đây là ước tính, điểm thật được tính lại khi bạn lưu sản phẩm.</p>
        </div>
      )}
      <p className="m-0 mt-3 text-[11px] leading-snug text-stone-500">Điểm cho biết trang đã đủ thông tin cho khách chưa, không dự báo số đơn.</p>
      {blockers.length > 0 && <Blockers items={blockers} />}
    </div>
  );
}
