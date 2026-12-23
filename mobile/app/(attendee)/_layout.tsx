import { Stack } from 'expo-router';
import { View } from 'react-native';

import { RoleTabBar, ATTENDEE_ROLE_TABS } from '@/components/role-tabs';
import { colors } from '@/theme/tokens';

export const unstable_settings = { anchor: '(tabs)' };

/**
 * Attendee shell: tabs for the main console and a stack for detail screens.
 * RoleTabBar sits outside the stack so bottom navigation stays visible on
 * every pushed screen and Android back pops to the caller.
 */
export default function AttendeeLayout() {
  return (
    <View className="flex-1 bg-background">
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      <RoleTabBar tabs={ATTENDEE_ROLE_TABS} />
    </View>
  );
}
