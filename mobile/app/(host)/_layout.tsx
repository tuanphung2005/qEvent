import { Tabs } from 'expo-router';
import { CalendarDaysIcon, RadioIcon, UserRoundIcon } from 'lucide-react-native';

import { Icon } from '@/components/ui/icon';
import { colors } from '@/theme/tokens';

export default function HostLayout() {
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
          title: 'Sự kiện',
          tabBarIcon: ({ color, size }) => <Icon as={CalendarDaysIcon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="engagement"
        options={{
          title: 'Tương tác',
          tabBarIcon: ({ color, size }) => <Icon as={RadioIcon} color={color} size={size} />,
        }}
      />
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
