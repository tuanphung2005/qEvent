import { decryptQrToken, encryptQrToken } from '@/lib/offline/token-cipher';

describe('offline QR token at rest', () => {
  it('round-trips a token without storing it in plaintext', async () => {
    const token = 'eyJ0aWQiOiJ0aWNrZXQifQ.signature';

    const stored = await encryptQrToken(token);
    expect(stored).toMatch(/^v1:[0-9a-f]{32}:/);
    expect(stored).not.toContain(token);
    await expect(decryptQrToken(stored)).resolves.toBe(token);
  });

  it('can still read a legacy plaintext row', async () => {
    await expect(decryptQrToken('legacy-token')).resolves.toBe('legacy-token');
  });

  it('returns null instead of throwing on a damaged value', async () => {
    await expect(decryptQrToken('v1:abcd:not-base64')).resolves.toBeNull();
  });
});
