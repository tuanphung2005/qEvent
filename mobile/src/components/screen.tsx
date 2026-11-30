import type { ReactNode } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { cn } from '@/lib/utils';

type ScreenProps = {
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  scroll?: boolean;
  edges?: ('top' | 'right' | 'bottom' | 'left')[];
};

/** Shared shell: canvas background, safe area, and optional scroll for forms. */
export function Screen({
  children,
  className,
  contentClassName,
  scroll = false,
  edges = ['top', 'right', 'bottom', 'left'],
}: ScreenProps) {
  return (
    <SafeAreaView edges={edges} className={cn('flex-1 bg-background', className)}>
      {scroll ? (
        <KeyboardAwareScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          bottomOffset={16}>
          <View className={cn('flex-grow p-4', contentClassName)}>{children}</View>
        </KeyboardAwareScrollView>
      ) : (
        <View className={cn('flex-1 p-4', contentClassName)}>{children}</View>
      )}
    </SafeAreaView>
  );
}
