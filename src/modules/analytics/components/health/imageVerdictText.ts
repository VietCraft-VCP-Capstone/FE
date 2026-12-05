import type { FeedbackVerdict, ImageVerdict } from '../../healthTypes';
import type { Tone } from '../ui';

export const VERDICT_INFO: Record<ImageVerdict, { label: string; tone: Tone; text: string }> = {
  ok: { label: 'Đúng sản phẩm', tone: 'good', text: 'Khớp tên sản phẩm.' },
  mismatch: { label: 'Có thể sai', tone: 'warn', text: 'Ảnh có thể không đúng sản phẩm trong tên.' },
  duplicate: { label: 'Trùng SP khác', tone: 'bad', text: 'Đã dùng cho sản phẩm khác của shop (không tính điểm).' },
  not_learned: { label: 'Chưa so tên', tone: 'neutral', text: 'Nhóm hàng này chưa áp dụng AI so ảnh với tên (vẫn tính điểm).' },
  unanalyzed: { label: 'Chưa đọc được', tone: 'neutral', text: 'Chưa tải hoặc chưa phân tích được ảnh này.' },
};

export const QUALITY_ISSUE_INFO: Record<string, { short: string; text: string }> = {
  low_resolution: { short: '< 500px', text: 'Cạnh ngắn dưới 500px, ảnh dễ vỡ nét.' },
  blurry: { short: 'Bị mờ', text: 'Độ nét thấp, nên chụp lại rõ hơn.' },
  too_dark: { short: 'Quá tối', text: 'Thiếu sáng, khó thấy sản phẩm.' },
  too_bright: { short: 'Cháy sáng', text: 'Quá sáng, mất chi tiết.' },
};

export const INTRA_DUPLICATE_INFO = {
  short: 'Trùng trong bài',
  text: 'Trùng với một ảnh khác trong cùng sản phẩm.',
};

export const SHOP_DUPLICATE_INFO = {
  short: 'Trùng SP khác',
  text: 'Đã dùng cho sản phẩm khác của shop.',
};

export const SIMILAR_SHOP_INFO = {
  short: 'Gần giống SP khác',
  text: 'Gần giống ảnh ở sản phẩm khác trong shop.',
};

export const externalSourceText = (host: string) =>
  `Lấy từ ${host}, nên dùng ảnh shop tự chụp.`;

export const FEEDBACK_OPTIONS: { verdict: FeedbackVerdict; label: string }[] = [
  { verdict: 'ai_right', label: 'Đúng, sẽ thay' },
  { verdict: 'ai_wrong', label: 'AI sai' },
];

export const NOT_COUNTED = 'Chưa trừ điểm.';
export const FEEDBACK_DONE = 'Đã lưu phản hồi.';
export const FEEDBACK_ERROR = 'Gửi lỗi, thử lại.';
