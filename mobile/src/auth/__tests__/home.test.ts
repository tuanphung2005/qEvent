import { homeForRole, postAuthTarget } from '@/auth/home';

describe('homeForRole', () => {
  it.each([
    ['ORGANIZER', '/(organizer)/(tabs)/dashboard'],
    ['HOST', '/(host)/(tabs)/events'],
    ['STAFF', '/(staff)/(tabs)/events'],
    ['ATTENDEE', '/(attendee)/(tabs)/tickets'],
  ] as const)('routes %s to %s', (role, href) => {
    expect(homeForRole(role)).toBe(href);
  });

  it('falls back to attendee tickets for an unknown role', () => {
    expect(homeForRole(null)).toBe('/(attendee)/(tabs)/tickets');
  });
});

describe('postAuthTarget', () => {
  it('returns attendees to the event checkout or invite after auth', () => {
    expect(postAuthTarget('ATTENDEE', { eventId: 'event-1' })).toBe(
      '/(attendee)/(tabs)/events/event-1'
    );
    expect(postAuthTarget('ATTENDEE', { returnTo: 'QE-INV-42' })).toBe('/join/QE-INV-42');
  });

  it('ignores attendee deep-link params for staff roles', () => {
    expect(postAuthTarget('ORGANIZER', { eventId: 'event-1' })).toBe(
      '/(organizer)/(tabs)/dashboard'
    );
  });
});
