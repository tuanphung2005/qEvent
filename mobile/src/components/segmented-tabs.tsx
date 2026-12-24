import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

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
