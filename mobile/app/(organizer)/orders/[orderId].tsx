import { useLocalSearchParams, useRouter } from 'expo-router';
import { CircleCheckIcon, CircleDashedIcon, ReceiptTextIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useStaffOrder } from '@/features/organizer/api';
import {
  BadgeTone,
  DetailRow,
  EmptyNotice,
  ErrorNotice,
  Notice,
  ScreenHeader,
  SkeletonList,
  StatTile,
  asApiError,
} from '@/features/organizer/components';
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  orderStatus,
  ticketStatus,
  truncateId,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';

export default function OrganizerOrderDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ orderId?: string | string[] }>();
  const orderId = Array.isArray(params.orderId) ? params.orderId[0] : params.orderId;
  const orderQuery = useStaffOrder(orderId);
  const order = orderQuery.data;
  const back = () => router.push(org.orders);

  if (orderQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <ScreenHeader title="Chi tiết đơn" backLabel="Danh sách đơn" onBack={back} />
        <SkeletonList rows={4} />
      </Screen>
    );
  }

  if (orderQuery.isError) {
    const apiError = asApiError(orderQuery.error);
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <ScreenHeader title="Chi tiết đơn" backLabel="Danh sách đơn" onBack={back} />
        {apiError.status === 404 ? (
          <EmptyNotice
            title="Không tìm thấy đơn hàng"
            description="Đơn có thể đã bị xoá hoặc mã đơn không đúng."
            actionLabel="Về danh sách đơn"
            onAction={back}
          />
        ) : (
          <ErrorNotice
            title="Không tải được đơn hàng"
            error={orderQuery.error}
            onRetry={() => void orderQuery.refetch()}
          />
        )}
      </Screen>
    );
  }

  if (!order) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <ScreenHeader title="Chi tiết đơn" backLabel="Danh sách đơn" onBack={back} />
        <EmptyNotice
          title="Không tìm thấy đơn hàng"
          description="Dữ liệu đơn hàng trống."
          actionLabel="Về danh sách đơn"
          onAction={back}
        />
      </Screen>
    );
  }

  const state = orderStatus(order.status);

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <ScreenHeader
        title="Chi tiết đơn"
        subtitle={`${order.quantity} vé · ${formatMoney(order.totalAmount)}`}
        backLabel="Danh sách đơn"
        onBack={back}
      />

      <View className="flex-row flex-wrap items-center gap-2">
        <Text selectable className="break-all font-mono text-label text-foreground">
          {order.id}
        </Text>
        <BadgeTone label={state.label} tone={state.tone} />
      </View>

      {order.failureCode ? (
        <Notice
          tone="error"
          title="Đơn gặp lỗi khi xử lý"
          message={`Mã lỗi ${order.failureCode}. Vé của đơn này có thể chưa dùng được để soát.`}
        />
      ) : null}

      <View className="flex-row gap-3">
        <StatTile
          label="Số vé"
          value={formatNumber(order.quantity)}
          hint={`${formatNumber(order.tickets.length)} đã phát hành`}
        />
        <StatTile label="Tổng tiền" value={formatMoney(order.totalAmount)} />
      </View>

      <Card className="shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Thông tin đơn</CardTitle>
        </CardHeader>
        <CardContent className="gap-1 px-4">
          <DetailRow
            label="Trạng thái"
            value={<BadgeTone label={state.label} tone={state.tone} />}
          />
          <DetailRow label="Tạo lúc" value={formatDateTime(order.createdAt)} />
          <DetailRow label="Người mua" value={truncateId(order.userId)} />
          <DetailRow label="Loại vé" value={truncateId(order.ticketTypeId)} />
          <DetailRow label="Sự kiện" value={truncateId(order.eventId)} />
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Tiến trình</CardTitle>
        </CardHeader>
        <CardContent className="gap-3 px-4">
          <View className="flex-row items-center gap-2">
            <Icon as={CircleCheckIcon} className="size-5 text-success" />
            <View className="flex-1">
              <Text className="text-body text-foreground">Đơn được tạo</Text>
              <Text className="text-label text-muted-foreground">
                {formatDateTime(order.createdAt)}
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-2">
            <Icon
              as={state.tone === 'success' ? CircleCheckIcon : CircleDashedIcon}
              className={state.tone === 'success' ? 'size-5 text-success' : 'size-5 text-warning'}
            />
            <View className="flex-1">
              <Text className="text-body text-foreground">Trạng thái hiện tại</Text>
              <Text className="text-label text-muted-foreground">{state.label}</Text>
            </View>
          </View>
        </CardContent>
      </Card>

      <Card className="shadow-none">
        <CardHeader className="px-4">
          <CardTitle className="text-section">Vé trong đơn</CardTitle>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {order.tickets.length === 0 ? (
            <View className="items-center gap-2 py-2">
              <Icon as={ReceiptTextIcon} className="size-6 text-muted-foreground" />
              <Text className="text-center text-label text-muted-foreground">
                Đơn chưa có vé. Vé được phát hành khi đơn được xác nhận.
              </Text>
            </View>
          ) : (
            order.tickets.map((ticket) => {
              const ticketState = ticketStatus(ticket.status);
              return (
                <View
                  key={ticket.id}
                  className="flex-row items-center gap-2 rounded-control bg-secondary px-3 py-2">
                  <View className="flex-1 gap-0.5">
                    <Text className="font-mono text-label font-semibold text-foreground">
                      {truncateId(ticket.id)}
                    </Text>
                    <Text className="text-label text-muted-foreground">
                      {ticket.checkedInAt
                        ? `Đã soát ${formatDateTime(ticket.checkedInAt)}`
                        : 'Chưa qua cổng'}
                    </Text>
                  </View>
                  <BadgeTone label={ticketState.label} tone={ticketState.tone} />
                  <Button
                    variant="secondary"
                    className="min-h-11"
                    accessibilityLabel={`Xem vé ${truncateId(ticket.id)}`}
                    onPress={() => router.push(org.ticket(ticket.id))}>
                    <Text>Xem</Text>
                  </Button>
                </View>
              );
            })
          )}
        </CardContent>
      </Card>
    </Screen>
  );
}
