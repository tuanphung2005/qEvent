import { act, renderHook } from '@testing-library/react-native';

import { AuthProvider, useAuth } from '@/auth/auth-context';
import { getToken, loadUser } from '@/auth/token-store';
import { api } from '@/api/client';

jest.mock('@/api/client', () => ({
  api: { GET: jest.fn() },
  setUnauthorizedHandler: jest.fn(),
}));

jest.mock('@/auth/token-store', () => ({
  getToken: jest.fn(async () => 'token'),
  loadUser: jest.fn(async () => null),
  clearToken: jest.fn(async () => undefined),
  saveToken: jest.fn(async () => undefined),
  saveUser: jest.fn(async () => undefined),
}));

const getMock = jest.mocked(api.GET);

describe('AuthProvider restore', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    getMock.mockReset();
    jest.mocked(loadUser).mockReset();
    jest.mocked(loadUser).mockResolvedValue(null);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('leaves the restore state when /auth/me never answers', async () => {
    getMock.mockReturnValue(new Promise(() => undefined) as never);

    const { result } = await renderHook(() => useAuth(), { wrapper: AuthProvider });
    expect(result.current.status).toBe('restoring');

    await act(async () => {
      jest.advanceTimersByTime(9_000);
    });

    expect(result.current.status).toBe('signedOut');
    expect(result.current.user).toBeNull();
  });

  it('keeps a cached session when the network fails fast', async () => {
    getMock.mockRejectedValue(new TypeError('Network request failed'));
    jest.mocked(loadUser).mockResolvedValue({
      id: 'user-1',
      email: 'attendee@qevent.com',
      fullName: 'Attendee',
      role: 'ATTENDEE',
    });

    const { result } = await renderHook(() => useAuth(), { wrapper: AuthProvider });

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.status).toBe('signedIn');
    expect(result.current.user?.email).toBe('attendee@qevent.com');
  });

  it('signs out when the secure store cannot be read', async () => {
    jest.mocked(getToken).mockRejectedValueOnce(new Error('keystore unavailable'));

    const { result } = await renderHook(() => useAuth(), { wrapper: AuthProvider });

    await act(async () => {
      await Promise.resolve();
    });

    expect(result.current.status).toBe('signedOut');
  });
});
