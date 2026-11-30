import { api, setUnauthorizedHandler } from '@/api/client';

function unauthorized(): Response {
  return new Response(JSON.stringify({ code: 'UNAUTHORIZED' }), {
    status: 401,
    headers: { 'content-type': 'application/json' },
  });
}

describe('global 401 handling', () => {
  afterEach(() => {
    setUnauthorizedHandler(null);
    jest.restoreAllMocks();
  });

  it('signs out on an expired session', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(unauthorized());

    const result = await api.GET('/api/tickets/my');

    expect(result.response.status).toBe(401);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('does not sign out on a wrong password at the login route', async () => {
    const handler = jest.fn();
    setUnauthorizedHandler(handler);
    jest.spyOn(globalThis, 'fetch').mockResolvedValue(unauthorized());

    await api.POST('/api/auth/login', {
      body: { email: 'a@b.com', password: 'wrong' },
    });

    expect(handler).not.toHaveBeenCalled();
  });
});
