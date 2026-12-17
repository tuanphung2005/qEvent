const dateTimeFormatter = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return dateTimeFormatter.format(date);
}

const TICKET_STATUS_LABEL: Record<string, string> = {
  PENDING_PAYMENT: 'Chờ thanh toán',
  PAID: 'Hợp lệ',
  CHECKED_IN: 'Đã check-in',
  CANCELLED: 'Đã huỷ',
};

export function ticketStatusLabel(status: string): string {
  return TICKET_STATUS_LABEL[status] ?? status;
}

const PAYMENT_METHOD_LABEL: Record<string, string> = {
  PAYOS: 'Chuyển khoản QR (PayOS)',
  MOMO: 'MoMo',
};

export function paymentMethodLabel(method: string | null | undefined): string {
  if (!method) return 'Chưa chọn phương thức';
  return PAYMENT_METHOD_LABEL[method] ?? method;
}

export function orderSourceLabel(source: string | null | undefined): string {
  return source === 'INVITE' ? 'Lời mời' : 'Mua vé';
}
