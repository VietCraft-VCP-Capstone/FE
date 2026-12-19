import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { MaterialInput } from '../../../product/components/MaterialInput';
import { HealthDraftModal } from '../../../analytics/components/health/HealthDraftModal';

export function HealthPreviewSection({ title, materials, buildPayload, onMaterialsChange }: {
    title: string;
    materials: string[];
    buildPayload: () => object;
    onMaterialsChange: (v: string[]) => void;
}) {
    const [open, setOpen] = useState(false);
    const hasTitle = !!title.trim();

    return (
        <>
            <div className="md:col-span-2">
                <MaterialInput value={materials} onChange={onMaterialsChange} />
            </div>

            <div className="md:col-span-2 flex flex-wrap items-center gap-3">
                <button
                    type="button"
                    disabled={!hasTitle}
                    onClick={() => setOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-white text-[#007700] border border-[#007700] rounded-[9px] text-[13px] font-bold hover:bg-[#EAF0E2] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#007700]"
                >
                    <Sparkles size={14} aria-hidden /> Chấm thử trước khi đăng
                </button>
                <span className="text-xs text-stone-500">
                    {hasTitle ? 'Xem điểm 5 tiêu chí (ảnh, mô tả, tag, đánh giá, giá) và việc nên làm trước khi đăng. Chưa lưu gì.' : 'Nhập tên sản phẩm để chấm thử.'}
                </span>
            </div>

            {open && <HealthDraftModal onClose={() => setOpen(false)} payload={buildPayload()} />}
        </>
    );
}
