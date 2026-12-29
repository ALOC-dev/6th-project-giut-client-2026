import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

import { SearchingFigure } from '@/components/brand/SearchingFigure';
import { Press, Text } from '@/components/ui';
import { color, radius, space, useMotion } from '@/theme';

type HubEmptyProps = {
  kind: 'filter' | 'none' | 'error';
  onRegister?: () => void;
  onRetry?: () => void;
};

const TITLE: Record<HubEmptyProps['kind'], string> = {
  none: '아직 둘러볼 사람이 없어요',
  filter: '조건에 맞는 사람이 없어요',
  error: '사람들을 불러오지 못했어요',
};

const DESCRIPTION: Record<HubEmptyProps['kind'], string> = {
  none: '첫 번째로 프로필을 올리고\n함께할 팀원 제안을 받아보세요.',
  filter: '검색어나 필터 조건을 바꿔보세요.',
  error: '잠시 후 다시 시도해 주세요.',
};

export function HubEmpty({ kind, onRegister, onRetry }: HubEmptyProps) {
  const { reduced } = useMotion();
  const [fade] = useState(() => new Animated.Value(reduced ? 1 : 0));
  const empty = kind === 'none';

  useEffect(() => {
    if (reduced) {
      fade.setValue(1);
      return;
    }

    Animated.timing(fade, {
      toValue: 1,
      duration: 300,
      easing: Easing.ease,
      useNativeDriver: true,
    }).start();
  }, [fade, reduced]);

  return (
    <Animated.View style={[styles.container, { opacity: fade }]}>
      <SearchingFigure />

      <Text variant="titleMd" style={styles.title}>
        {TITLE[kind]}
      </Text>

      <Text variant="body" color="textSecondary" style={styles.description}>
        {DESCRIPTION[kind]}
      </Text>

      {empty && onRegister ? (
        <Press
          onPress={onRegister}
          accessibilityRole="button"
          accessibilityLabel="내 프로필 등록하기"
          style={styles.registerButton}
        >
          <Text variant="label" color="surface">
            내 프로필 등록하기
          </Text>
        </Press>
      ) : null}

      {kind === 'error' && onRetry ? (
        <Press
          onPress={onRetry}
          accessibilityRole="button"
          accessibilityLabel="다시 불러오기"
          style={styles.registerButton}
        >
          <Text variant="label" color="surface">
            다시 시도
          </Text>
        </Press>
      ) : null}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    minHeight: 420,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space[5],
    paddingBottom: space[8],
  },
  title: {
    marginTop: space[5],
    textAlign: 'center',
  },
  description: {
    marginTop: space[2],
    textAlign: 'center',
  },
  registerButton: {
    minWidth: 200,
    height: 48,
    marginTop: space[6],
    paddingHorizontal: space[6],
    borderRadius: radius.lg,
    backgroundColor: color.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
