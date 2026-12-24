import { Pressable, ScrollView } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export function FilterChips<T extends string>({
  options,
  value,
  onChange,
  label,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityLabel={label}
      // ScrollView defaults to flexGrow: 1; inside a flex-grow column with spare
      // height (e.g. short filtered lists) that stretches the pills vertically.
      style={{ flexGrow: 0 }}
      contentContainerStyle={{ gap: 8, alignItems: 'center' }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            className={cn(
              'min-h-11 shrink-0 items-center justify-center rounded-full px-3',
              selected ? 'bg-primary' : 'bg-secondary'
            )}>
            <Text
              className={cn(
                'text-label',
                selected ? 'text-primary-foreground' : 'text-foreground'
              )}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
