import { XIcon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { color, layout, space } from '@/theme';

import { Press } from './Press';

export type StatusScreenProps = {
  onClose: () => void;
  children: ReactNode; // LoadingView나 ErrorView
};

// 로딩, 오류 화면에 닫기 버튼을 붙여요
// 쓸어서 닫기를 끈 전체 화면 모달은 이 버튼이 없으면 iOS에서 나갈 방법이 없어요
// 버튼은 입력 화면(프로필 편집, 포트폴리오)의 닫기와 같은 자리라, 다 불러와도 움직이지 않아요
export function StatusScreen({ onClose, children }: StatusScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={S.screen}>
      {/* 안내가 화면 한가운데에 그대로 있게 위에 겹쳐 띄워요 */}
      <View style={[S.topBar, { top: insets.top }]} pointerEvents="box-none">
        <Press
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={S.closeButton}
        >
          <XIcon size={24} color={color.ink} />
        </Press>
      </View>
      {children}
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  topBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 1,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: space[2],
  },
  closeButton: {
    width: layout.minimumTouchTargetSize,
    height: layout.minimumTouchTargetSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
