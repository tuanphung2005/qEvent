import type { Href } from 'expo-router';

import { HostEngagementScreen } from '@/features/host/engagement-screen';
import { goBack } from '@/lib/navigation';

const STAFF_EVENTS = '/(staff)/(tabs)/events' as unknown as Href;

export default function StaffEngagementRoute() {
  return <HostEngagementScreen backLabel="Sự kiện" onBack={() => goBack(STAFF_EVENTS)} />;
}
