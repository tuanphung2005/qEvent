import createClient, { type Middleware } from 'openapi-fetch';

import { getToken } from '../auth/token-store';
import { ApiError, messageFor } from './errors';
import { API_BASE_URL } from './env';
import type { ApiPaths } from './types';

/** A dead gateway must not leave a screen loading forever. */
const REQUEST_TIMEOUT_MS = 30_000;

let unauthorizedHandler: (() => void) | null = null;

/** AuthProvider registers a sign-out; screens do not each handle 401. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

async function fetchWithTimeout(input: Request): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const forwardAbort = () => controller.abort();

  if (input.signal.aborted) controller.abort();
  else input.signal.addEventListener('abort', forwardAbort, { once: true });

  try {
    return await fetch(input, { signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && !input.signal.aborted) {
      throw new ApiError(0, 'TIMEOUT', messageFor('TIMEOUT'));
    }
    throw error;
  } finally {
    clearTimeout(timer);
    input.signal.removeEventListener('abort', forwardAbort);
  }
}

const authMiddleware: Middleware = {
  async onRequest({ request }) {
    const token = await getToken();
    if (token) request.headers.set('Authorization', `Bearer ${token}`);
    return request;
  },
};

const unauthorizedMiddleware: Middleware = {
  onResponse({ request, response }) {
    if (response.status === 401 && !request.url.endsWith('/api/auth/login')) {
      unauthorizedHandler?.();
    }
  },
};

export const api = createClient<ApiPaths>({
  baseUrl: API_BASE_URL,
  headers: { Accept: 'application/json' },
  fetch: fetchWithTimeout,
});

api.use(authMiddleware);
api.use(unauthorizedMiddleware);

/** Server clock offset in ms, refreshed from the `Date` header (best effort). */
let serverOffsetMs = 0;

export function recordServerDate(response: Response): void {
  const header = response.headers.get('date');
  if (!header) return;
  const server = Date.parse(header);
  if (Number.isNaN(server)) return;
  serverOffsetMs = server - Date.now();
}

export function getServerOffsetMs(): number {
  return serverOffsetMs;
}

export function serverNow(): number {
  return Date.now() + serverOffsetMs;
}
