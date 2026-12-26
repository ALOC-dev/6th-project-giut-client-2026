import { launchImageLibraryAsync } from 'expo-image-picker';

// 앨범에서 사진 한 장을 골라 휴대폰 안의 경로를 돌려줘요. 그만두면 null
// 고를 때는 아무것도 올리지 않아요. 미리보기에만 쓰고, 저장할 때 압축해서 올려요
// 시스템 사진 선택 화면을 써서 사진 접근 권한을 따로 묻지 않아요
export async function pickProfilePhoto(): Promise<string | null> {
  const result = await launchImageLibraryAsync({
    mediaTypes: ['images'],
    // 프로필 사진은 원으로 보여서 정사각형으로 자르게 해요
    allowsEditing: true,
    aspect: [1, 1],
    quality: 1, // 압축은 올릴 때 한 번만 해요
  });
  if (result.canceled) return null;
  return result.assets[0]?.uri ?? null;
}
