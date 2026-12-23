import type { Href } from 'expo-router';

import { SyncScreen } from '@/features/sync/sync-screen';
import { goBack } from '@/lib/navigation';

const STAFF_EVENTS = '/(staff)/(tabs)/events' as unknown as Href;

export default function StaffSyncRoute() {
  return <SyncScreen onLeave={() => goBack(STAFF_EVENTS)} />;
}
