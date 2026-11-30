import { CalendarDaysIcon, LogOutIcon, ShieldCheckIcon, UserRoundIcon } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { colors } from '@/theme/tokens';
import { useHostEvents } from '@/features/host/api';
import { InlineError } from '@/features/host/components';
import { hostErrorText, totalLiveSessionCount } from '@/features/host/lib';

const ROLE_LABEL: Record<string, string> = {
  HOST: 'Người dẫn chương trình',
  ORGANIZER: 'Ban tổ chức',
  STAFF: 'Nhân viên',
};

export default function HostProfileScreen() {
  const { user, logout } = useAuth();
  const eventsQuery = useHostEvents();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState<string | null>(null);

  const roleLabel = user?.role ? (ROLE_LABEL[user.role] ?? user.role) : '—';
  const eventCount = eventsQuery.data?.length ?? 0;
  const liveCount = totalLiveSessionCount(eventsQuery.data);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError(null);
    try {
      await logout();
    } catch (error) {
      setLogoutError(hostErrorText(error, 'Không đăng xuất được. Thử lại.'));
      setLoggingOut(false);
    }
  }

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <Text className="text-title text-foreground">Tài khoản</Text>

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
            <InlineError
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

      <Card className="gap-3 py-4">
        <CardContent className="gap-3 px-4">
          <Text className="text-label text-muted-foreground">
            Đăng xuất khỏi phiên host trên thiết bị này.
          </Text>
          {logoutError ? (
            <Text className="text-label text-destructive-strong">{logoutError}</Text>
          ) : null}
          <Button
            variant="outline"
            size="lg"
            className="min-h-14"
            accessibilityLabel="Đăng xuất khỏi tài khoản host"
            disabled={loggingOut}
            onPress={() => void handleLogout()}>
            <Icon as={LogOutIcon} className="size-5 text-destructive-strong" />
            <Text>{loggingOut ? 'Đang đăng xuất…' : 'Đăng xuất'}</Text>
          </Button>
        </CardContent>
      </Card>
    </Screen>
  );
}
