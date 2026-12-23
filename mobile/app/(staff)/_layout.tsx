import { Stack } from 'expo-router';
import { View } from 'react-native';

import { RoleTabBar, STAFF_ROLE_TABS } from '@/components/role-tabs';
import { colors } from '@/theme/tokens';

export const unstable_settings = { anchor: '(tabs)' };

/**
 * Staff shell: tabs for gate setup/sync/profile, stack for scanner and
 * engagement. Bottom navigation stays visible across stack screens.
 */
export default function StaffLayout() {
  return (
    <View className="flex-1 bg-background">
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      <RoleTabBar tabs={STAFF_ROLE_TABS} />
    </View>
  );
}
