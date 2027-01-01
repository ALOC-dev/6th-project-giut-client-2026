import type { Href } from 'expo-router';
import { useSyncExternalStore } from 'react';

// 앱을 보는 중에 온 푸시를 앱 안 알림 카드로 보여줄 때의 내용
export type InAppNotice = {
  key: string; // 푸시 식별자. 같은 푸시를 두 번 띄우지 않고, 새 푸시면 카드를 새로 내려요
  notificationId: number | null; // 누르면 읽음 처리할 알림
  type: string | null; // 알림 종류. 못 찾으면 null이라 공지와 같은 기본 모양이에요
  title: string;
  body: string;
  href: Href | null; // 누르면 열 화면. 없으면 알림함을 열어요
};

let current: InAppNotice | null = null;
const listeners = new Set<() => void>();
// 카드를 그리는 곳이 떠 있는지. 없으면(로그인 전 등) 시스템 배너로 보여줘요
let hostCount = 0;
// 지금 보고 있는 화면 주소 (usePathname). 같은 화면을 가리키는 알림은 카드를 띄우지 않아요
let visiblePath: string | null = null;

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** 카드를 띄워요. 떠 있던 카드는 새 알림으로 바뀌어요. */
export function showInAppNotice(notice: InAppNotice) {
  current = notice;
  emit();
}

/** 카드를 내려요. key를 주면 그 알림이 떠 있을 때만 내려요 (그사이 온 새 알림은 그대로 둬요). */
export function dismissInAppNotice(key?: string) {
  if (!current || (key !== undefined && current.key !== key)) return;
  current = null;
  emit();
}

export function getInAppNotice() {
  return current;
}

export function useInAppNotice() {
  return useSyncExternalStore(subscribe, getInAppNotice, getInAppNotice);
}

/** 카드를 그리는 곳이 뜰 때 불러요. 돌려주는 함수는 사라질 때 불러요. */
export function registerInAppNoticeHost() {
  hostCount += 1;
  return () => {
    hostCount -= 1;
    if (hostCount === 0) {
      visiblePath = null;
      dismissInAppNotice();
    }
  };
}

export function isInAppNoticeHostActive() {
  return hostCount > 0;
}

export function setVisiblePath(path: string | null) {
  visiblePath = path;
}

export function getVisiblePath() {
  return visiblePath;
}

/** 테스트에서 상태를 처음으로 되돌려요. */
export function resetInAppNotice() {
  current = null;
  hostCount = 0;
  visiblePath = null;
  listeners.clear();
}
