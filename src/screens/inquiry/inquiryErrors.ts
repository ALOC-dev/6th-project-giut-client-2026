import { formatRetryAfter, getApiErrorStatus } from '@/api/errors';

// 문의를 보내다 실패했을 때 사용자에게 보여줄 문구
export function getInquiryErrorText(error: unknown) {
  if (getApiErrorStatus(error) === 429) {
    return {
      title: '지금은 문의를 더 보낼 수 없어요',
      message: `하루에 보낼 수 있는 문의 수를 다 썼어요. ${formatRetryAfter(error) ?? '나중'}에 다시 보내 주세요`,
    };
  }
  return { title: '문의를 보내지 못했어요', message: '잠시 후 다시 시도해 주세요' };
}
