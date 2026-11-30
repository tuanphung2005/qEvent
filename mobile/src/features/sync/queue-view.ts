import { MAX_ATTEMPTS, type QueuedScan } from '@/lib/offline/queue';

export type QueueBuckets = {
  /** Rows a sync can still move: network failures never spend an attempt. */
  retryable: QueuedScan[];
  /** Rows that hit MAX_ATTEMPTS deterministic errors; only a rescan can fix them. */
  exhausted: QueuedScan[];
};

/**
 * Sync can only clear its own retries. A row that exhausted MAX_ATTEMPTS would
 * otherwise sit in the queue forever looking "pending", so the screen separates
 * it and offers delete-with-confirm instead of an endless retry.
 */
export function partitionQueue(items: QueuedScan[]): QueueBuckets {
  const retryable: QueuedScan[] = [];
  const exhausted: QueuedScan[] = [];
  for (const item of items) {
    if (item.attempts >= MAX_ATTEMPTS) exhausted.push(item);
    else retryable.push(item);
  }
  return { retryable, exhausted };
}
