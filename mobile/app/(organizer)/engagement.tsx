import { HostEngagementScreen } from '@/features/host/engagement-screen';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

export default function OrganizerEngagementRoute() {
  return <HostEngagementScreen backLabel="Quay lại" onBack={() => goBack(org.dashboard)} />;
}
