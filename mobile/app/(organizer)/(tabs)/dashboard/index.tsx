import { useRouter } from 'expo-router';
import {
  CalendarDaysIcon,
  CalendarPlusIcon,
  QrCodeIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  ScanLineIcon,
  TicketIcon,
} from 'lucide-react-native';
import { View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import {
  useCheckinStats,
  useOrganizerEventScope,
  useSessionStats,
} from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { ActionRow, DetailRow, StatTile } from '@/components/data-display';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingBlock } from '@/components/loading-state';
import { StatusPill } from '@/components/status-pill';
import { EventPicker } from '@/features/organizer/components';
import {
  EVENT_PHASE,
  eventPhase,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRange,
  formatTime,
  gameStatus,
} from '@/features/organizer/format';
import { org, rememberStaffEvent } from '@/features/organizer/navigation';

export default function OrganizerDashboardScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const { events, eventsQuery, eventId, select, selectedEvent, ready } = useOrganizerEventScope();
  const statsQuery = useCheckinStats(eventId);
  const stats = statsQuery.data;
  const session =
    selectedEvent?.sessions.find((item) => item.isLive) ?? selectedEvent?.sessions[0] ?? null;
  const sessionStatsQuery = useSessionStats(session?.id);
  const sessionStats = sessionStatsQuery.data;
  const canCreate = user?.role === 'ORGANIZER';

  async function openUtility(target: 'scanner' | 'sync') {
    await rememberStaffEvent(selectedEvent);
    router.push(target === 'scanner' ? org.scanner : org.sync);
  }

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Tổng quan"
        right={
          <Button
            variant="secondary"
            accessibilityLabel="Mở danh sách sự kiện"
            onPress={() => router.navigate(org.events)}>
            <Icon as={CalendarDaysIcon} className="size-4" />
            <Text>Sự kiện</Text>
          </Button>
        }
      />

      {eventsQuery.isError ? (
        <ErrorState variant="card"
          title="Không tải được danh sách sự kiện"
          error={eventsQuery.error}
          onRetry={() => void eventsQuery.refetch()}
        />
      ) : (
        <EventPicker
          events={events}
          eventId={eventId}
          onSelect={select}
          loading={eventsQuery.isLoading || !ready}
        />
      )}

      {!eventsQuery.isLoading && !eventsQuery.isError && events.length === 0 ? (
        <EmptyState
          icon={CalendarPlusIcon}
          title="Chưa có sự kiện nào"
          description={
            canCreate
              ? 'Tạo sự kiện đầu tiên để mở bán vé, phân công đội ngũ và theo dõi check-in.'
              : 'Ban tổ chức chưa tạo sự kiện cho tài khoản này.'
          }
          actionLabel={canCreate ? 'Tạo sự kiện' : undefined}
          onAction={canCreate ? () => router.push(org.newEvent) : undefined}
        />
      ) : null}

      {eventId && !stats && statsQuery.isLoading ? (
        <View className="gap-3">
          <LoadingBlock rows={2} />
        </View>
      ) : null}

      {statsQuery.isError ? (
        <ErrorState variant="card"
          title="Không tải được số liệu soát vé"
          error={statsQuery.error}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : null}

      {selectedEvent ? (
        <Card>
          <CardContent className="gap-2 p-4">
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="flex-1 text-section text-foreground">{selectedEvent.name}</Text>
              <StatusPill
                label={EVENT_PHASE[eventPhase(selectedEvent)].label}
                tone={EVENT_PHASE[eventPhase(selectedEvent)].tone}
              />
            </View>
            <Text className="text-label text-muted-foreground">{selectedEvent.venue}</Text>
            <Text className="text-label text-muted-foreground">
              {formatRange(selectedEvent.startTime, selectedEvent.endTime)}
            </Text>
            <Text className="text-label text-muted-foreground">
              Sức chứa {formatNumber(selectedEvent.maxCapacity)} · đã giữ chỗ{' '}
              {formatNumber(selectedEvent.reservedCount)}
            </Text>
            <Button
              variant="secondary"
              className="mt-1 self-stretch"
              onPress={() => router.push(org.event(selectedEvent.id))}>
              <Text>Chi tiết sự kiện</Text>
            </Button>
          </CardContent>
        </Card>
      ) : null}

      {stats ? (
        <View className="gap-3">
          <View className="flex-row gap-3">
            <StatTile
              label="Vé đã bán"
              value={formatNumber(stats.tickets.total)}
              hint={`${formatNumber(stats.orders.soldTickets)} vé đã phát hành`}
            />
            <StatTile
              label="Đã soát"
              value={formatNumber(stats.tickets.checkedIn)}
              hint={`${formatPercent(stats.tickets.checkedIn, stats.tickets.total)} tổng vé`}
              valueClassName="text-primary"
            />
          </View>
          <View className="flex-row gap-3">
            <StatTile
              label="Còn lại"
              value={formatNumber(stats.tickets.remaining)}
              hint="Vé chưa qua cổng"
            />
            <StatTile
              label="Lượt soát gần nhất"
              value={stats.lastCheckinAt ? formatTime(stats.lastCheckinAt) : 'Chưa có'}
              hint={
                stats.lastCheckinAt ? formatDate(stats.lastCheckinAt) : 'Chưa ghi nhận lượt nào'
              }
            />
          </View>
          <View className="flex-row gap-3">
            <StatTile label="Tổng đơn" value={formatNumber(stats.orders.total)} />
            <StatTile
              label="Đã xác nhận"
              value={formatNumber(stats.orders.confirmed)}
              valueClassName="text-success"
            />
          </View>
          <View className="flex-row gap-3">
            <StatTile
              label="Đang xử lý"
              value={formatNumber(stats.orders.pending)}
              valueClassName="text-warning"
            />
            <StatTile
              label="Thất bại"
              value={formatNumber(stats.orders.failed)}
              valueClassName="text-destructive-strong"
            />
          </View>

          {stats.byGate.length > 0 ? (
            <View className="flex-row flex-wrap items-center gap-2">
              <Text className="text-label uppercase text-muted-foreground">Theo cổng</Text>
              {stats.byGate.map((row) => (
                <Badge key={row.gate} variant="secondary" className="bg-secondary">
                  <Text>
                    {row.gate} · {formatNumber(row.count)}
                  </Text>
                </Badge>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}

      {selectedEvent ? (
        <Card>
          <CardHeader className="px-4">
            <CardTitle className="text-section">Phiên đang diễn ra</CardTitle>
          </CardHeader>
          <CardContent className="gap-3 px-4">
            {!session ? (
              <>
                <Text className="text-label text-muted-foreground">
                  Sự kiện chưa có phiên nào.
                </Text>
                <Button
                  variant="secondary"
                  className="min-h-12 self-stretch"
                  onPress={() => router.push(org.eventSessions(selectedEvent.id))}>
                  <Text>Thêm phiên</Text>
                </Button>
              </>
            ) : (
              <>
                <View className="gap-0.5">
                  <Text className="text-body font-medium text-foreground">{session.title}</Text>
                  <Text className="text-label text-muted-foreground">
                    {session.speaker} · {session.isLive ? 'Đang live' : 'Chưa live'}
                  </Text>
                </View>
                {sessionStatsQuery.isLoading ? <LoadingBlock rows={1} /> : null}
                {sessionStatsQuery.isError ? (
                  <Text className="text-label text-destructive-strong">
                    {toNetworkError(sessionStatsQuery.error).message}
                  </Text>
                ) : null}
                {sessionStats ? (
                  <View className="gap-1">
                    <DetailRow
                      label="Câu hỏi"
                      value={formatNumber(sessionStats.questions.total)}
                    />
                    {sessionStats.questions.topQuestion ? (
                      <Text className="text-label text-muted-foreground" numberOfLines={2}>
                        Nổi bật: {sessionStats.questions.topQuestion.content}
                      </Text>
                    ) : null}
                    <DetailRow
                      label="Poll đang mở"
                      value={
                        sessionStats.activePoll
                          ? `${sessionStats.activePoll.title} · ${formatNumber(sessionStats.activePoll.totalVotes)} lượt`
                          : 'Không có'
                      }
                    />
                    <DetailRow
                      label="Quiz"
                      value={
                        sessionStats.game
                          ? `${gameStatus(sessionStats.game.status).label} · câu ${sessionStats.game.currentQuestionIndex + 1}/${sessionStats.game.totalQuestions}`
                          : 'Chưa mở'
                      }
                    />
                  </View>
                ) : null}
                <Button
                  className="min-h-12"
                  onPress={() => router.push(org.engagement(session.id))}>
                  <Text>Điều khiển tương tác</Text>
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      ) : null}

      {selectedEvent ? (
        <Card>
          <CardHeader className="px-4">
            <CardTitle className="text-section">Thao tác nhanh</CardTitle>
          </CardHeader>
          <CardContent className="gap-2 px-4">
            <ActionRow
              icon={TicketIcon}
              title="Danh sách vé"
              description="Tra cứu vé, mở mã QR và lịch sử soát"
              onPress={() => router.navigate(org.tickets)}
            />
            <ActionRow
              icon={ScanLineIcon}
              title="Theo dõi check-in"
              description="Lượt soát theo thời gian thực và theo cổng"
              onPress={() => router.navigate(org.checkins)}
            />
            <ActionRow
              icon={QrCodeIcon}
              title="Mở máy quét"
              description="Quét QR tại cổng cho sự kiện đang chọn"
              onPress={() => void openUtility('scanner')}
            />
            <ActionRow
              icon={RefreshCwIcon}
              title="Đồng bộ offline"
              description="Đẩy lượt soát đã lưu trên thiết bị lên máy chủ"
              onPress={() => void openUtility('sync')}
            />
            <ActionRow
              icon={ReceiptTextIcon}
              title="Đơn hàng"
              description="Trạng thái thanh toán và đối soát đơn"
              onPress={() => router.push(org.orders)}
            />
            <ActionRow
              icon={CalendarPlusIcon}
              title="Quản lý sự kiện"
              description="Phòng, phiên, loại vé, đội ngũ và lời mời"
              onPress={() => router.navigate(org.events)}
            />
          </CardContent>
        </Card>
      ) : null}

      {events.length > 0 ? (
        <Card>
          <CardHeader className="px-4">
            <CardTitle className="text-section">Sự kiện của bạn</CardTitle>
          </CardHeader>
          <CardContent className="gap-2 px-4">
            {events.map((event) => {
              const phase = eventPhase(event);
              const isSelected = event.id === eventId;
              return (
                <View
                  key={event.id}
                  className={`gap-2 rounded-control px-3 py-2 ${isSelected ? 'bg-primary/10' : 'bg-secondary'}`}>
                  <View className="flex-row items-start gap-2">
                    <View className="flex-1 gap-0.5">
                      <Text className="text-body font-medium text-foreground">{event.name}</Text>
                      <Text className="text-label text-muted-foreground">
                        {event.venue} · {formatDateTime(event.startTime)}
                      </Text>
                    </View>
                    <StatusPill label={EVENT_PHASE[phase].label} tone={EVENT_PHASE[phase].tone} />
                  </View>
                  <View className="flex-row gap-2">
                    <Button
                      variant="secondary"
                      className="min-h-11 flex-1 bg-card"
                      accessibilityLabel={`Chọn sự kiện ${event.name}`}
                      disabled={isSelected}
                      onPress={() => select(event.id)}>
                      <Text>{isSelected ? 'Đang chọn' : 'Chọn'}</Text>
                    </Button>
                    <Button
                      variant="secondary"
                      className="min-h-11 flex-1 bg-card"
                      accessibilityLabel={`Mở sự kiện ${event.name}`}
                      onPress={() => router.push(org.event(event.id))}>
                      <Text>Mở</Text>
                    </Button>
                  </View>
                </View>
              );
            })}
          </CardContent>
        </Card>
      ) : null}
    </Screen>
  );
}
