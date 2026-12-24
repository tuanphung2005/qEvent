import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Label } from '@/components/ui/label';
import { Text } from '@/components/ui/text';

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string | null;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <View className="gap-1.5">
      <Label>{label}</Label>
      {children}
      {hint ? <Text className="text-label text-muted-foreground">{hint}</Text> : null}
      {error ? (
        <Text accessibilityLiveRegion="polite" className="text-label text-destructive-strong">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
