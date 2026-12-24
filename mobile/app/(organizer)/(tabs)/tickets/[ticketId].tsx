import { useLocalSearchParams, useRouter } from 'expo-router';
import { QrCodeIcon, ScanLineIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { QrCountdown } from '@/features/tickets/components/qr-countdown';
import { TicketQr } from '@/features/tickets/components/ticket-qr';
import { useStaffTicket, useTicketQrToken, type QrTokenData } from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { DetailRow } from '@/components/data-display';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingBlock } from '@/components/loading-state';
import { Notice } from '@/components/notice';
import { StatusPill } from '@/components/status-pill';
import {
  eventErrorText,
  formatDateTime,
  formatMoney,
  formatNumber,
  orderStatus,
  syncStatus,
  ticketStatus,
  truncateId,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

export default function OrganizerTicketDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ ticketId?: string | string[] }>();
  const ticketId = Array.isArray(params.ticketId) ? params.ticketId[0] : params.ticketId;
  const ticketQuery = useStaffTicket(ticketId);
  const qrMutation = useTicketQrToken(ticketId);
  const [qr, setQr] = useState<QrTokenData | null>(null);
  const detail = ticketQuery.data;
  const ticket = detail?.ticket;

  async function reveal() {
    try {
      const data = await qrMutation.mutateAsync();
      setQr(data);
    } catch {
      setQr(null);
    }
  }

  const back = () => goBack(org.tickets);

  if (ticketQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Chi tiết vé" backLabel="Danh sách vé" onBack={back} />
        <LoadingBlock rows={4} />
      </Screen>
    );
  }

  if (ticketQuery.isError) {
    const apiError = toNetworkError(ticketQuery.error);
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Chi tiết vé" backLabel="Danh sách vé" onBack={back} />
        {apiError.status === 404 ? (
          <EmptyState
            title="Không tìm thấy vé"
            description="Vé có thể đã bị huỷ hoặc mã vé không đúng."
            actionLabel="Về danh sách vé"
            onAction={back}
          />
        ) : (
          <ErrorState variant="card"
            title="Không tải được vé"
            error={ticketQuery.error}
            onRetry={() => void ticketQuery.refetch()}
          />
        )}
      </Screen>
    );
  }

  if (!ticket || !detail) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader title="Chi tiết vé" backLabel="Danh sách vé" onBack={back} />
        <EmptyState
          title="Không tìm thấy vé"
          description="Dữ liệu vé trống."
          actionLabel="Về danh sách vé"
          onAction={back}
        />
      </Screen>
    );
  }

  const state = ticketStatus(ticket.status);
  const qrError = qrMutation.isError ? toNetworkError(qrMutation.error) : null;

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Chi tiết vé"
        backLabel="Danh sách vé"
        onBack={back}
        right={
          <Button
            accessibilityLabel="Hiện mã QR của vé"
            disabled={qrMutation.isPending}
            onPress={() => void reveal()}>
            <Icon as={QrCodeIcon} className="size-4" />
            <Text>{qrMutation.isPending ? 'Đang tạo…' : qr ? 'Mã mới' : 'Hiện QR'}</Text>
          </Button>
        }
      />

      <View className="flex-row flex-wrap items-center gap-2">
        <Text selectable className="font-mono text-label text-foreground">
          {ticket.id}
        </Text>
        <StatusPill label={state.label} tone={state.tone} />
      </View>

      {qrError ? (
        <Notice
          tone="error"
          title="Chưa tạo được mã QR"
          message={
            qrError.status === 409
              ? `${eventErrorText(qrError)} Vé này không dùng được để vào cổng.`
              : eventErrorText(qrError)
          }
        />
      ) : null}

      {qr ? (
        <Card>
          <CardHeader className="px-4">
            <CardTitle className="text-section">Mã QR vào cổng</CardTitle>
          </CardHeader>
          <CardContent className="items-center gap-3 px-4">
            <TicketQr value={qr.qrToken} />
            <View className="w-full">
              <QrCountdown
                key={qr.expiresAt}
                expiresAt={qr.expiresAt}
                totalSeconds={qr.expiresIn}
                onExpire={() => setQr(null)}
              />
            </View>
            <Text className="text-center text-label text-muted-foreground">
              Mã tự ẩn sau {qr.expiresIn} giây. Không chụp màn hình hoặc chia sẻ mã này.
            </Text>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="items-center gap-2 p-4">
            <Icon as={QrCodeIcon} className="size-8 text-muted-foreground" />
            <Text className="text-center text-body text-foreground">
              Mã QR chỉ hiện khi bấm “Hiện QR” và hết hạn sau 30 giây.
            </Text>
            <Button
              variant="secondary"
              className="self-stretch"
              disabled={qrMutation.isPending}
              onPress={() => void reveal()}>
              <Text>{qrMutation.isPending ? 'Đang tạo…' : 'Hiện mã QR'}</Text>
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="px-4">
          <CardTitle className="text-section">Người sở hữu</CardTitle>
        </CardHeader>
        <CardContent className="gap-1 px-4">
          <Text className="text-body font-medium text-foreground">{ticket.attendee.fullName}</Text>
          <Text selectable className="text-label text-muted-foreground">
            {ticket.attendee.email}
          </Text>
          {ticket.holderName && ticket.holderName !== ticket.attendee.fullName ? (
            <DetailRow
              label="Người nhận vé"
              value={
                ticket.holderEmail
                  ? `${ticket.holderName} · ${ticket.holderEmail}`
                  : ticket.holderName
              }
            />
          ) : null}
          <DetailRow label="Phát hành" value={formatDateTime(ticket.createdAt)} />
          <DetailRow
            label="Check-in"
            value={ticket.checkedInAt ? formatDateTime(ticket.checkedInAt) : 'Chưa soát'}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="px-4">
          <CardTitle className="text-section">Đơn hàng</CardTitle>
        </CardHeader>
        <CardContent className="gap-1 px-4">
          <DetailRow
            label="Mã đơn"
            value={
              <Button
                variant="link"
                className="min-h-11 px-0"
                accessibilityLabel={`Mở đơn ${detail.order.id}`}
                onPress={() => router.push(org.order(detail.order.id))}>
                <Text className="font-mono text-label">{truncateId(detail.order.id)}</Text>
              </Button>
            }
          />
          <DetailRow label="Trạng thái" value={orderStatus(detail.order.status).label} />
          <DetailRow label="Số vé" value={formatNumber(detail.order.quantity)} />
          <DetailRow label="Tổng tiền" value={formatMoney(detail.order.totalAmount)} />
          <DetailRow label="Tạo lúc" value={formatDateTime(detail.order.createdAt)} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="px-4">
          <CardTitle className="text-section">Lịch sử soát vé</CardTitle>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {detail.checkinLogs.length === 0 ? (
            <View className="items-center gap-2 py-2">
              <Icon as={ScanLineIcon} className="size-6 text-muted-foreground" />
              <Text className="text-center text-label text-muted-foreground">
                Vé chưa được soát lần nào. Lượt soát sẽ xuất hiện ngay tại đây.
              </Text>
              <Button
                variant="secondary"
                className="min-h-11 self-stretch"
                onPress={() => router.push(org.scanner)}>
                <Text>Mở quét vé</Text>
              </Button>
            </View>
          ) : (
            detail.checkinLogs.map((log) => {
              const sync = syncStatus(log.syncStatus);
              return (
                <View key={log.id} className="gap-1 rounded-control bg-secondary px-3 py-2">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text className="text-body text-foreground">
                      {formatDateTime(log.scannedAt)}
                    </Text>
                    <StatusPill label={sync.label} tone={sync.tone} />
                  </View>
                  <Text className="text-label text-muted-foreground">
                    Cổng {log.deviceId ?? '—'} · {log.isOffline ? 'Ngoại tuyến' : 'Trực tuyến'}
                  </Text>
                  <Text className="text-label text-muted-foreground">
                    Người soát {truncateId(log.scannedBy)}
                  </Text>
                </View>
              );
            })
          )}
        </CardContent>
      </Card>

      <View className="flex-row items-center gap-2">
        <StatusPill
          label={orderStatus(ticket.orderStatus).label}
          tone={orderStatus(ticket.orderStatus).tone}
        />
        <Text className="text-label text-muted-foreground">
          Loại vé {truncateId(ticket.ticketTypeId)}
        </Text>
      </View>
    </Screen>
  );
}
