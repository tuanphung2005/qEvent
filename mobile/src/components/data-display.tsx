import { ChevronRightIcon, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function DetailRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <View className="flex-row items-start justify-between gap-3 py-1">
      <Text className="text-label text-muted-foreground">{label}</Text>
      {typeof value === 'string' ? (
        <Text className="flex-1 text-right text-label text-foreground">{value}</Text>
      ) : (
        <View className="flex-1 items-end">{value}</View>
      )}
    </View>
  );
}

export function StatTile({
  label,
  value,
  hint,
  valueClassName,
}: {
  label: string;
  value: string;
  hint?: string;
  valueClassName?: string;
}) {
  return (
    <Card className="min-w-0 flex-1">
      <CardContent className="gap-1 p-3">
        <Text className="text-label uppercase text-muted-foreground">{label}</Text>
        <Text className={cn('text-title tabular-nums text-foreground', valueClassName)}>
          {value}
        </Text>
        {hint ? <Text className="text-label text-muted-foreground">{hint}</Text> : null}
      </CardContent>
    </Card>
  );
}

export function ActionRow({
  icon,
  title,
  description,
  onPress,
  badge,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
  onPress: () => void;
  badge?: string;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={description ? `${title}. ${description}` : title}
      onPress={onPress}
      className="min-h-14 flex-row items-center gap-3 rounded-control bg-secondary px-3 py-2">
      <Icon as={icon} className="size-5 text-primary" />
      <View className="flex-1 gap-0.5">
        <Text className="text-body font-medium text-foreground">{title}</Text>
        {description ? (
          <Text className="text-label text-muted-foreground">{description}</Text>
        ) : null}
      </View>
      {badge ? (
        <Badge variant="secondary">
          <Text>{badge}</Text>
        </Badge>
      ) : null}
      <Icon as={ChevronRightIcon} className="size-4 text-muted-foreground" />
    </Pressable>
  );
}
