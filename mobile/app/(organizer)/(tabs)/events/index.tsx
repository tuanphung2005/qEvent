import { useRouter } from 'expo-router';
import { CalendarPlusIcon, SearchIcon, Trash2Icon } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { View } from 'react-native';

import { useAuth } from '@/auth/auth-context';
import { AppHeader } from '@/components/app-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useDeleteEvent, useOrganizerEvents, type Event } from '@/features/organizer/api';
import { useEventSelection } from '@/features/organizer/event-selection';
import { toNetworkError } from '@/api/errors';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FilterChips } from '@/components/filter-chips';
import { LoadingBlock } from '@/components/loading-state';
import { ModalSheet } from '@/components/modal-sheet';
import { Notice } from '@/components/notice';
import { StatusPill } from '@/components/status-pill';
import {
  EVENT_PHASE,
  eventErrorText,
  eventPhase,
  eventStatus,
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
  const [eventToDelete, setEventToDelete] = useState<Event | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const deleteEvent = useDeleteEvent();
  const canCreate = user?.role === 'ORGANIZER';
  const deleteBlocked = eventToDelete
    ? eventToDelete.reservedCount > 0 ||
      eventToDelete.ticketTypes.some((ticketType) => ticketType.soldCount > 0)
    : false;

  function openDelete(event: Event) {
    setDeleteError(null);
    setEventToDelete(event);
  }

  async function confirmDelete() {
    if (!eventToDelete) return;
    setDeleteError(null);
    try {
      await deleteEvent.mutateAsync(eventToDelete.id);
      if (selection.eventId === eventToDelete.id) selection.select(null);
      setEventToDelete(null);
    } catch (error) {
      setDeleteError(eventErrorText(toNetworkError(error)));
    }
  }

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
      <AppHeader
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

      {eventsQuery.isLoading ? <LoadingBlock rows={4} /> : null}

      {eventsQuery.isError ? (
        <ErrorState variant="card"
          title="Không tải được danh sách sự kiện"
          error={eventsQuery.error}
          onRetry={() => void eventsQuery.refetch()}
        />
      ) : null}

      {!eventsQuery.isLoading && !eventsQuery.isError && filtered.length === 0 ? (
        <EmptyState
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
        const lifecycle = eventStatus(event.status);
        const reservedRatio =
          event.maxCapacity > 0 ? Math.min(1, event.reservedCount / event.maxCapacity) : 0;
        const soldTickets = event.ticketTypes.reduce((sum, type) => sum + type.soldCount, 0);

        return (
          <Card key={event.id}>
            <CardContent className="gap-3 p-4">
              <View className="gap-0.5">
                <Text className="text-section text-foreground">{event.name}</Text>
                <Text className="text-label text-muted-foreground">{event.venue}</Text>
              </View>

              <View className="flex-row flex-wrap items-center gap-2">
                <StatusPill
                  label={EVENT_PHASE[eventState].label}
                  tone={EVENT_PHASE[eventState].tone}
                />
                <StatusPill label={lifecycle.label} tone={lifecycle.tone} />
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
                  Đã giữ chỗ {formatNumber(event.reservedCount)}/{formatNumber(event.maxCapacity)} ·{' '}
                  {formatPercent(event.reservedCount, event.maxCapacity)}
                </Text>
              </View>

              <Text className="text-label text-muted-foreground">
                {formatNumber(event.rooms.length)} phòng · {formatNumber(event.sessions.length)} phiên ·{' '}
                {formatNumber(event.ticketTypes.length)} loại vé · {formatNumber(soldTickets)} đã bán
              </Text>

              <View className="flex-row items-center gap-2">
                <Button
                  variant="secondary"
                  className="min-h-12 flex-1"
                  accessibilityLabel={`Mở chi tiết sự kiện ${event.name}`}
                  onPress={() => {
                    selection.select(event.id);
                    router.push(org.event(event.id));
                  }}>
                  <Text>Chi tiết</Text>
                </Button>
                {canCreate ? (
                  <Button
                    variant="ghost"
                    className="min-h-12"
                    accessibilityLabel={`Xoá sự kiện ${event.name}`}
                    onPress={() => openDelete(event)}>
                    <Icon as={Trash2Icon} className="size-4 text-destructive-strong" />
                    <Text className="text-destructive-strong">Xoá</Text>
                  </Button>
                ) : null}
              </View>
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

      <ModalSheet
        visible={eventToDelete !== null}
        title="Xoá sự kiện?"
        onClose={() => {
          if (!deleteEvent.isPending) {
            setEventToDelete(null);
            setDeleteError(null);
          }
        }}
        footer={
          <>
            <Button
              variant="secondary"
              className="min-h-12 flex-1"
              disabled={deleteEvent.isPending}
              onPress={() => {
                setEventToDelete(null);
                setDeleteError(null);
              }}>
              <Text>Huỷ</Text>
            </Button>
            <Button
              variant="destructive"
              className="min-h-12 flex-1"
              disabled={deleteBlocked || deleteEvent.isPending}
              onPress={() => void confirmDelete()}>
              <Text>{deleteEvent.isPending ? 'Đang xoá…' : 'Xoá sự kiện'}</Text>
            </Button>
          </>
        }>
        {eventToDelete ? (
          <>
            <Text className="text-body text-muted-foreground">
              {`${eventToDelete.name} cùng phòng, phiên, loại vé và phân công đội ngũ sẽ bị xoá. Không thể hoàn tác.`}
            </Text>
            {deleteBlocked ? (
              <Notice
                tone="error"
                title="Sự kiện đã có vé bán hoặc ghế đang giữ"
                message="Không thể xoá vì đơn vé bên dịch vụ soát vé vẫn tham chiếu sự kiện này."
              />
            ) : null}
            {deleteError ? (
              <Notice tone="error" title="Chưa xoá được sự kiện" message={deleteError} />
            ) : null}
          </>
        ) : null}
      </ModalSheet>
    </Screen>
  );
}
