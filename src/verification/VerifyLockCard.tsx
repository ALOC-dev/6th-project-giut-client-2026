import { LockKeyIcon } from 'phosphor-react-native';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { openStudentVerify } from './openStudentVerify';

const BUTTON_HEIGHT = 38;
// card.png는 2배 크기(520×160)로 만든 그림이라 절반으로 보여줘요
const BLUR_SIZE = { width: 260, height: 80 };

// 잠긴 내용 자리에 놓는 학생 인증 안내 카드
export function VerifyLockCard({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[S.card, style]}>
      {/* 가려진 내용이 비쳐 보이는 느낌의 흐린 그림 */}
      <Image
        source={require('../../assets/images/locked/card.png')}
        accessible={false}
        style={S.blur}
      />
      <LockKeyIcon size={24} color={color.textMuted} />
      <Text variant="bodyStrong" color="textMuted" style={S.message}>
        학생 인증하면 더 많은 기능을 이용할 수 있어요
      </Text>
      <Press
        onPress={openStudentVerify}
        touchSize={BUTTON_HEIGHT}
        accessibilityRole="button"
        style={S.button}
      >
        <Text variant="caption" color="surface" style={S.buttonText}>
          학생 인증하기
        </Text>
      </Press>
    </View>
  );
}

const S = StyleSheet.create({
  card: {
    alignItems: 'center',
    paddingTop: space[6],
    paddingHorizontal: space[4],
    paddingBottom: space[4.5],
    borderWidth: 1.5,
    borderColor: color.line,
    borderRadius: radius['2xl'],
    borderCurve: 'continuous',
    backgroundColor: color.surface,
    overflow: 'hidden',
  },
  blur: { position: 'absolute', left: space[2], top: space[2.5], ...BLUR_SIZE },
  message: { marginTop: space[2.5], textAlign: 'center' },
  button: {
    minHeight: BUTTON_HEIGHT,
    marginTop: space[4],
    paddingHorizontal: space[5],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: color.brand,
  },
  buttonText: { fontWeight: '700' },
});
