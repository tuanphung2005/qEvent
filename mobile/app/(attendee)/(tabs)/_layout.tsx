import { Tabs } from 'expo-router';
import {
  CalendarDaysIcon,
  RadioIcon,
  ReceiptTextIcon,
  TicketIcon,
  UserRoundIcon,
} from 'lucide-react-native';

import { Icon } from '@/components/ui/icon';
import { colors } from '@/theme/tokens';

/** Attendee tabs: Sự kiện · Vé · Đơn hàng · Live · Tài khoản. */
export default function AttendeeTabsLayout() {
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
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen
        name="events/index"
        options={{
          title: 'Sự kiện',
          tabBarIcon: ({ color }) => <Icon as={CalendarDaysIcon} size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="tickets/index"
        options={{
          title: 'Vé',
          tabBarIcon: ({ color }) => <Icon as={TicketIcon} size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="orders/index"
        options={{
          title: 'Đơn hàng',
          tabBarIcon: ({ color }) => <Icon as={ReceiptTextIcon} size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="live/index"
        options={{
          title: 'Live',
          tabBarIcon: ({ color }) => <Icon as={RadioIcon} size={22} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Tài khoản',
          tabBarIcon: ({ color }) => <Icon as={UserRoundIcon} size={22} color={color} />,
        }}
      />
    </Tabs>
  );
}
