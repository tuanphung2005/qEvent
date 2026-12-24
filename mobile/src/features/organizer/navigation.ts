import type { Href } from 'expo-router';

import { loadStaffSelection, saveStaffSelection } from '@/features/sync/staff-selection';

/**
 * Typed routes are generated from the filesystem by `expo start`, so organizer
 * hrefs are built here and cast once instead of scattering `as any` through
 * screens. Detail screens live inside their tab's nested stack.
 */
function href(path: string): Href {
  return path as unknown as Href;
}

export const org = {
  dashboard: href('/(organizer)/(tabs)/dashboard'),
  events: href('/(organizer)/(tabs)/events'),
  newEvent: href('/(organizer)/(tabs)/events/new'),
  event: (eventId: string) => href(`/(organizer)/(tabs)/events/${eventId}`),
  eventRooms: (eventId: string) => href(`/(organizer)/(tabs)/events/${eventId}/rooms`),
  eventSessions: (eventId: string) => href(`/(organizer)/(tabs)/events/${eventId}/sessions`),
  eventTicketTypes: (eventId: string) =>
    href(`/(organizer)/(tabs)/events/${eventId}/ticket-types`),
  eventTeam: (eventId: string) => href(`/(organizer)/(tabs)/events/${eventId}/team`),
  eventInvites: (eventId: string) => href(`/(organizer)/(tabs)/events/${eventId}/invites`),
  tickets: href('/(organizer)/(tabs)/tickets'),
  ticket: (ticketId: string) => href(`/(organizer)/(tabs)/tickets/${ticketId}`),
  orders: href('/(organizer)/(tabs)/dashboard/orders'),
  order: (orderId: string) => href(`/(organizer)/(tabs)/dashboard/orders/${orderId}`),
  checkins: href('/(organizer)/(tabs)/checkins'),
  engagement: (sessionId?: string) =>
    href(
      `/(organizer)/(tabs)/dashboard/engagement${sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''}`
    ),
  profile: href('/(organizer)/(tabs)/profile'),
  scanner: href('/(organizer)/(tabs)/checkins/scanner'),
  sync: href('/(organizer)/(tabs)/checkins/sync'),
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
