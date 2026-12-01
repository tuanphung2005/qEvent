import { useRouter } from 'expo-router';
import { CalendarPlusIcon, SearchIcon } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useOrganizerEvents } from '@/features/organizer/api';
import { useEventSelection } from '@/features/organizer/event-selection';
import {
  BadgeTone,
  EmptyNotice,
  ErrorNotice,
  FilterChips,
  ScreenHeader,
  SkeletonList,
} from '@/features/organizer/components';
import {
  EVENT_PHASE,
  eventPhase,
  formatNumber,
  formatPercent,
  formatRange,
  type EventPhase,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';

type PhaseFilter = 'ALL' | EventPhase;

const PHASE_OPTIONS: { value: PhaseFilter; label: string }[] = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'UPCOMING', label: EVENT_PHASE.UPCOMING.label },
  { value: 'LIVE', label: EVENT_PHASE.LIVE.label },
  { value: 'PAST', label: EVENT_PHASE.PAST.label },
];

export default function OrganizerEventsScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const eventsQuery = useOrganizerEvents();
  const selection = useEventSelection();
  const events = useMemo(() => eventsQuery.data?.events ?? [], [eventsQuery.data]);
  const [search, setSearch] = useState('');
  const [phase, setPhase] = useState<PhaseFilter>('ALL');
  const canCreate = user?.role === 'ORGANIZER';

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return events.filter((event) => {
      if (phase !== 'ALL' && eventPhase(event) !== phase) return false;
      if (!needle) return true;
      return (
        event.name.toLowerCase().includes(needle) || event.venue.toLowerCase().includes(needle)
      );
    });
  }, [events, phase, search]);

  const filtering = phase !== 'ALL' || search.trim().length > 0;

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <ScreenHeader
        title="Sự kiện"
        subtitle={
          events.length > 0
            ? `${formatNumber(filtered.length)} / ${formatNumber(events.length)} sự kiện`
            : 'Danh sách sự kiện của ban tổ chức'
        }
        right={
          canCreate ? (
            <Button accessibilityLabel="Tạo sự kiện mới" onPress={() => router.push(org.newEvent)}>
              <Icon as={CalendarPlusIcon} className="size-4" />
              <Text>Tạo</Text>
            </Button>
          ) : undefined
        }
      />

      <View className="flex-row items-center gap-2 rounded-control bg-secondary px-3">
        <Icon as={SearchIcon} className="size-4 text-muted-foreground" />
        <Input
          accessibilityLabel="Tìm sự kiện"
          placeholder="Tìm theo tên hoặc địa điểm"
          value={search}
          onChangeText={setSearch}
          className="min-h-12 flex-1 bg-transparent px-0"
        />
      </View>

      <FilterChips
        label="Lọc theo trạng thái sự kiện"
        options={PHASE_OPTIONS}
        value={phase}
        onChange={setPhase}
      />

      {filtering ? (
        <Button
          variant="ghost"
          className="self-start"
          onPress={() => {
            setSearch('');
            setPhase('ALL');
          }}>
          <Text>Xoá bộ lọc</Text>
        </Button>
      ) : null}

      {eventsQuery.isLoading ? <SkeletonList rows={4} /> : null}

      {eventsQuery.isError ? (
        <ErrorNotice
          title="Không tải được danh sách sự kiện"
          error={eventsQuery.error}
          onRetry={() => void eventsQuery.refetch()}
        />
      ) : null}

      {!eventsQuery.isLoading && !eventsQuery.isError && filtered.length === 0 ? (
        <EmptyNotice
          icon={CalendarPlusIcon}
          title={filtering ? 'Không có sự kiện khớp bộ lọc' : 'Chưa có sự kiện nào'}
          description={
            filtering
              ? 'Thử từ khoá khác hoặc xoá bộ lọc để xem toàn bộ sự kiện.'
              : canCreate
                ? 'Tạo sự kiện đầu tiên, sau đó thêm phòng, phiên và loại vé.'
                : 'Ban tổ chức cần tạo sự kiện trước khi nhân sự có dữ liệu để soát vé.'
          }
          actionLabel={filtering ? 'Xoá bộ lọc' : canCreate ? 'Tạo sự kiện' : undefined}
          onAction={
            filtering
              ? () => {
                  setSearch('');
                  setPhase('ALL');
                }
              : canCreate
                ? () => router.push(org.newEvent)
                : undefined
          }
        />
      ) : null}

      {filtered.map((event) => {
        const eventState = eventPhase(event);
        const reservedRatio =
          event.maxCapacity > 0 ? Math.min(1, event.reservedCount / event.maxCapacity) : 0;
        const soldTickets = event.ticketTypes.reduce((sum, type) => sum + type.soldCount, 0);

        return (
          <Card key={event.id} className="shadow-none">
            <CardContent className="gap-3 p-4">
              <View className="flex-row items-start gap-2">
                <View className="flex-1 gap-0.5">
                  <Text className="text-section text-foreground">{event.name}</Text>
                  <Text className="text-label text-muted-foreground">{event.venue}</Text>
                </View>
                <BadgeTone
                  label={EVENT_PHASE[eventState].label}
                  tone={EVENT_PHASE[eventState].tone}
                />
              </View>

              <Text className="text-label text-muted-foreground">
                {formatRange(event.startTime, event.endTime)}
              </Text>

              <View className="gap-1">
                <View className="h-1.5 overflow-hidden rounded-full bg-secondary">
                  <View
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${reservedRatio * 100}%` }}
                  />
                </View>
                <Text className="text-label text-muted-foreground">
                  Đã giữ chỗ {formatNumber(event.reservedCount)} / {formatNumber(event.maxCapacity)}{' '}
                  · {formatPercent(event.reservedCount, event.maxCapacity)}
                </Text>
              </View>

              <View className="flex-row flex-wrap gap-x-3 gap-y-1">
                <Text className="text-label text-muted-foreground">
                  {formatNumber(event.rooms.length)} phòng
                </Text>
                <Text className="text-label text-muted-foreground">
                  {formatNumber(event.sessions.length)} phiên
                </Text>
                <Text className="text-label text-muted-foreground">
                  {formatNumber(event.ticketTypes.length)} loại vé · {formatNumber(soldTickets)} đã
                  bán
                </Text>
              </View>

              <Button
                variant="secondary"
                className="self-start"
                accessibilityLabel={`Mở chi tiết sự kiện ${event.name}`}
                onPress={() => {
                  selection.select(event.id);
                  router.push(org.event(event.id));
                }}>
                <Text>Chi tiết sự kiện</Text>
              </Button>
            </CardContent>
          </Card>
        );
      })}

      {events.length > 0 ? (
        <Button
          variant="ghost"
          accessibilityLabel="Tải lại danh sách sự kiện"
          onPress={() => void eventsQuery.refetch()}>
          <Text>Làm mới</Text>
        </Button>
      ) : null}
    </Screen>
  );
}
