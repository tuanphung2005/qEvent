export type MatchableTab = {
  readonly name: string;
  readonly activePrefixes: readonly string[];
};

export const ATTENDEE_TAB_PREFIXES = {
  events: ['/events'],
  tickets: ['/tickets'],
  orders: ['/orders'],
  live: ['/live'],
  profile: ['/profile'],
} as const;

export const ORGANIZER_TAB_PREFIXES = {
  dashboard: ['/dashboard', '/orders', '/engagement'],
  events: ['/events'],
  tickets: ['/tickets'],
  checkins: ['/checkins', '/scanner', '/sync'],
  profile: ['/profile'],
} as const;

export const STAFF_TAB_PREFIXES = {
  events: ['/events', '/scanner', '/engagement'],
  sync: ['/sync'],
  profile: ['/profile'],
} as const;

export const HOST_TAB_PREFIXES = {
  events: ['/events'],
  engagement: ['/engagement'],
  profile: ['/profile'],
} as const;

/** Pick the tab whose section contains the current pathname. */
export function findActiveTab<T extends MatchableTab>(
  tabs: readonly T[],
  pathname: string
): T | undefined {
  return tabs.find((tab) =>
    tab.activePrefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))
  );
}
