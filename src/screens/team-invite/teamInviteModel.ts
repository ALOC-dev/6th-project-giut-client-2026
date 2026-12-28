import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';

export type InviteUnavailableAction = 'verify' | 'retry' | 'home';

export type InviteUnavailable = {
  title: string;
  body: string;
  action: InviteUnavailableAction;
};

// 미리보기를 못 받았을 때 보여줄 안내
export function toInvitePreviewUnavailable(error: unknown): InviteUnavailable {
  switch (getApiErrorStatus(error)) {
    case 409:
      return {
        title: '더 이상 쓸 수 없는 초대 링크예요',
        body: '이미 사용했거나, 만료됐거나, 팀장이 폐기한 링크예요. 팀장에게 새 링크를 받아주세요.',
        action: 'home',
      };
    case 403:
      return {
        title: '학교 인증이 필요해요',
        body: '학교 인증을 마치면 초대받은 팀에 합류할 수 있어요.',
        action: 'verify',
      };
    case 404:
      return {
        title: '팀이나 초대 링크를 찾을 수 없어요',
        body: '팀이 삭제됐거나 링크 주소가 잘못됐을 수 있어요.',
        action: 'home',
      };
    case 400:
      return {
        title: '초대 링크가 올바르지 않아요',
        body: '받은 링크를 다시 확인하거나, 팀장에게 새 링크를 받아주세요.',
        action: 'home',
      };
    default:
      return {
        title: '초대 정보를 불러오지 못했어요',
        body:
          getApiErrorMessage(error) ??
          (getApiErrorStatus(error) === null
            ? '인터넷 연결을 확인하고 다시 시도해주세요.'
            : '잠시 후 다시 시도해주세요.'),
        action: 'retry',
      };
  }
}

// 합류하기가 실패했을 때 버튼 아래 보여줄 문구
export function getInviteAcceptErrorMessage(error: unknown): string {
  switch (getApiErrorStatus(error)) {
    case 409:
      return '합류할 수 없어요. 링크가 이미 쓰였거나, 정원이 찼거나, 전에 참여했던 팀이에요.';
    case 400:
      return '이 분야는 지금 모집하지 않아요. 팀장에게 확인해주세요.';
    case 403:
      return '학교 인증을 마쳐야 합류할 수 있어요.';
    case 404:
      return '팀이나 초대 링크를 찾을 수 없어요.';
    default:
      return getApiErrorMessage(error) ?? '잠시 후 다시 시도해주세요.';
  }
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

// '23시간 뒤 만료돼요', '5분 뒤 만료돼요', 지났으면 '만료됐어요'
export function formatInviteExpiry(expiresAt: string, now: number): string {
  const remaining = new Date(expiresAt).getTime() - now;
  if (Number.isNaN(remaining) || remaining <= 0) return '만료된 링크예요';
  if (remaining < HOUR) return `${Math.max(1, Math.floor(remaining / MINUTE))}분 뒤 만료돼요`;
  return `${Math.floor(remaining / HOUR)}시간 뒤 만료돼요`;
}
