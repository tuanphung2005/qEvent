import { Tabs } from 'expo-router';
import {
  CalendarDaysIcon,
  LayoutDashboardIcon,
  ScanLineIcon,
  TicketIcon,
  UserRoundIcon,
} from 'lucide-react-native';

import { Icon } from '@/components/ui/icon';
import { colors } from '@/theme/tokens';

/**
 * Organizer tabs. Detail and form routes live inside the tab navigator but are
 * hidden from the bar (`href: null`) so the console keeps the mobile tab model.
 */
export default function OrganizerLayout() {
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
        sceneStyle: { backgroundColor: colors.background },
      }}>
      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Tổng quan',
          tabBarIcon: ({ color, size }) => (
            <Icon as={LayoutDashboardIcon} color={color} size={size} />
          ),
        }}
      />
      <Tabs.Screen
        name="events/index"
        options={{
          title: 'Sự kiện',
          tabBarIcon: ({ color, size }) => <Icon as={CalendarDaysIcon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="tickets/index"
        options={{
          title: 'Vé',
          tabBarIcon: ({ color, size }) => <Icon as={TicketIcon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="checkins/index"
        options={{
          title: 'Check-in',
          tabBarIcon: ({ color, size }) => <Icon as={ScanLineIcon} color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Tài khoản',
          tabBarIcon: ({ color, size }) => <Icon as={UserRoundIcon} color={color} size={size} />,
        }}
      />

      <Tabs.Screen name="events/new" options={{ href: null, title: 'Tạo sự kiện' }} />
      <Tabs.Screen
        name="events/[eventId]/index"
        options={{ href: null, title: 'Chi tiết sự kiện' }}
      />
      <Tabs.Screen name="events/[eventId]/rooms" options={{ href: null, title: 'Phòng' }} />
      <Tabs.Screen name="events/[eventId]/sessions" options={{ href: null, title: 'Phiên' }} />
      <Tabs.Screen
        name="events/[eventId]/ticket-types"
        options={{ href: null, title: 'Loại vé' }}
      />
      <Tabs.Screen name="events/[eventId]/team" options={{ href: null, title: 'Đội ngũ' }} />
      <Tabs.Screen name="events/[eventId]/invites" options={{ href: null, title: 'Lời mời' }} />
      <Tabs.Screen name="tickets/[ticketId]" options={{ href: null, title: 'Chi tiết vé' }} />
      <Tabs.Screen name="orders/index" options={{ href: null, title: 'Đơn hàng' }} />
      <Tabs.Screen name="orders/[orderId]" options={{ href: null, title: 'Chi tiết đơn' }} />
      <Tabs.Screen name="engagement" options={{ href: null, title: 'Tương tác' }} />
    </Tabs>
  );
}
