import type { Href } from 'expo-router';

import { loadStaffSelection, saveStaffSelection } from '@/features/sync/staff-selection';

/**
 * Typed routes are generated from the filesystem by `expo start`, so organizer
 * hrefs are built here and cast once instead of scattering `as any` through
 * screens. Tab screens live inside the `(tabs)` group; detail screens sit in
 * the organizer stack above those tabs.
 */
function href(path: string): Href {
  return path as unknown as Href;
}

export const org = {
  dashboard: href('/(organizer)/(tabs)/dashboard'),
  events: href('/(organizer)/(tabs)/events'),
  newEvent: href('/(organizer)/events/new'),
  event: (eventId: string) => href(`/(organizer)/events/${eventId}`),
  eventRooms: (eventId: string) => href(`/(organizer)/events/${eventId}/rooms`),
  eventSessions: (eventId: string) => href(`/(organizer)/events/${eventId}/sessions`),
  eventTicketTypes: (eventId: string) => href(`/(organizer)/events/${eventId}/ticket-types`),
  eventTeam: (eventId: string) => href(`/(organizer)/events/${eventId}/team`),
  eventInvites: (eventId: string) => href(`/(organizer)/events/${eventId}/invites`),
  tickets: href('/(organizer)/(tabs)/tickets'),
  ticket: (ticketId: string) => href(`/(organizer)/tickets/${ticketId}`),
  orders: href('/(organizer)/orders'),
  order: (orderId: string) => href(`/(organizer)/orders/${orderId}`),
  checkins: href('/(organizer)/(tabs)/checkins'),
  engagement: (sessionId?: string) =>
    href(
      `/(organizer)/engagement${sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''}`
    ),
  profile: href('/(organizer)/(tabs)/profile'),
  scanner: href('/(organizer)/scanner'),
  sync: href('/(organizer)/sync'),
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
