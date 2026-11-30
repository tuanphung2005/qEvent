import { LogOutIcon, ShieldCheckIcon, SmartphoneIcon, UserRoundIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { getDeviceId } from '@/auth/token-store';
import { useAuth } from '@/auth/auth-context';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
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
  const { user, logout } = useAuth();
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
      <Text className="text-title text-foreground">Tài khoản</Text>

      <Card className="border-0 shadow-none">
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

      <Card className="border-0 shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Phiên soát vé</CardTitle>
        </CardHeader>
        <CardContent className="gap-3 px-4">
          <Text className="text-label text-muted-foreground">
            JWT lưu trong SecureStore. Đăng xuất sẽ xoá phiên nhưng giữ hàng đợi quét offline trên
            máy để không mất lượt đã soát.
          </Text>
          {!user ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Button
              testID="staff-logout"
              variant="outline"
              size="lg"
              className="min-h-14"
              onPress={() => void logout()}>
              <Icon as={LogOutIcon} className="size-5 text-destructive-strong" />
              <Text>Đăng xuất</Text>
            </Button>
          )}
        </CardContent>
      </Card>

      <Text className="text-center text-label text-muted-foreground">
        Host dùng web console. App mobile chỉ dành cho staff/organizer soát vé.
      </Text>
    </Screen>
  );
}
