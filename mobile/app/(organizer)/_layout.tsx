import { Stack } from 'expo-router';
import { View } from 'react-native';

import { RoleTabBar, ORGANIZER_ROLE_TABS } from '@/components/role-tabs';
import { colors } from '@/theme/tokens';

export const unstable_settings = { anchor: '(tabs)' };

/**
 * Organizer shell: tabs for the main console and a stack for event, ticket,
 * order and engagement detail screens. Bottom navigation stays visible.
 */
export default function OrganizerLayout() {
  return (
    <View className="flex-1 bg-background">
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      <RoleTabBar tabs={ORGANIZER_ROLE_TABS} />
    </View>
  );
}
