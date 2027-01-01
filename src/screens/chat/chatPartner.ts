import { profileKeys } from '@/api/profile';
import { fetchPublicProfile } from '@/api/profileApi';
import { queryClient } from '@/api/queryClient';
import { getPrimaryRoleKey } from '@/screens/mypage/myProfile';
import type { PublicProfileDetail } from '@/screens/user-profile/publicProfile';

import { toChatField, type ChatField } from './chatModel';

export type ChatPartner = { name: string; field: ChatField; imageUrl?: string | null };

export const UNKNOWN_PARTNER_NAME = '알 수 없는 사용자';
export const TEAM_CHAT_NAME = '팀 채팅';

// 채팅 목록은 30초마다 새로 받아서, 상대 프로필은 5분 동안 저장해 둔 것을 써요
const PARTNER_STALE_MS = 5 * 60_000;

const toChatPartner = (detail: PublicProfileDetail): ChatPartner => ({
  name: detail.nickname || detail.profile?.nickname || UNKNOWN_PARTNER_NAME,
  field: toChatField(detail.profile ? getPrimaryRoleKey(detail.profile) : undefined),
  imageUrl: detail.profile?.profileImageUrl || null,
});

// 프로필 화면과 같은 저장소를 써서, 거기서 새로 받은 사진이 채팅에도 보여요
export async function getChatPartner(userId: number) {
  const detail = await queryClient.fetchQuery({
    queryKey: profileKeys.public(userId),
    queryFn: () => fetchPublicProfile(userId),
    staleTime: PARTNER_STALE_MS,
    // 다시 시도하느라 채팅 목록이 늦게 뜨지 않게 해요. 목록은 30초 뒤에 또 받아요
    retry: false,
  });
  return toChatPartner(detail);
}

// 이미 받아 둔 프로필이 있으면 기다리지 않고 바로 꺼내요
export function getCachedChatPartner(userId: number) {
  const detail = queryClient.getQueryData<PublicProfileDetail>(profileKeys.public(userId));
  return detail ? toChatPartner(detail) : undefined;
}
