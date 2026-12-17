import { router } from 'expo-router';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { useAttendeeEvents } from '@/features/attendee/api';
import { EventCatalogue } from '@/features/attendee/components';
import { att } from '@/features/attendee/navigation';

export default function AttendeeEventsScreen() {
  const events = useAttendeeEvents();

  return (
    <Screen contentClassName="p-0" edges={['top', 'left', 'right']}>
      <EventCatalogue
        query={events}
        header={
          <View className="pb-1">
            <Text className="text-display text-foreground">Sự kiện</Text>
          </View>
        }
        onBuy={(event) => router.push(att.event(event.id))}
      />
    </Screen>
  );
}
