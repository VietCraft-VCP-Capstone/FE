import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { HealthDraftModal } from '../../../analytics/components/health/HealthDraftModal';
import type { ProductFormData } from '../../types/product';

export function HealthCheckButton({ title, buildPayload }: { title: string; buildPayload: () => ProductFormData }) {
  const [open, setOpen] = useState(false);
  const hasTitle = Boolean(title.trim());
  return (
    <>
      <button
        type="button"
        disabled={!hasTitle}
        onClick={() => setOpen(true)}
        title={hasTitle ? 'Chấm 5 tiêu chí và xem việc nên làm trước khi đăng. Chưa lưu gì.' : 'Nhập tên sản phẩm để chấm thử.'}
        className="flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#007700] bg-white px-4 text-sm font-semibold text-[#007700] transition-colors hover:bg-[#EAF0E2] disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Sparkles size={14} aria-hidden /> Chấm thử
      </button>
      {open && <HealthDraftModal onClose={() => setOpen(false)} payload={buildPayload()} />}
    </>
  );
}
