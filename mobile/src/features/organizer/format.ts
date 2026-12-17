import { ApiError, messageFor } from '@/api/errors';

const TIME_ZONE = 'Asia/Ho_Chi_Minh';

const dateFormatter = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

const timeFormatter = new Intl.DateTimeFormat('vi-VN', {
  timeZone: TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
});

const numberFormatter = new Intl.NumberFormat('vi-VN');

const localParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | Date | null | undefined): string {
  const date = toDate(value);
  return date ? dateFormatter.format(date) : '—';
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  return date ? dateTimeFormatter.format(date) : '—';
}

export function formatTime(value: string | Date | null | undefined): string {
  const date = toDate(value);
  return date ? timeFormatter.format(date) : '—';
}

export function formatRange(start: string, end: string): string {
  return `${formatDateTime(start)} – ${formatDateTime(end)}`;
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '0';
  return numberFormatter.format(value);
}

export function formatMoney(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '0 ₫';
  return `${numberFormatter.format(value)} ₫`;
}

export function formatPercent(value: number, total: number): string {
  if (!total || total <= 0) return '0%';
  return `${Math.round((value / total) * 100)}%`;
}

export function truncateId(id: string | null | undefined): string {
  if (!id) return '—';
  return id.length > 12 ? `…${id.slice(-8)}` : id;
}

/** ISO string → value for the `YYYY-MM-DDTHH:mm` inputs, in venue time. */
export function toLocalDateTimeInput(iso: string | null | undefined): string {
  const date = toDate(iso);
  if (!date) return '';
  const parts: Record<string, string> = {};
  for (const part of localParts.formatToParts(date)) parts[part.type] = part.value;
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`;
}

/** `YYYY-MM-DDTHH:mm` (venue time, UTC+7) → ISO string for the API. */
export function fromLocalDateTimeInput(value: string): string | null {
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)) return null;
  const date = new Date(`${trimmed}:00+07:00`);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export type EventPhase = 'UPCOMING' | 'LIVE' | 'PAST';

export const EVENT_PHASE: Record<EventPhase, { label: string; tone: Tone }> = {
  UPCOMING: { label: 'Sắp diễn ra', tone: 'info' },
  LIVE: { label: 'Đang diễn ra', tone: 'success' },
  PAST: { label: 'Đã kết thúc', tone: 'neutral' },
};

export type EventStatus = 'DRAFT' | 'PUBLISHED' | 'SALES_CLOSED';

export const EVENT_STATUSES: EventStatus[] = ['DRAFT', 'PUBLISHED', 'SALES_CLOSED'];

export const EVENT_STATUS: Record<EventStatus, { label: string; tone: Tone }> = {
  DRAFT: { label: 'Bản nháp', tone: 'neutral' },
  PUBLISHED: { label: 'Đang mở bán', tone: 'success' },
  SALES_CLOSED: { label: 'Đã dừng bán', tone: 'warning' },
};

export function eventStatus(status: string): { label: string; tone: Tone } {
  return EVENT_STATUS[status as EventStatus] ?? { label: status, tone: 'neutral' };
}

export function eventPhase(
  event: { startTime: string; endTime: string },
  now = Date.now()
): EventPhase {
  const start = Date.parse(event.startTime);
  const end = Date.parse(event.endTime);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 'UPCOMING';
  if (now < start) return 'UPCOMING';
  if (now > end) return 'PAST';
  return 'LIVE';
}

export type Tone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

export const TONE_SURFACE: Record<Tone, string> = {
  success: 'bg-success/15',
  warning: 'bg-warning/15',
  error: 'bg-destructive/15',
  info: 'bg-primary/10',
  neutral: 'bg-secondary',
};

export const TONE_TEXT: Record<Tone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-destructive-strong',
  info: 'text-primary',
  neutral: 'text-muted-foreground',
};

export const TONE_CLASS: Record<Tone, string> = {
  success: `${TONE_SURFACE.success} ${TONE_TEXT.success}`,
  warning: `${TONE_SURFACE.warning} ${TONE_TEXT.warning}`,
  error: `${TONE_SURFACE.error} ${TONE_TEXT.error}`,
  info: `${TONE_SURFACE.info} ${TONE_TEXT.info}`,
  neutral: `${TONE_SURFACE.neutral} ${TONE_TEXT.neutral}`,
};

const TICKET_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'warning' },
  PAID: { label: 'Hợp lệ', tone: 'success' },
  CHECKED_IN: { label: 'Đã check-in', tone: 'info' },
  CANCELLED: { label: 'Đã huỷ', tone: 'neutral' },
};

const ORDER_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'Chờ xử lý', tone: 'warning' },
  PENDING_PAYMENT: { label: 'Chờ thanh toán', tone: 'warning' },
  PENDING_RECONCILIATION: { label: 'Chờ đối soát', tone: 'warning' },
  COMPENSATING: { label: 'Đang hoàn trả', tone: 'warning' },
  CONFIRMED: { label: 'Đã xác nhận', tone: 'success' },
  CANCELLED: { label: 'Đã huỷ', tone: 'neutral' },
  REFUND_PENDING: { label: 'Chờ hoàn tiền', tone: 'warning' },
  REFUNDED: { label: 'Đã hoàn tiền', tone: 'success' },
  FAILED: { label: 'Thất bại', tone: 'error' },
};

const PAYMENT_STATUS: Record<string, { label: string; tone: Tone }> = {
  PENDING: { label: 'Chờ xử lý', tone: 'warning' },
  PAID: { label: 'Đã thanh toán', tone: 'success' },
  FAILED: { label: 'Thất bại', tone: 'error' },
  CANCELLED: { label: 'Đã huỷ', tone: 'neutral' },
  REFUND_PENDING: { label: 'Chờ hoàn tiền', tone: 'warning' },
  REFUND_PROCESSING: { label: 'Đang hoàn tiền', tone: 'warning' },
  REFUNDED: { label: 'Đã hoàn tiền', tone: 'success' },
  REFUND_FAILED: { label: 'Hoàn tiền lỗi', tone: 'error' },
};

const INVITE_STATUS: Record<string, { label: string; tone: Tone }> = {
  ACTIVE: { label: 'Đang mở', tone: 'success' },
  REVOKED: { label: 'Đã thu hồi', tone: 'neutral' },
  EXPIRED: { label: 'Hết hạn', tone: 'warning' },
  EXHAUSTED: { label: 'Hết lượt', tone: 'warning' },
};

const SYNC_STATUS: Record<string, { label: string; tone: Tone }> = {
  SYNCED: { label: 'Đã đồng bộ', tone: 'success' },
  CONFLICT: { label: 'Xung đột', tone: 'warning' },
};

export function ticketStatus(status: string): { label: string; tone: Tone } {
  return TICKET_STATUS[status] ?? { label: status, tone: 'neutral' };
}

export function orderStatus(status: string): { label: string; tone: Tone } {
  return ORDER_STATUS[status] ?? { label: status, tone: 'neutral' };
}

export function paymentStatus(status: string): { label: string; tone: Tone } {
  return PAYMENT_STATUS[status] ?? { label: status, tone: 'neutral' };
}

const GAME_STATUS: Record<string, { label: string; tone: Tone }> = {
  WAITING: { label: 'Chờ bắt đầu', tone: 'neutral' },
  QUESTION_ACTIVE: { label: 'Đang hỏi', tone: 'info' },
  ROUND_REVEALED: { label: 'Đã công bố', tone: 'warning' },
  FINISHED: { label: 'Đã kết thúc', tone: 'neutral' },
};

export function gameStatus(status: string): { label: string; tone: Tone } {
  return GAME_STATUS[status] ?? { label: status, tone: 'neutral' };
}

export function inviteStatus(status: string): { label: string; tone: Tone } {
  return INVITE_STATUS[status] ?? { label: status, tone: 'neutral' };
}

export function syncStatus(status: string): { label: string; tone: Tone } {
  return SYNC_STATUS[status] ?? { label: status, tone: 'neutral' };
}

/** Server codes the shared error map does not know yet. */
export function eventErrorText(error: ApiError): string {
  switch (error.code) {
    case 'INVALID_EVENT_TIME':
      return 'Thời gian sự kiện chưa hợp lệ: giờ kết thúc phải sau giờ bắt đầu và không ở quá khứ.';
    case 'INVALID_SESSION_TIME':
      return 'Giờ kết thúc phiên phải sau giờ bắt đầu.';
    case 'INVALID_SALES_WINDOW':
      return 'Khung bán vé chưa hợp lệ: phải bắt đầu trước khi kết thúc và kết thúc trước giờ khai mạc.';
    case 'INVALID_EVENT_STATUS':
      return 'Trạng thái sự kiện không hợp lệ.';
    case 'EVENT_HAS_SALES':
      return 'Sự kiện đã có vé bán hoặc ghế đang giữ nên không thể xoá.';
    case 'USER_HAS_ACTIVITY':
      return 'Tài khoản đã có đơn hàng hoặc vé nên không thể xoá.';
    case 'CAPACITY_BELOW_RESERVED':
      return 'Không giảm được sức chứa: đã có nhiều vé giữ chỗ hơn mức mới.';
    case 'QUOTA_BELOW_SOLD':
      return 'Quota không được thấp hơn số vé đã bán.';
    case 'EVENT_NOT_FOUND':
      return 'Không tìm thấy sự kiện.';
    case 'TICKET_TYPE_NOT_FOUND':
      return 'Không tìm thấy loại vé.';
    case 'EVENT_FORBIDDEN':
      return 'Bạn không được phân công vào sự kiện này.';
    case 'EMAIL_TAKEN':
      return 'Email này đã có tài khoản. Dùng email khác.';
    case 'FORBIDDEN':
      return 'Bạn không có quyền thực hiện thao tác này.';
    default:
      return error.message || messageFor(error.code);
  }
}
