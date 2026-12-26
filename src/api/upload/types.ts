// 사진을 어디에 쓸지. 서버가 저장 위치(폴더)를 나눠요
export type UploadPurpose = 'PROFILE' | 'PORTFOLIO';

export type UploadContentType = 'image/jpeg' | 'image/png' | 'image/webp';

// 업로드 주소 요청 (POST /api/uploads/presigned-url)
export type PresignedUrlRequest = {
  purpose: UploadPurpose;
  contentType: UploadContentType;
  fileSize: number; // 압축한 뒤의 파일 크기(바이트). 최대 5MB
};

// 업로드 주소 응답
// - uploadUrl: S3에 파일을 PUT으로 올릴 때만 써요. expiresInSeconds(300초)가 지나면 못 써요
// - imageUrl: 프로필, 포트폴리오 저장 API에 보내고 화면에 보여줄 주소예요
export type PresignedUrlResponse = {
  uploadUrl: string;
  imageUrl: string;
  expiresInSeconds: number;
};
