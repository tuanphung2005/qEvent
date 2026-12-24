import { ChevronDownIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ModalSheet } from '@/components/modal-sheet';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { Event } from './api';

export function EventPicker({
  events,
  eventId,
  onSelect,
  loading,
  label = 'Sự kiện đang xem',
}: {
  events: Event[];
  eventId: string | null;
  onSelect: (eventId: string) => void;
  loading?: boolean;
  label?: string;
}) {
  const [open, setOpen] = useState(false);
  const selected = events.find((event) => event.id === eventId) ?? null;
  const disabled = loading || events.length === 0;

  return (
    <View className="gap-1.5">
      <Text className="text-label text-muted-foreground">{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={selected ? `Đổi sự kiện, đang chọn ${selected.name}` : 'Chọn sự kiện'}
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={() => setOpen(true)}
        className={cn(
          'min-h-14 flex-row items-center gap-3 rounded-control bg-card px-3 py-2',
          disabled && 'opacity-60'
        )}>
        <View className="flex-1 gap-0.5">
          <Text className="text-body font-medium text-foreground" numberOfLines={1}>
            {loading ? 'Đang tải sự kiện…' : (selected?.name ?? 'Chọn sự kiện')}
          </Text>
          <Text className="text-label text-muted-foreground" numberOfLines={1}>
            {selected
              ? selected.venue
              : events.length === 0
                ? 'Chưa có sự kiện nào'
                : 'Bấm để chọn'}
          </Text>
        </View>
        <Icon as={ChevronDownIcon} className="size-5 text-muted-foreground" />
      </Pressable>

      <ModalSheet visible={open} title="Chọn sự kiện" onClose={() => setOpen(false)}>
        {events.length === 0 ? (
          <Text className="text-label text-muted-foreground">Chưa có sự kiện nào.</Text>
        ) : (
          events.map((event) => {
            const isSelected = event.id === eventId;
            return (
              <Pressable
                key={event.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                onPress={() => {
                  onSelect(event.id);
                  setOpen(false);
                }}
                className={cn(
                  'min-h-14 justify-center gap-0.5 rounded-control px-3 py-2',
                  isSelected ? 'bg-primary/10' : 'bg-secondary'
                )}>
                <Text className="text-body font-medium text-foreground">{event.name}</Text>
                <Text className="text-label text-muted-foreground">{event.venue}</Text>
              </Pressable>
            );
          })
        )}
      </ModalSheet>
    </View>
  );
}
