import type { LucideIcon } from 'lucide-react-native';
import { RefreshCwIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function LoadingBlock({ rows = 2, label = 'Đang tải…' }: { rows?: number; label?: string }) {
  return (
    <View className="gap-2" accessibilityLabel={label} accessibilityRole="progressbar">
      {Array.from({ length: rows }).map((_, index) => (
        <Skeleton key={index} className="h-16 rounded-card" />
      ))}
    </View>
  );
}

export function InlineError({
  message,
  onRetry,
  retryLabel = 'Thử lại',
}: {
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <View className="gap-2 rounded-card bg-destructive/10 p-3">
      <Text className="text-body text-destructive-strong">{message}</Text>
      {onRetry ? (
        <Button variant="outline" className="min-h-11 self-start" onPress={onRetry}>
          <Icon as={RefreshCwIcon} className="size-4" />
          <Text>{retryLabel}</Text>
        </Button>
      ) : null}
    </View>
  );
}

export function EmptyBlock({
  icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <View className="items-center gap-2 rounded-card bg-card px-5 py-8 shadow-sm shadow-black/5">
      <View className="size-12 items-center justify-center rounded-full bg-secondary">
        <Icon as={icon} className="size-6 text-muted-foreground" />
      </View>
      <Text className="text-center text-section text-foreground">{title}</Text>
      <Text className="text-center text-body text-muted-foreground">{description}</Text>
      {action}
    </View>
  );
}

export type SegmentItem<T extends string> = {
  value: T;
  label: string;
  icon?: LucideIcon;
};

export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: SegmentItem<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <View
      className="flex-row gap-1 rounded-control bg-secondary p-1"
      accessibilityRole="tablist"
      accessibilityLabel={label}>
      {items.map((item) => {
        const selected = item.value === value;
        return (
          <Button
            key={item.value}
            variant={selected ? 'default' : 'ghost'}
            className="min-h-11 flex-1 px-2"
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected }}
            onPress={() => onChange(item.value)}>
            {item.icon ? <Icon as={item.icon} className="size-4" /> : null}
            <Text className="text-label">{item.label}</Text>
          </Button>
        );
      })}
    </View>
  );
}

export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'success' | 'warning' | 'neutral' | 'destructive';
}) {
  const toneClasses = {
    success: { background: 'bg-success/10', text: 'text-success', dot: 'bg-success' },
    warning: {
      background: 'bg-warning/10',
      text: 'text-warning-foreground',
      dot: 'bg-warning',
    },
    neutral: {
      background: 'bg-secondary',
      text: 'text-muted-foreground',
      dot: 'bg-muted-foreground',
    },
    destructive: {
      background: 'bg-destructive/10',
      text: 'text-destructive-strong',
      dot: 'bg-destructive-strong',
    },
  }[tone];

  return (
    <View
      className={cn(
        'flex-row items-center gap-1.5 rounded-badge px-2 py-1',
        toneClasses.background
      )}>
      <View className={cn('size-1.5 rounded-full', toneClasses.dot)} />
      <Text className={cn('text-label', toneClasses.text)} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

export function PanelHeader({
  icon,
  title,
  count,
  onRefresh,
  refreshing,
  actions,
}: {
  icon: LucideIcon;
  title: string;
  count?: number;
  onRefresh: () => void;
  refreshing: boolean;
  actions?: ReactNode;
}) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2">
        <Icon as={icon} className="size-5 text-primary" />
        <Text className="flex-1 text-section text-foreground">{title}</Text>
        {typeof count === 'number' ? (
          <View className="rounded-badge bg-secondary px-2 py-0.5">
            <Text className="text-label text-muted-foreground">{count}</Text>
          </View>
        ) : null}
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          accessibilityLabel={`Làm mới ${title.toLowerCase()}`}
          disabled={refreshing}
          onPress={onRefresh}>
          <Icon as={RefreshCwIcon} className={cn('size-4', refreshing && 'opacity-50')} />
        </Button>
      </View>
      {actions}
    </View>
  );
}
