import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { showVerifyRequired } from './VerifyRequiredHost';

// 모양은 그대로 보여주고, 누르면 원래 동작 대신 학생 인증 안내를 띄워요
export function LockedControls({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Pressable
      onPress={showVerifyRequired}
      accessibilityRole="button"
      accessibilityLabel={`${label}, 학생 인증 필요`}
    >
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {children}
      </View>
    </Pressable>
  );
}
