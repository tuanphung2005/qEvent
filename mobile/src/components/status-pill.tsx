import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'neutral';

const TONE_DOT: Record<StatusTone, string> = {
  success: 'bg-success',
  warning: 'bg-warning',
  error: 'bg-destructive',
  info: 'bg-primary',
  neutral: 'bg-muted-foreground',
};

/** Status is always a dot + label, never bare coloured text (DESIGN.md). */
export function StatusPill({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: StatusTone;
}) {
  return (
    <View className="shrink-0 flex-row items-center gap-1.5 rounded-badge bg-secondary px-2 py-1">
      <View className={cn('size-1.5 rounded-full', TONE_DOT[tone])} />
      <Text className="text-label text-foreground" numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}
