import { isAxiosError } from 'axios';

// 서버 에러 응답 모양 (Swagger의 ResultDto)
// 예: { code: 400, message: '요청 값 또는 형식 오류', success: false }
export type ApiErrorBody = {
  code: number;
  message: string;
  success: false;
};

// 서버가 보낸 에러 메시지를 꺼내요
// 네트워크 끊김처럼 서버 응답이 없거나 메시지가 없으면 null이라서, 화면에서 기본 문구를 써요
// 5xx는 "Internal Server Error" 같은 서버 내부 문구라서 보여주지 않고 null을 돌려줘요
export function getApiErrorMessage(error: unknown): string | null {
  if (!isAxiosError(error)) return null;
  if ((error.response?.status ?? 0) >= 500) return null;

  const body: unknown = error.response?.data;
  if (typeof body !== 'object' || body === null || !('message' in body)) return null;

  const { message } = body;
  return typeof message === 'string' && message.trim() ? message : null;
}

// 서버가 돌려준 HTTP 상태 코드 (예: 409)
// 네트워크 끊김처럼 서버 응답이 없으면 null이에요
export function getApiErrorStatus(error: unknown): number | null {
  if (!isAxiosError(error)) return null;
  return error.response?.status ?? null;
}

// 429 응답의 Retry-After(초)를 "N시간 뒤", "N분 뒤"로 바꿔요. 없거나 이상한 값이면 null
export function formatRetryAfter(error: unknown): string | null {
  if (!isAxiosError(error)) return null;
  const header: unknown = error.response?.headers?.['retry-after'];
  const seconds = Number(header);
  if (header === undefined || header === null || !Number.isFinite(seconds) || seconds <= 0) {
    return null;
  }

  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60) return `${minutes}분 뒤`;
  return `${Math.ceil(minutes / 60)}시간 뒤`;
}
