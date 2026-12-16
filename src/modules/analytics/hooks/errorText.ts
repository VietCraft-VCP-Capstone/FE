const ERROR_TEXT: Record<string, string> = {
  invalid_param: 'Yêu cầu chưa hợp lệ. Tải lại trang rồi thử lại.',
  forbidden: 'Sản phẩm này không thuộc gian hàng của bạn.',
  not_found: 'Không tìm thấy sản phẩm.',
  product_not_found: 'Không tìm thấy sản phẩm.',
  demo_read_only: 'Bạn đang xem gian hàng mẫu nên không lưu được.',
  limit_reached: 'Đã đạt giới hạn cho phép.',
  conflict: 'Dữ liệu vừa thay đổi. Tải lại trang rồi thử lại.',
  busy: 'Hệ thống đang bận, vui lòng thử lại sau ít phút.',
  ai_gateway_rejected: 'Dịch vụ phân tích tạm thời không phản hồi.',
  llm_unavailable: 'Trợ lý AI tạm thời không phản hồi, vui lòng thử lại sau.',
};

export function errorText(body: { error?: unknown; message?: unknown }): string {
  const code = typeof body.error === 'string' ? body.error : '';
  if (ERROR_TEXT[code]) return ERROR_TEXT[code];
  return typeof body.message === 'string' && body.message ? body.message : 'Không đọc được số liệu. Vui lòng thử lại.';
}
