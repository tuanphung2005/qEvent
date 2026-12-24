import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Building2Icon,
  CalendarCogIcon,
  MessageCircleIcon,
  PencilLineIcon,
  PresentationIcon,
  ReceiptTextIcon,
  ScanLineIcon,
  TicketIcon,
  TicketPlusIcon,
  UsersRoundIcon,
} from 'lucide-react-native';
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
import { useOrganizerEvent, useUpdateEvent } from '@/features/organizer/api';
import { useEventSelection } from '@/features/organizer/event-selection';
import { toNetworkError } from '@/api/errors';
import { ActionRow, DetailRow, StatTile } from '@/components/data-display';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { Field } from '@/components/field';
import { FilterChips } from '@/components/filter-chips';
import { LoadingBlock } from '@/components/loading-state';
import { Notice } from '@/components/notice';
import { StatusPill } from '@/components/status-pill';
import {
  EVENT_PHASE,
  EVENT_STATUS,
  EVENT_STATUSES,
  eventErrorText,
  eventPhase,
  eventStatus,
  formatDate,
  formatDateTime,
  formatNumber,
  formatPercent,
  formatRange,
  fromLocalDateTimeInput,
  toLocalDateTimeInput,
  type EventStatus,
} from '@/features/organizer/format';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

type FormState = {
  name: string;
  venue: string;
  startTime: string;
  endTime: string;
  maxCapacity: string;
  status: EventStatus;
  salesStartAt: string;
  salesEndAt: string;
};

type FormErrors = Partial<Record<keyof FormState, string>>;

const EMPTY_FORM: FormState = {
  name: '',
  venue: '',
  startTime: '',
  endTime: '',
  maxCapacity: '',
  status: 'PUBLISHED',
  salesStartAt: '',
  salesEndAt: '',
};

export default function EventDetailScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ eventId?: string | string[] }>();
  const eventId = Array.isArray(params.eventId) ? params.eventId[0] : params.eventId;
  const { user } = useAuth();
  const eventQuery = useOrganizerEvent(eventId);
  const updateEvent = useUpdateEvent(eventId ?? '');
  const selection = useEventSelection();
  const event = eventQuery.data;
  const canEdit = user?.role === 'ORGANIZER';

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  function startEditing() {
    if (event) {
      setForm({
        name: event.name,
        venue: event.venue,
        startTime: toLocalDateTimeInput(event.startTime),
        endTime: toLocalDateTimeInput(event.endTime),
        maxCapacity: String(event.maxCapacity),
        status: event.status,
        salesStartAt: toLocalDateTimeInput(event.salesStartAt),
        salesEndAt: toLocalDateTimeInput(event.salesEndAt),
      });
    }
    setErrors({});
    setFormError(null);
    setSuccess(null);
    setEditing(true);
  }

  function cancelEditing() {
    if (event) {
      setForm({
        name: event.name,
        venue: event.venue,
        startTime: toLocalDateTimeInput(event.startTime),
        endTime: toLocalDateTimeInput(event.endTime),
        maxCapacity: String(event.maxCapacity),
        status: event.status,
        salesStartAt: toLocalDateTimeInput(event.salesStartAt),
        salesEndAt: toLocalDateTimeInput(event.salesEndAt),
      });
    }
    setErrors({});
    setFormError(null);
    setEditing(false);
  }

  async function toggleSales() {
    if (!event) return;
    setFormError(null);
    setSuccess(null);
    const next: EventStatus = event.status === 'PUBLISHED' ? 'SALES_CLOSED' : 'PUBLISHED';
    try {
      await updateEvent.mutateAsync({ status: next });
      setSuccess(next === 'PUBLISHED' ? 'Đã công bố sự kiện.' : 'Đã dừng bán vé.');
    } catch (error) {
      setFormError(eventErrorText(toNetworkError(error)));
    }
  }

  async function submit() {
    if (!event) return;
    setFormError(null);
    setSuccess(null);

    const next: FormErrors = {};
    if (!form.name.trim()) next.name = 'Nhập tên sự kiện.';
    if (!form.venue.trim()) next.venue = 'Nhập địa điểm.';

    const startIso = fromLocalDateTimeInput(form.startTime);
    const endIso = fromLocalDateTimeInput(form.endTime);
    if (!startIso) next.startTime = 'Sai định dạng YYYY-MM-DDTHH:mm.';
    if (!endIso) next.endTime = 'Sai định dạng YYYY-MM-DDTHH:mm.';
    if (startIso && endIso && Date.parse(endIso) <= Date.parse(startIso)) {
      next.endTime = 'Giờ kết thúc phải sau giờ bắt đầu.';
    }

    const salesStartIso = form.salesStartAt.trim()
      ? fromLocalDateTimeInput(form.salesStartAt)
      : null;
    const salesEndIso = form.salesEndAt.trim() ? fromLocalDateTimeInput(form.salesEndAt) : null;
    if (form.salesStartAt.trim() && !salesStartIso) {
      next.salesStartAt = 'Sai định dạng YYYY-MM-DDTHH:mm.';
    }
    if (form.salesEndAt.trim() && !salesEndIso) {
      next.salesEndAt = 'Sai định dạng YYYY-MM-DDTHH:mm.';
    }
    if (salesStartIso && salesEndIso && Date.parse(salesEndIso) <= Date.parse(salesStartIso)) {
      next.salesEndAt = 'Dừng bán phải sau mở bán.';
    }
    if (salesEndIso && startIso && Date.parse(salesEndIso) > Date.parse(startIso)) {
      next.salesEndAt = 'Bán vé phải kết thúc trước giờ khai mạc.';
    }

    const capacity = Number(form.maxCapacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      next.maxCapacity = 'Sức chứa là số nguyên từ 1 trở lên.';
    }

    setErrors(next);
    if (Object.keys(next).length > 0 || !startIso || !endIso || !Number.isInteger(capacity)) {
      return;
    }

    const patch: {
      name?: string;
      venue?: string;
      startTime?: string;
      endTime?: string;
      maxCapacity?: number;
      status?: EventStatus;
      salesStartAt?: string | null;
      salesEndAt?: string | null;
    } = {};
    if (form.name.trim() !== event.name) patch.name = form.name.trim();
    if (form.venue.trim() !== event.venue) patch.venue = form.venue.trim();
    if (form.startTime !== toLocalDateTimeInput(event.startTime)) patch.startTime = startIso;
    if (form.endTime !== toLocalDateTimeInput(event.endTime)) patch.endTime = endIso;
    if (capacity !== event.maxCapacity) patch.maxCapacity = capacity;
    if (form.status !== event.status) patch.status = form.status;
    if (form.salesStartAt !== toLocalDateTimeInput(event.salesStartAt)) {
      patch.salesStartAt = salesStartIso;
    }
    if (form.salesEndAt !== toLocalDateTimeInput(event.salesEndAt)) {
      patch.salesEndAt = salesEndIso;
    }

    if (Object.keys(patch).length === 0) {
      setEditing(false);
      return;
    }
    if (patch.startTime && Date.parse(patch.startTime) < Date.now()) {
      setErrors({ startTime: 'Giờ bắt đầu không được ở quá khứ.' });
      return;
    }

    try {
      await updateEvent.mutateAsync(patch);
      setEditing(false);
      setSuccess('Đã lưu thay đổi sự kiện.');
    } catch (error) {
      const apiError = toNetworkError(error);
      if (apiError.code === 'CAPACITY_BELOW_RESERVED') {
        setErrors({ maxCapacity: eventErrorText(apiError) });
        return;
      }
      setFormError(eventErrorText(apiError));
    }
  }

  if (!eventId) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader
          title="Sự kiện"
          backLabel="Danh sách"
          onBack={() => goBack(org.events)}
        />
        <EmptyState
          title="Không tìm thấy sự kiện"
          description="Đường dẫn thiếu mã sự kiện."
          actionLabel="Về danh sách sự kiện"
          onAction={() => router.navigate(org.events)}
        />
      </Screen>
    );
  }

  if (eventQuery.isLoading) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader
          title="Sự kiện"
          backLabel="Danh sách"
          onBack={() => goBack(org.events)}
        />
        <LoadingBlock rows={4} />
      </Screen>
    );
  }

  if (eventQuery.isError) {
    const apiError = toNetworkError(eventQuery.error);
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader
          title="Sự kiện"
          backLabel="Danh sách"
          onBack={() => goBack(org.events)}
        />
        {apiError.status === 404 ? (
          <EmptyState
            title="Không tìm thấy sự kiện"
            description="Sự kiện đã bị xoá hoặc mã chưa đúng."
            actionLabel="Về danh sách sự kiện"
            onAction={() => router.navigate(org.events)}
          />
        ) : (
          <ErrorState variant="card"
            title="Không tải được sự kiện"
            error={eventQuery.error}
            onRetry={() => void eventQuery.refetch()}
          />
        )}
      </Screen>
    );
  }

  if (!event) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader
          title="Sự kiện"
          backLabel="Danh sách"
          onBack={() => goBack(org.events)}
        />
        <EmptyState
          title="Không tìm thấy sự kiện"
          description="Dữ liệu sự kiện trống."
          actionLabel="Về danh sách sự kiện"
          onAction={() => router.navigate(org.events)}
        />
      </Screen>
    );
  }

  const phase = eventPhase(event);
  const lifecycle = eventStatus(event.status);
  const roomsCapacity = event.rooms.reduce((sum, room) => sum + room.capacity, 0);
  const liveSessions = event.sessions.filter((session) => session.isLive).length;
  const soldTickets = event.ticketTypes.reduce((sum, type) => sum + type.soldCount, 0);

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title={event.name}
        subtitle={`${event.venue} · ${formatRange(event.startTime, event.endTime)}`}
        backLabel="Danh sách sự kiện"
        onBack={() => goBack(org.events)}
        right={
          canEdit && !editing ? (
            <Button
              variant="secondary"
              accessibilityLabel="Sửa thông tin sự kiện"
              onPress={startEditing}>
              <Icon as={PencilLineIcon} className="size-4" />
              <Text>Sửa</Text>
            </Button>
          ) : undefined
        }
      />

      <View className="gap-2">
        <View className="flex-row flex-wrap items-center gap-2">
          <StatusPill label={EVENT_PHASE[phase].label} tone={EVENT_PHASE[phase].tone} />
          <StatusPill label={lifecycle.label} tone={lifecycle.tone} />
        </View>
        <Text className="text-label text-muted-foreground">
          Sức chứa {formatNumber(event.maxCapacity)} · đã giữ chỗ{' '}
          {formatNumber(event.reservedCount)} (
          {formatPercent(event.reservedCount, event.maxCapacity)})
        </Text>
      </View>

      {canEdit && !editing ? (
        <Button
          variant="secondary"
          className="min-h-12 self-start"
          disabled={updateEvent.isPending}
          onPress={() => void toggleSales()}>
          <Text>
            {updateEvent.isPending
              ? 'Đang lưu…'
              : event.status === 'PUBLISHED'
                ? 'Dừng bán'
                : 'Công bố'}
          </Text>
        </Button>
      ) : null}

      {success ? <Notice tone="success" message={success} /> : null}
      {formError ? (
        <Notice tone="error" title="Chưa lưu được thay đổi" message={formError} />
      ) : null}

      {editing ? (
        <Card>
          <CardHeader className="px-4">
            <CardTitle className="text-section">Sửa thông tin sự kiện</CardTitle>
          </CardHeader>
          <CardContent className="gap-3 px-4">
            <Field label="Tên sự kiện" error={errors.name}>
              <Input
                accessibilityLabel="Tên sự kiện"
                value={form.name}
                onChangeText={(value) => setForm((state) => ({ ...state, name: value }))}
                editable={!updateEvent.isPending}
              />
            </Field>
            <Field label="Địa điểm" error={errors.venue}>
              <Input
                accessibilityLabel="Địa điểm"
                value={form.venue}
                onChangeText={(value) => setForm((state) => ({ ...state, venue: value }))}
                editable={!updateEvent.isPending}
              />
            </Field>
            <Field label="Bắt đầu" error={errors.startTime} hint="Giờ Việt Nam.">
              <Input
                accessibilityLabel="Thời gian bắt đầu"
                autoCapitalize="none"
                autoCorrect={false}
                value={form.startTime}
                onChangeText={(value) => setForm((state) => ({ ...state, startTime: value }))}
                editable={!updateEvent.isPending}
              />
            </Field>
            <Field label="Kết thúc" error={errors.endTime} hint="Giờ Việt Nam.">
              <Input
                accessibilityLabel="Thời gian kết thúc"
                autoCapitalize="none"
                autoCorrect={false}
                value={form.endTime}
                onChangeText={(value) => setForm((state) => ({ ...state, endTime: value }))}
                editable={!updateEvent.isPending}
              />
            </Field>
            <Field label="Sức chứa tối đa" error={errors.maxCapacity}>
              <Input
                accessibilityLabel="Sức chứa tối đa"
                keyboardType="number-pad"
                value={form.maxCapacity}
                onChangeText={(value) => setForm((state) => ({ ...state, maxCapacity: value }))}
                editable={!updateEvent.isPending}
              />
            </Field>
            <Field label="Trạng thái bán">
              <FilterChips
                label="Trạng thái bán vé"
                options={EVENT_STATUSES.map((value) => ({
                  value,
                  label: EVENT_STATUS[value].label,
                }))}
                value={form.status}
                onChange={(value) => setForm((state) => ({ ...state, status: value }))}
              />
            </Field>
            <Field
              label="Mở bán (tuỳ chọn)"
              error={errors.salesStartAt}
              hint="Giờ Việt Nam, định dạng YYYY-MM-DDTHH:mm.">
              <Input
                accessibilityLabel="Thời gian bắt đầu bán vé"
                autoCapitalize="none"
                autoCorrect={false}
                value={form.salesStartAt}
                onChangeText={(value) => setForm((state) => ({ ...state, salesStartAt: value }))}
                editable={!updateEvent.isPending}
              />
            </Field>
            <Field
              label="Dừng bán (tuỳ chọn)"
              error={errors.salesEndAt}
              hint="Không muộn hơn giờ khai mạc.">
              <Input
                accessibilityLabel="Thời gian dừng bán vé"
                autoCapitalize="none"
                autoCorrect={false}
                value={form.salesEndAt}
                onChangeText={(value) => setForm((state) => ({ ...state, salesEndAt: value }))}
                editable={!updateEvent.isPending}
              />
            </Field>
            <View className="flex-row gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={updateEvent.isPending}
                onPress={cancelEditing}>
                <Text>Huỷ</Text>
              </Button>
              <Button
                className="flex-1"
                disabled={updateEvent.isPending}
                onPress={() => void submit()}>
                <Text>{updateEvent.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}</Text>
              </Button>
            </View>
          </CardContent>
        </Card>
      ) : (
        <>
          <View className="flex-row gap-3">
            <StatTile
              label="Sức chứa"
              value={formatNumber(event.maxCapacity)}
              hint={`Đã giữ ${formatNumber(event.reservedCount)}`}
            />
            <StatTile
              label="Vé đã bán"
              value={formatNumber(soldTickets)}
              hint={`${formatNumber(event.ticketTypes.length)} loại vé`}
            />
          </View>
          <View className="flex-row gap-3">
            <StatTile
              label="Phòng"
              value={formatNumber(event.rooms.length)}
              hint={`Tổng ${formatNumber(roomsCapacity)} chỗ`}
            />
            <StatTile
              label="Phiên"
              value={formatNumber(event.sessions.length)}
              hint={`${formatNumber(liveSessions)} đang live`}
            />
          </View>

          <Card>
            <CardHeader className="px-4">
              <CardTitle className="text-section">Thông tin sự kiện</CardTitle>
            </CardHeader>
            <CardContent className="gap-1 px-4">
              <DetailRow label="Địa điểm" value={event.venue} />
              <DetailRow label="Bắt đầu" value={formatRange(event.startTime, event.endTime)} />
              {event.salesStartAt ? (
                <DetailRow label="Mở bán" value={formatDateTime(event.salesStartAt)} />
              ) : null}
              {event.salesEndAt ? (
                <DetailRow label="Dừng bán" value={formatDateTime(event.salesEndAt)} />
              ) : null}
              <DetailRow label="Tạo lúc" value={formatDate(event.createdAt)} />
              <DetailRow label="Mã sự kiện" value={event.id} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="px-4">
              <CardTitle className="text-section">Cấu trúc sự kiện</CardTitle>
            </CardHeader>
            <CardContent className="gap-2 px-4">
              <ActionRow
                icon={Building2Icon}
                title="Phòng"
                description={`${formatNumber(event.rooms.length)} phòng · ${formatNumber(roomsCapacity)} chỗ`}
                onPress={() => router.push(org.eventRooms(event.id))}
              />
              <ActionRow
                icon={PresentationIcon}
                title="Phiên"
                description={`${formatNumber(event.sessions.length)} phiên · ${formatNumber(liveSessions)} live`}
                onPress={() => router.push(org.eventSessions(event.id))}
              />
              <ActionRow
                icon={TicketIcon}
                title="Loại vé"
                description={`${formatNumber(event.ticketTypes.length)} loại · ${formatNumber(soldTickets)} đã bán`}
                onPress={() => router.push(org.eventTicketTypes(event.id))}
              />
              <ActionRow
                icon={UsersRoundIcon}
                title="Đội ngũ"
                description="Phân công host, nhân sự soát vé và tạo tài khoản"
                onPress={() => router.push(org.eventTeam(event.id))}
              />
              <ActionRow
                icon={TicketPlusIcon}
                title="Lời mời"
                description="Cấp vé mời miễn phí bằng mã dùng một lần"
                onPress={() => router.push(org.eventInvites(event.id))}
              />
              <ActionRow
                icon={MessageCircleIcon}
                title="Tương tác"
                description="Điều khiển Hỏi đáp, bình chọn và quiz"
                onPress={() => router.push(org.engagement())}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="px-4">
              <CardTitle className="text-section">Vận hành</CardTitle>
            </CardHeader>
            <CardContent className="gap-2 px-4">
              <ActionRow
                icon={ReceiptTextIcon}
                title="Đơn hàng"
                description="Theo dõi thanh toán và đối soát"
                onPress={() => {
                  selection.select(event.id);
                  router.push(org.orders);
                }}
              />
              <ActionRow
                icon={ScanLineIcon}
                title="Check-in"
                description="Số lượt soát, cổng và lượt gần nhất"
                onPress={() => {
                  selection.select(event.id);
                  router.navigate(org.checkins);
                }}
              />
              <ActionRow
                icon={CalendarCogIcon}
                title="Danh sách sự kiện"
                description="Chuyển sang sự kiện khác"
                onPress={() => router.navigate(org.events)}
              />
            </CardContent>
          </Card>
        </>
      )}
    </Screen>
  );
}
