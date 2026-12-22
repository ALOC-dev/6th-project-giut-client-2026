import { fetchPublicProfile } from '@/api/profileApi';
import { getPrimaryRoleKey } from '@/screens/mypage/myProfile';

import { toChatField, type ChatField } from './chatModel';

export type ChatPartner = { name: string; field: ChatField };

export const UNKNOWN_PARTNER_NAME = '알 수 없는 사용자';
export const TEAM_CHAT_NAME = '팀 채팅';

const partnerCache = new Map<number, Promise<ChatPartner>>();

export function getChatPartner(userId: number) {
  const cached = partnerCache.get(userId);
  if (cached) return cached;

  const request = fetchPublicProfile(userId).then((detail) => ({
    name: detail.nickname || detail.profile?.nickname || UNKNOWN_PARTNER_NAME,
    field: toChatField(detail.profile ? getPrimaryRoleKey(detail.profile) : undefined),
  }));
  partnerCache.set(userId, request);
  request.catch(() => partnerCache.delete(userId));
  return request;
}
