import { useLocalSearchParams, useRouter } from 'expo-router';
import { CircleCheckIcon, CircleDashedIcon, ReceiptTextIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useApproveRefund, useStaffOrder } from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { DetailRow, StatTile } from '@/components/data-display';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { LoadingBlock } from '@/components/loading-state';
import { ModalSheet } from '@/components/modal-sheet';
import { Notice } from '@/components/notice';
import { StatusPill } from '@/components/status-pill';
import {
  eventErrorText,
  formatDateTime,
  formatMoney,
  formatNumber,
  orderStatus,
  paymentStatus,
  ticketStatus,
  truncateId,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { orderSourceLabel, paymentMethodLabel } from '@/lib/format';
import { goBack } from '@/lib/navigation';

export default function OrganizerOrderDetailScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ orderId?: string | string[] }>();
  const orderId = Array.isArray(params.orderId) ? params.orderId[0] : params.orderId;
  const orderQuery = useStaffOrder(orderId);
  const detail = orderQuery.data;
  const order = detail?.order;
  const transactions = detail?.transactions ?? [];
  const attendee = detail?.attendee;
  const approveRefund = useApproveRefund(orderId);

  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReference, setRefundReference] = useState('');
  const [refundNote, setRefundNote] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [refundError, setRefundError] = useState<string | null>(null);
  const back = () => goBack(org.orders);

  if (orderQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Chi tiết đơn" backLabel="Danh sách đơn" onBack={back} />
        <LoadingBlock rows={4} />
      </Screen>
    );
  }

  if (orderQuery.isError) {
    const apiError = toNetworkError(orderQuery.error);
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Chi tiết đơn" backLabel="Danh sách đơn" onBack={back} />
        {apiError.status === 404 ? (
          <EmptyState
            title="Không tìm thấy đơn hàng"
            description="Đơn có thể đã bị xoá hoặc mã đơn không đúng."
            actionLabel="Về danh sách đơn"
            onAction={back}
          />
        ) : (
          <ErrorState variant="card"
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
        <AppHeader title="Chi tiết đơn" backLabel="Danh sách đơn" onBack={back} />
        <EmptyState
          title="Không tìm thấy đơn hàng"
          description="Dữ liệu đơn hàng trống."
          actionLabel="Về danh sách đơn"
          onAction={back}
        />
      </Screen>
    );
  }

  const state = orderStatus(order.status);
  const refundedMessage = order.refundedAt
    ? [
        `Thời điểm: ${formatDateTime(order.refundedAt)}`,
        order.refundReference ? `Mã giao dịch: ${order.refundReference}` : null,
        order.refundNote ? `Ghi chú: ${order.refundNote}` : null,
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  async function submitRefund() {
    if (!refundReference.trim()) return;
    setRefundError(null);
    setNotice(null);
    try {
      await approveRefund.mutateAsync({
        reference: refundReference.trim(),
        note: refundNote.trim() || undefined,
      });
      setRefundOpen(false);
      setRefundReference('');
      setRefundNote('');
      setNotice('Đã duyệt hoàn tiền.');
    } catch (error) {
      setRefundError(eventErrorText(toNetworkError(error)));
    }
  }

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Chi tiết đơn"
        subtitle={`${order.quantity} vé · ${formatMoney(order.totalAmount)}`}
        backLabel="Danh sách đơn"
        onBack={back}
      />

      <View className="flex-row flex-wrap items-center gap-2">
        <Text selectable className="break-all font-mono text-label text-foreground">
          {order.id}
        </Text>
        <StatusPill label={state.label} tone={state.tone} />
      </View>

      {notice ? <Notice tone="success" message={notice} /> : null}

      {order.failureCode ? (
        <Notice
          tone="error"
          title="Đơn gặp lỗi khi xử lý"
          message={`Mã lỗi ${order.failureCode}. Vé của đơn này có thể chưa dùng được để soát.`}
        />
      ) : null}

      {order.refundedAt ? (
        <Notice
          tone="success"
          title={`Đã hoàn tiền ${formatMoney(order.refundAmount ?? 0)}`}
          message={refundedMessage}
        />
      ) : null}

      {order.status === 'REFUND_PENDING' ? (
        <View className="gap-2">
          <Notice
            tone="warning"
            title="Đang chờ hoàn tiền thủ công"
            message="Với PayOS, ban tổ chức chuyển khoản cho khách, sau đó nhập mã giao dịch và xác nhận."
          />
          {user?.role === 'ORGANIZER' ? (
            <Button
              className="min-h-12 self-start"
              disabled={approveRefund.isPending}
              onPress={() => {
                setRefundError(null);
                setRefundOpen(true);
              }}>
              <Text>{approveRefund.isPending ? 'Đang duyệt…' : 'Duyệt hoàn tiền'}</Text>
            </Button>
          ) : null}
        </View>
      ) : null}

      <View className="flex-row gap-3">
        <StatTile
          label="Số vé"
          value={formatNumber(order.quantity)}
          hint={`${formatNumber(order.tickets.length)} đã phát hành`}
        />
        <StatTile label="Tổng tiền" value={formatMoney(order.totalAmount)} />
      </View>

      <Card>
        <CardHeader className="px-4">
          <CardTitle className="text-section">Thông tin đơn</CardTitle>
        </CardHeader>
        <CardContent className="gap-1 px-4">
          <DetailRow
            label="Trạng thái"
            value={<StatusPill label={state.label} tone={state.tone} />}
          />
          <DetailRow label="Nguồn" value={orderSourceLabel(order.source)} />
          <DetailRow label="Thanh toán" value={paymentMethodLabel(order.paymentMethod)} />
          <DetailRow label="Tạo lúc" value={formatDateTime(order.createdAt)} />
          <DetailRow
            label="Người mua"
            value={
              attendee ? `${attendee.fullName} · ${attendee.email}` : truncateId(order.userId)
            }
          />
          <DetailRow label="Loại vé" value={truncateId(order.ticketTypeId)} />
          <DetailRow label="Sự kiện" value={truncateId(order.eventId)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="px-4">
          <CardTitle className="text-section">Giao dịch thanh toán</CardTitle>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {transactions.length === 0 ? (
            <Text className="text-label text-muted-foreground">Chưa có giao dịch.</Text>
          ) : (
            transactions.map((transaction) => {
              const payment = paymentStatus(transaction.status);
              return (
                <View
                  key={transaction.id}
                  className="gap-1 rounded-control bg-secondary px-3 py-2">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-body font-medium text-foreground">
                      {transaction.provider}
                    </Text>
                    <StatusPill label={payment.label} tone={payment.tone} />
                  </View>
                  <Text className="font-mono text-label text-muted-foreground">
                    {transaction.gatewayTxnId ?? '—'}
                  </Text>
                  <Text className="text-label text-muted-foreground">
                    {formatMoney(transaction.amount)}
                    {transaction.paidAt
                      ? ` · Đã trả ${formatDateTime(transaction.paidAt)}`
                      : ''}
                  </Text>
                  {transaction.refundedAt ? (
                    <Text className="text-label text-muted-foreground">
                      Hoàn {formatMoney(transaction.refundAmount ?? 0)} ·{' '}
                      {formatDateTime(transaction.refundedAt)}
                    </Text>
                  ) : null}
                </View>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card>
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

      <Card>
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
              const recipient = ticket.holderName ?? attendee?.fullName;
              const recipientEmail = ticket.holderEmail ?? attendee?.email;
              return (
                <View
                  key={ticket.id}
                  className="gap-2 rounded-control bg-secondary px-3 py-2">
                  <View className="flex-row items-start gap-2">
                    <View className="flex-1 gap-0.5">
                      <Text className="font-mono text-label font-semibold text-foreground">
                        {truncateId(ticket.id)}
                      </Text>
                      {recipient ? (
                        <Text className="text-label text-muted-foreground">
                          Người nhận: {recipient}
                          {recipientEmail ? ` · ${recipientEmail}` : ''}
                        </Text>
                      ) : null}
                      <Text className="text-label text-muted-foreground">
                        {ticket.checkedInAt
                          ? `Đã soát ${formatDateTime(ticket.checkedInAt)}`
                          : 'Chưa qua cổng'}
                      </Text>
                    </View>
                    <StatusPill label={ticketState.label} tone={ticketState.tone} />
                  </View>
                  <Button
                    className="min-h-12 self-stretch"
                    accessibilityLabel={`Xem vé ${truncateId(ticket.id)}`}
                    onPress={() => router.push(org.ticket(ticket.id))}>
                    <Text>Xem vé</Text>
                  </Button>
                </View>
              );
            })
          )}
        </CardContent>
      </Card>

      <ModalSheet
        visible={refundOpen}
        title="Xác nhận đã chuyển khoản hoàn tiền"
        onClose={() => {
          if (!approveRefund.isPending) setRefundOpen(false);
        }}
        footer={
          <>
            <Button
              variant="secondary"
              className="min-h-12 flex-1"
              disabled={approveRefund.isPending}
              onPress={() => setRefundOpen(false)}>
              <Text>Huỷ</Text>
            </Button>
            <Button
              className="min-h-12 flex-1"
              disabled={!refundReference.trim() || approveRefund.isPending}
              onPress={() => void submitRefund()}>
              <Text>{approveRefund.isPending ? 'Đang duyệt…' : 'Xác nhận đã chuyển'}</Text>
            </Button>
          </>
        }>
        <Text className="text-body text-muted-foreground">
          Chỉ xác nhận sau khi tiền đã tới tài khoản khách. Mã giao dịch được lưu vào đơn để đối
          soát.
        </Text>
        <Field label="Mã giao dịch chuyển khoản">
          <Input
            accessibilityLabel="Mã giao dịch chuyển khoản"
            placeholder="Ví dụ: VCB-123456"
            value={refundReference}
            onChangeText={setRefundReference}
            editable={!approveRefund.isPending}
          />
        </Field>
        <Field label="Ghi chú (tuỳ chọn)">
          <Input
            accessibilityLabel="Ghi chú hoàn tiền"
            placeholder="Thông tin thêm cho kế toán"
            value={refundNote}
            onChangeText={setRefundNote}
            editable={!approveRefund.isPending}
          />
        </Field>
        {refundError ? (
          <Notice tone="error" title="Chưa duyệt được hoàn tiền" message={refundError} />
        ) : null}
      </ModalSheet>
    </Screen>
  );
}
