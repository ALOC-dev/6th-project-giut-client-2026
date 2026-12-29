import { isUploadedPhoto } from './portfolioForm';

// 고른 사진들을 올리고, 받은 주소를 고른 순서대로 돌려줘요
// uploaded: 이미 올린 사진 (휴대폰 안의 경로 → 받은 주소). 화면이 들고 있어서 다시 시도할 때 써요
// - 이미 올린 사진은 다시 올리지 않아요 (하루 올리기 횟수가 줄지 않게)
// - 수정할 때 원래 있던 사진(이미 올린 주소)은 그대로 써요
// - 한 장이라도 실패하면 그 오류를 던져요. 그사이 성공한 사진은 uploaded에 남아서 다음에 다시 올리지 않아요
// - 동시에 올려서 기다리는 시간을 줄여요 (최대 3장)
export async function resolvePhotoUrls(
  photos: string[],
  uploaded: Map<string, string>,
  upload: (localUri: string) => Promise<string>,
) {
  return Promise.all(
    photos.map(async (localUri) => {
      if (isUploadedPhoto(localUri)) return localUri;
      const saved = uploaded.get(localUri);
      if (saved) return saved;
      const imageUrl = await upload(localUri);
      uploaded.set(localUri, imageUrl);
      return imageUrl;
    }),
  );
}
