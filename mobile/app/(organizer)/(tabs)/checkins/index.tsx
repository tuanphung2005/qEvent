import { useRouter } from 'expo-router';
import { RefreshCwIcon, ScanLineIcon, SearchIcon } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useCheckinFeed, useCheckinStats, useOrganizerEventScope } from '@/features/organizer/api';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FilterChips } from '@/components/filter-chips';
import { LoadingBlock } from '@/components/loading-state';
import { StatusPill } from '@/components/status-pill';
import { EventPicker } from '@/features/organizer/components';
import {
  formatDateTime,
  formatNumber,
  formatPercent,
  formatTime,
  syncStatus,
  ticketStatus,
  truncateId,
} from '@/features/organizer/format';
import { org, rememberStaffEvent } from '@/features/organizer/navigation';

export default function OrganizerCheckinsScreen() {
  const router = useRouter();
  const { events, eventsQuery, eventId, select, selectedEvent, ready } = useOrganizerEventScope();
  const [gate, setGate] = useState('');
  const feedQuery = useCheckinFeed(eventId, gate);
  const statsQuery = useCheckinStats(eventId);
  const checkins = useMemo(() => feedQuery.data?.checkins ?? [], [feedQuery.data]);
  const stats = statsQuery.data;

  const gates = useMemo(() => {
    const fromStats = (stats?.byGate ?? []).map((row) => row.gate);
    const fromFeed = checkins
      .map((row) => row.deviceId)
      .filter((value): value is string => Boolean(value));
    return [...new Set([...fromStats, ...fromFeed, ...(gate ? [gate] : [])])];
  }, [stats, checkins, gate]);

  const gateOptions = [
    { value: '', label: 'Mọi cổng' },
    ...gates.map((value) => ({ value, label: value })),
  ];

  async function openUtility(target: 'scanner' | 'sync') {
    await rememberStaffEvent(selectedEvent);
    router.push(target === 'scanner' ? org.scanner : org.sync);
  }

  const refresh = () => {
    void feedQuery.refetch();
    void statsQuery.refetch();
  };

  if (!eventId) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader
          title="Check-in"
          subtitle="Chọn sự kiện để theo dõi lượt soát và số vé còn lại."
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
            icon={ScanLineIcon}
            title="Chưa có sự kiện nào"
            description="Tạo sự kiện trước khi theo dõi check-in."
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
        title="Check-in"
        subtitle={selectedEvent?.name}
        right={
          <Button
            variant="secondary"
            accessibilityLabel="Làm mới số liệu check-in"
            onPress={refresh}>
            <Icon as={RefreshCwIcon} className="size-4" />
            <Text>Làm mới</Text>
          </Button>
        }
      />

      <EventPicker
        events={events}
        eventId={eventId}
        onSelect={(next) => {
          select(next);
          setGate('');
        }}
        loading={eventsQuery.isLoading || !ready}
      />

      <View className="flex-row gap-2">
        <Button
          className="min-h-12 flex-1"
          accessibilityLabel="Mở máy quét"
          onPress={() => void openUtility('scanner')}>
          <Icon as={SearchIcon} className="size-4" />
          <Text>Quét vé</Text>
        </Button>
        <Button
          variant="secondary"
          className="min-h-12 flex-1"
          accessibilityLabel="Mở đồng bộ offline"
          onPress={() => void openUtility('sync')}>
          <Icon as={RefreshCwIcon} className="size-4" />
          <Text>Đồng bộ</Text>
        </Button>
      </View>

      {statsQuery.isLoading ? <LoadingBlock rows={2} /> : null}

      {statsQuery.isError ? (
        <ErrorState variant="card"
          title="Không tải được số liệu soát vé"
          error={statsQuery.error}
          onRetry={() => void statsQuery.refetch()}
        />
      ) : null}

      {stats ? (
        <View className="gap-3">
          <View className="flex-row gap-3">
            <Card className="flex-1">
              <CardContent className="gap-1 p-3">
                <Text className="text-label uppercase text-muted-foreground">Đã soát</Text>
                <Text className="text-title tabular-nums text-primary">
                  {formatNumber(stats.tickets.checkedIn)}
                </Text>
                <Text className="text-label text-muted-foreground">
                  {formatPercent(stats.tickets.checkedIn, stats.tickets.total)} tổng vé
                </Text>
              </CardContent>
            </Card>
            <Card className="flex-1">
              <CardContent className="gap-1 p-3">
                <Text className="text-label uppercase text-muted-foreground">Tổng vé</Text>
                <Text className="text-title tabular-nums text-foreground">
                  {formatNumber(stats.tickets.total)}
                </Text>
                <Text className="text-label text-muted-foreground">
                  {formatNumber(stats.tickets.remaining)} còn lại
                </Text>
              </CardContent>
            </Card>
          </View>
          <View className="flex-row gap-3">
            <Card className="flex-1">
              <CardContent className="gap-1 p-3">
                <Text className="text-label uppercase text-muted-foreground">Đơn chờ</Text>
                <Text className="text-title tabular-nums text-warning">
                  {formatNumber(stats.orders.pending)}
                </Text>
                <Text className="text-label text-muted-foreground">
                  {formatNumber(stats.orders.confirmed)} đã xác nhận
                </Text>
              </CardContent>
            </Card>
            <Card className="flex-1">
              <CardContent className="gap-1 p-3">
                <Text className="text-label uppercase text-muted-foreground">Lượt gần nhất</Text>
                <Text className="text-body text-foreground">
                  {stats.lastCheckinAt ? formatTime(stats.lastCheckinAt) : 'Chưa có'}
                </Text>
                <Text className="text-label text-muted-foreground">
                  {stats.lastCheckinAt ? formatDateTime(stats.lastCheckinAt) : 'Chưa ghi nhận'}
                </Text>
              </CardContent>
            </Card>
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

      <FilterChips
        label="Lọc lượt soát theo cổng"
        options={gateOptions}
        value={gate}
        onChange={setGate}
      />

      <Card>
        <CardHeader className="px-4">
          <CardTitle className="text-section">Lượt soát gần nhất</CardTitle>
        </CardHeader>
        <CardContent className="gap-2 px-4">
          {feedQuery.isLoading ? <LoadingBlock rows={3} /> : null}

          {feedQuery.isError ? (
            <ErrorState variant="card"
              title="Không tải được lượt soát"
              error={feedQuery.error}
              onRetry={() => void feedQuery.refetch()}
            />
          ) : null}

          {!feedQuery.isLoading && !feedQuery.isError && checkins.length === 0 ? (
            <EmptyState
              icon={ScanLineIcon}
              title="Chưa có lượt soát nào"
              description={
                gate
                  ? 'Cổng này chưa ghi nhận lượt soát. Chọn cổng khác hoặc mở máy quét.'
                  : 'Mở máy quét ở cổng để bắt đầu ghi nhận lượt vào.'
              }
              actionLabel="Mở quét vé"
              onAction={() => void openUtility('scanner')}
            />
          ) : null}

          {checkins.map((row) => {
            const sync = syncStatus(row.syncStatus);
            const ticketState = ticketStatus(row.ticketStatus);
            return (
              <View key={row.id} className="gap-2 rounded-control bg-secondary px-3 py-2">
                <View className="flex-row items-start gap-2">
                  <View className="flex-1 gap-0.5">
                    <Text className="text-body font-medium text-foreground">
                      {row.attendee.fullName}
                    </Text>
                    <Text className="text-label text-muted-foreground">{row.attendee.email}</Text>
                  </View>
                  <Text className="text-label text-muted-foreground">
                    {formatTime(row.scannedAt)}
                  </Text>
                </View>
                <View className="flex-row flex-wrap items-center gap-2">
                  <Button
                    variant="link"
                    className="min-h-11 px-0"
                    accessibilityLabel={`Xem vé ${truncateId(row.ticketId)}`}
                    onPress={() => router.push(org.ticket(row.ticketId))}>
                    <Text className="font-mono text-label">{truncateId(row.ticketId)}</Text>
                  </Button>
                  <Text className="text-label text-muted-foreground">
                    Cổng {row.deviceId ?? '—'}
                  </Text>
                </View>
                <View className="flex-row flex-wrap items-center gap-1">
                  <StatusPill label={sync.label} tone={sync.tone} />
                  <StatusPill label={ticketState.label} tone={ticketState.tone} />
                  {row.isOffline ? (
                    <Badge variant="secondary" className="bg-warning/15">
                      <Text className="text-warning">Ngoại tuyến</Text>
                    </Badge>
                  ) : null}
                </View>
              </View>
            );
          })}

          {checkins.length > 0 ? (
            <Text className="text-label text-muted-foreground">
              {formatNumber(checkins.length)} lượt gần nhất · mới nhất ở trên
            </Text>
          ) : null}
        </CardContent>
      </Card>
    </Screen>
  );
}
