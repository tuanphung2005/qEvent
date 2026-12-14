import type { ApiError } from "./types";

const STATUS_CODE: Record<number, string> = {
  400: "BAD_REQUEST",
  401: "UNAUTHORIZED",
  403: "FORBIDDEN",
  404: "NOT_FOUND",
  409: "CONFLICT",
  422: "VALIDATION_FAILED",
  503: "SERVICE_UNAVAILABLE",
  504: "GATEWAY_TIMEOUT",
};

/** Vietnamese copy for every code the three services can return. */
const MESSAGE: Record<string, string> = {
  UNAUTHORIZED: "Phiên đã hết hạn. Đăng nhập lại để tiếp tục.",
  FORBIDDEN: "Bạn không có quyền cho thao tác này.",
  NOT_FOUND: "Không tìm thấy dữ liệu.",
  TICKET_NOT_FOUND: "Không tìm thấy vé.",
  ORDER_NOT_FOUND: "Không tìm thấy đơn hàng.",
  SESSION_NOT_FOUND: "Không tìm thấy phiên.",
  BAD_REQUEST: "Yêu cầu chưa hợp lệ. Kiểm tra lại rồi thử tiếp.",
  CONFLICT: "Dữ liệu đã thay đổi. Tải lại rồi thử tiếp.",
  VALIDATION_FAILED: "Dữ liệu chưa hợp lệ. Kiểm tra các ô được đánh dấu.",
  INVALID_CREDENTIALS: "Email hoặc mật khẩu không đúng.",
  INVALID_QR_TOKEN: "Mã QR không hợp lệ hoặc đã hết hạn.",
  EVENT_MISMATCH: "Vé này thuộc sự kiện khác. Kiểm tra lại sự kiện đang chọn.",
  ALREADY_CHECKED_IN: "Vé đã được soát.",
  ORDER_NOT_CONFIRMED: "Đơn chưa xác nhận, chưa soát được vé.",
  TICKET_NOT_PAID: "Vé chưa được thanh toán xong.",
  EVENT_FORBIDDEN: "Bạn không được phân công vào sự kiện này.",
  EVENT_ACCESS_UNAVAILABLE: "Chưa kiểm tra được quyền sự kiện. Thử lại sau.",
  ALREADY_ANSWERED: "Bạn đã trả lời câu hỏi này.",
  ANSWER_TOO_LATE: "Đã hết thời gian trả lời câu hỏi.",
  VOTE_CONFLICT: "Bình chọn đã được ghi nhận, thử lại để đổi lựa chọn.",
  POLL_INACTIVE: "Bình chọn này đã đóng.",
  INVALID_CONTENT: "Nội dung không được để trống.",
  INVALID_TITLE: "Tiêu đề không được để trống.",
  INVALID_OPTIONS: "Cần ít nhất 2 lựa chọn không rỗng.",
  SESSION_NOT_LIVE: "Phiên này chưa bắt đầu.",
  NOT_CHECKED_IN: "Bạn cần check-in vào sự kiện trước khi tham gia.",
  GAME_NOT_FOUND: "Không tìm thấy quiz cho phiên này.",
  QUOTA_BELOW_SOLD: "Không giảm được quota: đã bán nhiều vé hơn mức mới.",
  EVENT_HAS_SALES: "Sự kiện đã có vé bán hoặc ghế đang giữ nên không xoá được.",
  USER_HAS_ACTIVITY: "Tài khoản đã có đơn hàng hoặc vé nên không xoá được.",
  USER_ASSIGNMENTS_UNAVAILABLE: "Chưa kiểm tra được phân công sự kiện. Thử lại sau.",
  USER_NOT_FOUND: "Không tìm thấy tài khoản.",
  INVALID_SESSION_TIME: "Giờ kết thúc phải sau giờ bắt đầu.",
  ROOM_NOT_FOUND: "Không tìm thấy phòng.",
  SOLD_OUT: "Đã hết vé cho loại vé này.",
  ORDER_PENDING: "Vé đang được xử lý. Thử lại sau vài giây.",
  IDEMPOTENCY_KEY_REQUIRED: "Thiếu khoá chống trùng. Tải lại trang và thử lại.",
  IDEMPOTENCY_CONFLICT: "Yêu cầu trùng khoá nhưng khác thông tin vé.",
  TICKET_ALREADY_USED: "Đơn đã có vé được soát nên không thể huỷ.",
  ORDER_NOT_REFUNDABLE: "Đơn chưa xác nhận nên chưa thể hoàn tiền.",
  ORDER_NOT_CANCELLABLE: "Đơn không còn ở trạng thái có thể huỷ.",
  ORDER_NOT_REFUND_PENDING: "Đơn không có yêu cầu hoàn tiền đang chờ.",
  RESERVATION_RELEASE_FAILED: "Chưa nhả được chỗ giữ. Thử lại sau ít phút.",
  EVENT_UNAVAILABLE: "Chưa lấy được giờ sự kiện để tính hoàn tiền. Thử lại sau.",
  PAYMENT_NOT_FOUND: "Không tìm thấy giao dịch thanh toán.",
  INVALID_SIGNATURE: "Chữ ký giao dịch không hợp lệ.",
  REFUND_FAILED: "Cổng thanh toán chưa hoàn được tiền. Ban tổ chức sẽ xử lý.",
  REFUND_REQUIRES_MANUAL_REVIEW:
    "Đơn này không có giao dịch trực tuyến để hoàn. Liên hệ ban tổ chức để hoàn tiền.",
  REFUND_IN_PROGRESS: "Yêu cầu hoàn tiền đang được xử lý. Thử lại sau ít giây.",
  INVALID_PAYMENT_METHOD: "Phương thức thanh toán không hợp lệ.",
  PAYMENT_METHOD_REQUIRED: "Chọn phương thức thanh toán trước khi đặt vé.",
  PAYMENT_PROVIDER_UNAVAILABLE: "Cổng thanh toán này chưa được cấu hình.",
  PAYMENT_REFERENCE_MISSING: "Thiếu mã giao dịch của cổng thanh toán.",
  PAYMENT_REQUEST_MISMATCH: "Yêu cầu thanh toán không khớp với giao dịch.",
  SERVICE_UNAVAILABLE: "Dịch vụ tạm thời không phản hồi. Thử lại sau ít phút.",
  GATEWAY_TIMEOUT: "Dịch vụ phản hồi quá lâu. Thử lại.",
  NETWORK: "Không có kết nối mạng. Kiểm tra Wi-Fi hoặc 4G.",
  UNKNOWN: "Đã xảy ra lỗi. Thử lại.",
};

export class ApiRequestError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(error: ApiError) {
    super(error.message);
    this.name = "ApiRequestError";
    this.code = error.code;
    this.status = error.status;
  }

  toApiError(): ApiError {
    return { code: this.code, message: this.message, status: this.status };
  }
}

export function isApiError(value: unknown): value is ApiRequestError {
  return value instanceof ApiRequestError;
}

export function errorMessage(code: string | null | undefined): string {
  if (!code) return MESSAGE.UNKNOWN ?? "";
  return MESSAGE[code] ?? MESSAGE.UNKNOWN ?? "";
}

/** Normalises anything thrown by fetch, the client or a hook into one shape. */
export function toApiError(cause: unknown): ApiError {
  if (cause instanceof ApiRequestError) return cause.toApiError();
  if (cause instanceof TypeError)
    return { code: "NETWORK", message: errorMessage("NETWORK"), status: 0 };
  if (cause instanceof Error && "code" in cause && typeof cause.code === "string") {
    const status = "status" in cause && typeof cause.status === "number" ? cause.status : 0;
    return { code: cause.code, message: errorMessage(cause.code), status };
  }
  return { code: "UNKNOWN", message: errorMessage("UNKNOWN"), status: 0 };
}

type ClientResult<T> = { data?: T; error?: unknown; response: Response };

/**
 * Turns an openapi-fetch result into data or a thrown ApiRequestError, so
 * TanStack Query owns loading/error state instead of every page.
 */
export function unwrap<T>(result: ClientResult<T>): T {
  if (result.error !== undefined) {
    const body = result.error as { code?: string; message?: string } | null;
    const status = result.response.status;
    const code = body?.code ?? STATUS_CODE[status] ?? "UNKNOWN";
    // Prefer the Vietnamese copy for known codes; only unknown codes fall back
    // to the service's English message.
    const mapped = errorMessage(code);
    const known = mapped !== errorMessage("UNKNOWN");
    throw new ApiRequestError({
      code,
      message: known ? mapped : body?.message?.trim() || mapped,
      status,
    });
  }
  if (result.data === undefined) {
    // 204 No Content is a successful DELETE; only an empty 2xx-less response is an error.
    if (result.response.ok) return undefined as T;
    throw new ApiRequestError({ code: "UNKNOWN", message: errorMessage("UNKNOWN"), status: 0 });
  }
  return result.data;
}
