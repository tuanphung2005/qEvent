import { router } from 'expo-router';

import { ScannerScreen } from '@/features/scanner/scanner-screen';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

export default function OrganizerScannerRoute() {
  return (
    <ScannerScreen
      onLeave={() => router.navigate('/(staff)/(tabs)/events')}
      backLabel="Quay lại"
      onBack={() => goBack(org.dashboard)}
    />
  );
}
