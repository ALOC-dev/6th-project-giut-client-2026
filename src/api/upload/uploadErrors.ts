import { isAxiosError } from 'axios';

import { getApiErrorStatus } from '../errors';

import { ImageTooLargeError } from './uploadImage';

export type ImageUploadErrorText = { title: string; message: string };

// 429 응답의 Retry-After(초)를 "N시간 뒤", "N분 뒤"로 바꿔요. 없거나 이상한 값이면 null
function formatRetryAfter(error: unknown): string | null {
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

// 사진을 올리다 실패했을 때 사용자에게 보여줄 문구
export function getImageUploadErrorText(error: unknown): ImageUploadErrorText {
  if (error instanceof ImageTooLargeError) {
    return { title: '사진이 너무 커요', message: '다른 사진을 골라 주세요' };
  }

  switch (getApiErrorStatus(error)) {
    case 429: {
      const retryAfter = formatRetryAfter(error);
      return {
        title: '사진을 더 올릴 수 없어요',
        message: retryAfter
          ? `하루에 올릴 수 있는 사진 수를 다 썼어요. ${retryAfter}에 다시 시도해 주세요`
          : '하루에 올릴 수 있는 사진 수를 다 썼어요. 나중에 다시 시도해 주세요',
      };
    }
    case 503:
      return { title: '지금은 사진을 올릴 수 없어요', message: '잠시 후 다시 시도해 주세요' };
    default:
      return { title: '사진을 올리지 못했어요', message: '잠시 후 다시 시도해 주세요' };
  }
}
