export type ApiErrorBody = { code?: string; message?: string };

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const VI_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  INVALID_CREDENTIALS: 'Email hoặc mật khẩu không đúng.',
  FORBIDDEN: 'Bạn không có quyền thực hiện thao tác này.',
  NOT_CHECKED_IN: 'Bạn cần check-in tại cổng trước khi vào phiên live.',
  SESSION_NOT_LIVE: 'Phiên này chưa mở.',
  TICKET_NOT_FOUND: 'Không tìm thấy vé.',
  ALREADY_CHECKED_IN: 'Vé đã được check-in trước đó.',
  ORDER_NOT_CONFIRMED: 'Đơn hàng chưa được xác nhận.',
  INVALID_QR_TOKEN: 'Mã QR không hợp lệ hoặc đã hết hạn.',
  QR_TICKET_MISMATCH: 'Mã QR không khớp với vé. Quét lại vé đúng.',
  INVALID_TIMESTAMP: 'Thời điểm quét không hợp lệ. Kiểm tra đồng hồ thiết bị.',
  MISSING_RESULT: 'Máy chủ không trả kết quả cho lượt quét này.',
  INVALID_TICKET_STATUS: 'Trạng thái vé không cho phép check-in.',
  EVENT_MISMATCH: 'Vé thuộc sự kiện khác.',
  INVALID_OPTION: 'Lựa chọn không thuộc bình chọn này.',
  POLL_INACTIVE: 'Bình chọn đã đóng.',
  QUESTION_CLOSED: 'Câu hỏi đã đóng.',
  EMAIL_TAKEN: 'Email này đã được đăng ký.',
  TOO_MANY_ATTEMPTS: 'Quá nhiều lần thử. Vui lòng đợi vài phút rồi thử lại.',
  ROLE_NOT_SUPPORTED: 'Tài khoản này không dùng được ứng dụng di động.',
  SOLD_OUT: 'Hạng vé này vừa hết chỗ. Chọn hạng vé khác hoặc giảm số lượng.',
  EVENT_NOT_ON_SALE: 'Sự kiện không còn mở bán.',
  SALES_NOT_STARTED: 'Sự kiện chưa mở bán.',
  SALES_ENDED: 'Sự kiện đã dừng bán.',
  EVENT_STARTED: 'Sự kiện đã bắt đầu, không thể đặt thêm vé.',
  ATTENDEE_DETAILS_MISMATCH: 'Thông tin người nhận vé chưa khớp với số lượng vé.',
  ATTENDEE_DETAILS_INVALID: 'Thông tin người nhận vé chưa hợp lệ. Kiểm tra lại họ tên và email.',
  IDEMPOTENCY_CONFLICT: 'Lần đặt vé trước đã dùng thông tin khác. Thử lại từ đầu.',
  IDEMPOTENCY_KEY_REQUIRED: 'Thiếu mã chống trùng đơn. Thử lại từ đầu.',
  PAYMENT_METHOD_REQUIRED: 'Chọn phương thức thanh toán.',
  INVALID_PAYMENT_METHOD: 'Phương thức thanh toán không hợp lệ.',
  PAYMENT_PROVIDER_UNAVAILABLE: 'Cổng thanh toán này tạm thời chưa sẵn sàng.',
  PAYMENT_PROVIDER_NOT_CONFIGURED: 'Cổng thanh toán này chưa được cấu hình.',
  ORDER_NOT_FOUND: 'Không tìm thấy đơn hàng.',
  ORDER_NOT_CANCELLABLE: 'Đơn hàng không thể huỷ ở trạng thái hiện tại.',
  ORDER_NOT_REFUNDABLE: 'Đơn hàng không đủ điều kiện hoàn tiền.',
  ORDER_NOT_REFUND_PENDING: 'Đơn hàng không còn chờ hoàn tiền.',
  TICKET_ALREADY_USED: 'Đơn đã có vé được check-in nên không thể huỷ.',
  REFUND_REFERENCE_REQUIRED: 'Nhập mã giao dịch chuyển khoản hoàn tiền.',
  REFUND_FAILED: 'Hoàn tiền tự động thất bại. Chờ ban tổ chức xử lý thủ công.',
  USER_HAS_ACTIVITY: 'Tài khoản đã có đơn hàng hoặc vé nên không thể xoá.',
  EVENT_HAS_SALES: 'Sự kiện đã có vé bán hoặc ghế đang giữ nên không thể xoá.',
  INVALID_SALES_WINDOW:
    'Khung bán vé chưa hợp lệ: phải bắt đầu trước khi kết thúc và kết thúc trước giờ khai mạc.',
  INVALID_EVENT_STATUS: 'Trạng thái sự kiện không hợp lệ.',
  NETWORK: 'Không có kết nối mạng. Kiểm tra Wi-Fi/4G rồi thử lại.',
  TIMEOUT: 'Máy chủ phản hồi quá lâu. Thử lại sau.',
  SERVER: 'Máy chủ đang gặp sự cố. Thử lại sau ít phút.',
  UNKNOWN: 'Đã có lỗi xảy ra. Thử lại.',
};

export function messageFor(code: string | undefined, fallback?: string): string {
  if (code && VI_MESSAGES[code]) return VI_MESSAGES[code];
  return fallback?.trim() || VI_MESSAGES.UNKNOWN;
}

export function toApiError(
  body: ApiErrorBody | undefined,
  status: number,
  fallbackMessage?: string
): ApiError {
  const code = body?.code ?? statusToCode(status);
  return new ApiError(status, code, messageFor(code, body?.message ?? fallbackMessage));
}

function statusToCode(status: number): string {
  if (status === 0) return 'NETWORK';
  if (status === 408 || status === 504) return 'TIMEOUT';
  if (status >= 500) return 'SERVER';
  return 'UNKNOWN';
}

/**
 * openapi-fetch never throws on HTTP errors. Call sites use this so every
 * screen gets the same Vietnamese copy and status handling.
 */
export function unwrap<T>(
  result: { data?: T; error?: ApiErrorBody; response: Response },
  fallbackMessage?: string
): T {
  if (result.error || !result.response.ok) {
    throw toApiError(result.error, result.response.status, fallbackMessage);
  }
  return result.data as T;
}

/** Network failures surface as TypeError before a Response exists. */
export function toNetworkError(error: unknown): ApiError {
  if (error instanceof ApiError) return error;
  if (error instanceof TypeError) return new ApiError(0, 'NETWORK', VI_MESSAGES.NETWORK);
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    if (
      message.includes('network request failed') ||
      message.includes('failed to fetch') ||
      message.includes('network')
    ) {
      return new ApiError(0, 'NETWORK', VI_MESSAGES.NETWORK);
    }
    if (message.includes('aborted') || message.includes('timeout')) {
      return new ApiError(0, 'TIMEOUT', VI_MESSAGES.TIMEOUT);
    }
  }
  return new ApiError(0, 'UNKNOWN', messageFor('UNKNOWN'));
}
