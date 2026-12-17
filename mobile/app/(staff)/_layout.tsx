import { Tabs } from 'expo-router';
import { RefreshCwIcon, ScanLineIcon, UserRoundIcon } from 'lucide-react-native';

import { Icon } from '@/components/ui/icon';
import { colors } from '@/theme/tokens';

export default function StaffLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopWidth: 0,
          elevation: 0,
        },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '500' },
      }}>
      <Tabs.Screen
        name="events"
        options={{
          title: 'Quét',
          tabBarIcon: ({ color, size }) => <Icon as={ScanLineIcon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="scanner"
        options={{
          href: null,
          title: 'Máy quét',
          tabBarStyle: { display: 'none' },
        }}
      />
      <Tabs.Screen
        name="sync"
        options={{
          title: 'Đồng bộ',
          tabBarIcon: ({ color, size }) => <Icon as={RefreshCwIcon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen name="engagement" options={{ href: null, title: 'Tương tác' }} />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Tài khoản',
          tabBarIcon: ({ color, size }) => <Icon as={UserRoundIcon} color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
