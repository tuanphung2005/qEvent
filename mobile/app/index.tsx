import { Redirect, type Href } from 'expo-router';

import { useAuth } from '@/auth/auth-context';
import { FullScreenLoader } from '@/components/full-screen-loader';

/**
 * Single entry point. Role redirects live here so every deep link funnels
 * through one gate instead of each group re-checking auth.
 */
export default function Index() {
  const { status, user } = useAuth();

  if (status === 'restoring') {
    return <FullScreenLoader label="Đang kiểm tra phiên đăng nhập…" />;
  }

  if (status === 'signedOut' || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const target: Href =
    user.role === 'ORGANIZER'
      ? '/(organizer)/(tabs)/dashboard'
      : user.role === 'HOST'
        ? '/(host)/(tabs)/events'
        : user.role === 'STAFF'
          ? '/(staff)/(tabs)/events'
          : '/(attendee)/(tabs)/tickets';
  return <Redirect href={target} />;
}
