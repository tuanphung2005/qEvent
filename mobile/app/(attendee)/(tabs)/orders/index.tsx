import { router } from 'expo-router';
import { ReceiptTextIcon } from 'lucide-react-native';
import { FlatList, Linking, RefreshControl, View } from 'react-native';

import { toNetworkError } from '@/api/errors';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useMyOrders, type MyOrder } from '@/features/attendee/api';
import { orderSourceLabel } from '@/features/attendee/lib';
import { att } from '@/features/attendee/navigation';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { StatusPill } from '@/components/status-pill';
import { formatDate, formatMoney, orderStatus } from '@/features/organizer/format';
import { colors } from '@/theme/tokens';

function OrderCard({ order }: { order: MyOrder }) {
  const state = orderStatus(order.status);
  const shortId = order.id.slice(0, 8);

  return (
    <Card className="gap-3 py-4">
      <CardContent className="gap-3 px-4">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-0.5">
            <Text className="font-mono text-body font-semibold text-foreground">{shortId}</Text>
            <Text className="text-label text-muted-foreground">
              {order.quantity} vé · {orderSourceLabel(order.source)} · {formatDate(order.createdAt)}
            </Text>
          </View>
          <StatusPill label={state.label} tone={state.tone} />
        </View>

        <View className="flex-row items-center justify-between gap-3">
          <Text className="text-section tabular-nums text-foreground">
            {formatMoney(order.totalAmount)}
          </Text>
          <View className="flex-row gap-2">
            {order.status === 'PENDING_PAYMENT' && order.checkoutUrl ? (
              <Button
                className="min-h-12"
                accessibilityLabel={`Thanh toán đơn ${shortId}`}
                onPress={() => {
                  void Linking.openURL(order.checkoutUrl as string).catch(() => undefined);
                  router.push(att.order(order.id, true));
                }}>
                <Text>Thanh toán</Text>
              </Button>
            ) : null}
            <Button
              variant="secondary"
              className="min-h-12"
              accessibilityLabel={`Xem đơn ${shortId}`}
              onPress={() => router.push(att.order(order.id))}>
              <Text>Chi tiết</Text>
            </Button>
          </View>
        </View>
      </CardContent>
    </Card>
  );
}

function OrderSkeleton() {
  return (
    <Card className="gap-3 py-4">
      <CardContent className="gap-3 px-4">
        <View className="flex-row justify-between">
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-5 w-24 rounded-badge" />
        </View>
        <Skeleton className="h-4 w-1/2" />
        <View className="flex-row justify-between">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-12 w-24 rounded-control" />
        </View>
      </CardContent>
    </Card>
  );
}

function Header() {
  return (
    <View className="pb-1">
      <Text className="text-display text-foreground">Đơn hàng</Text>
    </View>
  );
}

export default function AttendeeOrdersScreen() {
  const ordersQuery = useMyOrders();
  const orders = ordersQuery.data?.orders ?? [];

  if (ordersQuery.isLoading) {
    return (
      <Screen contentClassName="p-0" edges={['top', 'left', 'right']}>
        <View className="gap-3 p-4 pb-8">
          <Header />
          <OrderSkeleton />
          <OrderSkeleton />
          <OrderSkeleton />
        </View>
      </Screen>
    );
  }

  if (ordersQuery.isError) {
    return (
      <Screen contentClassName="p-0" edges={['top', 'left', 'right']}>
        <View className="gap-3 p-4 pb-8">
          <Header />
          <ErrorState
            variant="card"
            title="Không tải được đơn hàng"
            message={toNetworkError(ordersQuery.error).message}
            onRetry={() => void ordersQuery.refetch()}
          />
        </View>
      </Screen>
    );
  }

  if (orders.length === 0) {
    return (
      <Screen contentClassName="p-0" edges={['top', 'left', 'right']}>
        <View className="gap-3 p-4 pb-8">
          <Header />
          <EmptyState
            icon={ReceiptTextIcon}
            title="Chưa có đơn hàng"
            description="Đơn xuất hiện sau khi bạn đặt vé hoặc đổi mã mời."
            action={
              <Button
                variant="secondary"
                className="mt-1 min-h-12"
                onPress={() => router.navigate(att.events)}>
                <Text>Xem sự kiện</Text>
              </Button>
            }
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen contentClassName="p-0" edges={['top', 'left', 'right']}>
      <FlatList
        data={orders}
        keyExtractor={(order) => order.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
        ListHeaderComponent={<Header />}
        refreshControl={
          <RefreshControl
            refreshing={ordersQuery.isRefetching}
            onRefresh={() => void ordersQuery.refetch()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        renderItem={({ item }) => <OrderCard order={item} />}
      />
    </Screen>
  );
}
