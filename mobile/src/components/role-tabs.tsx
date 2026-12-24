import type { LucideIcon } from 'lucide-react-native';
import { Tabs } from 'expo-router';
import {
  CalendarDaysIcon,
  LayoutDashboardIcon,
  RadioIcon,
  ReceiptTextIcon,
  RefreshCwIcon,
  ScanLineIcon,
  TicketIcon,
  UserRoundIcon,
} from 'lucide-react-native';

import { Icon } from '@/components/ui/icon';
import { colors } from '@/theme/tokens';

export type RoleTab = {
  name: string;
  title: string;
  icon: LucideIcon;
};

export const ATTENDEE_ROLE_TABS: RoleTab[] = [
  {
    name: 'events',
    title: 'Sự kiện',
    icon: CalendarDaysIcon,
  },
  {
    name: 'tickets',
    title: 'Vé',
    icon: TicketIcon,
  },
  {
    name: 'orders',
    title: 'Đơn hàng',
    icon: ReceiptTextIcon,
  },
  {
    name: 'live',
    title: 'Live',
    icon: RadioIcon,
  },
  {
    name: 'profile',
    title: 'Tài khoản',
    icon: UserRoundIcon,
  },
];

export const ORGANIZER_ROLE_TABS: RoleTab[] = [
  {
    name: 'dashboard',
    title: 'Tổng quan',
    icon: LayoutDashboardIcon,
  },
  {
    name: 'events',
    title: 'Sự kiện',
    icon: CalendarDaysIcon,
  },
  {
    name: 'tickets',
    title: 'Vé',
    icon: TicketIcon,
  },
  {
    name: 'checkins',
    title: 'Check-in',
    icon: ScanLineIcon,
  },
  {
    name: 'profile',
    title: 'Tài khoản',
    icon: UserRoundIcon,
  },
];

export const STAFF_ROLE_TABS: RoleTab[] = [
  {
    name: 'events',
    title: 'Quét',
    icon: ScanLineIcon,
  },
  {
    name: 'sync',
    title: 'Đồng bộ',
    icon: RefreshCwIcon,
  },
  {
    name: 'profile',
    title: 'Tài khoản',
    icon: UserRoundIcon,
  },
];

export const HOST_ROLE_TABS: RoleTab[] = [
  {
    name: 'events',
    title: 'Sự kiện',
    icon: CalendarDaysIcon,
  },
  {
    name: 'engagement',
    title: 'Tương tác',
    icon: RadioIcon,
  },
  {
    name: 'profile',
    title: 'Tài khoản',
    icon: UserRoundIcon,
  },
];

/**
 * Shared role tab navigator. React Navigation owns the bottom tab bar,
 * active state, safe-area inset and accessibility semantics.
 */
export function RoleTabs({ tabs }: { tabs: RoleTab[] }) {
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: colors.background },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelPosition: 'below-icon',
        tabBarLabelStyle: {
          fontSize: 11,
          lineHeight: 16,
          fontWeight: '500',
        },
        tabBarStyle: {
          backgroundColor: colors.card,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          elevation: 6,
          shadowColor: colors.text,
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.08,
          shadowRadius: 8,
        },
      }}>
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarLabel: tab.title,
            tabBarAccessibilityLabel: tab.title,
            tabBarButtonTestID: `role-tab-${tab.name.replace(/\//g, '-')}`,
            tabBarIcon: ({ color }) => (
              <Icon as={tab.icon} color={color as string} size={22} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
