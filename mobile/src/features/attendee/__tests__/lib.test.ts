import {
  availableTicketTypes,
  formatCountdown,
  lowestAvailablePrice,
  orderSourceLabel,
  paymentMethodLabel,
  ticketTypeAvailable,
} from '../lib';
import type { AttendeeEvent } from '../api';

function ticketType(overrides: Partial<AttendeeEvent['ticketTypes'][number]>) {
  return {
    id: 'type-1',
    name: 'Standard',
    price: 250_000,
    quota: 10,
    soldCount: 0,
    available: 10,
    ...overrides,
  };
}

function event(overrides: Partial<AttendeeEvent> = {}): AttendeeEvent {
  return {
    id: 'event-1',
    name: 'Tech Summit',
    venue: 'SECC',
    startTime: '2026-12-20T02:00:00.000Z',
    endTime: '2026-12-20T10:00:00.000Z',
    maxCapacity: 100,
    reservedCount: 0,
    status: 'PUBLISHED',
    salesStartAt: null,
    salesEndAt: null,
    createdAt: '2026-12-01T02:00:00.000Z',
    rooms: [],
    sessions: [],
    ticketTypes: [],
    ...overrides,
  };
}

describe('attendee event helpers', () => {
  it('derives availability when the API omits it and filters sold-out types', () => {
    const soldOut = ticketType({ id: 'sold', quota: 5, soldCount: 5, available: 0 });
    const derivedLeft = ticketType({ id: 'left', quota: 8, soldCount: 3, available: undefined });
    expect(ticketTypeAvailable(soldOut)).toBe(0);
    expect(ticketTypeAvailable(derivedLeft)).toBe(5);

    const types = availableTicketTypes(event({ ticketTypes: [soldOut, derivedLeft] }));
    expect(types.map((type) => type.id)).toEqual(['left']);
  });

  it('reports the lowest available price and null when sold out', () => {
    const eventWithTypes = event({
      ticketTypes: [
        ticketType({ id: 'vip', price: 750_000 }),
        ticketType({ id: 'sold', price: 0, available: 0, quota: 1, soldCount: 1 }),
        ticketType({ id: 'standard', price: 250_000 }),
      ],
    });
    expect(lowestAvailablePrice(eventWithTypes)).toBe(250_000);
    expect(lowestAvailablePrice(event({ ticketTypes: [] }))).toBeNull();
  });

  it('formats countdowns with leading zeros and floors at zero', () => {
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(65)).toBe('01:05');
    expect(formatCountdown(900)).toBe('15:00');
    expect(formatCountdown(-5)).toBe('00:00');
  });

  it('labels payment methods and order sources', () => {
    expect(paymentMethodLabel('PAYOS')).toBe('Chuyển khoản QR (PayOS)');
    expect(paymentMethodLabel('MOMO')).toBe('MoMo');
    expect(paymentMethodLabel(null)).toBe('Chưa chọn phương thức');
    expect(orderSourceLabel('INVITE')).toBe('Lời mời');
    expect(orderSourceLabel('PURCHASE')).toBe('Mua vé');
  });
});
