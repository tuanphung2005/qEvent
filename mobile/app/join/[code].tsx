import { router, useLocalSearchParams } from 'expo-router';
import { CalendarDaysIcon, MapPinIcon, TicketIcon } from 'lucide-react-native';
import { Image, View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Screen } from '@/components/screen';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useInvitePreview, useRedeemInvite } from '@/features/invites/data';
import { formatDateTime } from '@/lib/format';
import { ApiError } from '@/api/errors';

function param(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : (value?.[0] ?? '');
}

export default function JoinScreen() {
  const params = useLocalSearchParams<{ code: string }>();
  const code = param(params.code);
  const { status, user } = useAuth();
  const preview = useInvitePreview(code);
  const redeem = useRedeemInvite(code);

  const error = preview.error instanceof ApiError ? preview.error : null;

  return (
    <Screen scroll contentClassName="gap-4 py-8">
      <View className="items-center gap-2">
        <Image
          source={require('../../assets/images/icon.png')}
          accessibilityLabel="qEvent"
          className="size-14 rounded-card"
          resizeMode="contain"
        />
        <Text className="text-display text-foreground">Lời mời tham dự</Text>
      </View>

      {preview.isLoading ? (
        <Card className="border-0 shadow-none">
          <CardContent className="gap-3 px-4 py-2">
            <Skeleton className="h-7 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-28 w-full" />
          </CardContent>
        </Card>
      ) : error ? (
        <Card className="border-0 shadow-none">
          <CardContent className="items-center gap-3 px-6 py-8">
            <View className="size-14 items-center justify-center rounded-full bg-secondary">
              <Icon as={TicketIcon} className="size-7 text-muted-foreground" />
            </View>
            <Text className="text-section text-foreground">
              {error.status === 404
                ? 'Không tìm thấy lời mời'
                : error.status === 410
                  ? 'Lời mời không còn dùng được'
                  : 'Không mở được lời mời'}
            </Text>
            <Text className="text-center text-body text-muted-foreground">
              {error.code === 'INVITE_EXPIRED'
                ? 'Lời mời đã hết hạn. Liên hệ ban tổ chức để nhận mã mới.'
                : error.code === 'INVITE_REVOKED'
                  ? 'Ban tổ chức đã thu hồi lời mời này.'
                  : error.code === 'INVITE_EXHAUSTED'
                    ? 'Lời mời đã dùng hết lượt.'
                    : error.message}
            </Text>
            <Button
              variant="outline"
              className="min-h-12"
              onPress={() => router.replace('/(auth)/login')}>
              <Text>Về đăng nhập</Text>
            </Button>
          </CardContent>
        </Card>
      ) : preview.data ? (
        <Card className="border-0 shadow-none">
          <CardHeader className="px-4">
            <Text className="text-label uppercase text-muted-foreground">Bạn được mời tham dự</Text>
            <CardTitle className="text-title">{preview.data.event.name}</CardTitle>
            <Text className="text-body text-muted-foreground">
              {preview.data.invite.label ?? 'Khách mời của ban tổ chức'}
            </Text>
          </CardHeader>
          <CardContent className="gap-4 px-4">
            <View className="gap-2">
              <View className="flex-row items-center gap-2">
                <Icon as={MapPinIcon} className="size-4 text-muted-foreground" />
                <Text className="flex-1 text-body text-foreground">{preview.data.event.venue}</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Icon as={CalendarDaysIcon} className="size-4 text-muted-foreground" />
                <Text className="flex-1 text-body text-foreground">
                  {formatDateTime(preview.data.event.startTime)}
                </Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Icon as={TicketIcon} className="size-4 text-muted-foreground" />
                <Text className="flex-1 text-body text-foreground">
                  {preview.data.invite.ticketTypeName}
                </Text>
                <Badge variant="secondary">
                  <Text>Miễn phí</Text>
                </Badge>
              </View>
            </View>

            <Text className="rounded-control bg-secondary px-3 py-2 text-label text-muted-foreground">
              Còn {preview.data.invite.remainingUses} lượt nhận. Mỗi tài khoản nhận một vé.
            </Text>

            {redeem.error ? (
              <Alert icon={TicketIcon} variant="destructive" className="border-0 bg-destructive/10">
                <AlertTitle>Chưa nhận được vé</AlertTitle>
                <AlertDescription>
                  {redeem.error instanceof ApiError
                    ? redeem.error.message
                    : 'Kiểm tra kết nối mạng rồi thử lại.'}
                </AlertDescription>
              </Alert>
            ) : null}

            {status === 'signedIn' && user?.role === 'ATTENDEE' ? (
              <Button
                size="lg"
                className="min-h-14"
                disabled={redeem.isPending}
                onPress={() =>
                  redeem.mutate(undefined, {
                    onSuccess: (data) => {
                      router.replace({
                        pathname: '/(attendee)/tickets/[ticketId]',
                        params: { ticketId: data.ticket.id, eventId: data.ticket.eventId },
                      });
                    },
                  })
                }>
                <Text>{redeem.isPending ? 'Đang nhận vé…' : 'Nhận vé miễn phí'}</Text>
              </Button>
            ) : status === 'signedIn' ? (
              <Alert icon={TicketIcon} className="border-0 bg-warning/15">
                <AlertTitle>Tài khoản nhân sự</AlertTitle>
                <AlertDescription>
                  Lời mời chỉ dành cho tài khoản khách tham dự. Đăng xuất rồi đăng nhập bằng tài
                  khoản khách.
                </AlertDescription>
              </Alert>
            ) : (
              <View className="gap-2">
                <Button
                  size="lg"
                  className="min-h-14"
                  onPress={() =>
                    router.push({
                      pathname: '/(auth)/register',
                      params: { returnTo: code },
                    })
                  }>
                  <Text>Tạo tài khoản và nhận vé</Text>
                </Button>
                <Button
                  variant="outline"
                  className="min-h-12"
                  onPress={() =>
                    router.push({
                      pathname: '/(auth)/login',
                      params: { returnTo: code },
                    })
                  }>
                  <Text>Đã có tài khoản</Text>
                </Button>
              </View>
            )}
          </CardContent>
        </Card>
      ) : null}

      <Text className="text-center text-label text-muted-foreground">
        Mã mời chỉ dùng một lần cho mỗi tài khoản. Không chia sẻ mã với người khác.
      </Text>
    </Screen>
  );
}
