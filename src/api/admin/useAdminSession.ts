import { useSyncExternalStore } from 'react';

import { getAdminSession, subscribeAdminSession, type AdminSession } from './adminSession';

// undefined: 아직 브라우저 저장소를 읽기 전 (서버에서 미리 그린 화면, 첫 화면 맞추기)
// null: 로그인하지 않았어요
export function useAdminSession(): AdminSession | null | undefined {
  return useSyncExternalStore(subscribeAdminSession, getAdminSession, () => undefined);
}
