import { partitionQueue } from '@/features/sync/queue-view';
import { MAX_ATTEMPTS, type QueuedScan } from '@/lib/offline/queue';

function row(ticketId: string, attempts: number): QueuedScan {
  return {
    ticketId,
    eventId: 'e1',
    userId: 'staff-1',
    scannedAt: '2026-11-29T10:00:00.000Z',
    deviceId: 'd1',
    gate: 'gate-1',
    qrToken: null,
    attempts,
    lastError: attempts > 0 ? 'TICKET_NOT_FOUND' : null,
    createdAt: '2026-11-29T10:00:00.000Z',
  };
}

describe('partitionQueue', () => {
  it('keeps rows below MAX_ATTEMPTS retryable', () => {
    const { retryable, exhausted } = partitionQueue([
      row('a', 0),
      row('b', MAX_ATTEMPTS - 1),
    ]);

    expect(retryable.map((item) => item.ticketId)).toEqual(['a', 'b']);
    expect(exhausted).toEqual([]);
  });

  it('moves a row that hit MAX_ATTEMPTS into exhausted', () => {
    const { retryable, exhausted } = partitionQueue([row('a', 0), row('b', MAX_ATTEMPTS)]);

    expect(retryable.map((item) => item.ticketId)).toEqual(['a']);
    expect(exhausted.map((item) => item.ticketId)).toEqual(['b']);
  });

  it('returns empty buckets for an empty queue', () => {
    expect(partitionQueue([])).toEqual({ retryable: [], exhausted: [] });
  });
});
