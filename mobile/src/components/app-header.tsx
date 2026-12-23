import { ArrowLeftIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type AppHeaderProps = {
  title: string;
  subtitle?: string;
  backLabel?: string;
  onBack?: () => void;
  right?: ReactNode;
  className?: string;
  testID?: string;
};

/**
 * Shared top bar for every role. Pushed screens get the circular back button
 * used by attendee detail screens; tab roots get the large display title.
 */
export function AppHeader({
  title,
  subtitle,
  backLabel,
  onBack,
  right,
  className,
  testID,
}: AppHeaderProps) {
  if (onBack) {
    return (
      <View testID={testID} className={cn('flex-row items-center gap-3', className)}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={backLabel ?? 'Quay lại'}
          hitSlop={8}
          onPress={onBack}
          className="size-12 shrink-0 items-center justify-center rounded-control bg-card shadow-elevation-card active:bg-secondary">
          <Icon as={ArrowLeftIcon} className="size-5 text-foreground" />
        </Pressable>
        <View className="flex-1 gap-0.5">
          <Text className="text-title text-foreground" numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text className="text-label text-muted-foreground" numberOfLines={2}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right ? <View className="shrink-0">{right}</View> : null}
      </View>
    );
  }

  return (
    <View testID={testID} className={cn('flex-row items-start justify-between gap-3', className)}>
      <View className="flex-1 gap-1">
        <Text className="text-display text-foreground">{title}</Text>
        {subtitle ? <Text className="text-body text-muted-foreground">{subtitle}</Text> : null}
      </View>
      {right ? <View className="shrink-0">{right}</View> : null}
    </View>
  );
}
