import { CaretLeftIcon, XIcon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronIcon } from '@/components/icons';
import { color, layout, space } from '@/theme';

import { Press } from './Press';

// 다 불러온 뒤 나오는 화면의 나가기 버튼과 같은 모양, 같은 자리를 골라요
// - closeRight: 오른쪽 위 X (프로필 편집, 포트폴리오). 기본
// - closeLeft: 왼쪽 위 X (프로필 만들기)
// - caretLeft: 왼쪽 위 < (활동 이력 수정, 포트폴리오 편집, 다른 사람 프로필. 상세 화면 헤더와 같은 아이콘)
// - backLeft: 왼쪽 위 < (팀 만들기. 아이콘과 높이가 조금 달라요)
export type StatusScreenButton = 'closeRight' | 'closeLeft' | 'caretLeft' | 'backLeft';

export type StatusScreenProps = {
  onClose: () => void;
  button?: StatusScreenButton;
  children: ReactNode; // LoadingView나 ErrorView
};

// 로딩, 오류 화면에 닫기 버튼을 붙여요
// 쓸어서 닫기를 끈 전체 화면 모달은 이 버튼이 없으면 iOS에서 나갈 방법이 없어요
export function StatusScreen({ onClose, button = 'closeRight', children }: StatusScreenProps) {
  const insets = useSafeAreaInsets();
  const back = button === 'caretLeft' || button === 'backLeft';
  // 팀 만들기는 버튼이 4 더 아래에 있어요
  const top = insets.top + (button === 'backLeft' ? space[1] : 0);

  return (
    <View style={S.screen}>
      {/* 안내가 화면 한가운데에 그대로 있게 위에 겹쳐 띄워요 */}
      <View
        style={[S.topBar, button === 'closeRight' && S.right, { top }]}
        pointerEvents="box-none"
      >
        <Press
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={back ? '뒤로 가기' : '닫기'}
          style={S.closeButton}
        >
          {button === 'backLeft' ? (
            <ChevronIcon dir="left" size={22} />
          ) : button === 'caretLeft' ? (
            <CaretLeftIcon size={24} color={color.ink} />
          ) : (
            <XIcon size={24} color={color.ink} />
          )}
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
    paddingHorizontal: space[2],
  },
  right: {
    justifyContent: 'flex-end',
  },
  closeButton: {
    width: layout.minimumTouchTargetSize,
    height: layout.minimumTouchTargetSize,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
