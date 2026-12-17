import { useRouter } from 'expo-router';
import { SearchIcon, TicketIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Screen } from '@/components/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import {
  useOrganizerEventScope,
  useStaffTickets,
  type TicketsFilter,
  type TicketStatus,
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
  formatNumber,
  ticketStatus,
  truncateId,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';

type StatusFilter = 'ALL' | TicketStatus;

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Mọi trạng thái' },
  { value: 'PENDING_PAYMENT', label: 'Chờ thanh toán' },
  { value: 'PAID', label: 'Hợp lệ' },
  { value: 'CHECKED_IN', label: 'Đã check-in' },
  { value: 'CANCELLED', label: 'Đã huỷ' },
];

export default function OrganizerTicketsScreen() {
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

  const filter: TicketsFilter | null = eventId
    ? {
        eventId,
        status: status === 'ALL' ? undefined : status,
        q: query || undefined,
        cursor,
      }
    : null;

  const ticketsQuery = useStaffTickets(filter);
  const tickets = ticketsQuery.data?.tickets ?? [];
  const nextCursor = ticketsQuery.data?.nextCursor ?? null;
  const filtering = status !== 'ALL' || query.length > 0 || Boolean(cursor);

  if (!eventId) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <ScreenHeader title="Vé" subtitle="Chọn sự kiện để tra cứu vé và mã QR." />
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
            icon={TicketIcon}
            title="Chưa có sự kiện nào"
            description="Tạo sự kiện trước khi xem danh sách vé."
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
        title="Vé"
        subtitle={`${formatNumber(tickets.length)} vé trong trang này`}
        right={
          <Button
            variant="secondary"
            accessibilityLabel="Mở máy quét vé"
            onPress={() => router.push(org.scanner)}>
            <Text>Quét vé</Text>
          </Button>
        }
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
          accessibilityLabel="Tìm vé"
          placeholder="Tìm mã vé, email hoặc tên khách"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          autoCorrect={false}
          className="min-h-12 flex-1 bg-transparent px-0"
        />
      </View>

      <FilterChips
        label="Lọc theo trạng thái vé"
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

      {ticketsQuery.isLoading ? <SkeletonList rows={4} /> : null}

      {ticketsQuery.isError ? (
        <ErrorNotice
          title="Không tải được danh sách vé"
          error={ticketsQuery.error}
          onRetry={() => void ticketsQuery.refetch()}
        />
      ) : null}

      {!ticketsQuery.isLoading && !ticketsQuery.isError && tickets.length === 0 ? (
        <EmptyNotice
          icon={TicketIcon}
          title={filtering ? 'Không có vé khớp bộ lọc' : 'Chưa có vé để hiển thị'}
          description={
            filtering
              ? 'Không có vé nào khớp bộ lọc hiện tại. Xoá bộ lọc để xem toàn bộ vé.'
              : 'Vé xuất hiện ở đây ngay khi đơn hàng được xác nhận.'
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

      {tickets.map((ticket) => {
        const state = ticketStatus(ticket.status);
        return (
          <Card key={ticket.id} className="shadow-none">
            <CardContent className="gap-2 p-4">
              <View className="flex-row items-start gap-2">
                <View className="flex-1 gap-0.5">
                  <Text className="font-mono text-body font-semibold text-foreground">
                    {truncateId(ticket.id)}
                  </Text>
                  <Text className="text-label text-muted-foreground">
                    {ticket.attendee.fullName} · {ticket.attendee.email}
                  </Text>
                  {ticket.holderName && ticket.holderName !== ticket.attendee.fullName ? (
                    <Text className="text-label text-foreground">
                      Người nhận: {ticket.holderName}
                      {ticket.holderEmail ? ` · ${ticket.holderEmail}` : ''}
                    </Text>
                  ) : null}
                </View>
                <BadgeTone label={state.label} tone={state.tone} />
              </View>
              <Text className="text-label text-muted-foreground">
                Đơn {truncateId(ticket.orderId)} · {formatDateTime(ticket.createdAt)}
              </Text>
              <Text className="text-label text-muted-foreground">
                {ticket.checkedInAt
                  ? `Đã soát ${formatDateTime(ticket.checkedInAt)}`
                  : 'Chưa qua cổng'}
              </Text>
              <View className="flex-row items-center gap-2">
                <Button
                  variant="secondary"
                  className="min-h-11"
                  accessibilityLabel={`Xem vé ${truncateId(ticket.id)}`}
                  onPress={() => router.push(org.ticket(ticket.id))}>
                  <Text>Xem vé</Text>
                </Button>
                <Badge variant="secondary" className="bg-secondary">
                  <Text>{ticket.orderStatus}</Text>
                </Badge>
              </View>
            </CardContent>
          </Card>
        );
      })}

      {!ticketsQuery.isLoading && !ticketsQuery.isError && tickets.length > 0 ? (
        <View className="flex-row items-center justify-between gap-2">
          <Text className="text-label text-muted-foreground">
            {formatNumber(tickets.length)} vé{nextCursor ? ' · còn trang sau' : ''}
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
