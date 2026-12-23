import {
  ATTENDEE_TAB_PREFIXES,
  findActiveTab,
  HOST_TAB_PREFIXES,
  ORGANIZER_TAB_PREFIXES,
  STAFF_TAB_PREFIXES,
} from '../role-tab-match';

function tabsFor(prefixes: Record<string, readonly string[]>) {
  return Object.entries(prefixes).map(([name, activePrefixes]) => ({ name, activePrefixes }));
}

describe('findActiveTab', () => {
  const organizer = tabsFor(ORGANIZER_TAB_PREFIXES);
  const attendee = tabsFor(ATTENDEE_TAB_PREFIXES);
  const staff = tabsFor(STAFF_TAB_PREFIXES);
  const host = tabsFor(HOST_TAB_PREFIXES);

  it.each([
    ['/orders', 'dashboard'],
    ['/orders/order-1', 'dashboard'],
    ['/engagement', 'dashboard'],
    ['/dashboard', 'dashboard'],
    ['/events', 'events'],
    ['/events/event-1', 'events'],
    ['/events/new', 'events'],
    ['/tickets', 'tickets'],
    ['/tickets/ticket-1', 'tickets'],
    ['/checkins', 'checkins'],
    ['/scanner', 'checkins'],
    ['/sync', 'checkins'],
    ['/profile', 'profile'],
  ])('organizer %s -> %s', (pathname, expected) => {
    expect(findActiveTab(organizer, pathname)?.name).toBe(expected);
  });

  it.each([
    ['/events/event-1', 'events'],
    ['/tickets/ticket-1', 'tickets'],
    ['/orders/order-1', 'orders'],
    ['/live/session-1/qa', 'live'],
    ['/profile', 'profile'],
  ])('attendee %s -> %s', (pathname, expected) => {
    expect(findActiveTab(attendee, pathname)?.name).toBe(expected);
  });

  it.each([
    ['/events', 'events'],
    ['/scanner', 'events'],
    ['/engagement', 'events'],
    ['/sync', 'sync'],
    ['/profile', 'profile'],
  ])('staff %s -> %s', (pathname, expected) => {
    expect(findActiveTab(staff, pathname)?.name).toBe(expected);
  });

  it.each([
    ['/events/event-1', 'events'],
    ['/engagement', 'engagement'],
    ['/profile', 'profile'],
  ])('host %s -> %s', (pathname, expected) => {
    expect(findActiveTab(host, pathname)?.name).toBe(expected);
  });

  it('returns undefined when no prefix matches', () => {
    expect(findActiveTab(organizer, '/unknown')).toBeUndefined();
  });
});
