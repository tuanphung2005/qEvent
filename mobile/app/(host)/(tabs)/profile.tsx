import { CalendarDaysIcon, ShieldCheckIcon, UserRoundIcon } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { ErrorState } from '@/components/error-state';
import { LogoutButton } from '@/components/logout-button';
import { Screen } from '@/components/screen';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { colors } from '@/theme/tokens';
import { useHostEvents } from '@/features/host/api';
import { hostErrorText, totalLiveSessionCount } from '@/features/host/lib';

const ROLE_LABEL: Record<string, string> = {
  HOST: 'Người dẫn chương trình',
  ORGANIZER: 'Ban tổ chức',
  STAFF: 'Nhân viên',
};

export default function HostProfileScreen() {
  const { user } = useAuth();
  const eventsQuery = useHostEvents();

  const roleLabel = user?.role ? (ROLE_LABEL[user.role] ?? user.role) : '—';
  const eventCount = eventsQuery.data?.length ?? 0;
  const liveCount = totalLiveSessionCount(eventsQuery.data);

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader title="Tài khoản" />

      <Card className="gap-3 py-4">
        <CardHeader className="flex-row items-center gap-3 px-4">
          <View className="size-12 items-center justify-center rounded-card bg-primary/10">
            <Icon as={UserRoundIcon} className="size-6 text-primary" />
          </View>
          <View className="flex-1">
            <CardTitle className="text-section">{user?.fullName ?? 'Chưa đăng nhập'}</CardTitle>
            <Text className="text-label text-muted-foreground">{user?.email ?? '—'}</Text>
          </View>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          <View className="flex-row items-center gap-2">
            <Icon as={ShieldCheckIcon} className="size-4 text-muted-foreground" />
            <Text className="text-body text-foreground">Vai trò: {roleLabel}</Text>
          </View>
        </CardContent>
      </Card>

      <Card className="gap-3 py-4">
        <CardContent className="gap-2 px-4">
          <View className="flex-row items-center gap-2">
            <Icon as={CalendarDaysIcon} className="size-4 text-muted-foreground" />
            <Text className="flex-1 text-section text-foreground">Sự kiện được phân công</Text>
          </View>

          {eventsQuery.isPending ? (
            <View className="flex-row items-center gap-2 py-2">
              <ActivityIndicator color={colors.primary} />
              <Text className="text-body text-muted-foreground">Đang tải sự kiện…</Text>
            </View>
          ) : eventsQuery.isError ? (
            <ErrorState
              variant="inline"
              message={hostErrorText(eventsQuery.error, 'Không tải được số sự kiện.')}
              onRetry={() => void eventsQuery.refetch()}
            />
          ) : (
            <Text className="text-body text-foreground">
              {eventCount} sự kiện · {liveCount} phiên đang diễn ra
            </Text>
          )}
        </CardContent>
      </Card>

      <LogoutButton />
    </Screen>
  );
}
