import { router, useRootNavigationState, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from './auth-context';
import { homeForRole } from './home';

/**
 * Deep-link guard. The index redirect handles the happy path; this stops an
 * attendee from opening a console URL (or vice versa) directly.
 */
export function RoleGate() {
  const { status, user } = useAuth();
  const segments = useSegments();
  const rootState = useRootNavigationState();

  useEffect(() => {
    if (status === 'restoring' || !rootState?.key) return;
    // The index route owns the initial redirect; only guard real destinations.
    if (!segments[0]) return;

    const inAuth = segments[0] === '(auth)';
    const inStaff = segments[0] === '(staff)';
    const inAttendee = segments[0] === '(attendee)';
    const inOrganizer = segments[0] === '(organizer)';
    const inHost = segments[0] === '(host)';
    const inJoin = segments[0] === 'join';

    if (status === 'signedOut' || !user) {
      if (!inAuth && !inJoin) router.replace('/(auth)/login');
      return;
    }

    if (inAuth) {
      router.replace(homeForRole(user.role));
      return;
    }

    if (inJoin) return;

    const role = user.role;
    const wrongConsole =
      (role === 'ORGANIZER' && (inAttendee || inHost)) ||
      (role === 'HOST' && (inAttendee || inOrganizer || inStaff)) ||
      (role === 'STAFF' && (inAttendee || inOrganizer || inHost)) ||
      (role === 'ATTENDEE' && (inStaff || inOrganizer || inHost));

    if (wrongConsole) router.replace(homeForRole(role));
  }, [status, user, segments, rootState?.key]);

  return null;
}
