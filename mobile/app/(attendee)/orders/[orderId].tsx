import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeftIcon,
  CalendarDaysIcon,
  ExternalLinkIcon,
  MapPinIcon,
  TicketIcon,
} from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, Pressable, View } from 'react-native';

import { toNetworkError } from '@/api/errors';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import {
  useCancelOrder,
  useMyOrder,
  useRefundQuote,
} from '@/features/attendee/api';
import {
  formatCountdown,
  orderSourceLabel,
  paymentMethodLabel,
  useCountdown,
} from '@/features/attendee/lib';
import { att } from '@/features/attendee/navigation';
import {
  BadgeTone,
  DetailRow,
  ModalSheet,
  Notice,
} from '@/features/organizer/components';
import {
  formatDateTime,
  formatMoney,
  formatRange,
  orderStatus,
  ticketStatus,
} from '@/features/organizer/format';
import { useEvent } from '@/features/tickets/data';

function param(value: string | string[] | undefined): string {
  return typeof value === 'string' ? value : (value?.[0] ?? '');
}

function BackButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Quay lại"
      onPress={onPress}
      className="size-12 items-center justify-center rounded-control bg-card shadow-sm shadow-black/5 active:bg-secondary">
      <Icon as={ArrowLeftIcon} className="size-5 text-foreground" />
    </Pressable>
  );
}

export default function AttendeeOrderDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ orderId?: string | string[]; payment?: string | string[] }>();
  const orderId = param(params.orderId);
  const paymentParam = param(params.payment);

  const detailQuery = useMyOrder(orderId);
  const detail = detailQuery.data;
  const order = detail?.order;
  const eventQuery = useEvent(order?.eventId);
  const event = eventQuery.data;

  const [paymentReturn, setPaymentReturn] = useState(paymentParam === 'return');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const quote = useRefundQuote(orderId, cancelOpen && order?.status === 'CONFIRMED');
  const cancel = useCancelOrder(orderId);
  const seconds = useCountdown(order?.status === 'PENDING_PAYMENT' ? order.expiresAt : null);
  const queryClient = useQueryClient();
  const orderStatusValue = order?.status;

  useEffect(() => {
    if (orderStatusValue !== 'CONFIRMED') return;
    void queryClient.invalidateQueries({ queryKey: ['tickets', 'my'] });
    void queryClient.invalidateQueries({ queryKey: ['orders', 'my'] });
  }, [orderStatusValue, queryClient]);

  const goBack = () => (router.canGoBack() ? router.back() : router.replace(att.orders));
  const openCheckout = () => {
    const url = detail?.payment?.checkoutUrl;
    if (!url) return;
    void Linking.openURL(url).catch(() => undefined);
    setPaymentReturn(true);
  };

  if (detailQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <View className="flex-row items-center gap-3">
          <BackButton onPress={goBack} />
          <Skeleton className="h-7 w-40" />
        </View>
        <Skeleton className="h-24 rounded-card" />
        <Skeleton className="h-44 rounded-card" />
        <Skeleton className="h-40 rounded-card" />
      </Screen>
    );
  }

  if (detailQuery.isError || !order) {
    const error = detailQuery.isError ? toNetworkError(detailQuery.error) : null;
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <View className="flex-row items-center gap-3">
          <BackButton onPress={goBack} />
          <Text className="text-title text-foreground">Đơn hàng</Text>
        </View>
        <Card className="gap-3 py-6">
          <CardContent className="items-center gap-2 px-6">
            <Text className="text-center text-section text-foreground">
              Không mở được đơn hàng
            </Text>
            <Text className="text-center text-body text-muted-foreground">
              {error?.status === 404
                ? 'Đơn không tồn tại hoặc thuộc tài khoản khác.'
                : (error?.message ?? 'Thử lại sau ít phút.')}
            </Text>
            <Button
              variant="secondary"
              className="mt-1 min-h-12"
              onPress={() => void detailQuery.refetch()}>
              <Text>Thử lại</Text>
            </Button>
          </CardContent>
        </Card>
      </Screen>
    );
  }

  const state = orderStatus(order.status);
  const quoteError = quote.isError ? toNetworkError(quote.error) : null;
  const cancelError = cancel.isError ? toNetworkError(cancel.error) : null;
  const canPay = order.status === 'PENDING_PAYMENT' && Boolean(detail?.payment?.checkoutUrl);
  const canCancel =
    order.status === 'PENDING_PAYMENT' ||
    order.status === 'PENDING' ||
    order.status === 'CONFIRMED';
  const failureVisible =
    Boolean(order.failureCode) &&
    order.status !== 'CONFIRMED' &&
    order.failureCode !== 'USER_CANCELLED' &&
    order.failureCode !== 'PAYMENT_EXPIRED';

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <View className="flex-row items-center gap-3">
        <BackButton onPress={goBack} />
        <Text className="flex-1 text-title text-foreground">Đơn hàng</Text>
        <BadgeTone label={state.label} tone={state.tone} />
      </View>

      {event ? (
        <Card className="gap-3 py-4">
          <CardContent className="gap-2 px-4">
            <Text className="text-section text-foreground">{event.name}</Text>
            <View className="flex-row items-center gap-2">
              <Icon as={MapPinIcon} className="size-4 text-muted-foreground" />
              <Text className="flex-1 text-label text-muted-foreground">{event.venue}</Text>
            </View>
            <View className="flex-row items-center gap-2">
              <Icon as={CalendarDaysIcon} className="size-4 text-muted-foreground" />
              <Text className="flex-1 text-label text-muted-foreground">
                {formatRange(event.startTime, event.endTime)}
              </Text>
            </View>
          </CardContent>
        </Card>
      ) : null}

      {notice ? <Notice tone="success" message={notice} /> : null}

      {order.status === 'PENDING_PAYMENT' ? (
        paymentReturn ? (
          <Notice
            tone="info"
            title="Đang xác nhận thanh toán"
            message={`Giữ chỗ còn ${formatCountdown(seconds)}. Hệ thống tự kiểm tra mỗi 5 giây.`}
          />
        ) : (
          <Notice
            tone="warning"
            title={`Giữ chỗ còn ${formatCountdown(seconds)}`}
            message="Thanh toán trước khi đồng hồ về 00:00, nếu không đơn sẽ tự huỷ và nhả chỗ."
          />
        )
      ) : null}

      {order.status === 'REFUND_PENDING' ? (
        <Notice
          tone="warning"
          title="Đang chờ hoàn tiền"
          message="Ban tổ chức xử lý hoàn tiền và xác nhận trên đơn hàng này."
        />
      ) : null}

      {failureVisible ? (
        <Notice
          tone="error"
          title="Đơn gặp lỗi khi xử lý"
          message={`Mã lỗi ${order.failureCode}.`}
        />
      ) : null}

      <Card className="gap-3 py-4">
        <CardHeader className="gap-1 px-4">
          <CardTitle className="text-section">Thanh toán</CardTitle>
          <CardDescription>
            {order.totalAmount === 0 ? 'Miễn phí' : paymentMethodLabel(order.paymentMethod)} ·{' '}
            {formatMoney(order.totalAmount)}
          </CardDescription>
        </CardHeader>
        <CardContent className="gap-3 px-4">
          <View className="gap-1">
            <DetailRow label="Số vé" value={String(order.quantity)} />
            <DetailRow label="Nguồn" value={orderSourceLabel(order.source)} />
            <DetailRow label="Tạo lúc" value={formatDateTime(order.createdAt)} />
            {order.expiresAt && order.status === 'PENDING_PAYMENT' ? (
              <DetailRow label="Hết hạn" value={formatDateTime(order.expiresAt)} />
            ) : null}
            {order.refundAmount != null ? (
              <DetailRow label="Đã hoàn" value={formatMoney(order.refundAmount)} />
            ) : null}
            {order.refundedAt ? (
              <DetailRow label="Hoàn lúc" value={formatDateTime(order.refundedAt)} />
            ) : null}
            {order.refundReference ? (
              <DetailRow label="Mã giao dịch" value={order.refundReference} />
            ) : null}
            {order.refundNote ? <DetailRow label="Ghi chú" value={order.refundNote} /> : null}
          </View>

          {canPay ? (
            <Button size="lg" className="min-h-14 w-full" onPress={openCheckout}>
              <Icon as={ExternalLinkIcon} className="size-4" />
              <Text>Thanh toán ngay</Text>
            </Button>
          ) : null}

          {canCancel ? (
            <Button
              variant="secondary"
              className="min-h-12 w-full"
              onPress={() => {
                setNotice(null);
                setCancelOpen(true);
              }}>
              <Text>{order.status === 'CONFIRMED' ? 'Huỷ & hoàn vé' : 'Huỷ đơn'}</Text>
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card className="gap-3 py-4">
        <CardHeader className="gap-1 px-4">
          <CardTitle className="text-section">Vé trong đơn</CardTitle>
          <CardDescription>{order.tickets.length} vé</CardDescription>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {order.tickets.length === 0 ? (
            <Text className="text-body text-muted-foreground">
              Vé được phát hành sau khi thanh toán.
            </Text>
          ) : (
            order.tickets.map((ticket) => {
              const ticketState = ticketStatus(ticket.status);
              return (
                <View key={ticket.id} className="gap-2 rounded-control bg-secondary px-3 py-2">
                  <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1 gap-0.5">
                      <Text className="font-mono text-label font-semibold text-foreground">
                        {ticket.id.slice(0, 12)}
                      </Text>
                      {ticket.holderName ? (
                        <Text className="text-label text-muted-foreground">
                          Người nhận: {ticket.holderName}
                          {ticket.holderEmail ? ` · ${ticket.holderEmail}` : ''}
                        </Text>
                      ) : null}
                      <Text className="text-label text-muted-foreground">
                        {ticket.checkedInAt
                          ? `Đã soát ${formatDateTime(ticket.checkedInAt)}`
                          : 'Chưa soát'}
                      </Text>
                    </View>
                    <BadgeTone label={ticketState.label} tone={ticketState.tone} />
                  </View>
                  {ticket.status === 'PAID' || ticket.status === 'CHECKED_IN' ? (
                    <Button
                      className="min-h-12 self-start"
                      accessibilityLabel={`Mở vé ${ticket.id.slice(0, 12)}`}
                      onPress={() => router.push(att.ticket(ticket.id, order.eventId))}>
                      <Icon as={TicketIcon} className="size-4" />
                      <Text>Mở vé</Text>
                    </Button>
                  ) : null}
                </View>
              );
            })
          )}
        </CardContent>
      </Card>

      <ModalSheet
        visible={cancelOpen}
        title={order.status === 'CONFIRMED' ? 'Huỷ và hoàn vé?' : 'Huỷ đơn?'}
        onClose={() => {
          if (!cancel.isPending) setCancelOpen(false);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              className="min-h-12 flex-1"
              disabled={cancel.isPending}
              onPress={() => setCancelOpen(false)}>
              <Text>Giữ đơn</Text>
            </Button>
            <Button
              variant="destructive"
              className="min-h-12 flex-1"
              disabled={cancel.isPending || (order.status === 'CONFIRMED' && !quote.data)}
              onPress={() => {
                cancel.mutate(undefined, {
                  onSuccess: () => {
                    setCancelOpen(false);
                    setNotice('Đã cập nhật đơn hàng.');
                  },
                });
              }}>
              <Text>{cancel.isPending ? 'Đang xử lý…' : 'Xác nhận huỷ'}</Text>
            </Button>
          </>
        }>
        <Text className="text-body text-muted-foreground">
          {order.status === 'CONFIRMED'
            ? 'Hệ thống tính mức hoàn theo thời điểm huỷ so với giờ khai mạc. Vé sẽ bị khoá ngay.'
            : 'Chỗ đang giữ sẽ được nhả về cho khách khác.'}
        </Text>

        {order.status === 'CONFIRMED' ? (
          quote.isLoading ? (
            <Skeleton className="h-16 w-full rounded-control" />
          ) : quote.data ? (
            <View className="gap-1 rounded-control bg-secondary p-3">
              <Text className="text-body text-foreground">
                Mức hoàn: {quote.data.percent}% · {formatMoney(quote.data.amount)}
              </Text>
              <Text className="text-label text-muted-foreground">
                Sự kiện bắt đầu {formatDateTime(quote.data.eventStartTime)}. Tiền về tài khoản trong
                3–7 ngày làm việc.
              </Text>
            </View>
          ) : (
            <Notice
              tone="error"
              title="Chưa tính được mức hoàn"
              message={quoteError?.message ?? 'Thử lại sau.'}
            />
          )
        ) : null}

        {cancelError ? (
          <Notice
            tone="error"
            title="Không huỷ được đơn"
            message={cancelError.message}
          />
        ) : null}
      </ModalSheet>
    </Screen>
  );
}
