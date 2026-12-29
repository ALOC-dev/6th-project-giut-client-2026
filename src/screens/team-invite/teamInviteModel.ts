import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';

// 초대장 화면이 보여줄 수 있는 모습
// - invite: 초대장이 왔어요 (합류하기)
// - joined: 팀에 합류했어요
// - expired: 만료됐거나 이미 쓴 초대장 (서버가 둘을 구분하지 않아요)
// - unavailable: 모집이 끝났거나 이미 참여한 팀
// - notFound: 팀이나 링크를 찾을 수 없거나 링크 모양이 잘못됨
// - error: 서버 오류나 연결 문제 (다시 시도)
// - verify: 학교 인증이 필요해요
// - login: 로그인이 필요해요
export type InviteView =
  'invite' | 'joined' | 'expired' | 'unavailable' | 'notFound' | 'error' | 'verify' | 'login';

export type InviteCopy = {
  title: string;
  body: string;
  primary: string;
  secondary?: string;
};

const NETWORK_MESSAGE = '인터넷 연결을 확인하고 다시 시도해주세요.';
const RETRY_MESSAGE = '잠시 후 다시 시도해주세요.';

// 미리보기를 못 받았을 때 어떤 모습으로 보여줄지
export function toPreviewErrorView(error: unknown): InviteView {
  switch (getApiErrorStatus(error)) {
    case 409:
      return 'expired';
    case 403:
      return 'verify';
    case 404:
    case 400:
      return 'notFound';
    default:
      return 'error';
  }
}

// 합류하기가 실패했을 때 화면을 바꿀지. null이면 초대장 화면에 남아서 문구만 보여줘요
export function toAcceptErrorView(error: unknown): InviteView | null {
  switch (getApiErrorStatus(error)) {
    // 400: 토큰 모양은 미리보기에서 이미 확인돼서, 여기서는 대부분 '지금 모집하지 않는 분야'예요
    case 400:
    case 409:
      return 'unavailable';
    case 403:
      return 'verify';
    case 404:
      return 'notFound';
    default:
      return null;
  }
}

// 서버 오류나 연결 문제를 알리는 문구
export function getInviteErrorMessage(error: unknown): string {
  return (
    getApiErrorMessage(error) ??
    (getApiErrorStatus(error) === null ? NETWORK_MESSAGE : RETRY_MESSAGE)
  );
}

export function getInviteCopy(
  view: InviteView,
  {
    teamName = '',
    errorMessage = RETRY_MESSAGE,
  }: { teamName?: string; errorMessage?: string } = {},
): InviteCopy {
  switch (view) {
    case 'invite':
      return { title: `${teamName}에서\n초대장이 왔어요!`, body: '', primary: '함께하기' };
    case 'joined':
      return {
        title: '팀에 합류했어요!',
        body: `이제 ${teamName}의 팀원이에요.`,
        primary: '내 팀 보기',
      };
    case 'expired':
      return {
        title: '만료된 초대장이에요',
        body: '초대장은 24시간만 열려 있어요.\n친구에게 다시 받아보세요.',
        primary: '돌아가기',
      };
    case 'unavailable':
      return {
        title: '지금은 합류할 수 없어요',
        body: '모집이 끝났거나 참여한 적이 있는 팀이에요.',
        primary: '돌아가기',
      };
    case 'notFound':
      return {
        title: '초대장을 찾을 수 없어요',
        body: '링크가 잘못됐거나 팀이 사라졌어요.\n친구에게 다시 받아보세요.',
        primary: '돌아가기',
      };
    case 'error':
      return {
        title: '초대장을 불러오지 못했어요',
        body: errorMessage,
        primary: '다시 시도하기',
        secondary: '돌아가기',
      };
    case 'verify':
      return {
        title: '학교 인증만 하면\n함께할 수 있어요',
        body: '인증을 마치면 이 초대장으로 돌아와요.',
        primary: '학교 인증하기',
      };
    case 'login':
      return {
        title: '친구가 보낸\n초대장이 왔어요!',
        body: '로그인해서 팀에 합류하세요.',
        primary: '로그인하기',
      };
  }
}
