import { getSecureItem, setSecureItem } from '@/auth/token-store';

/** Gates we always offer, even before the event has any check-in traffic. */
export const STAFF_GATES = ['gate-1', 'gate-2', 'gate-3', 'gate-4'] as const;

export type StaffSelection = {
  eventId: string | null;
  eventName: string | null;
  gate: string;
};

const STORAGE_KEY = 'qevent.staff.selection';

/** Synchronous handoff between the events tab and scanner/sync on the same run. */
let currentSelection: StaffSelection | null = null;

const DEFAULT_SELECTION: StaffSelection = {
  eventId: null,
  eventName: null,
  gate: STAFF_GATES[0],
};

export function parseStaffSelection(raw: string | null): StaffSelection {
  if (!raw) return { ...DEFAULT_SELECTION };
  try {
    const parsed = JSON.parse(raw) as Partial<StaffSelection>;
    return {
      eventId: typeof parsed.eventId === 'string' ? parsed.eventId : null,
      eventName: typeof parsed.eventName === 'string' ? parsed.eventName : null,
      gate: STAFF_GATES.includes(parsed.gate as (typeof STAFF_GATES)[number])
        ? (parsed.gate as string)
        : DEFAULT_SELECTION.gate,
    };
  } catch {
    return { ...DEFAULT_SELECTION };
  }
}

/**
 * The selected event/gate must survive tab switches and app restarts; SecureStore
 * is already the device-identity seam, so no global store is introduced.
 */
export async function loadStaffSelection(): Promise<StaffSelection> {
  if (currentSelection) return { ...currentSelection };
  const parsed = parseStaffSelection(await getSecureItem(STORAGE_KEY));
  currentSelection = parsed;
  return { ...parsed };
}

export async function saveStaffSelection(selection: StaffSelection): Promise<void> {
  // Update memory first: another tab reads this before SecureStore settles.
  currentSelection = { ...selection };
  await setSecureItem(STORAGE_KEY, JSON.stringify(selection));
}
