import { act, renderHook, waitFor } from '@testing-library/react-native';

import { AuthProvider, useAuth } from '@/auth/auth-context';
import { getToken, saveToken, saveUser } from '@/auth/token-store';
import { api } from '@/api/client';

jest.mock('@/api/client', () => ({
  api: { GET: jest.fn(), POST: jest.fn() },
  setUnauthorizedHandler: jest.fn(),
}));

jest.mock('@/auth/token-store', () => ({
  getToken: jest.fn(async () => null),
  loadUser: jest.fn(async () => null),
  clearToken: jest.fn(async () => undefined),
  saveToken: jest.fn(async () => undefined),
  saveUser: jest.fn(async () => undefined),
}));

const postMock = jest.mocked(api.POST);
const getMock = jest.mocked(api.GET);

describe('AuthProvider register', () => {
  beforeEach(() => {
    postMock.mockReset();
    getMock.mockReset();
    jest.mocked(getToken).mockResolvedValue(null);
    jest.mocked(saveToken).mockClear();
  });

  it('stores the attendee token and signs in', async () => {
    postMock.mockResolvedValue({
      data: {
        token: 'new-token',
        user: {
          id: 'user-1',
          email: 'new@example.com',
          fullName: 'Nguyễn Văn An',
          role: 'ATTENDEE',
        },
      },
      response: new Response(null, { status: 201 }),
    } as never);

    const { result } = await renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.status).toBe('signedOut'));

    await act(async () => {
      await result.current.register('Nguyễn Văn An', 'new@example.com', 'password123');
    });

    expect(result.current.status).toBe('signedIn');
    expect(result.current.user?.role).toBe('ATTENDEE');
    expect(saveToken).toHaveBeenCalledWith('new-token');
    expect(saveUser).toHaveBeenCalledWith(
      expect.objectContaining({ email: 'new@example.com', role: 'ATTENDEE' })
    );
  });

  it('surfaces EMAIL_TAKEN and stays signed out', async () => {
    postMock.mockResolvedValue({
      error: { code: 'EMAIL_TAKEN', message: 'Email is already registered' },
      response: new Response(null, { status: 409 }),
    } as never);

    const { result } = await renderHook(() => useAuth(), { wrapper: AuthProvider });
    await waitFor(() => expect(result.current.status).toBe('signedOut'));

    await act(async () => {
      await expect(
        result.current.register('Nguyễn Văn An', 'taken@example.com', 'password123')
      ).rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
    });

    expect(result.current.status).toBe('signedOut');
    expect(saveToken).not.toHaveBeenCalled();
  });
});
