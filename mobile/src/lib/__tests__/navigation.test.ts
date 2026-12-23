import type { Href } from 'expo-router';

import { goBack } from '../navigation';

const mockCanGoBack = jest.fn();
const mockBack = jest.fn();
const mockReplace = jest.fn();

jest.mock('expo-router', () => ({
  router: {
    canGoBack: () => mockCanGoBack(),
    back: () => mockBack(),
    replace: (href: unknown) => mockReplace(href),
  },
}));

const fallback = '/(attendee)/(tabs)/tickets' as unknown as Href;

describe('goBack', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('pops the stack when there is history', () => {
    mockCanGoBack.mockReturnValue(true);
    goBack(fallback);
    expect(mockBack).toHaveBeenCalledTimes(1);
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('replaces with the fallback when there is no history', () => {
    mockCanGoBack.mockReturnValue(false);
    goBack(fallback);
    expect(mockReplace).toHaveBeenCalledWith(fallback);
    expect(mockBack).not.toHaveBeenCalled();
  });
});
