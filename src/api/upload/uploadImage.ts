import { File, UploadType } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';

import type { UploadPurpose } from './types';
import { requestPresignedUrl } from './uploadApi';

// 서버가 받는 최대 크기 (압축한 뒤 기준)
export const MAX_UPLOAD_FILE_SIZE = 5 * 1024 * 1024;

// 압축할 때 긴 쪽의 최대 픽셀. 프로필 사진은 작게 보여서 더 줄여요
const MAX_EDGE: Record<UploadPurpose, number> = {
  PROFILE: 1080,
  PORTFOLIO: 1600,
};
const JPEG_QUALITY = 0.8;

// 압축해도 5MB를 넘을 때
export class ImageTooLargeError extends Error {
  constructor() {
    super('image is larger than the upload limit');
    this.name = 'ImageTooLargeError';
  }
}

// S3에 올리다가 실패했을 때 (S3가 2xx가 아닌 응답을 줬을 때)
export class ImageUploadFailedError extends Error {
  constructor(readonly status: number) {
    super(`image upload failed with status ${status}`);
    this.name = 'ImageUploadFailedError';
  }
}

// 휴대폰 안의 사진을 JPEG로 줄여서 새 파일로 저장해요
// 큰 사진은 읽을 때부터 줄여서 읽어서(maxWidth, maxHeight) 메모리를 덜 써요
async function compressImage(localUri: string, purpose: UploadPurpose) {
  const maxEdge = MAX_EDGE[purpose];
  const context = ImageManipulator.manipulate(localUri, { maxWidth: maxEdge, maxHeight: maxEdge });
  try {
    const image = await context.renderAsync();
    try {
      const result = await image.saveAsync({ format: SaveFormat.JPEG, compress: JPEG_QUALITY });
      return result.uri;
    } finally {
      image.release();
    }
  } finally {
    context.release();
  }
}

// 사진 한 장을 압축해서 S3에 올리고, 저장 API에 보낼 imageUrl을 돌려줘요
// 저장 버튼을 눌렀을 때만 불러요. 사진을 고를 때는 휴대폰 안의 경로로 미리보기만 해요
// 1. 압축  2. 업로드 주소 받기  3. S3에 PUT  4. 성공을 확인하고 imageUrl 돌려주기
// S3에 올릴 때는 기웃 API의 Authorization 헤더를 넣지 않아서 apiClient를 쓰지 않아요
export async function uploadImage(localUri: string, purpose: UploadPurpose) {
  const file = new File(await compressImage(localUri, purpose));
  try {
    if (file.size > MAX_UPLOAD_FILE_SIZE) throw new ImageTooLargeError();

    const contentType = 'image/jpeg';
    const { uploadUrl, imageUrl } = await requestPresignedUrl({
      purpose,
      contentType,
      fileSize: file.size,
    });

    // 2xx가 아닌 응답도 실패로 던지지 않고 status로 돌려줘서 직접 확인해요
    const result = await file.upload(uploadUrl, {
      httpMethod: 'PUT',
      uploadType: UploadType.BINARY_CONTENT,
      headers: { 'Content-Type': contentType },
    });
    if (result.status < 200 || result.status >= 300) {
      throw new ImageUploadFailedError(result.status);
    }

    return imageUrl;
  } finally {
    deleteCompressedFile(file);
  }
}

// 압축하면서 캐시에 만든 파일은 성공해도 실패해도 지워요 (반복해서 올리면 캐시가 쌓여요)
// 다시 올릴 때는 원본 사진으로 다시 압축해서, 지워도 재시도에 문제가 없어요
// 지우다 실패해도 업로드 결과는 그대로 둬요. 캐시는 운영체제가 나중에 비우기도 해요
function deleteCompressedFile(file: File) {
  try {
    if (file.exists) file.delete();
  } catch {
    // 지우지 못해도 사용자가 할 일은 없어요
  }
}
