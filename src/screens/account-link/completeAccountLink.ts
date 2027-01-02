import { getApiErrorMessage } from '@/api';
import { addAuthExpiredHandler } from '@/api/client';
import { getApiErrorStatus } from '@/api/errors';
import { queryClient } from '@/api/queryClient';
import { getAccessToken } from '@/auth';
import { registerForPushNotifications } from '@/push';
import { clearRecentSearches } from '@/screens/search/recentSearches';
import type { AccountLinkResult } from '@/screens/student-verify';
import { verificationKey } from '@/verification';

// link로 계정을 연결하고, 로그인이 기존 계정으로 바뀐 뒤 할 일을 해요
export async function completeAccountLink(
  link: () => Promise<void>,
  onSignedOut: () => void,
): Promise<AccountLinkResult> {
  // 연결은 됐는데 응답을 못 받았으면, 다시 누를 때 지워진 계정의 토큰이라 로그인이 만료돼요
  // 인증 화면은 떠나기를 막고 있어서 만료 처리가 이동하지 못해요. 이동은 onSignedOut이 해요
  const removeExpiredHandler = addAuthExpiredHandler(() => undefined);
  try {
    await link();
  } catch (error) {
    // 로그인이 만료됐거나 새 토큰을 저장하지 못해 로그아웃된 상태
    if ((await getAccessToken()) === null) {
      onSignedOut();
      return { ok: false, message: '다시 로그인해주세요.' };
    }
    const status = getApiErrorStatus(error);
    return {
      ok: false,
      message: getApiErrorMessage(error) ?? undefined,
      needsNewCode: status === 400 || status === 409,
    };
  } finally {
    removeExpiredHandler();
  }

  await clearRecentSearches().catch(() => undefined);
  // 아래에 떠 있는 화면도 새 계정 데이터로 다시 받게, 비우기(clear) 대신 초기화해요
  void queryClient.resetQueries();
  // 기존 계정은 이 학교 이메일로 이미 인증했어요
  queryClient.setQueryData(verificationKey, true);
  void registerForPushNotifications();
  return { ok: true };
}
