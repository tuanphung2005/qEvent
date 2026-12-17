import { useEffect, useState } from 'react';

import { serverNow } from '@/api/client';
import type { AttendeeEvent, PaymentMethod } from './api';

export { orderSourceLabel, paymentMethodLabel } from '@/lib/format';

type EventTicketType = AttendeeEvent['ticketTypes'][number];

export const PAYMENT_METHODS: Record<
  PaymentMethod,
  { label: string; shortLabel: string; hint: string }
> = {
  PAYOS: {
    label: 'Chuyển khoản QR (PayOS)',
    shortLabel: 'Chuyển khoản QR',
    hint: 'Quét VietQR bằng ứng dụng ngân hàng',
  },
  MOMO: { label: 'MoMo', shortLabel: 'MoMo', hint: 'Ví điện tử' },
};

export function ticketTypeAvailable(type: EventTicketType): number {
  return Math.max(0, type.available ?? (type.quota ?? 0) - (type.soldCount ?? 0));
}

export function availableTicketTypes(event: AttendeeEvent): EventTicketType[] {
  return event.ticketTypes.filter((type) => ticketTypeAvailable(type) > 0);
}

export function lowestAvailablePrice(event: AttendeeEvent): number | null {
  const prices = availableTicketTypes(event).map((type) => type.price);
  return prices.length === 0 ? null : Math.min(...prices);
}

export function formatCountdown(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(remainder).padStart(2, '0')}`;
}

function secondsUntil(target: number): number {
  if (!Number.isFinite(target)) return 0;
  return Math.max(0, Math.ceil((target - serverNow()) / 1000));
}

/** Counts down to an ISO deadline using the server clock offset. */
export function useCountdown(expiresAt: string | null | undefined): number {
  const target = expiresAt ? Date.parse(expiresAt) : Number.NaN;
  const [seconds, setSeconds] = useState(() => secondsUntil(target));

  useEffect(() => {
    const update = () => setSeconds(secondsUntil(target));
    update();
    if (!Number.isFinite(target)) return;
    const timer = setInterval(update, 1_000);
    return () => clearInterval(timer);
  }, [target]);

  return seconds;
}
