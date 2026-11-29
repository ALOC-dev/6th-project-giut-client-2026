import { CaretLeftIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Press, Text } from '@/components/ui';
import { color, space } from '@/theme';

type ProfileCreateScreenProps = {
  onExit: () => void;
  onDone: () => void;
};

// 프로필 만들기. 이름 → 학과·학년 → 역할 → 기술 스택 → 자기소개 → 사진·상태 → 완성
// TODO: 단계 화면 구현
export function ProfileCreateScreen({ onExit }: ProfileCreateScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={[S.screen, { paddingTop: insets.top }]}>
      <View style={S.topBar}>
        <Press
          onPress={onExit}
          accessibilityRole="button"
          accessibilityLabel="프로필 만들기 닫기"
          style={S.backButton}
        >
          <CaretLeftIcon size={24} color={color.ink} />
        </Press>
        <Text variant="bodyStrong" accessibilityRole="header">
          프로필 만들기
        </Text>
        <View style={S.backButton} />
      </View>
    </View>
  );
}

const BACK_BUTTON_SIZE = 44;

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[2],
  },
  backButton: {
    width: BACK_BUTTON_SIZE,
    height: BACK_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
