import { useRouter } from 'expo-router';
import { ChevronRightIcon, LogOutIcon, ShieldCheckIcon, UserRoundIcon } from 'lucide-react-native';
import { Alert, Pressable, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { DetailRow } from '@/features/organizer/components';
import { org } from '@/features/organizer/navigation';

const ROLE_LABEL: Record<string, string> = {
  ORGANIZER: 'Ban tổ chức',
  STAFF: 'Nhân sự soát vé',
  HOST: 'Người dẫn',
  ATTENDEE: 'Người tham dự',
};

export default function OrganizerProfileScreen() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const roleLabel = user?.role ? (ROLE_LABEL[user.role] ?? user.role) : '—';

  function confirmLogout() {
    Alert.alert('Đăng xuất?', 'Bạn sẽ cần đăng nhập lại để tiếp tục quản lý sự kiện.', [
      { text: 'Huỷ', style: 'cancel' },
      {
        text: 'Đăng xuất',
        style: 'destructive',
        onPress: () => void logout(),
      },
    ]);
  }

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <Text className="text-display text-foreground">Tài khoản</Text>

      <Card className="shadow-none">
        <CardHeader className="flex-row items-center gap-3 px-4">
          <View className="size-14 items-center justify-center rounded-card bg-primary/10">
            <Icon as={UserRoundIcon} className="size-7 text-primary" />
          </View>
          <View className="flex-1 gap-1">
            <CardTitle className="text-section">{user?.fullName ?? 'Chưa đăng nhập'}</CardTitle>
            <Text selectable className="text-label text-muted-foreground">
              {user?.email ?? '—'}
            </Text>
          </View>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          <View className="flex-row items-center gap-2">
            <Icon as={ShieldCheckIcon} className="size-4 text-muted-foreground" />
            <Text className="text-body text-foreground">Vai trò</Text>
            <Badge variant="secondary" className="bg-primary/10">
              <Text className="text-primary">{roleLabel}</Text>
            </Badge>
          </View>
          <Text className="text-label text-muted-foreground">
            Tài khoản ban tổ chức quản lý sự kiện, đội ngũ, vé, đơn hàng và check-in trên mobile.
          </Text>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Thông tin tài khoản</CardTitle>
        </CardHeader>
        <CardContent className="gap-1 px-4">
          <DetailRow label="Họ và tên" value={user?.fullName ?? '—'} />
          <DetailRow label="Email" value={user?.email ?? '—'} />
          <DetailRow label="Vai trò" value={roleLabel} />
          <DetailRow label="Mã tài khoản" value={user?.id ?? '—'} />
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Lối tắt quản lý</CardTitle>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở danh sách sự kiện"
            onPress={() => router.push(org.events)}
            className="min-h-14 flex-row items-center gap-3 rounded-control bg-secondary px-3">
            <View className="flex-1">
              <Text className="text-body text-foreground">Sự kiện của tôi</Text>
              <Text className="text-label text-muted-foreground">
                Tạo sự kiện và quản lý phòng, phiên, loại vé
              </Text>
            </View>
            <Icon as={ChevronRightIcon} className="size-4 text-muted-foreground" />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Mở tổng quan"
            onPress={() => router.push(org.dashboard)}
            className="min-h-14 flex-row items-center gap-3 rounded-control bg-secondary px-3">
            <View className="flex-1">
              <Text className="text-body text-foreground">Tổng quan vận hành</Text>
              <Text className="text-label text-muted-foreground">
                Số vé, doanh thu đơn và lượt soát
              </Text>
            </View>
            <Icon as={ChevronRightIcon} className="size-4 text-muted-foreground" />
          </Pressable>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Phiên đăng nhập</CardTitle>
        </CardHeader>
        <CardContent className="gap-3 px-4">
          <Text className="text-label text-muted-foreground">
            Đăng xuất sẽ xoá phiên trên thiết bị này. Hàng đợi soát vé offline (nếu có) được giữ lại
            dưới đúng tài khoản đã quét.
          </Text>
          <Button
            variant="outline"
            size="lg"
            className="min-h-14"
            accessibilityLabel="Đăng xuất khỏi tài khoản"
            onPress={confirmLogout}>
            <Icon as={LogOutIcon} className="size-5 text-destructive-strong" />
            <Text className="text-destructive-strong">Đăng xuất</Text>
          </Button>
        </CardContent>
      </Card>
    </Screen>
  );
}
