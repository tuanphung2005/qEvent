import type { UseQueryResult } from '@tanstack/react-query';
import { CalendarDaysIcon, MapPinIcon, TicketIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { LoadingBlock } from '@/components/loading-state';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { formatMoney, formatRange } from '@/features/organizer/format';
import { colors } from '@/theme/tokens';
import type { AttendeeEvent } from './api';
import { lowestAvailablePrice, ticketTypeAvailable } from './lib';

export function EventCard({
  event,
  onBuy,
}: {
  event: AttendeeEvent;
  onBuy: () => void;
}) {
  const available = event.ticketTypes.filter((type) => ticketTypeAvailable(type) > 0);
  const lowestPrice = lowestAvailablePrice(event);
  const soldOut = available.length === 0;

  return (
    <Card className="gap-3 py-4">
      <CardContent className="gap-3 px-4">
        <View className="gap-1">
          <Text className="text-section text-foreground" numberOfLines={2}>
            {event.name}
          </Text>
          <View className="flex-row items-center gap-2">
            <Icon as={MapPinIcon} className="size-4 text-muted-foreground" />
            <Text className="flex-1 text-label text-muted-foreground" numberOfLines={1}>
              {event.venue}
            </Text>
          </View>
          <View className="flex-row items-center gap-2">
            <Icon as={CalendarDaysIcon} className="size-4 text-muted-foreground" />
            <Text className="flex-1 text-label text-muted-foreground" numberOfLines={2}>
              {formatRange(event.startTime, event.endTime)}
            </Text>
          </View>
        </View>

        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-row items-center gap-2">
            <View className={cn('rounded-badge px-2 py-1', soldOut ? 'bg-secondary' : 'bg-primary/10')}>
              <Text
                className={cn(
                  'text-label font-semibold tabular-nums',
                  soldOut ? 'text-muted-foreground' : 'text-primary'
                )}>
                {soldOut || lowestPrice === null ? 'Hết vé' : `Từ ${formatMoney(lowestPrice)}`}
              </Text>
            </View>
          </View>
          <Button
            className="min-h-12"
            disabled={soldOut}
            accessibilityLabel={soldOut ? `${event.name} đã hết vé` : `Mua vé ${event.name}`}
            onPress={onBuy}>
            <Icon as={TicketIcon} className="size-4" />
            <Text>Mua vé</Text>
          </Button>
        </View>
      </CardContent>
    </Card>
  );
}

export function EventCatalogue({
  query,
  onBuy,
  header,
}: {
  query: UseQueryResult<AttendeeEvent[]>;
  onBuy: (event: AttendeeEvent) => void;
  header?: ReactNode;
}) {
  if (query.isLoading) {
    return (
      <View className="gap-3 p-4 pb-8">
        {header}
        <LoadingBlock rows={3} label="Đang tải sự kiện" />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View className="gap-3 p-4 pb-8">
        {header}
        <ErrorState
          variant="card"
          title="Không tải được sự kiện"
          message={
            query.error instanceof Error ? query.error.message : 'Kiểm tra kết nối rồi thử lại.'
          }
          onRetry={() => void query.refetch()}
        />
      </View>
    );
  }

  const events = query.data ?? [];

  return (
    <FlatList
      data={events}
      keyExtractor={(event) => event.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 12 }}
      ListHeaderComponent={<View className="gap-3">{header}</View>}
      refreshControl={
        <RefreshControl
          refreshing={query.isRefetching}
          onRefresh={() => void query.refetch()}
          tintColor={colors.primary}
          colors={[colors.primary]}
        />
      }
      ListEmptyComponent={
        <EmptyState
          icon={CalendarDaysIcon}
          title="Chưa có sự kiện mở bán"
          description="Các sự kiện đang mở bán sẽ xuất hiện ở đây."
        />
      }
      renderItem={({ item }) => (
        <EventCard event={item} onBuy={() => onBuy(item)} />
      )}
    />
  );
}

/** Selectable radio-style row used by checkout ticket types and methods. */
export function OptionRow({
  title,
  description,
  trailing,
  selected,
  disabled,
  onPress,
  accessibilityLabel,
}: {
  title: string;
  description?: string;
  trailing?: string;
  selected?: boolean;
  disabled?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: Boolean(selected), disabled: Boolean(disabled) }}
      disabled={disabled}
      onPress={onPress}
      className={cn(
        'min-h-14 flex-row items-center gap-3 rounded-control px-3 py-2',
        selected ? 'bg-primary/10' : 'bg-secondary',
        disabled && 'opacity-50'
      )}>
      <View className="flex-1 gap-0.5">
        <Text
          className={cn(
            'text-body font-medium',
            selected ? 'text-primary' : 'text-foreground'
          )}
          numberOfLines={1}>
          {title}
        </Text>
        {description ? (
          <Text className="text-label text-muted-foreground" numberOfLines={2}>
            {description}
          </Text>
        ) : null}
      </View>
      {trailing ? (
        <Text className="text-label font-semibold tabular-nums text-foreground">{trailing}</Text>
      ) : null}
    </Pressable>
  );
}
