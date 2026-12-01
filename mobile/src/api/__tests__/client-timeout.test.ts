import { api } from '@/api/client';
import { ApiError } from '@/api/errors';

describe('API request timeout', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('rejects a request that never answers instead of hanging the screen', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(
      (input, init) =>
        new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal ?? (input as Request).signal;
          signal.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError'))
          );
        })
    );

    const caught = api.GET('/api/auth/me').catch((error: unknown) => error);
    await jest.advanceTimersByTimeAsync(30_001);
    const error = await caught;

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      code: 'TIMEOUT',
      message: expect.stringContaining('quá lâu'),
    });
  });
});
