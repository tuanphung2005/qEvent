import { useRouter } from 'expo-router';
import { CalendarPlusIcon } from 'lucide-react-native';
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
import { useCreateEvent } from '@/features/organizer/api';
import { toNetworkError } from '@/api/errors';
import { DateTimeInput } from '@/features/organizer/date-time-input';
import { Field } from '@/components/field';
import { FilterChips } from '@/components/filter-chips';
import { Notice } from '@/components/notice';
import {
  EVENT_STATUS,
  EVENT_STATUSES,
  eventErrorText,
  fromLocalDateTimeInput,
  type EventStatus,
} from '@/features/organizer/format';
import { useEventSelection } from '@/features/organizer/event-selection';
import { org } from '@/features/organizer/navigation';
import { goBack } from '@/lib/navigation';

type FormErrors = Partial<
  Record<
    'name' | 'venue' | 'startTime' | 'endTime' | 'maxCapacity' | 'salesStartAt' | 'salesEndAt',
    string
  >
>;

export default function NewEventScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const selection = useEventSelection();
  const createEvent = useCreateEvent();
  const [name, setName] = useState('');
  const [venue, setVenue] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [maxCapacity, setMaxCapacity] = useState('100');
  const [status, setStatus] = useState<EventStatus>('PUBLISHED');
  const [salesStartAt, setSalesStartAt] = useState('');
  const [salesEndAt, setSalesEndAt] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const canCreate = user?.role === 'ORGANIZER';

  function validate(): {
    ok: boolean;
    startIso?: string;
    endIso?: string;
    capacity?: number;
    salesStartIso?: string | null;
    salesEndIso?: string | null;
  } {
    const next: FormErrors = {};
    if (!name.trim()) next.name = 'Nhập tên sự kiện.';
    if (!venue.trim()) next.venue = 'Nhập địa điểm.';

    const startIso = fromLocalDateTimeInput(startTime);
    const endIso = fromLocalDateTimeInput(endTime);
    if (!startTime.trim()) next.startTime = 'Chọn giờ bắt đầu.';
    else if (!startIso) next.startTime = 'Giờ bắt đầu không hợp lệ.';
    if (!endTime.trim()) next.endTime = 'Chọn giờ kết thúc.';
    else if (!endIso) next.endTime = 'Giờ kết thúc không hợp lệ.';

    if (startIso && endIso && Date.parse(endIso) <= Date.parse(startIso)) {
      next.endTime = 'Giờ kết thúc phải sau giờ bắt đầu.';
    }
    if (startIso && Date.parse(startIso) < Date.now()) {
      next.startTime = 'Giờ bắt đầu không được ở quá khứ.';
    }

    const salesStartIso = salesStartAt.trim() ? fromLocalDateTimeInput(salesStartAt) : null;
    const salesEndIso = salesEndAt.trim() ? fromLocalDateTimeInput(salesEndAt) : null;
    if (salesStartAt.trim() && !salesStartIso) {
      next.salesStartAt = 'Thời gian mở bán không hợp lệ.';
    }
    if (salesEndAt.trim() && !salesEndIso) {
      next.salesEndAt = 'Thời gian dừng bán không hợp lệ.';
    }
    if (salesStartIso && salesEndIso && Date.parse(salesEndIso) <= Date.parse(salesStartIso)) {
      next.salesEndAt = 'Dừng bán phải sau mở bán.';
    }
    if (salesEndIso && startIso && Date.parse(salesEndIso) > Date.parse(startIso)) {
      next.salesEndAt = 'Bán vé phải kết thúc trước giờ khai mạc.';
    }

    const capacity = Number(maxCapacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      next.maxCapacity = 'Sức chứa là số nguyên từ 1 trở lên.';
    }

    setErrors(next);
    return {
      ok: Object.keys(next).length === 0,
      startIso: startIso ?? undefined,
      endIso: endIso ?? undefined,
      capacity: Number.isInteger(capacity) ? capacity : undefined,
      salesStartIso: salesStartIso ?? null,
      salesEndIso: salesEndIso ?? null,
    };
  }

  async function submit() {
    setFormError(null);
    const checked = validate();
    if (!checked.ok || !checked.startIso || !checked.endIso || !checked.capacity) return;

    try {
      const event = await createEvent.mutateAsync({
        name: name.trim(),
        venue: venue.trim(),
        startTime: checked.startIso,
        endTime: checked.endIso,
        maxCapacity: checked.capacity,
        status,
        salesStartAt: checked.salesStartIso ?? null,
        salesEndAt: checked.salesEndIso ?? null,
        rooms: [],
        sessions: [],
        ticketTypes: [],
      });
      selection.select(event.id);
      router.replace(org.event(event.id));
    } catch (error) {
      setFormError(eventErrorText(toNetworkError(error)));
    }
  }

  if (!canCreate) {
    return (
      <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
        <AppHeader
          title="Tạo sự kiện"
          backLabel="Sự kiện"
          onBack={() => goBack(org.events)}
        />
        <Card>
          <CardContent className="gap-2 p-5">
            <Text className="text-section text-foreground">Bạn không có quyền tạo sự kiện</Text>
            <Text className="text-label text-muted-foreground">
              Chỉ tài khoản ban tổ chức được tạo và sửa sự kiện. Nhân sự soát vé vẫn xem được danh
              sách.
            </Text>
            <Button
              variant="secondary"
              className="mt-2 self-stretch"
              onPress={() => router.navigate(org.events)}>
              <Text>Về danh sách sự kiện</Text>
            </Button>
          </CardContent>
        </Card>
      </Screen>
    );
  }

  return (
    <Screen scroll contentClassName="gap-4 pb-8" edges={['top', 'left', 'right']}>
      <AppHeader
        title="Tạo sự kiện"
        subtitle="Tạo khung sự kiện trước; thêm phòng, phiên và loại vé ở trang chi tiết."
        backLabel="Danh sách sự kiện"
        onBack={() => goBack(org.events)}
      />

      {formError ? <Notice tone="error" title="Chưa tạo được sự kiện" message={formError} /> : null}

      <Card>
        <CardHeader className="px-4">
          <CardTitle className="text-section">Thông tin sự kiện</CardTitle>
        </CardHeader>
        <CardContent className="gap-3 px-4">
          <Field label="Tên sự kiện" error={errors.name}>
            <Input
              accessibilityLabel="Tên sự kiện"
              placeholder="Tech Summit Vietnam 2026"
              value={name}
              onChangeText={setName}
              editable={!createEvent.isPending}
            />
          </Field>

          <Field label="Địa điểm" error={errors.venue}>
            <Input
              accessibilityLabel="Địa điểm"
              placeholder="Saigon Exhibition and Convention Center"
              value={venue}
              onChangeText={setVenue}
              editable={!createEvent.isPending}
            />
          </Field>

          <Field label="Bắt đầu" error={errors.startTime} hint="Giờ Việt Nam.">
            <DateTimeInput
              accessibilityLabel="Thời gian bắt đầu"
              value={startTime}
              onChange={setStartTime}
              editable={!createEvent.isPending}
            />
          </Field>

          <Field label="Kết thúc" error={errors.endTime} hint="Phải sau giờ bắt đầu.">
            <DateTimeInput
              accessibilityLabel="Thời gian kết thúc"
              value={endTime}
              onChange={setEndTime}
              editable={!createEvent.isPending}
            />
          </Field>

          <Field label="Sức chứa tối đa" error={errors.maxCapacity}>
            <Input
              accessibilityLabel="Sức chứa tối đa"
              keyboardType="number-pad"
              value={maxCapacity}
              onChangeText={setMaxCapacity}
              editable={!createEvent.isPending}
            />
          </Field>

          <Field label="Trạng thái bán">
            <FilterChips
              label="Trạng thái bán vé"
              options={EVENT_STATUSES.map((value) => ({
                value,
                label: EVENT_STATUS[value].label,
              }))}
              value={status}
              onChange={setStatus}
            />
          </Field>

          <Field
            label="Mở bán (tuỳ chọn)"
            error={errors.salesStartAt}
            hint="Giờ Việt Nam.">
            <DateTimeInput
              accessibilityLabel="Thời gian bắt đầu bán vé"
              value={salesStartAt}
              onChange={setSalesStartAt}
              editable={!createEvent.isPending}
            />
          </Field>

          <Field
            label="Dừng bán (tuỳ chọn)"
            error={errors.salesEndAt}
            hint="Không muộn hơn giờ khai mạc.">
            <DateTimeInput
              accessibilityLabel="Thời gian dừng bán vé"
              value={salesEndAt}
              onChange={setSalesEndAt}
              editable={!createEvent.isPending}
            />
          </Field>
        </CardContent>
      </Card>

      <View className="flex-row gap-2">
        <Button
          variant="secondary"
          className="flex-1"
          disabled={createEvent.isPending}
          onPress={() => goBack(org.events)}>
          <Text>Huỷ</Text>
        </Button>
        <Button className="flex-1" disabled={createEvent.isPending} onPress={() => void submit()}>
          <Icon as={CalendarPlusIcon} className="size-4" />
          <Text>{createEvent.isPending ? 'Đang tạo…' : 'Tạo sự kiện'}</Text>
        </Button>
      </View>
    </Screen>
  );
}
