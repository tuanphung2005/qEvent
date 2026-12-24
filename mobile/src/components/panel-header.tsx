import { RefreshCwIcon, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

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
