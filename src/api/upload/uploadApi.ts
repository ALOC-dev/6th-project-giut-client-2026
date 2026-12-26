import { apiClient } from '../client';

import type { PresignedUrlRequest, PresignedUrlResponse } from './types';

// 사진 한 장을 올릴 S3 주소를 받아요. 사진마다 한 번씩 불러요
// 한 사람이 24시간에 30번까지 받을 수 있고(프로필, 포트폴리오 합산), 넘으면 429예요
// 사진을 올리지 않아도 받은 횟수로 세니까, 저장 버튼을 눌렀을 때만 불러야 해요
// 서버에 사진 업로드 설정이 없으면 503이에요
export async function requestPresignedUrl(request: PresignedUrlRequest) {
  const response = await apiClient.post<PresignedUrlResponse>(
    '/api/uploads/presigned-url',
    request,
  );
  return response.data;
}
