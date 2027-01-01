import type { ReactNode } from 'react';
import { View } from 'react-native';

// 모양만 보여주고 눌러도 반응하지 않아요. 인증 안내는 화면 가운데 카드가 해요
export function LockedControls({ children }: { children: ReactNode }) {
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {children}
    </View>
  );
}
