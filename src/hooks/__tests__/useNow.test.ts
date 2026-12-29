import { act, renderHook } from '@testing-library/react-native';

import { useNow } from '../useNow';

describe('useNow', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-29T09:00:00Z'));
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('moves forward every minute while the screen stays open', async () => {
    const { result } = await renderHook(() => useNow());
    expect(result.current.toISOString()).toBe('2026-12-29T09:00:00.000Z');

    await act(async () => {
      jest.advanceTimersByTime(60 * 1000);
    });

    expect(result.current.toISOString()).toBe('2026-12-29T09:01:00.000Z');
  });
});
