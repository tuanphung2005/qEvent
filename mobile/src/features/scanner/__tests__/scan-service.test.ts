import crypto from 'node:crypto';

import {
  describeOnlineError,
  parseQrTicket,
  performScan,
  type CheckInOnline,
} from '@/features/scanner/scan-service';
import { getCachedTicket, upsertCachedTickets, type CachedTicket } from '@/lib/offline/cache';
import { enqueueScan, listQueue } from '@/lib/offline/queue';
import { createTestDb } from '@/test/sqlite-test-db';

const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});

const TICKET_ID = '11111111-1111-4111-8111-111111111111';
const EVENT_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_EVENT = '33333333-3333-4333-8333-333333333333';

function sign(payload: { tid: string; eid: string; code: string; iat: number }): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createSign('RSA-SHA256').update(data).sign(privateKey, 'base64url');
  return `${data}.${signature}`;
}

function tokenAt(nowMs: number, overrides: Partial<{ tid: string; eid: string }> = {}): string {
  return sign({
    tid: TICKET_ID,
    eid: EVENT_ID,
    code: '123456',
    iat: Math.floor(nowMs / 1000),
    ...overrides,
  });
}

function seedTicket(db: ReturnType<typeof createTestDb>, overrides: Partial<CachedTicket> = {}) {
  return upsertCachedTickets(db, [
    {
      ticketId: TICKET_ID,
      eventId: EVENT_ID,
      eventName: 'Tech Summit',
      ticketTypeName: 'Standard',
      status: 'PAID',
      orderStatus: 'CONFIRMED',
      attendeeName: 'Nguyen Van A',
      checkedInAt: null,
      updatedAt: '2026-11-09T08:00:00.000Z',
      ...overrides,
    },
  ]);
}

function base(nowMs: number, qrToken: string, online: boolean) {
  return {
    eventId: EVENT_ID,
    userId: 'staff-1',
    gate: 'gate-1',
    deviceId: 'device-1',
    qrToken,
    publicKeyPem: publicKey,
    online,
    nowMs,
  };
}

describe('performScan offline', () => {
  it('verifies a valid signature + cached ticket, then queues it as yellow', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs), false),
      db,
    });

    expect(record.tone).toBe('warning');
    expect(record.title).toBe('Đã xếp hàng');
    expect(record.queued).toBe(true);
    expect(await listQueue(db, EVENT_ID)).toHaveLength(1);
    expect((await getCachedTicket(db, TICKET_ID))?.status).toBe('PAID');
    db.close();
  });

  it('warns instead of accepting the same ticket twice', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);
    const token = tokenAt(nowMs);

    await performScan({ ...base(nowMs, token, false), db });
    const second = await performScan({ ...base(nowMs, token, false), db });

    expect(second.tone).toBe('warning');
    expect(second.title).toBe('Vé đã xếp hàng');
    expect(await listQueue(db, EVENT_ID)).toHaveLength(1);
    db.close();
  });

  it('rejects a malformed token without queueing', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);

    const record = await performScan({ ...base(nowMs, 'not-a-token', false), db });

    expect(record.tone).toBe('error');
    expect(record.queued).toBe(false);
    expect(await listQueue(db, EVENT_ID)).toHaveLength(0);
    db.close();
  });

  it('rejects an expired token without queueing', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs - 40_000), false),
      db,
    });

    expect(record.tone).toBe('error');
    expect(await listQueue(db, EVENT_ID)).toHaveLength(0);
    db.close();
  });

  it('queues as yellow when the public key has not been cached', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs), false),
      db,
      publicKeyPem: null,
    });

    expect(record.tone).toBe('warning');
    expect(record.title).toBe('Đã xếp hàng');
    expect(await listQueue(db, EVENT_ID)).toHaveLength(1);
    db.close();
  });

  it('queues an uncached but well-formed ticket instead of guessing green', async () => {
    const nowMs = Date.now();
    const db = createTestDb();

    const record = await performScan({ ...base(nowMs, tokenAt(nowMs), false), db });

    expect(record.tone).toBe('warning');
    expect(record.queued).toBe(true);
    expect(await listQueue(db, EVENT_ID)).toHaveLength(1);
    db.close();
  });

  it.each([
    ['CANCELLED', 'Vé đã huỷ', 'Đã huỷ'],
    ['PENDING_PAYMENT', 'Vé chưa thanh toán', 'Chờ thanh toán'],
  ])('names the unusable ticket status %s', async (status, title, label) => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db, { status });

    const record = await performScan({ ...base(nowMs, tokenAt(nowMs), false), db });

    expect(record.tone).toBe('error');
    expect(record.title).toBe(title);
    expect(record.detail).toContain(label);
    expect(await listQueue(db, EVENT_ID)).toHaveLength(0);
    db.close();
  });
});

describe('performScan online', () => {
  it('marks the cache checked in after a 201', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);
    const checkedInAt = new Date(nowMs).toISOString();
    const checkIn: CheckInOnline = async () => ({
      ok: true,
      ticket: {
        id: TICKET_ID,
        status: 'CHECKED_IN',
        checkedInAt,
        attendeeName: 'Nguyen Van A',
      },
    });

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs), true),
      db,
      checkIn,
    });

    expect(record.tone).toBe('success');
    expect(record.queued).toBe(false);
    expect((await getCachedTicket(db, TICKET_ID))?.status).toBe('CHECKED_IN');
    db.close();
  });

  it('sends the selected gate as the backend deviceId', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);
    const token = tokenAt(nowMs);
    const checkIn = jest.fn<ReturnType<CheckInOnline>, Parameters<CheckInOnline>>(async () => ({
      ok: true,
      ticket: {
        id: TICKET_ID,
        status: 'CHECKED_IN',
        checkedInAt: new Date(nowMs).toISOString(),
        attendeeName: 'Nguyen Van A',
      },
    }));

    await performScan({ ...base(nowMs, token, true), db, checkIn });

    expect(checkIn).toHaveBeenCalledWith({ qrToken: token, gate: 'gate-1' });
    db.close();
  });

  it('maps a repeated scan to a yellow warning', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    const checkIn: CheckInOnline = async () => ({
      ok: false,
      status: 409,
      code: 'ALREADY_CHECKED_IN',
      attendeeName: 'Nguyen Van A',
      at: new Date(nowMs - 60_000).toISOString(),
    });

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs), true),
      db,
      checkIn,
    });

    expect(record.tone).toBe('warning');
    expect(record.title).toBe('Vé đã được soát');
    db.close();
  });

  it('falls back to offline verification when the network dies', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);
    const checkIn: CheckInOnline = async () => ({ ok: false, status: 0, code: 'NETWORK' });

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs), true),
      db,
      checkIn,
    });

    expect(record.tone).toBe('warning');
    expect(record.title).toBe('Đã xếp hàng');
    expect(record.queued).toBe(true);
    expect(await listQueue(db, EVENT_ID)).toHaveLength(1);
    db.close();
  });

  it('falls back to offline verification on a 5xx', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);
    const checkIn: CheckInOnline = async () => ({ ok: false, status: 500, code: 'SERVER' });

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs), true),
      db,
      checkIn,
    });

    expect(record.tone).toBe('warning');
    expect(record.title).toBe('Đã xếp hàng');
    expect(await listQueue(db, EVENT_ID)).toHaveLength(1);
    db.close();
  });

  it('does not queue a deterministic invalid-token rejection', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    const checkIn: CheckInOnline = async () => ({
      ok: false,
      status: 400,
      code: 'INVALID_QR_TOKEN',
    });

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs), true),
      db,
      checkIn,
    });

    expect(record.tone).toBe('error');
    expect(await listQueue(db, EVENT_ID)).toHaveLength(0);
    db.close();
  });
});

describe('cross-event guard', () => {
  it('rejects a foreign token before calling the server', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    const checkIn = jest.fn<ReturnType<CheckInOnline>, Parameters<CheckInOnline>>(async () => ({
      ok: false,
      status: 500,
      code: 'UNEXPECTED_CALL',
    }));

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs, { eid: OTHER_EVENT }), true),
      db,
      checkIn,
    });

    expect(record.tone).toBe('error');
    expect(record.title).toBe('Sai sự kiện');
    expect(record.queued).toBe(false);
    expect(checkIn).not.toHaveBeenCalled();
    expect(await listQueue(db, EVENT_ID)).toHaveLength(0);
    db.close();
  });

  it('does not queue a foreign token offline, even without a cache entry', async () => {
    const nowMs = Date.now();
    const db = createTestDb();

    const record = await performScan({
      ...base(nowMs, tokenAt(nowMs, { eid: OTHER_EVENT }), false),
      db,
    });

    expect(record.tone).toBe('error');
    expect(record.title).toBe('Sai sự kiện');
    expect(await listQueue(db, EVENT_ID)).toHaveLength(0);
    db.close();
  });
});

describe('describeOnlineError seven-row mapping', () => {
  it.each([
    [
      'ALREADY_CHECKED_IN',
      { status: 409, code: 'ALREADY_CHECKED_IN' },
      'warning',
      'Vé đã được soát',
    ],
    [
      'ORDER_NOT_CONFIRMED',
      { status: 409, code: 'ORDER_NOT_CONFIRMED' },
      'error',
      'Đơn chưa xác nhận',
    ],
    ['INVALID_QR_TOKEN', { status: 400, code: 'INVALID_QR_TOKEN' }, 'error', 'Không soát được vé'],
    [
      'INVALID_TICKET_STATUS',
      { status: 400, code: 'INVALID_TICKET_STATUS' },
      'error',
      'Không soát được vé',
    ],
    ['UNAUTHORIZED', { status: 401, code: 'UNAUTHORIZED' }, 'error', 'Phiên đã hết hạn'],
    ['FORBIDDEN', { status: 403, code: 'FORBIDDEN' }, 'error', 'Không có quyền'],
    ['VALIDATION', { status: 422, code: 'VALIDATION' }, 'error', 'Dữ liệu không hợp lệ'],
    ['SERVICE_DOWN', { status: 503, code: 'SERVER' }, 'neutral', 'Dịch vụ không phản hồi'],
    ['SERVER_ERROR', { status: 500, code: 'SERVER' }, 'neutral', 'Dịch vụ không phản hồi'],
    ['NETWORK', { status: 0, code: 'NETWORK' }, 'neutral', 'Cần mạng'],
  ] as const)('maps %s', (_label, outcome, tone, title) => {
    const feedback = describeOnlineError({ ok: false, ...outcome });
    expect(feedback.tone).toBe(tone);
    expect(feedback.title).toBe(title);
  });
});

describe('parseQrTicket', () => {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');

  it('reads a well-formed payload without verifying it', () => {
    expect(parseQrTicket(`${encode({ tid: TICKET_ID, eid: EVENT_ID })}.signature`)).toEqual({
      tid: TICKET_ID,
      eid: EVENT_ID,
    });
  });

  it('returns null for malformed or incomplete payloads', () => {
    expect(parseQrTicket('not-a-token')).toBeNull();
    expect(parseQrTicket(`${Buffer.from('not-json').toString('base64url')}.signature`)).toBeNull();
    expect(parseQrTicket(`${encode({ tid: TICKET_ID })}.signature`)).toBeNull();
    expect(parseQrTicket(`${encode({ eid: EVENT_ID })}.signature`)).toBeNull();
  });
});

describe('queue data shape', () => {
  it('stores eventId, gate and token for sync', async () => {
    const nowMs = Date.now();
    const db = createTestDb();
    await seedTicket(db);
    const token = tokenAt(nowMs);

    await performScan({ ...base(nowMs, token, false), db });
    const [row] = await listQueue(db, EVENT_ID);

    expect(row).toMatchObject({
      ticketId: TICKET_ID,
      eventId: EVENT_ID,
      userId: 'staff-1',
      gate: 'gate-1',
      deviceId: 'device-1',
    });
    expect(row.qrToken).toMatch(/^v1:/);
    expect(row.qrToken).not.toBe(token);
    db.close();
  });

  it('dedupes by ticket even when enqueue is called directly', async () => {
    const db = createTestDb();
    const scan = {
      ticketId: TICKET_ID,
      eventId: EVENT_ID,
      scannedAt: '2026-11-09T09:00:00.000Z',
      deviceId: 'device-1',
    };
    expect(await enqueueScan(db, scan)).toBe(true);
    expect(await enqueueScan(db, scan)).toBe(false);
    db.close();
  });
});
