/**
 * The shared API client has no request timeout, so a half-open connection to a
 * dead gateway can leave the sync screen spinning forever. The gate needs to
 * recover and tell the user, so the screen bounds the wait itself.
 */
export async function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  message: string
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(message)), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/** Gate-friendly cap: long enough for a 500-ticket batch, short enough to retry. */
export const SYNC_TIMEOUT_MS = 20_000;
