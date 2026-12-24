import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import type { StatusTone } from '@/components/status-pill';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

const TONE_SURFACE: Record<StatusTone, string> = {
  success: 'bg-success/15',
  warning: 'bg-warning/15',
  error: 'bg-destructive/15',
  info: 'bg-primary/10',
  neutral: 'bg-secondary',
};

const TONE_TEXT: Record<StatusTone, string> = {
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-destructive-strong',
  info: 'text-primary',
  neutral: 'text-muted-foreground',
};

export function Notice({
  tone = 'info',
  title,
  message,
  icon,
}: {
  tone?: StatusTone;
  title?: string;
  message: string;
  icon?: LucideIcon;
}) {
  return (
    <View className={cn('gap-1 rounded-control px-3 py-2', TONE_SURFACE[tone])}>
      {title ? (
        <Text className={cn('text-label font-semibold', TONE_TEXT[tone])}>{title}</Text>
      ) : null}
      {icon ? (
        <View className="flex-row items-start gap-2">
          <Icon as={icon} className={cn('mt-0.5 size-4', TONE_TEXT[tone])} />
          <Text className={cn('flex-1 text-label', TONE_TEXT[tone])}>{message}</Text>
        </View>
      ) : (
        <Text className={cn('text-label', TONE_TEXT[tone])}>{message}</Text>
      )}
    </View>
  );
}
