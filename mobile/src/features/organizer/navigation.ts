import type { Href } from 'expo-router';

import { loadStaffSelection, saveStaffSelection } from '@/features/sync/staff-selection';

/**
 * Typed routes are generated from the filesystem by `expo start`. The new
 * `(organizer)` group exists only after that regeneration, so organizer hrefs
 * are built here and cast once instead of scattering `as any` through screens.
 */
function href(path: string): Href {
  return path as unknown as Href;
}

export const org = {
  dashboard: href('/(organizer)/dashboard'),
  events: href('/(organizer)/events'),
  newEvent: href('/(organizer)/events/new'),
  event: (eventId: string) => href(`/(organizer)/events/${eventId}`),
  eventRooms: (eventId: string) => href(`/(organizer)/events/${eventId}/rooms`),
  eventSessions: (eventId: string) => href(`/(organizer)/events/${eventId}/sessions`),
  eventTicketTypes: (eventId: string) => href(`/(organizer)/events/${eventId}/ticket-types`),
  eventTeam: (eventId: string) => href(`/(organizer)/events/${eventId}/team`),
  eventInvites: (eventId: string) => href(`/(organizer)/events/${eventId}/invites`),
  tickets: href('/(organizer)/tickets'),
  ticket: (ticketId: string) => href(`/(organizer)/tickets/${ticketId}`),
  orders: href('/(organizer)/orders'),
  order: (orderId: string) => href(`/(organizer)/orders/${orderId}`),
  checkins: href('/(organizer)/checkins'),
  engagement: (sessionId?: string) =>
    href(
      `/(organizer)/engagement${sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''}`
    ),
  profile: href('/(organizer)/profile'),
  scanner: '/(staff)/scanner' as Href,
  sync: '/(staff)/sync' as Href,
};

/**
 * The staff console keeps its own event/gate selection. When an organizer opens
 * the scanner, carry the current event across so the scanner is immediately usable.
 */
export async function rememberStaffEvent(
  event: { id: string; name: string } | null
): Promise<void> {
  if (!event) return;
  try {
    const current = await loadStaffSelection();
    await saveStaffSelection({ ...current, eventId: event.id, eventName: event.name });
  } catch {
    // The scanner still opens and lets the organizer pick an event there.
  }
}
