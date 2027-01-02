import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import {
  addRecentSearch,
  clearRecentSearches,
  loadRecentSearches,
  MAX_RECENT_SEARCHES,
  normalizeKeyword,
  removeRecentSearch,
  useRecentSearches,
} from '../recentSearches';

jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

beforeEach(async () => {
  await AsyncStorage.clear();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('recent search list', () => {
  it('trims the keyword and ignores an empty one', () => {
    expect(normalizeKeyword('  서울시  ')).toBe('서울시');
    expect(normalizeKeyword('a'.repeat(120))).toHaveLength(100);
    expect(addRecentSearch(['UX'], '   ')).toEqual(['UX']);
  });

  it('puts the newest first and moves a repeated one to the front', () => {
    const list = addRecentSearch(['서울시', 'UX 디자인', '해커톤'], 'ux 디자인');

    // 영문 대소문자만 다른 같은 단어는 한 번만, 새로 쓴 모양으로
    expect(list).toEqual(['ux 디자인', '서울시', '해커톤']);
  });

  it('keeps at most ten', () => {
    const full = Array.from({ length: MAX_RECENT_SEARCHES }, (_, i) => `검색${i}`);

    const list = addRecentSearch(full, '새 검색');

    expect(list).toHaveLength(MAX_RECENT_SEARCHES);
    expect(list[0]).toBe('새 검색');
    expect(list).not.toContain(`검색${MAX_RECENT_SEARCHES - 1}`);
  });

  it('removes one', () => {
    expect(removeRecentSearch(['서울시', 'UX'], '서울시')).toEqual(['UX']);
  });
});

describe('recent search storage', () => {
  it('keeps only the first of the same saved words', async () => {
    await AsyncStorage.setItem('recentSearches', JSON.stringify(['React', 'UX', 'react', 'UX']));

    expect(await loadRecentSearches()).toEqual(['React', 'UX']);
  });

  it('treats a broken saved value as empty', async () => {
    await AsyncStorage.setItem('recentSearches', '{broken');
    await expect(loadRecentSearches()).resolves.toEqual([]);

    await AsyncStorage.setItem('recentSearches', JSON.stringify(['서울시', 3, '']));
    await expect(loadRecentSearches()).resolves.toEqual(['서울시']);
  });

  it('clears everything when someone logs in again', async () => {
    await AsyncStorage.setItem('recentSearches', JSON.stringify(['서울시']));

    await clearRecentSearches();

    await expect(loadRecentSearches()).resolves.toEqual([]);
  });
});

describe('useRecentSearches', () => {
  it('saves a new search without showing it, and shows removals right away', async () => {
    await AsyncStorage.setItem('recentSearches', JSON.stringify(['서울시', 'UX']));
    const { result } = await renderHook(() => useRecentSearches());

    await waitFor(() => expect(result.current.searches).toEqual(['서울시', 'UX']));

    await act(async () => result.current.add('해커톤'));
    // 결과로 넘어가는 동안 방금 쓴 검색어가 잠깐 보이지 않아야 해요
    expect(result.current.searches).toEqual(['서울시', 'UX']);
    await waitFor(async () =>
      expect(await loadRecentSearches()).toEqual(['해커톤', '서울시', 'UX']),
    );
    await act(async () => result.current.remove('서울시'));
    expect(result.current.searches).toEqual(['해커톤', 'UX']);
    await waitFor(async () => expect(await loadRecentSearches()).toEqual(['해커톤', 'UX']));

    await act(async () => result.current.clear());
    expect(result.current.searches).toEqual([]);
    await waitFor(async () => expect(await loadRecentSearches()).toEqual([]));
  });

  it('keeps the saved list when it changes before the saved list is read', async () => {
    await AsyncStorage.setItem('recentSearches', JSON.stringify(['서울시', 'UX']));
    // 저장된 목록을 읽기 전에 검색해요
    let releaseRead = () => undefined as void;
    const getItem = AsyncStorage.getItem;
    jest
      .spyOn(AsyncStorage, 'getItem')
      .mockImplementationOnce(
        (key) => new Promise((resolve) => (releaseRead = () => resolve(getItem(key)))),
      );
    const { result } = await renderHook(() => useRecentSearches());

    await act(async () => result.current.add('해커톤'));
    await act(async () => releaseRead());

    await waitFor(() => expect(result.current.searches).toEqual(['서울시', 'UX']));
    await waitFor(async () =>
      expect(await loadRecentSearches()).toEqual(['해커톤', '서울시', 'UX']),
    );
  });

  it('saves once for each change', async () => {
    const setItem = jest.spyOn(AsyncStorage, 'setItem');
    const { result } = await renderHook(() => useRecentSearches());
    await waitFor(() => expect(result.current.searches).toEqual([]));
    setItem.mockClear();

    await act(async () => result.current.add('해커톤'));

    await waitFor(() => expect(setItem).toHaveBeenCalledTimes(1));
    expect(setItem).toHaveBeenCalledWith('recentSearches', JSON.stringify(['해커톤']));
  });
});
