import { api, recordServerDate, serverNow } from '@/api/client';
import { messageFor, type ApiErrorBody } from '@/api/errors';
import { getCachedTicket, markCachedTicketCheckedIn } from '@/lib/offline/cache';
import type { OfflineDb } from '@/lib/offline/db';
import { enqueueScan, listQueue } from '@/lib/offline/queue';
import { evaluateOfflineScan, type OfflineQueueCode } from '@/lib/offline/verify';
import { ticketStatusLabel } from '@/lib/format';

export type ScanTone = 'success' | 'warning' | 'error' | 'neutral';

export type ScanFeedback = {
  tone: ScanTone;
  title: string;
  detail: string;
  /** Number of beeps the scanner plays; 0 means silent. */
  beeps: number;
  vibrate: number | number[];
};

export type ScanRecord = ScanFeedback & {
  ticketId: string | null;
  at: string;
  queued: boolean;
};

export type OnlineOutcome =
  | {
      ok: true;
      ticket: { id: string; status: string; checkedInAt: string; attendeeName: string };
    }
  | {
      ok: false;
      status: number;
      code: string;
      message?: string;
      attendeeName?: string;
      at?: string;
    };

export type CheckInOnline = (input: {
  qrToken: string;
  gate: string;
}) => Promise<OnlineOutcome>;

/** A gate cannot wait on a dead gateway; abort so the cache can answer. */
export const CHECKIN_TIMEOUT_MS = 4000;

export const checkInOnline: CheckInOnline = async ({ qrToken, gate }) => {
  // A dead or black-holed gateway must not freeze the gate: abort after a few
  // seconds so performScan can fall back to the cached offline verification.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CHECKIN_TIMEOUT_MS);
  try {
    const result = await api.POST('/api/checkins', {
      // The backend records `deviceId` as the gate in its check-in feed and
      // stats; the stable install id stays local to the queue.
      body: { qrToken, gate, deviceId: gate },
      signal: controller.signal,
    });
    recordServerDate(result.response);
    if (result.response.ok && result.data) {
      return { ok: true, ticket: result.data.ticket };
    }

    const body = result.error as
      (ApiErrorBody & { ticket?: { attendeeName?: string; checkedInAt?: string } }) | undefined;
    return {
      ok: false,
      status: result.response.status,
      code: body?.code ?? 'UNKNOWN',
      message: body?.message,
      attendeeName: body?.ticket?.attendeeName,
      at: body?.ticket?.checkedInAt,
    };
  } catch {
    return { ok: false, status: 0, code: 'NETWORK' };
  } finally {
    clearTimeout(timer);
  }
};

function clock(iso: string | null | undefined): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function ticketSuffix(ticketId: string | null): string {
  return ticketId ? ticketId.slice(-6).toUpperCase() : 'không rõ';
}

export function invalidQr(): ScanFeedback {
  return {
    tone: 'error',
    title: 'Mã QR không hợp lệ',
    detail: 'Mã không đúng định dạng vé qEvent. Kiểm tra lại hoặc dán mã khác.',
    beeps: 1,
    vibrate: 400,
  };
}

/** Frozen 7-row mapping from docs/STAFF_WEB_CONSOLE_PLAN.md, reused for mobile. */
export function describeOnlineError(outcome: Extract<OnlineOutcome, { ok: false }>): ScanFeedback {
  const name = outcome.attendeeName ?? 'Khách tham dự';

  if (outcome.code === 'ALREADY_CHECKED_IN') {
    const at = clock(outcome.at);
    return {
      tone: 'warning',
      title: 'Vé đã được soát',
      detail: at ? `${name} · soát trước lúc ${at}` : `${name} · vé đã check-in trước đó`,
      beeps: 2,
      vibrate: [120, 80, 120],
    };
  }

  if (outcome.code === 'ORDER_NOT_CONFIRMED') {
    return {
      tone: 'error',
      title: 'Đơn chưa xác nhận',
      detail: 'Đơn của vé chưa được xác nhận nên chưa soát được.',
      beeps: 1,
      vibrate: 300,
    };
  }

  if (outcome.code === 'INVALID_QR_TOKEN' || outcome.status === 400) {
    return {
      tone: 'error',
      title: 'Không soát được vé',
      detail: messageFor(
        outcome.code,
        'Không soát được vé này. Thử lại hoặc kiểm tra trạng thái vé.'
      ),
      beeps: 1,
      vibrate: 400,
    };
  }

  if (outcome.status === 401 || outcome.code === 'UNAUTHORIZED') {
    return {
      tone: 'error',
      title: 'Phiên đã hết hạn',
      detail: 'Đăng nhập lại để tiếp tục soát vé. Các lượt đã ghi nhận vẫn được giữ.',
      beeps: 0,
      vibrate: 120,
    };
  }

  if (outcome.status === 403 || outcome.code === 'FORBIDDEN') {
    return {
      tone: 'error',
      title: 'Không có quyền',
      detail: 'Tài khoản này không được soát vé. Dùng tài khoản STAFF hoặc ORGANIZER.',
      beeps: 0,
      vibrate: 120,
    };
  }

  if (outcome.status === 422) {
    return {
      tone: 'error',
      title: 'Dữ liệu không hợp lệ',
      detail: 'Mã QR hoặc cổng không hợp lệ. Kiểm tra lại rồi quét lại.',
      beeps: 1,
      vibrate: 200,
    };
  }

  if (outcome.status >= 500) {
    return {
      tone: 'neutral',
      title: 'Dịch vụ không phản hồi',
      detail: 'Máy chủ chưa trả lời. Chưa kết luận được vé, thử quét lại sau ít phút.',
      beeps: 0,
      vibrate: 0,
    };
  }

  if (outcome.status === 0 || outcome.code === 'NETWORK') {
    return {
      tone: 'neutral',
      title: 'Cần mạng',
      detail: 'Không có kết nối tới máy chủ. Chưa kết luận được vé.',
      beeps: 0,
      vibrate: 0,
    };
  }

  return {
    tone: 'error',
    title: 'Chưa soát được',
    detail: messageFor(outcome.code, 'Không soát được vé. Thử lại hoặc kiểm tra trạng thái vé.'),
    beeps: 1,
    vibrate: 200,
  };
}

function decodeBase64Url(input: string): string {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
  return atob(padded);
}

/**
 * Reads the ticket id only so we can look it up before verifying. The signature
 * is always checked again by evaluateOfflineScan; this is not a trust decision.
 */
export function parseQrTicket(token: string): { tid: string; eid: string } | null {
  const data = token.split('.')[0];
  if (!data) return null;
  try {
    const payload = JSON.parse(decodeBase64Url(data)) as { tid?: unknown; eid?: unknown };
    if (typeof payload.tid !== 'string' || typeof payload.eid !== 'string') return null;
    return { tid: payload.tid, eid: payload.eid };
  } catch {
    return null;
  }
}

function queuedFeedback(reason: string, ticketId: string, at: string, added: boolean): ScanRecord {
  return {
    tone: 'warning',
    title: added ? 'Đã xếp hàng' : 'Vé đã xếp hàng',
    detail: added
      ? `${reason}. Sẽ đồng bộ khi có mạng.`
      : 'Vé này đã có trong hàng đợi trên thiết bị.',
    beeps: 2,
    vibrate: [120, 80, 120],
    ticketId,
    at,
    queued: true,
  };
}

type OfflineFailure = {
  code: OfflineQueueCode;
  status?: string;
  reason: string;
};

function offlineFeedback(failure: OfflineFailure, ticketId: string): ScanFeedback {
  if (failure.code === 'TICKET_STATUS') {
    const status = failure.status ?? '';
    const checkedIn = status === 'CHECKED_IN';
    const title = checkedIn
      ? 'Vé đã được soát'
      : status === 'CANCELLED'
        ? 'Vé đã huỷ'
        : status === 'PENDING_PAYMENT'
          ? 'Vé chưa thanh toán'
          : 'Vé không dùng được';
    return {
      tone: checkedIn ? 'warning' : 'error',
      title,
      detail: checkedIn
        ? 'Cache trên thiết bị cho thấy vé đã check-in.'
        : `Trạng thái vé: ${ticketStatusLabel(status)}.`,
      beeps: checkedIn ? 2 : 1,
      vibrate: checkedIn ? [120, 80, 120] : 300,
    };
  }
  if (failure.code === 'ORDER_UNCONFIRMED') {
    return {
      tone: 'error',
      title: 'Đơn chưa xác nhận',
      detail: 'Đơn của vé chưa được xác nhận nên chưa soát được.',
      beeps: 1,
      vibrate: 300,
    };
  }
  if (failure.code === 'WRONG_EVENT') {
    return {
      tone: 'error',
      title: 'Sai sự kiện',
      detail: `Vé ${ticketSuffix(ticketId)} thuộc sự kiện khác.`,
      beeps: 1,
      vibrate: 300,
    };
  }
  return {
    tone: 'error',
    title: 'Mã QR không hợp lệ',
    detail: failure.reason,
    beeps: 1,
    vibrate: 400,
  };
}

function isQueueableCode(code: OfflineQueueCode): boolean {
  return code === 'NO_PUBLIC_KEY' || code === 'NOT_CACHED' || code === 'ALREADY_QUEUED';
}

async function runOffline(input: {
  db: OfflineDb;
  eventId: string;
  userId: string | null;
  gate: string;
  deviceId: string;
  qrToken: string;
  publicKeyPem: string | null;
  ticketId: string;
  nowMs: number;
  at: string;
}): Promise<ScanRecord> {
  const ticket = await getCachedTicket(input.db, input.ticketId);
  const alreadyQueued = (await listQueue(input.db, input.eventId, 500)).some(
    (scan) => scan.ticketId === input.ticketId
  );

  const decision = evaluateOfflineScan({
    token: input.qrToken,
    publicKeyPem: input.publicKeyPem,
    ticket,
    alreadyQueued,
    nowMs: input.nowMs,
  });

  if (decision.kind === 'green') {
    const added = await enqueueScan(input.db, {
      ticketId: input.ticketId,
      eventId: input.eventId,
      userId: input.userId,
      scannedAt: input.at,
      deviceId: input.deviceId,
      gate: input.gate,
      qrToken: input.qrToken,
    });
    const name = ticket?.attendeeName ?? 'Khách tham dự';
    // Verified offline is still queued: the server has not recorded the check-in
    // yet, so the gate gets yellow ("đã xếp hàng"), never a final green.
    return {
      tone: 'warning',
      title: added ? 'Đã xếp hàng' : 'Vé đã xếp hàng',
      detail: added
        ? `${name} · chữ ký hợp lệ, vé trong cache — chờ đồng bộ`
        : `${name} · vé đã có trong hàng đợi trên thiết bị`,
      beeps: 2,
      vibrate: [120, 80, 120],
      ticketId: input.ticketId,
      at: input.at,
      queued: true,
    };
  }

  if (isQueueableCode(decision.code)) {
    const added = alreadyQueued
      ? false
      : await enqueueScan(input.db, {
          ticketId: input.ticketId,
          eventId: input.eventId,
          userId: input.userId,
          scannedAt: input.at,
          deviceId: input.deviceId,
          gate: input.gate,
          qrToken: input.qrToken,
        });
    const reason =
      decision.code === 'NO_PUBLIC_KEY'
        ? 'Chưa có public key để xác thực chữ ký'
        : decision.reason;
    return queuedFeedback(reason, input.ticketId, input.at, added);
  }

  return {
    ...offlineFeedback(decision, input.ticketId),
    ticketId: input.ticketId,
    at: input.at,
    queued: false,
  };
}

/**
 * One scan decision. Online is authoritative; a network/5xx failure falls back to
 * cached verification instead of guessing. Green requires server confirmation;
 * offline verification only queues yellow, even when the signature is valid.
 */
export async function performScan(input: {
  db: OfflineDb;
  eventId: string;
  userId: string | null;
  gate: string;
  deviceId: string;
  qrToken: string;
  publicKeyPem: string | null;
  online: boolean;
  checkIn?: CheckInOnline;
  nowMs?: number;
}): Promise<ScanRecord> {
  const nowMs = input.nowMs ?? serverNow();
  const at = new Date(nowMs).toISOString();
  const token = input.qrToken.trim();
  const parsed = parseQrTicket(token);

  if (!parsed) {
    return { ...invalidQr(), ticketId: null, at, queued: false };
  }

  // The staff device is configured for one event. Reject a token claiming a
  // different event before the network call or queue; the claim is untrusted,
  // so it is only ever used to reject, never to accept.
  if (input.eventId && parsed.eid !== input.eventId) {
    return {
      ...offlineFeedback(
        { code: 'WRONG_EVENT', reason: 'Vé thuộc sự kiện khác' },
        parsed.tid
      ),
      ticketId: parsed.tid,
      at,
      queued: false,
    };
  }

  if (input.online) {
    const outcome = await (input.checkIn ?? checkInOnline)({
      qrToken: token,
      gate: input.gate,
    });

    if (outcome.ok) {
      try {
        await markCachedTicketCheckedIn(input.db, outcome.ticket.id, outcome.ticket.checkedInAt);
      } catch {
        // Cache catch-up is best effort; the server already accepted the scan.
      }
      return {
        tone: 'success',
        title: 'Vé hợp lệ',
        detail: `${outcome.ticket.attendeeName} · đã soát lúc ${clock(outcome.ticket.checkedInAt)}`,
        beeps: 1,
        vibrate: 120,
        ticketId: outcome.ticket.id,
        at: outcome.ticket.checkedInAt,
        queued: false,
      };
    }

    // A transient outage must not turn a valid offline gate into a dead end.
    if (outcome.status !== 0 && outcome.status < 500) {
      return {
        ...describeOnlineError(outcome),
        ticketId: parsed.tid,
        at,
        queued: false,
      };
    }
  }

  return runOffline({
    db: input.db,
    eventId: input.eventId,
    userId: input.userId,
    gate: input.gate,
    deviceId: input.deviceId,
    qrToken: token,
    publicKeyPem: input.publicKeyPem,
    ticketId: parsed.tid,
    nowMs,
    at,
  });
}
