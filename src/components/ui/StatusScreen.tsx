import { CaretLeftIcon, XIcon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChevronIcon } from '@/components/icons';
import { color, layout, space } from '@/theme';

import { Press } from './Press';

const ICON_SIZE = 24; // 상세 화면 헤더, 입력 화면의 나가기 아이콘과 같은 크기
const TEAM_CREATE_ICON_SIZE = 22;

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
  const teamCreate = button === 'backLeft';

  return (
    <View style={S.screen}>
      {/* 안내가 화면 한가운데에 그대로 있게 위에 겹쳐 띄워요 */}
      <View
        style={[
          S.topBar,
          button === 'closeRight' && S.right,
          teamCreate && S.teamCreateBar,
          { top: insets.top },
        ]}
        pointerEvents="box-none"
      >
        <Press
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={back ? '뒤로 가기' : '닫기'}
          style={S.closeButton}
        >
          {teamCreate ? (
            <ChevronIcon dir="left" size={TEAM_CREATE_ICON_SIZE} />
          ) : button === 'caretLeft' ? (
            <CaretLeftIcon size={ICON_SIZE} color={color.ink} />
          ) : (
            <XIcon size={ICON_SIZE} color={color.ink} />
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
    height: layout.appHeaderHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space[2],
  },
  // 팀 만들기 화면의 헤더(TeamCreateScreen의 header, topBar)와 같은 값이에요
  teamCreateBar: {
    marginTop: space[2],
    height: layout.minimumTouchTargetSize,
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
