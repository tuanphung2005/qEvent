import { parseStaffSelection, loadStaffSelection, saveStaffSelection } from '@/features/sync/staff-selection';

describe('parseStaffSelection', () => {
  it('returns the default gate when storage is empty or corrupt', () => {
    expect(parseStaffSelection(null)).toEqual({ eventId: null, eventName: null, gate: 'gate-1' });
    expect(parseStaffSelection('{not-json')).toEqual({
      eventId: null,
      eventName: null,
      gate: 'gate-1',
    });
  });

  it('keeps a valid selection and falls back on an unknown gate', () => {
    expect(
      parseStaffSelection(JSON.stringify({ eventId: 'e1', eventName: 'Summit', gate: 'gate-3' }))
    ).toEqual({ eventId: 'e1', eventName: 'Summit', gate: 'gate-3' });

    expect(parseStaffSelection(JSON.stringify({ gate: 'gate-99' })).gate).toBe('gate-1');
  });

  it('hands the latest selection to another tab before storage settles', async () => {
    await saveStaffSelection({ eventId: 'e2', eventName: 'DevOps', gate: 'gate-2' });

    await expect(loadStaffSelection()).resolves.toEqual({
      eventId: 'e2',
      eventName: 'DevOps',
      gate: 'gate-2',
    });
  });
});
