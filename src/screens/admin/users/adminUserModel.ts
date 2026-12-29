import { getApiErrorMessage, getApiErrorStatus } from '@/api/errors';

// 입력한 사용자 번호를 숫자로. 양의 정수가 아니면 null
export function parseUserId(value: string): number | null {
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  const userId = Number(text);
  return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
}

// 사용자 번호 칸 아래 안내. 비어 있으면 안내하지 않아요
export function getUserIdError(value: string): string | null {
  if (!value.trim()) return null;
  return parseUserId(value) === null ? '사용자 번호는 1 이상의 숫자로 적어주세요.' : null;
}

export function getChangeDepartmentErrorMessage(error: unknown): string {
  const status = getApiErrorStatus(error);
  if (status === 404) return '이 번호의 사용자 프로필이 없어요. 번호를 확인해주세요.';
  if (status === null) return '인터넷 연결을 확인하고 다시 시도해주세요.';
  return getApiErrorMessage(error) ?? '학과를 바꾸지 못했어요. 잠시 후 다시 시도해주세요.';
}

export function getRevokeVerificationErrorMessage(error: unknown): string {
  const status = getApiErrorStatus(error);
  if (status === 404) return '이 번호의 사용자가 없어요. 번호를 확인해주세요.';
  if (status === null) return '인터넷 연결을 확인하고 다시 시도해주세요.';
  return getApiErrorMessage(error) ?? '학교 인증을 취소하지 못했어요. 잠시 후 다시 시도해주세요.';
}
