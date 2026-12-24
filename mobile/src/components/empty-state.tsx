import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

export function EmptyState({
  icon,
  title,
  description,
  action,
  actionLabel,
  onAction,
}: {
  icon?: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View className="items-center gap-2 rounded-card bg-card px-6 py-10 shadow-elevation-card">
      {icon ? (
        <View className="size-14 items-center justify-center rounded-full bg-secondary">
          <Icon as={icon} className="size-7 text-muted-foreground" />
        </View>
      ) : null}
      <Text className="text-center text-section text-foreground">{title}</Text>
      <Text className="text-center text-body text-muted-foreground">{description}</Text>
      {action ??
        (actionLabel && onAction ? (
          <Button
            variant="secondary"
            className="mt-1 min-h-12 self-stretch"
            onPress={onAction}>
            <Text>{actionLabel}</Text>
          </Button>
        ) : null)}
    </View>
  );
}
