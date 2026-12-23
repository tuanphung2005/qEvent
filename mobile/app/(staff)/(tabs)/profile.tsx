import { ShieldCheckIcon, SmartphoneIcon, UserRoundIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { getDeviceId } from '@/auth/token-store';
import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { LogoutButton } from '@/components/logout-button';
import { Screen } from '@/components/screen';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { colors } from '@/theme/tokens';
import { loadStaffSelection, type StaffSelection } from '@/features/sync/staff-selection';

const ROLE_LABEL: Record<string, string> = {
  STAFF: 'Nhân viên soát vé',
  ORGANIZER: 'Ban tổ chức',
};

export default function StaffProfileScreen() {
  const { user } = useAuth();
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const [selection, setSelection] = useState<StaffSelection | null>(null);

  useEffect(() => {
    let mounted = true;
    void Promise.all([getDeviceId(), loadStaffSelection()])
      .then(([device, loaded]) => {
        if (!mounted) return;
        setDeviceId(device);
        setSelection(loaded);
      })
      .catch(() => {
        if (mounted) setDeviceId('Không đọc được');
      });
    return () => {
      mounted = false;
    };
  }, []);

  const roleLabel = user?.role ? (ROLE_LABEL[user.role] ?? user.role) : '—';

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader title="Tài khoản" />

      <Card className="border-0">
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
          <View className="flex-row items-center gap-2">
            <Icon as={SmartphoneIcon} className="size-4 text-muted-foreground" />
            <Text className="flex-1 text-label text-muted-foreground">
              Thiết bị: {deviceId ?? 'Đang tải…'}
            </Text>
          </View>
          <Text className="text-label text-muted-foreground">
            Sự kiện: {selection?.eventName ?? 'Chưa chọn'} · Cổng: {selection?.gate ?? '—'}
          </Text>
        </CardContent>
      </Card>

      {!user ? (
        <ActivityIndicator color={colors.primary} />
      ) : (
        <LogoutButton testID="staff-logout" />
      )}
    </Screen>
  );
}
