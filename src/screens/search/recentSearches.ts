import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useRef, useState } from 'react';

// 최근 검색어는 서버에 없어서 이 기기에만 저장해요
const STORAGE_KEY = 'recentSearches';
export const MAX_RECENT_SEARCHES = 10;
// 서버 검색어 최대 길이
export const MAX_KEYWORD_LENGTH = 100;

// 검색어 다듬기: 앞뒤 공백을 지우고 최대 길이로 자르기. 비면 빈 문자열
export function normalizeKeyword(keyword: string) {
  return keyword.trim().slice(0, MAX_KEYWORD_LENGTH);
}

const isSameKeyword = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

// 맨 앞에 추가해요. 같은 단어(영문 대소문자 무시)가 있으면 지우고 앞으로 옮겨요. 최대 10개
export function addRecentSearch(list: readonly string[], keyword: string): string[] {
  const normalized = normalizeKeyword(keyword);
  if (!normalized) return [...list];
  return [normalized, ...list.filter((item) => !isSameKeyword(item, normalized))].slice(
    0,
    MAX_RECENT_SEARCHES,
  );
}

export function removeRecentSearch(list: readonly string[], keyword: string): string[] {
  return list.filter((item) => item !== keyword);
}

// 저장된 값이 깨졌거나 예전 형식이면 빈 목록으로 봐요
function parseStored(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      .slice(0, MAX_RECENT_SEARCHES);
  } catch {
    return [];
  }
}

export async function loadRecentSearches() {
  return parseStored(await AsyncStorage.getItem(STORAGE_KEY));
}

async function saveRecentSearches(list: readonly string[]) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

// 다른 사람이 로그인했을 때 이전 사람의 검색어가 보이지 않게 지워요
export async function clearRecentSearches() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

// 검색 화면에서 쓰는 최근 검색어
// 바뀌면 화면에 바로 보여주고 기기에도 저장해요 (저장에 실패해도 화면은 그대로 둬요)
export function useRecentSearches() {
  const [searches, setSearches] = useState<string[]>([]);
  // 저장된 목록을 읽기 전에 바꾼 내용이 있으면, 늦게 온 저장 목록으로 덮어쓰지 않아요
  const changed = useRef(false);

  useEffect(() => {
    let active = true;
    loadRecentSearches()
      .then((stored) => {
        if (active && !changed.current) setSearches(stored);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const update = (next: (current: string[]) => string[]) => {
    changed.current = true;
    setSearches((current) => {
      const updated = next(current);
      void saveRecentSearches(updated).catch(() => undefined);
      return updated;
    });
  };

  return {
    searches,
    add: (keyword: string) => update((current) => addRecentSearch(current, keyword)),
    remove: (keyword: string) => update((current) => removeRecentSearch(current, keyword)),
    clear: () => update(() => []),
  };
}
