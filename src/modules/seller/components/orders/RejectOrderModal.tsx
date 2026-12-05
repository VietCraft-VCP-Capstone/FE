/**
 * Hộp thoại nhập lý do từ chối duyệt đơn hàng (thay cho window.prompt mặc định).
 */

import { useEffect, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';

import { ModalOverlay } from '../../../../shared/components/ModalOverlay';

export interface RejectOrderModalProps {
  isOpen: boolean;
  orderCode: string;
  isPodOrder: boolean;
  loading?: boolean;
  apiError?: string;
  onClearError?: () => void;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}

const POD_SUGGESTIONS = [
  'File in bị vỡ / không đạt chất lượng',
  'Hết phôi in tạm thời',
  'Thiết kế vượt ngoài vùng in cho phép',
];

const STOCK_SUGGESTIONS = [
  'Tạm hết hàng tồn kho',
  'Sản phẩm không đạt kiểm tra chất lượng',
  'Không thể đáp ứng thời gian giao hàng',
];

export function RejectOrderModal({
  isOpen,
  orderCode,
  isPodOrder,
  loading = false,
  apiError = '',
  onClearError,
  onClose,
  onConfirm,
}: RejectOrderModalProps) {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setReason('');
    setValidationError('');
  }, [isOpen, orderCode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, loading, onClose]);

  if (!isOpen) return null;

  const suggestions = isPodOrder ? POD_SUGGESTIONS : STOCK_SUGGESTIONS;
  const errorMessage = validationError || apiError;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (!trimmed) {
      setValidationError('Vui lòng nhập lý do từ chối đơn hàng.');
      return;
    }
    onConfirm(trimmed);
  };

  return (
    <ModalOverlay>
      <form
        onSubmit={handleSubmit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="reject-order-title"
        className="w-full max-w-md animate-scale-up overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 px-6 pb-2 pt-5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
            <AlertTriangle size={19} aria-hidden />
          </span>
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            aria-label="Đóng"
            className="cursor-pointer rounded-lg border-none bg-transparent p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50 motion-reduce:transition-none"
          >
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="space-y-3 px-6 py-2">
          <h3 id="reject-order-title" className="m-0 text-lg font-bold text-stone-900 font-jakarta">
            {isPodOrder ? 'Từ chối duyệt đơn in' : 'Từ chối duyệt đơn hàng'}
          </h3>
          <p className="m-0 text-[13px] leading-relaxed text-stone-600">
            Đơn{' '}
            <span className="rounded border border-stone-200 bg-stone-100 px-1.5 py-0.5 font-bold text-stone-900">
              {orderCode}
            </span>{' '}
            sẽ bị huỷ và thông báo lý do tới khách hàng.
          </p>

          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {suggestions.map(item => (
              <button
                key={item}
                type="button"
                disabled={loading}
                onClick={() => {
                  setReason(item);
                  if (validationError) setValidationError('');
                  if (apiError) onClearError?.();
                }}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11.5px] font-medium transition-colors disabled:opacity-50 ${
                  reason === item
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-stone-200 bg-stone-50 text-stone-600 hover:bg-stone-100'
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <label className="block pt-1">
            <span className="mb-1 block text-[11.5px] font-bold uppercase tracking-wider text-stone-500">
              Lý do từ chối <span className="text-[#BA1A1A]">*</span>
            </span>
            <textarea
              value={reason}
              autoFocus
              rows={3}
              disabled={loading}
              onChange={e => {
                setReason(e.target.value);
                if (validationError) setValidationError('');
                if (apiError) onClearError?.();
              }}
              placeholder={
                isPodOrder
                  ? 'Ví dụ: File in bị vỡ, hết phôi...'
                  : 'Ví dụ: Tạm hết hàng tồn kho...'
              }
              className={`w-full resize-y rounded-xl border bg-white px-3 py-2 text-[13px] text-stone-900 outline-none transition-colors duration-150 placeholder:text-stone-400 focus:border-[#007700] disabled:bg-stone-50 motion-reduce:transition-none ${
                errorMessage ? 'border-rose-300' : 'border-stone-200'
              }`}
            />
          </label>

          {errorMessage && (
            <p role="alert" className="m-0 text-[12px] font-semibold text-[#BA1A1A]">
              {errorMessage}
            </p>
          )}
        </div>

        <div className="mt-4 flex items-center justify-end gap-3 border-t border-stone-100 bg-stone-50 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="cursor-pointer rounded-xl border-none bg-transparent px-4 py-2 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-200 hover:text-stone-900 disabled:opacity-50 motion-reduce:transition-none"
          >
            Huỷ bỏ
          </button>
          <button
            type="submit"
            disabled={loading}
            className="cursor-pointer rounded-xl border-none bg-[#BA1A1A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#911414] disabled:pointer-events-none disabled:opacity-55 motion-reduce:transition-none"
          >
            {loading ? 'Đang từ chối…' : 'Xác nhận từ chối'}
          </button>
        </div>
      </form>
    </ModalOverlay>
  );
}
