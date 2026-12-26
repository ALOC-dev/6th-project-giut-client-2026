import { useRef, useState } from 'react';

// 편집 중인 프로필 사진
// - keep: 처음 사진 그대로 (안 바꿈)
// - new: 앨범에서 새로 고른 사진. 휴대폰 안의 경로라 미리보기에만 써요
// - default: 기본 이미지로 바꿈 (저장할 때 사진 주소를 null로 보내요)
type PhotoChange = { type: 'keep' } | { type: 'new'; localUri: string } | { type: 'default' };

const KEEP: PhotoChange = { type: 'keep' };

// 프로필 사진 고르기와 저장할 때 올리기
// originalUrl: 서버에 저장된 처음 사진 주소 / upload: 휴대폰 사진을 올리고 imageUrl을 돌려줘요
export function useProfilePhoto(
  originalUrl: string | null,
  upload: (localUri: string) => Promise<string>,
) {
  const [photo, setPhoto] = useState<PhotoChange>(KEEP);
  // 올리기는 성공했는데 저장만 실패했을 때, 다시 저장하면 다시 올리지 않고 받은 주소를 그대로 써요
  // 다시 올리면 같은 사진이 두 장 생기고 하루 업로드 횟수도 줄어요
  const uploaded = useRef<{ localUri: string; imageUrl: string } | null>(null);

  // 화면에 보여줄 사진 (휴대폰 안의 경로일 수도 있어요). null이면 기본 이미지
  const preview =
    photo.type === 'new' ? photo.localUri : photo.type === 'default' ? null : originalUrl;

  // 저장할 때 보낼 사진 주소를 정해요. 새로 고른 사진이 있을 때만 올려요
  // 올리기에 실패하면 에러를 그대로 던져요 (저장하지 않아요)
  const resolveUrl = async (): Promise<string | null> => {
    if (photo.type === 'keep') return originalUrl;
    if (photo.type === 'default') return null;
    if (uploaded.current?.localUri === photo.localUri) return uploaded.current.imageUrl;

    const imageUrl = await upload(photo.localUri);
    uploaded.current = { localUri: photo.localUri, imageUrl };
    return imageUrl;
  };

  return {
    preview,
    changed: photo.type !== 'keep',
    select: (localUri: string) => setPhoto({ type: 'new', localUri }),
    // 처음부터 사진이 없었다면 기본 이미지로 바꾸는 건 처음 상태로 돌아가는 것과 같아요
    selectDefault: () => setPhoto(originalUrl === null ? KEEP : { type: 'default' }),
    resolveUrl,
  };
}
