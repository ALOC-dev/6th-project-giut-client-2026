import { launchImageLibraryAsync } from 'expo-image-picker';

// 앨범에서 사진을 여러 장 골라 휴대폰 안의 경로를 고른 순서대로 돌려줘요. 그만두면 빈 배열
// limit: 더 고를 수 있는 장수 (최대 3장에서 이미 고른 장수를 뺀 값)
// 고를 때는 아무것도 올리지 않아요. 등록 완료를 누를 때 압축해서 올려요
// 여러 장을 고를 때는 자르기를 쓸 수 없어서 원본 비율 그대로 받아요
export async function pickPortfolioPhotos(limit: number): Promise<string[]> {
  if (limit <= 0) return [];
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsMultipleSelection: true,
    selectionLimit: limit,
    orderedSelection: true, // 고른 순서에 번호가 보이고, 그 순서대로 받아요
    quality: 1, // 압축은 올릴 때 한 번만 해요
  });
  if (result.canceled) return [];
  // 안드로이드 일부 기기는 개수 제한을 지키지 않아서 한 번 더 잘라요
  return result.assets.slice(0, limit).map((asset) => asset.uri);
}
