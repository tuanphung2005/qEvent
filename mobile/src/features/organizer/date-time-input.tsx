import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { CalendarClockIcon, XIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { ModalSheet } from '@/components/modal-sheet';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

import { formatDateTime, fromLocalDateTimeInput, toLocalDateTimeInput } from './format';

const VENUE_TIME_ZONE = 'Asia/Ho_Chi_Minh';
const DEFAULT_STEP_MS = 30 * 60 * 1000;

function toPickerDate(value: string): Date {
  const iso = fromLocalDateTimeInput(value);
  if (iso) return new Date(iso);
  // Empty optional fields start at the next half hour in venue time, never in the past.
  return new Date(Math.ceil((Date.now() + 1) / DEFAULT_STEP_MS) * DEFAULT_STEP_MS);
}

type DateTimeInputProps = {
  value: string;
  onChange: (value: string) => void;
  accessibilityLabel: string;
  editable?: boolean;
  placeholder?: string;
};

/**
 * Date/time form control storing venue wall time as `YYYY-MM-DDTHH:mm`.
 * Native platforms open the system picker; web uses the browser datetime picker.
 */
export function DateTimeInput({
  value,
  onChange,
  accessibilityLabel,
  editable = true,
  placeholder = 'Chọn ngày giờ',
}: DateTimeInputProps) {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(() => toPickerDate(value));

  const iso = fromLocalDateTimeInput(value);
  const displayValue = iso ? formatDateTime(iso) : '';

  function emit(date: Date) {
    onChange(toLocalDateTimeInput(date.toISOString()));
  }

  function openPicker() {
    if (!editable) return;
    const base = toPickerDate(value);

    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: base,
        mode: 'date',
        timeZoneName: VENUE_TIME_ZONE,
        onValueChange: (_event, pickedDate) => {
          DateTimePickerAndroid.open({
            value: pickedDate,
            mode: 'time',
            is24Hour: true,
            timeZoneName: VENUE_TIME_ZONE,
            onValueChange: (_timeEvent, pickedTime) => emit(pickedTime),
          });
        },
      });
      return;
    }

    setDraft(base);
    setSheetOpen(true);
  }

  function confirmIos() {
    setSheetOpen(false);
    emit(draft);
  }

  const clearButton =
    value && editable ? (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Xoá ${accessibilityLabel}`}
        hitSlop={8}
        onPress={() => onChange('')}
        className="size-10 items-center justify-center rounded-control">
        <Icon as={XIcon} className="size-4 text-muted-foreground" />
      </Pressable>
    ) : null;

  if (Platform.OS === 'web') {
    return (
      <View
        className={cn(
          'min-h-12 w-full min-w-0 flex-row items-center rounded-control bg-secondary pr-1',
          !editable && 'opacity-50'
        )}>
        <input
          type="datetime-local"
          aria-label={accessibilityLabel}
          value={value}
          onChange={(event) => onChange(event.currentTarget.value)}
          disabled={!editable}
          className="min-h-12 min-w-0 flex-1 rounded-control border-0 bg-secondary px-3 py-1 text-body leading-5 text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        {clearButton}
      </View>
    );
  }

  return (
    <>
      <View
        className={cn(
          'min-h-12 w-full min-w-0 flex-row items-center rounded-control bg-secondary pr-1',
          !editable && 'opacity-50'
        )}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={accessibilityLabel}
          accessibilityValue={{ text: displayValue || placeholder }}
          accessibilityState={{ disabled: !editable }}
          disabled={!editable}
          onPress={openPicker}
          className="min-h-12 flex-1 flex-row items-center gap-2 px-3 py-1">
          <Text
            className={cn(
              'flex-1 text-body',
              displayValue ? 'text-foreground' : 'text-muted-foreground'
            )}>
            {displayValue || placeholder}
          </Text>
          <Icon as={CalendarClockIcon} className="size-4 text-muted-foreground" />
        </Pressable>
        {clearButton}
      </View>

      {Platform.OS === 'ios' ? (
        <ModalSheet
          visible={sheetOpen}
          title="Chọn ngày giờ"
          onClose={() => setSheetOpen(false)}
          footer={
            <>
              <Button variant="secondary" className="flex-1" onPress={() => setSheetOpen(false)}>
                <Text>Huỷ</Text>
              </Button>
              <Button className="flex-1" onPress={confirmIos}>
                <Text>Chọn</Text>
              </Button>
            </>
          }>
          {sheetOpen ? (
            <DateTimePicker
              value={draft}
              mode="datetime"
              display="spinner"
              locale="vi-VN"
              themeVariant="light"
              timeZoneName={VENUE_TIME_ZONE}
              onChange={(_event, selected) => {
                if (selected) setDraft(selected);
              }}
              style={{ width: '100%', height: 216 }}
            />
          ) : null}
        </ModalSheet>
      ) : null}
    </>
  );
}
