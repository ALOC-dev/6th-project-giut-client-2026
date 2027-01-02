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
// 같은 단어가 겹쳐 있으면(영문 대소문자 무시) 앞의 것만 남겨요. 추가할 때와 같은 기준이에요
function parseStored(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.trim() !== '')
      .filter(
        (item, index, list) => list.findIndex((other) => isSameKeyword(other, item)) === index,
      )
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
// 지우면 화면에 바로 보여주고 기기에도 저장해요 (저장에 실패해도 화면은 그대로 둬요)
// 추가는 저장만 해요. 검색하면 바로 결과로 넘어가서, 화면에도 넣으면 넘어가는 동안 방금 쓴 검색어가 잠깐 보여요
export function useRecentSearches() {
  const [searches, setSearches] = useState<string[]>([]);
  // 기기에 저장된 목록. 변경은 이 Promise에 순서대로 이어 붙여서,
  // 저장된 목록을 다 읽기 전에 바꿔도 읽어 온 목록 위에 합쳐서 저장해요 (덮어쓰지 않아요)
  const storedRef = useRef<Promise<string[]> | null>(null);
  const activeRef = useRef(false);

  const stored = () => {
    storedRef.current ??= loadRecentSearches().catch(() => []);
    return storedRef.current;
  };

  useEffect(() => {
    activeRef.current = true;
    void stored().then((list) => {
      if (activeRef.current) setSearches(list);
    });
    return () => {
      activeRef.current = false;
    };
  }, []);

  const store = (next: (current: string[]) => string[]) => {
    const updated = stored().then((list) => {
      const result = next(list);
      void saveRecentSearches(result).catch(() => undefined);
      return result;
    });
    storedRef.current = updated;
    return updated;
  };

  const update = (next: (current: string[]) => string[]) => {
    // 화면에는 바로 보여줘요 (업데이터 안에서는 저장하지 않아요)
    setSearches(next);
    // 읽기 전에 바꾼 경우에는 합친 목록으로 화면을 맞춰요 (평소에는 같은 값이에요)
    void store(next).then((list) => {
      if (activeRef.current) setSearches(list);
    });
  };

  return {
    searches,
    add: (keyword: string) => void store((current) => addRecentSearch(current, keyword)),
    remove: (keyword: string) => update((current) => removeRecentSearch(current, keyword)),
    clear: () => update(() => []),
  };
}
