import type { Href } from 'expo-router';

import { ScannerScreen } from '@/features/scanner/scanner-screen';
import { goBack } from '@/lib/navigation';

const STAFF_EVENTS = '/(staff)/(tabs)/events' as unknown as Href;

export default function StaffScannerRoute() {
  return (
    <ScannerScreen
      onLeave={() => goBack(STAFF_EVENTS)}
      backLabel="Cổng soát vé"
      onBack={() => goBack(STAFF_EVENTS)}
    />
  );
}
