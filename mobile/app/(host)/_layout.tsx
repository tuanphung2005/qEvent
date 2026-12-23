import { Stack } from 'expo-router';
import { View } from 'react-native';

import { RoleTabBar, HOST_ROLE_TABS } from '@/components/role-tabs';
import { colors } from '@/theme/tokens';

export const unstable_settings = { anchor: '(tabs)' };

/** Host shell: stack over tabs so session details pop cleanly; bar persists. */
export default function HostLayout() {
  return (
    <View className="flex-1 bg-background">
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      />
      <RoleTabBar tabs={HOST_ROLE_TABS} />
    </View>
  );
}
