import { useRouter } from 'expo-router';
import { ReceiptTextIcon, SearchIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/app-header';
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
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FilterChips } from '@/components/filter-chips';
import { LoadingBlock } from '@/components/loading-state';
import { StatusPill } from '@/components/status-pill';
import { EventPicker } from '@/features/organizer/components';
import {
  formatDateTime,
  formatMoney,
  formatNumber,
  orderStatus,
  paymentStatus,
  truncateId,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

type StatusFilter = 'ALL' | OrderStatus;
type SourceFilter = 'ALL' | 'PURCHASE' | 'INVITE';

const ORDER_STATUS_VALUES: OrderStatus[] = [
  'PENDING',
  'PENDING_PAYMENT',
  'PENDING_RECONCILIATION',
  'COMPENSATING',
  'CONFIRMED',
  'CANCELLED',
  'REFUND_PENDING',
  'REFUNDED',
  'FAILED',
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  ...ORDER_STATUS_VALUES.map((value) => ({ value, label: orderStatus(value).label })),
];

const SOURCE_OPTIONS: { value: SourceFilter; label: string }[] = [
  { value: 'ALL', label: 'Mọi nguồn' },
  { value: 'PURCHASE', label: 'Mua vé' },
  { value: 'INVITE', label: 'Lời mời' },
];

function sourceLabel(source: string): string {
  return source === 'INVITE' ? 'Lời mời' : 'Mua vé';
}

export default function OrganizerOrdersScreen() {
  const router = useRouter();
  const { events, eventsQuery, eventId, select, ready } = useOrganizerEventScope();
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [source, setSource] = useState<SourceFilter>('ALL');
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
        source: source === 'ALL' ? undefined : source,
        q: query || undefined,
        cursor,
      }
    : null;

  const ordersQuery = useStaffOrders(filter);
  const orders = ordersQuery.data?.orders ?? [];
  const nextCursor = ordersQuery.data?.nextCursor ?? null;
  const filtering =
    status !== 'ALL' || source !== 'ALL' || query.length > 0 || Boolean(cursor);

  if (!eventId) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader
          title="Đơn hàng"
          subtitle="Chọn sự kiện để xem đơn và trạng thái thanh toán."
          backLabel="Quay lại"
          onBack={() => goBack(org.dashboard)}
        />
        <EventPicker
          events={events}
          eventId={eventId}
          onSelect={select}
          loading={eventsQuery.isLoading || !ready}
        />
        {eventsQuery.isError ? (
          <ErrorState variant="card"
            title="Không tải được sự kiện"
            error={eventsQuery.error}
            onRetry={() => void eventsQuery.refetch()}
          />
        ) : null}
        {!eventsQuery.isLoading && !eventsQuery.isError && events.length === 0 ? (
          <EmptyState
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
      <AppHeader
        title="Đơn hàng"
        subtitle={`${formatNumber(orders.length)} đơn trong trang này`}
        backLabel="Quay lại"
        onBack={() => goBack(org.dashboard)}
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

      <FilterChips
        label="Lọc theo nguồn đơn"
        options={SOURCE_OPTIONS}
        value={source}
        onChange={(next) => {
          setSource(next);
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
            setSource('ALL');
            setCursor(undefined);
          }}>
          <Text>Xoá bộ lọc</Text>
        </Button>
      ) : null}

      {ordersQuery.isLoading ? <LoadingBlock rows={4} /> : null}

      {ordersQuery.isError ? (
        <ErrorState variant="card"
          title="Không tải được danh sách đơn hàng"
          error={ordersQuery.error}
          onRetry={() => void ordersQuery.refetch()}
        />
      ) : null}

      {!ordersQuery.isLoading && !ordersQuery.isError && orders.length === 0 ? (
        <EmptyState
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
                  setSource('ALL');
                  setCursor(undefined);
                }
              : undefined
          }
        />
      ) : null}

      {orders.map((order) => {
        const state = orderStatus(order.status);
        const payment = order.paymentStatus ? paymentStatus(order.paymentStatus) : null;
        return (
          <Card key={order.id}>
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
                <StatusPill label={state.label} tone={state.tone} />
              </View>
              <Text className="text-label text-muted-foreground">
                {formatNumber(order.quantity)} vé · {formatMoney(order.totalAmount)} ·{' '}
                {sourceLabel(order.source)}
              </Text>
              {order.paymentProvider || payment ? (
                <Text className="text-label text-muted-foreground">
                  Thanh toán {order.paymentProvider ?? '—'}
                  {payment ? ` · ${payment.label}` : ''}
                </Text>
              ) : null}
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
                className="min-h-11 self-stretch"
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
