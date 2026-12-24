import { View } from 'react-native';

import { Skeleton } from '@/components/ui/skeleton';

export function LoadingBlock({
  rows = 3,
  label = 'Đang tải…',
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <View className="gap-3" accessibilityLabel={label} accessibilityRole="progressbar">
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} className="gap-2 rounded-card bg-card p-4 shadow-elevation-card">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-3 w-1/3" />
        </View>
      ))}
    </View>
  );
}
