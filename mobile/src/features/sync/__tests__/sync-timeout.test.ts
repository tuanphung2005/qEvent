import { SYNC_TIMEOUT_MS } from '@/features/sync/sync-timeout';
import { withTimeout } from '@/lib/with-timeout';

describe('withTimeout', () => {
  it('resolves with the value when the promise wins', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 50, 'late')).resolves.toBe('ok');
  });

  it('rejects with the gate message when the promise is stuck', async () => {
    const stuck = new Promise<string>(() => undefined);

    await expect(withTimeout(stuck, 10, 'Đồng bộ quá lâu')).rejects.toThrow('Đồng bộ quá lâu');
  });

  it('uses a gate-friendly cap under a minute', () => {
    expect(SYNC_TIMEOUT_MS).toBeLessThan(60_000);
  });
});
