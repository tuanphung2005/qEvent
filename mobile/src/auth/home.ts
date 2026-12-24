import type { Href } from 'expo-router';

import type { Role } from '@/api/types';

/** One place decides the signed-in landing route for each role. */
export function homeForRole(role: Role | null | undefined): Href {
  switch (role) {
    case 'ORGANIZER':
      return '/(organizer)/(tabs)/dashboard' as Href;
    case 'HOST':
      return '/(host)/(tabs)/events' as Href;
    case 'STAFF':
      return '/(staff)/(tabs)/events' as Href;
    default:
      return '/(attendee)/(tabs)/tickets' as Href;
  }
}

/** Auth screens and their route gate share one landing so navigation never races. */
export function postAuthTarget(
  role: Role | null | undefined,
  params: { eventId?: string; returnTo?: string } = {}
): Href {
  if (role === 'ATTENDEE') {
    if (params.eventId) {
      return `/(attendee)/(tabs)/events/${encodeURIComponent(params.eventId)}` as unknown as Href;
    }
    if (params.returnTo) {
      return `/join/${encodeURIComponent(params.returnTo)}` as unknown as Href;
    }
  }
  return homeForRole(role);
}
