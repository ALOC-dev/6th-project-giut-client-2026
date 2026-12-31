import { useNavigation } from 'expo-router';
import { useRef } from 'react';
import { Share } from 'react-native';

import { getApiErrorStatus } from '@/api/errors';
import { useCreateProfileShareLink } from '@/api/profile';
import { toProfileShareUrl } from '@/utils/profileShareLink';

// 프로필 공유. 링크를 새로 발급받아 휴대폰 공유 창을 열어요
// userId를 넘기면 그 사용자, 안 넘기면 내 프로필을 공유해요
// 링크를 못 만들면 던지니까, 화면에서 getShareProfileErrorMessage로 안내해요
export function useShareProfile(userId?: number) {
  const { mutateAsync: createLink } = useCreateProfileShareLink(userId);
  const navigation = useNavigation();
  const pending = useRef(false);

  return async (nickname: string) => {
    // 링크를 만들거나 공유 창이 떠 있는 동안 다시 누르면 무시해요
    if (pending.current) return;
    pending.current = true;
    try {
      const { token } = await createLink();
      // 기다리는 사이 다른 화면으로 갔으면, 그 화면에서 갑자기 공유 창이 뜨지 않게 멈춰요
      if (!navigation.isFocused()) return;
      // 링크는 url이 아니라 message에 넣어요. 안드로이드는 message만 공유해요
      await Share.share({
        message: `${nickname}님의 기웃 프로필\n${toProfileShareUrl(token)}`,
      }).catch(() => undefined);
    } finally {
      pending.current = false;
    }
  };
}

export function getShareProfileErrorMessage(error: unknown) {
  const status = getApiErrorStatus(error);
  // 비공개로 바꿨거나 휴식 중인 사용자예요. 다시 눌러도 같아요
  if (status === 403 || status === 404) return '공유할 수 없는 프로필이에요';
  return '공유 링크를 만들지 못했어요';
}
