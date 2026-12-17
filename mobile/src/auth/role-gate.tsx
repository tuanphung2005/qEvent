import { router, useGlobalSearchParams, useRootNavigationState, useSegments } from 'expo-router';
import { useEffect } from 'react';

import { useAuth } from './auth-context';
import { homeForRole, postAuthTarget } from './home';

/**
 * Deep-link guard. The index redirect handles the happy path; this stops an
 * attendee from opening a console URL (or vice versa) directly.
 */
export function RoleGate() {
  const { status, user } = useAuth();
  const segments = useSegments();
  const rootState = useRootNavigationState();
  const routeParams = useGlobalSearchParams<{ eventId?: string; returnTo?: string }>();
  const routeEventId = typeof routeParams.eventId === 'string' ? routeParams.eventId : '';
  const routeReturnTo = typeof routeParams.returnTo === 'string' ? routeParams.returnTo : '';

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
    const inDiscover = (segments as readonly string[])[0] === 'discover';

    if (status === 'signedOut' || !user) {
      if (!inAuth && !inJoin && !inDiscover) router.replace('/(auth)/login');
      return;
    }

    if (inAuth) {
      router.replace(
        postAuthTarget(user.role, { eventId: routeEventId, returnTo: routeReturnTo })
      );
      return;
    }

    if (inJoin) return;

    if (inDiscover) {
      if (user.role !== 'ATTENDEE') router.replace(homeForRole(user.role));
      return;
    }

    const role = user.role;
    const wrongConsole =
      (role === 'ORGANIZER' && (inAttendee || inHost)) ||
      (role === 'HOST' && (inAttendee || inOrganizer || inStaff)) ||
      (role === 'STAFF' && (inAttendee || inOrganizer || inHost)) ||
      (role === 'ATTENDEE' && (inStaff || inOrganizer || inHost));

    if (wrongConsole) router.replace(homeForRole(role));
  }, [status, user, segments, rootState?.key, routeEventId, routeReturnTo]);

  return null;
}
