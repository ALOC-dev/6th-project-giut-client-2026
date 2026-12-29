import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';

const FORBIDDEN = 403;
const NOT_FOUND = 404;
const CONFLICT = 409;

export function getDecisionErrorMessage(error: unknown) {
  if (getApiErrorStatus(error) === NOT_FOUND) return '이미 처리됐거나 취소된 지원이에요.';
  if (getApiErrorStatus(error) === CONFLICT) {
    return '정원이 찼거나 이미 다른 팀에 참여 중인 사용자예요.';
  }
  return getApiErrorMessage(error);
}

export function getInviteLinkErrorMessage(error: unknown) {
  if (getApiErrorStatus(error) === FORBIDDEN) return '학교 인증을 해야 초대 링크를 만들 수 있어요.';
  if (getApiErrorStatus(error) === CONFLICT) {
    return '모집이 마감됐거나 더 이상 링크를 만들 수 없어요.';
  }
  return getApiErrorMessage(error) ?? '잠시 후 다시 시도해주세요.';
}
