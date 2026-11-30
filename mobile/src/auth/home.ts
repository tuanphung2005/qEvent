import type { Href } from 'expo-router';

import type { Role } from '@/api/types';

/** One place decides the signed-in landing route for each role. */
export function homeForRole(role: Role | null | undefined): Href {
  switch (role) {
    case 'ORGANIZER':
      return '/(organizer)/dashboard' as Href;
    case 'HOST':
      return '/(host)/events' as Href;
    case 'STAFF':
      return '/(staff)/events' as Href;
    default:
      return '/(attendee)/(tabs)/tickets' as Href;
  }
}
