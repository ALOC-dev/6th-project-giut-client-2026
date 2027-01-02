import { AppleLogoIcon, LinkSimpleIcon } from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';

import type { SocialProvider } from '@/api';
import { KakaoSymbol } from '@/components/icons';
import { Text } from '@/components/ui';
import { color, radius, space, text } from '@/theme';

const LOGO_SIZE = 80;
const BADGE_SIZE = 40;
const LINE_WIDTH = 88;

// 기존 계정의 로그인과 새로 연결할 로그인이 이어지는 그림
// 내용은 화면 제목과 설명이 이미 알려줘서, 화면 읽기에서는 건너뛰어요
export default function LinkArt({ existing }: { existing: SocialProvider }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={styles.row}
    >
      <Logo provider={existing} label="기존 계정" />
      <View style={styles.connector}>
        <View style={styles.line} />
        <View style={styles.badge}>
          <LinkSimpleIcon size={20} color={color.surface} weight="bold" />
        </View>
      </View>
      <Logo provider={existing === 'KAKAO' ? 'APPLE' : 'KAKAO'} label="새로 연결" />
    </View>
  );
}

function Logo({ provider, label }: { provider: SocialProvider; label: string }) {
  const kakao = provider === 'KAKAO';
  return (
    <View style={styles.item}>
      <View style={[styles.logo, { backgroundColor: kakao ? color.authKakao : color.authApple }]}>
        {kakao ? (
          <KakaoSymbol size={40} />
        ) : (
          <AppleLogoIcon size={42} color={color.surface} weight="fill" />
        )}
      </View>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
  },
  item: {
    alignItems: 'center',
  },
  logo: {
    width: LOGO_SIZE,
    height: LOGO_SIZE,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    ...text.caption,
    color: color.textMuted,
    marginTop: space[2.5],
  },
  connector: {
    width: LINE_WIDTH,
    height: LOGO_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  line: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: color.line,
  },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.brand,
  },
});
