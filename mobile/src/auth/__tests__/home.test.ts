import { homeForRole } from '@/auth/home';

describe('homeForRole', () => {
  it.each([
    ['ORGANIZER', '/(organizer)/dashboard'],
    ['HOST', '/(host)/events'],
    ['STAFF', '/(staff)/events'],
    ['ATTENDEE', '/(attendee)/(tabs)/tickets'],
  ] as const)('routes %s to %s', (role, href) => {
    expect(homeForRole(role)).toBe(href);
  });

  it('falls back to attendee tickets for an unknown role', () => {
    expect(homeForRole(null)).toBe('/(attendee)/(tabs)/tickets');
  });
});
