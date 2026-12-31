import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { useHomeGuide } from '../useHomeGuide';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
let mockFocused = true;
jest.mock('expo-router', () => ({ useIsFocused: () => mockFocused }));

const KEY = '@giut/home/first-visit-guide:v1';

beforeEach(async () => {
  mockFocused = true;
  await AsyncStorage.clear();
});

describe('useHomeGuide', () => {
  it('shows the guide on the first visit and remembers it once finished', async () => {
    const { result } = await renderHook(() => useHomeGuide());
    await waitFor(() => expect(result.current.visible).toBe(true));

    await act(() => result.current.finish());

    expect(result.current.visible).toBe(false);
    await waitFor(async () => expect(await AsyncStorage.getItem(KEY)).toBe('true'));
  });

  it('does not show the guide again on this device', async () => {
    await AsyncStorage.setItem(KEY, 'true');
    const { result } = await renderHook(() => useHomeGuide());

    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.visible).toBe(false);
  });

  it('waits until home is in front', async () => {
    mockFocused = false;
    const { result, rerender } = await renderHook(() => useHomeGuide());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.visible).toBe(false);

    mockFocused = true;
    await rerender({});
    expect(result.current.visible).toBe(true);
  });

  it('shows the guide again from the home button after it was seen', async () => {
    await AsyncStorage.setItem(KEY, 'true');
    const { result } = await renderHook(() => useHomeGuide());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(result.current.visible).toBe(false);

    await act(() => result.current.show());

    expect(result.current.visible).toBe(true);
  });
});
