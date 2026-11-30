import { useRouter } from 'expo-router';
import { ReceiptTextIcon, SearchIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  useOrganizerEventScope,
  useStaffOrders,
  type OrdersFilter,
  type OrderStatus,
} from '@/features/organizer/api';
import {
  BadgeTone,
  EmptyNotice,
  ErrorNotice,
  EventPicker,
  FilterChips,
  ScreenHeader,
  SkeletonList,
} from '@/features/organizer/components';
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  orderStatus,
  truncateId,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';

type StatusFilter = 'ALL' | OrderStatus;

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'PENDING', label: 'Chờ xử lý' },
  { value: 'PENDING_RECONCILIATION', label: 'Chờ đối soát' },
  { value: 'COMPENSATING', label: 'Đang hoàn trả' },
  { value: 'CONFIRMED', label: 'Đã xác nhận' },
  { value: 'FAILED', label: 'Thất bại' },
];

export default function OrganizerOrdersScreen() {
  const router = useRouter();
  const { events, eventsQuery, eventId, select, ready } = useOrganizerEventScope();
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState<string | undefined>(undefined);

  useEffect(() => {
    const next = search.trim();
    if (next === query) return;
    const timer = setTimeout(() => {
      setQuery(next);
      setCursor(undefined);
    }, 350);
    return () => clearTimeout(timer);
  }, [search, query]);

  const filter: OrdersFilter | null = eventId
    ? {
        eventId,
        status: status === 'ALL' ? undefined : status,
        q: query || undefined,
        cursor,
      }
    : null;

  const ordersQuery = useStaffOrders(filter);
  const orders = ordersQuery.data?.orders ?? [];
  const nextCursor = ordersQuery.data?.nextCursor ?? null;
  const filtering = status !== 'ALL' || query.length > 0 || Boolean(cursor);

  if (!eventId) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <ScreenHeader
          title="Đơn hàng"
          subtitle="Chọn sự kiện để xem đơn và trạng thái thanh toán."
        />
        <EventPicker
          events={events}
          eventId={eventId}
          onSelect={select}
          loading={eventsQuery.isLoading || !ready}
        />
        {eventsQuery.isError ? (
          <ErrorNotice
            title="Không tải được sự kiện"
            error={eventsQuery.error}
            onRetry={() => void eventsQuery.refetch()}
          />
        ) : null}
        {!eventsQuery.isLoading && !eventsQuery.isError && events.length === 0 ? (
          <EmptyNotice
            icon={ReceiptTextIcon}
            title="Chưa có sự kiện nào"
            description="Tạo sự kiện trước khi xem đơn hàng."
            actionLabel="Tạo sự kiện"
            onAction={() => router.push(org.newEvent)}
          />
        ) : null}
      </Screen>
    );
  }

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <ScreenHeader
        title="Đơn hàng"
        subtitle={`${formatNumber(orders.length)} đơn trong trang này`}
      />

      <EventPicker
        events={events}
        eventId={eventId}
        onSelect={(next) => {
          select(next);
          setCursor(undefined);
        }}
        loading={eventsQuery.isLoading || !ready}
      />

      <View className="flex-row items-center gap-2 rounded-control bg-secondary px-3">
        <Icon as={SearchIcon} className="size-4 text-muted-foreground" />
        <Input
          accessibilityLabel="Tìm đơn hàng"
          placeholder="Tìm mã đơn, email hoặc tên khách"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
          className="min-h-12 flex-1 bg-transparent px-0"
        />
      </View>

      <FilterChips
        label="Lọc theo trạng thái đơn hàng"
        options={STATUS_OPTIONS}
        value={status}
        onChange={(next) => {
          setStatus(next);
          setCursor(undefined);
        }}
      />

      {filtering ? (
        <Button
          variant="ghost"
          className="self-start"
          onPress={() => {
            setSearch('');
            setQuery('');
            setStatus('ALL');
            setCursor(undefined);
          }}>
          <Text>Xoá bộ lọc</Text>
        </Button>
      ) : null}

      {ordersQuery.isLoading ? <SkeletonList rows={4} /> : null}

      {ordersQuery.isError ? (
        <ErrorNotice
          title="Không tải được danh sách đơn hàng"
          error={ordersQuery.error}
          onRetry={() => void ordersQuery.refetch()}
        />
      ) : null}

      {!ordersQuery.isLoading && !ordersQuery.isError && orders.length === 0 ? (
        <EmptyNotice
          icon={ReceiptTextIcon}
          title={filtering ? 'Không có đơn khớp bộ lọc' : 'Chưa có đơn hàng'}
          description={
            filtering
              ? 'Không có đơn nào khớp bộ lọc hiện tại. Xoá bộ lọc để xem toàn bộ đơn.'
              : 'Đơn hàng xuất hiện ở đây ngay khi khách đặt vé cho sự kiện này.'
          }
          actionLabel={filtering ? 'Xoá bộ lọc' : undefined}
          onAction={
            filtering
              ? () => {
                  setSearch('');
                  setQuery('');
                  setStatus('ALL');
                  setCursor(undefined);
                }
              : undefined
          }
        />
      ) : null}

      {orders.map((order) => {
        const state = orderStatus(order.status);
        return (
          <Card key={order.id} className="shadow-none">
            <CardContent className="gap-2 p-4">
              <View className="flex-row items-start gap-2">
                <View className="flex-1 gap-0.5">
                  <Text className="font-mono text-body font-semibold text-foreground">
                    {truncateId(order.id)}
                  </Text>
                  <Text className="text-label text-muted-foreground">
                    {order.attendee.fullName} · {order.attendee.email}
                  </Text>
                </View>
                <BadgeTone label={state.label} tone={state.tone} />
              </View>
              <Text className="text-label text-muted-foreground">
                {formatNumber(order.quantity)} vé · {formatMoney(order.totalAmount)} ·{' '}
                {formatNumber(order.ticketsCount)} vé đã phát hành
              </Text>
              <Text className="text-label text-muted-foreground">
                Cập nhật {formatDateTime(order.updatedAt)}
              </Text>
              {order.failureCode ? (
                <Text className="text-label text-destructive-strong">
                  Lỗi xử lý: {order.failureCode}
                </Text>
              ) : null}
              <Button
                variant="secondary"
                className="min-h-11 self-start"
                accessibilityLabel={`Xem đơn ${truncateId(order.id)}`}
                onPress={() => router.push(org.order(order.id))}>
                <Text>Xem đơn</Text>
              </Button>
            </CardContent>
          </Card>
        );
      })}

      {!ordersQuery.isLoading && !ordersQuery.isError && orders.length > 0 ? (
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-label text-muted-foreground">
            {formatNumber(orders.length)} đơn{nextCursor ? ' · còn trang sau' : ''}
          </Text>
          <View className="flex-row gap-2">
            <Button
              variant="secondary"
              className="min-h-11"
              disabled={!cursor}
              onPress={() => setCursor(undefined)}>
              <Text>Trang đầu</Text>
            </Button>
            <Button
              variant="secondary"
              className="min-h-11"
              disabled={!nextCursor}
              onPress={() => nextCursor && setCursor(nextCursor)}>
              <Text>Trang sau</Text>
            </Button>
          </View>
        </View>
      ) : null}
    </Screen>
  );
}
