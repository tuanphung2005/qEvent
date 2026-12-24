import { router } from 'expo-router';

import { org } from '@/features/organizer/navigation';
import { SyncScreen } from '@/features/sync/sync-screen';
import { goBack } from '@/lib/navigation';

export default function OrganizerSyncRoute() {
  return (
    <SyncScreen
      onLeave={() => router.navigate('/(staff)/(tabs)/events')}
      backLabel="Quay lại"
      onBack={() => goBack(org.dashboard)}
    />
  );
}
