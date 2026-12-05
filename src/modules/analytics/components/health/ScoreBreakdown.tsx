import { decimal, scoreText } from '../../format';
import type { ListingHealth } from '../../healthTypes';
import { isExcluded } from './factorState';

function verdict(points: number, weight: number): { text: string; good: boolean } {
  const ratio = weight > 0 ? points / weight : 0;
  if (ratio >= 1) return { text: 'đạt hết', good: true };
  if (ratio >= 0.9) return { text: 'gần đủ', good: true };
  if (ratio >= 0.5) return { text: 'đạt một phần', good: false };
  return { text: ratio > 0 ? 'mới đạt ít' : 'chưa đạt', good: false };
}

export function ScoreBreakdown({ data }: { data: ListingHealth }) {
  const factors = data.factors ?? [];
  const counted = factors.filter(f => !isExcluded(f));
  const skipped = factors.filter(isExcluded);
  const got = counted.reduce((s, f) => s + f.points, 0);
  const max = counted.reduce((s, f) => s + f.weight, 0);
  const full = Math.abs(max - 100) < 0.5;
  const score = scoreText(data.score);
  const hasPrice = counted.some(f => f.key === 'price');
  return (
    <div className="w-80 space-y-2.5 text-xs leading-relaxed text-stone-700">
      <p className="m-0 text-sm font-semibold text-stone-900">{score} điểm là tổng điểm của {counted.length} tiêu chí dưới đây</p>
      <table className="w-full border-collapse">
        <tbody>
          {counted.map(f => {
            const v = verdict(f.points, f.weight);
            return (
              <tr key={f.key} className="border-b border-stone-100">
                <td className="py-1 font-semibold text-stone-900">{f.label}</td>
                <td className="whitespace-nowrap py-1 text-right tabular-nums">{decimal(f.points, 1)} / {decimal(f.weight, 1)}</td>
                <td className={`whitespace-nowrap py-1 pl-3 ${v.good ? 'text-[#007700]' : 'text-amber-700'}`}>{v.text}</td>
              </tr>
            );
          })}
          <tr>
            <td className="pt-1.5 font-semibold text-stone-900">Cộng lại</td>
            <td className="whitespace-nowrap pt-1.5 text-right font-semibold tabular-nums text-stone-900">{decimal(got, 1)} / {decimal(max, 1)}</td>
            <td className="whitespace-nowrap pt-1.5 pl-3 font-semibold text-stone-900">→ {score} điểm</td>
          </tr>
        </tbody>
      </table>
      <p className="m-0 text-stone-500">
        {full ? 'Điểm được làm tròn xuống.' : 'Quy về thang 100 trên các tiêu chí đang chấm, làm tròn xuống.'}
        {hasPrice && ' Giá: càng rẻ hơn tin cùng loại (đã tính chất liệu) thì điểm Giá càng cao.'}
      </p>
      {data.confidence && <p className="m-0 text-stone-500">So với {data.confidence.peers} tin khác trên sàn · độ tin cậy: {data.confidence.level}.</p>}
      {skipped.length > 0 && <p className="m-0 text-stone-500">{skipped.map(f => f.label).join(', ')}: chưa đủ dữ liệu nên tạm chưa chấm, không bị trừ điểm.</p>}
      <p className="m-0 rounded-lg bg-amber-50 px-2.5 py-2">
        <b className="text-stone-900">Điểm không phải dự báo số đơn.</b> Điểm cho biết trang đã đủ thông tin cho khách chưa. Số đơn còn tuỳ nhu cầu, mùa vụ và giá của shop khác. Trên sàn, điểm chỉ được cộng một phần nhỏ khi xếp các mục gợi ý cho khách.
      </p>
      <p className="m-0 text-stone-500">Mức điểm mỗi tiêu chí học từ dữ liệu mua hàng Tiki (Ảnh, Mô tả, Giá) và bộ mô phỏng (Tag, Đánh giá).</p>
    </div>
  );
}
