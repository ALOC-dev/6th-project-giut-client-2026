import { formatRetryAfter, getApiErrorStatus } from '../errors';

import { ImageTooLargeError } from './uploadImage';

export type ImageUploadErrorText = { title: string; message: string };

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
