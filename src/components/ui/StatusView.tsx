import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { color, layout, radius, space, text } from '@/theme';

// 서버 데이터를 불러오는 중이거나 실패했을 때 보여주는 상태 화면
// 다시 시도해도 같은 결과인 경우(예: 없는 프로필)는 ErrorView에 onRetry를 넘기지 않아요
// 모양은 로그인 상태 확인 화면((protected)/_layout.tsx)과 같아요
// - screen: 화면 전체를 채워요 (기본)
// - section: 화면 안의 한 구역에 들어가요. 구역의 빈 상태와 같은 높이 간격을 써요
export type StatusViewVariant = 'screen' | 'section';

export type LoadingViewProps = {
  accessibilityLabel?: string; // 스크린리더가 읽는 문구
  variant?: StatusViewVariant;
};

export function LoadingView({
  accessibilityLabel = '불러오는 중',
  variant = 'screen',
}: LoadingViewProps) {
  return (
    <View style={S[variant]}>
      <View accessibilityRole="progressbar" accessibilityLabel={accessibilityLabel}>
        <ActivityIndicator color={color.brand} />
      </View>
    </View>
  );
}

export type ErrorViewProps = {
  title?: string;
  body?: string;
  onRetry?: () => void; // 없으면 다시 시도 버튼을 숨겨요
  retryAccessibilityLabel?: string; // 스크린리더가 읽는 버튼 이름
  variant?: StatusViewVariant;
};

export function ErrorView({
  title = '정보를 불러오지 못했어요',
  body = '잠시 후 다시 시도해 주세요.',
  onRetry,
  retryAccessibilityLabel = '다시 불러오기',
  variant = 'screen',
}: ErrorViewProps) {
  return (
    <View style={S[variant]}>
      <View style={S.error} accessibilityRole="alert">
        <Text style={S.title}>{title}</Text>
        <Text style={S.body}>{body}</Text>
        {onRetry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={retryAccessibilityLabel}
            onPress={onRetry}
            style={({ pressed }) => [S.retryButton, pressed && S.retryButtonPressed]}
          >
            <Text style={S.retryButtonText}>다시 시도</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surface,
  },
  section: {
    paddingVertical: space[8],
    alignItems: 'center',
  },
  error: {
    alignItems: 'center',
    paddingHorizontal: space[6],
  },
  title: {
    ...text.titleSm,
    color: color.ink,
    textAlign: 'center',
  },
  body: {
    ...text.body,
    marginTop: space[1],
    color: color.textMuted,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: layout.minimumTouchTargetSize,
    marginTop: space[5],
    paddingHorizontal: space[6],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: color.brand,
  },
  retryButtonPressed: {
    backgroundColor: color.brandStrong,
  },
  retryButtonText: {
    ...text.label,
    color: color.surface,
  },
});
