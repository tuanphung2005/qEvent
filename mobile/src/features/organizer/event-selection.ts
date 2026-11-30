import { useCallback, useEffect, useSyncExternalStore } from 'react';

import { getSecureItem, setSecureItem } from '@/auth/token-store';

/**
 * The organizer console works against one event at a time. SecureStore is the
 * same device-storage seam used by the staff console, so the selection survives
 * app restarts without adding a storage dependency.
 */
const STORAGE_KEY = 'qevent.organizer.eventId';

type SelectionState = {
  /** `null` until an event is chosen (or after storage is read and empty). */
  eventId: string | null;
  /** Storage has been read; screens should not auto-select before this. */
  ready: boolean;
};

let state: SelectionState = { eventId: null, ready: false };
let loadPromise: Promise<void> | null = null;
const listeners = new Set<() => void>();

function emit(next: SelectionState): void {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function snapshot(): SelectionState {
  return state;
}

async function ensureLoaded(): Promise<void> {
  if (state.ready) return;
  if (!loadPromise) {
    loadPromise = (async () => {
      try {
        const stored = await getSecureItem(STORAGE_KEY);
        emit({ eventId: stored || null, ready: true });
      } catch {
        // A broken keystore must not block the console; in-memory works.
        emit({ eventId: null, ready: true });
      }
    })();
  }
  await loadPromise;
}

export async function loadSelectedEventId(): Promise<string | null> {
  await ensureLoaded();
  return state.eventId;
}

export async function saveSelectedEventId(eventId: string | null): Promise<void> {
  emit({ eventId, ready: true });
  if (eventId) {
    await setSecureItem(STORAGE_KEY, eventId);
  } else {
    await setSecureItem(STORAGE_KEY, '');
  }
}

export async function clearSelectedEventId(): Promise<void> {
  await saveSelectedEventId(null);
}

/** Selection state shared by every organizer screen. */
export function useEventSelection(): SelectionState & {
  select: (eventId: string | null) => void;
} {
  const current = useSyncExternalStore(subscribe, snapshot, snapshot);

  useEffect(() => {
    void ensureLoaded();
  }, []);

  const select = useCallback((eventId: string | null) => {
    emit({ eventId, ready: true });
    void saveSelectedEventId(eventId).catch(() => undefined);
  }, []);

  return { ...current, select };
}
