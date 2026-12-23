import type { LucideIcon } from 'lucide-react-native';
import { router, Tabs, usePathname, type Href } from 'expo-router';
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
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import {
  ATTENDEE_TAB_PREFIXES,
  findActiveTab,
  HOST_TAB_PREFIXES,
  ORGANIZER_TAB_PREFIXES,
  STAFF_TAB_PREFIXES,
} from '@/lib/role-tab-match';
import { colors } from '@/theme/tokens';

export type RoleTab = {
  name: string;
  title: string;
  icon: LucideIcon;
  href: Href;
  activePrefixes: string[];
};

function roleHref(path: string): Href {
  return path as unknown as Href;
}

export const ATTENDEE_ROLE_TABS: RoleTab[] = [
  {
    name: 'events/index',
    title: 'Sự kiện',
    icon: CalendarDaysIcon,
    href: roleHref('/(attendee)/(tabs)/events'),
    activePrefixes: [...ATTENDEE_TAB_PREFIXES.events],
  },
  {
    name: 'tickets/index',
    title: 'Vé',
    icon: TicketIcon,
    href: roleHref('/(attendee)/(tabs)/tickets'),
    activePrefixes: [...ATTENDEE_TAB_PREFIXES.tickets],
  },
  {
    name: 'orders/index',
    title: 'Đơn hàng',
    icon: ReceiptTextIcon,
    href: roleHref('/(attendee)/(tabs)/orders'),
    activePrefixes: [...ATTENDEE_TAB_PREFIXES.orders],
  },
  {
    name: 'live/index',
    title: 'Live',
    icon: RadioIcon,
    href: roleHref('/(attendee)/(tabs)/live'),
    activePrefixes: [...ATTENDEE_TAB_PREFIXES.live],
  },
  {
    name: 'profile',
    title: 'Tài khoản',
    icon: UserRoundIcon,
    href: roleHref('/(attendee)/(tabs)/profile'),
    activePrefixes: [...ATTENDEE_TAB_PREFIXES.profile],
  },
];

export const ORGANIZER_ROLE_TABS: RoleTab[] = [
  {
    name: 'dashboard',
    title: 'Tổng quan',
    icon: LayoutDashboardIcon,
    href: roleHref('/(organizer)/(tabs)/dashboard'),
    activePrefixes: [...ORGANIZER_TAB_PREFIXES.dashboard],
  },
  {
    name: 'events/index',
    title: 'Sự kiện',
    icon: CalendarDaysIcon,
    href: roleHref('/(organizer)/(tabs)/events'),
    activePrefixes: [...ORGANIZER_TAB_PREFIXES.events],
  },
  {
    name: 'tickets/index',
    title: 'Vé',
    icon: TicketIcon,
    href: roleHref('/(organizer)/(tabs)/tickets'),
    activePrefixes: [...ORGANIZER_TAB_PREFIXES.tickets],
  },
  {
    name: 'checkins/index',
    title: 'Check-in',
    icon: ScanLineIcon,
    href: roleHref('/(organizer)/(tabs)/checkins'),
    activePrefixes: [...ORGANIZER_TAB_PREFIXES.checkins],
  },
  {
    name: 'profile',
    title: 'Tài khoản',
    icon: UserRoundIcon,
    href: roleHref('/(organizer)/(tabs)/profile'),
    activePrefixes: [...ORGANIZER_TAB_PREFIXES.profile],
  },
];

export const STAFF_ROLE_TABS: RoleTab[] = [
  {
    name: 'events',
    title: 'Quét',
    icon: ScanLineIcon,
    href: roleHref('/(staff)/(tabs)/events'),
    activePrefixes: [...STAFF_TAB_PREFIXES.events],
  },
  {
    name: 'sync',
    title: 'Đồng bộ',
    icon: RefreshCwIcon,
    href: roleHref('/(staff)/(tabs)/sync'),
    activePrefixes: [...STAFF_TAB_PREFIXES.sync],
  },
  {
    name: 'profile',
    title: 'Tài khoản',
    icon: UserRoundIcon,
    href: roleHref('/(staff)/(tabs)/profile'),
    activePrefixes: [...STAFF_TAB_PREFIXES.profile],
  },
];

export const HOST_ROLE_TABS: RoleTab[] = [
  {
    name: 'events',
    title: 'Sự kiện',
    icon: CalendarDaysIcon,
    href: roleHref('/(host)/(tabs)/events'),
    activePrefixes: [...HOST_TAB_PREFIXES.events],
  },
  {
    name: 'engagement',
    title: 'Tương tác',
    icon: RadioIcon,
    href: roleHref('/(host)/(tabs)/engagement'),
    activePrefixes: [...HOST_TAB_PREFIXES.engagement],
  },
  {
    name: 'profile',
    title: 'Tài khoản',
    icon: UserRoundIcon,
    href: roleHref('/(host)/(tabs)/profile'),
    activePrefixes: [...HOST_TAB_PREFIXES.profile],
  },
];

/**
 * Shared tab navigator for every role. The built-in bar is hidden because
 * RoleTabBar is rendered by each role shell so it stays visible on stack
 * detail screens too.
 */
export function RoleTabs({ tabs }: { tabs: RoleTab[] }) {
  return (
    <Tabs
      backBehavior="history"
      tabBar={() => null}
      screenOptions={{
        headerShown: false,
        freezeOnBlur: true,
        sceneStyle: { backgroundColor: colors.background },
      }}>
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />
      ))}
    </Tabs>
  );
}

/** Persistent bottom navigation rendered by each role shell above its stack. */
export function RoleTabBar({ tabs }: { tabs: RoleTab[] }) {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const active = findActiveTab(tabs, pathname) ?? tabs[0];

  return (
    <View
      accessibilityRole="tablist"
      className="flex-row border-t border-border bg-card shadow-elevation-card"
      style={{ paddingBottom: Math.max(insets.bottom, 8), paddingTop: 6 }}>
      {tabs.map((tab) => {
        const selected = tab.name === active?.name;
        return (
          <Pressable
            key={tab.name}
            accessibilityRole="tab"
            accessibilityLabel={tab.title}
            accessibilityState={{ selected }}
            testID={`role-tab-${tab.name.replace(/\//g, '-')}`}
            onPress={() => router.navigate(tab.href)}
            className="flex-1 items-center justify-center gap-1 py-1">
            <Icon as={tab.icon} color={selected ? colors.primary : colors.textMuted} size={22} />
            <Text
              numberOfLines={1}
              style={{ fontSize: 11, lineHeight: 16, fontWeight: '500' }}
              className={selected ? 'text-primary' : 'text-muted-foreground'}>
              {tab.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
