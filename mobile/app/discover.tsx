import { router } from 'expo-router';
import { View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { usePublicEvents } from '@/features/attendee/api';
import { EventCatalogue } from '@/features/attendee/components';
import { att } from '@/features/attendee/navigation';

/** Anonymous storefront. Buying still goes through the authenticated checkout. */
export default function DiscoverScreen() {
  const { status, user } = useAuth();
  const events = usePublicEvents();
  const signedInAttendee = status === 'signedIn' && user?.role === 'ATTENDEE';
  const signedIn = status === 'signedIn';

  return (
    <Screen contentClassName="p-0" edges={['top', 'left', 'right']}>
      <EventCatalogue
        query={events}
        header={
          <View className="flex-row items-center justify-between gap-3 pb-1">
            <Text className="flex-1 text-display text-foreground">Khám phá sự kiện</Text>
            {signedIn ? (
              <Button
                variant="secondary"
                className="min-h-12"
                accessibilityLabel="Về ứng dụng"
                onPress={() => router.replace(signedInAttendee ? att.events : '/')}>
                <Text>Về ứng dụng</Text>
              </Button>
            ) : (
              <Button
                variant="secondary"
                className="min-h-12"
                accessibilityLabel="Đăng nhập"
                onPress={() => router.push('/(auth)/login')}>
                <Text>Đăng nhập</Text>
              </Button>
            )}
          </View>
        }
        onBuy={(event) => {
          if (signedInAttendee) {
            router.push(att.event(event.id));
            return;
          }
          router.push({ pathname: '/(auth)/login', params: { eventId: event.id } });
        }}
      />
    </Screen>
  );
}
