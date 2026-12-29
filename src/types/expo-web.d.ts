// Expo가 만드는 expo-env.d.ts와 같은 내용이에요
// expo-env.d.ts는 .gitignore에 있어서 CI(GitHub Actions)에는 없어요. 그러면 웹 전용 타입
// (Pressable의 hovered 등)이 빠져서 타입 검사가 실패해서, 저장소에 들어가는 파일로 한 번 더 불러와요
/// <reference types="expo/types" />
