import { Stack } from 'expo-router';

import { colors } from '@/theme/tokens';

/** Shared stack used inside each tab so pushed screens keep the tab bar. */
export function RoleStack() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    />
  );
}
