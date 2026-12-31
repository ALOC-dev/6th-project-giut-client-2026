import { XIcon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { SharedProfile } from '@/api/profile';
import { ProfileCard } from '@/components/profile/ProfileCard';
import {
  Button,
  ErrorView,
  LoadingView,
  Press,
  Text,
  Toast,
  type ToastProps,
} from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

import { FloatingCard } from './FloatingCard';
import { toSharedProfileCard } from './sharedProfile';

export type SharedProfileState =
  | { status: 'loading' }
  | { status: 'login'; onPressLogin: () => void } // 로그인해야 볼 수 있어요
  | { status: 'gone' } // 잘못됐거나 만료된 링크
  | { status: 'error'; onRetry: () => void }
  | { status: 'ready'; profile: SharedProfile };

type SharedProfileScreenProps = {
  state: SharedProfileState;
  openingProfile: boolean; // 전체 프로필로 이동할 준비를 하는 중
  onPressProfile: () => void;
  onClose: () => void;
  toast: ToastProps;
  children?: ReactNode; // 로그인 시트처럼 화면 위에 덮는 것
};

// 공유 링크로 열리는 프로필 카드 화면
export function SharedProfileScreen({
  state,
  openingProfile,
  onPressProfile,
  onClose,
  toast,
  children,
}: SharedProfileScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={S.screen}>
      <SharedProfileContent
        state={state}
        openingProfile={openingProfile}
        onPressProfile={onPressProfile}
        topInset={insets.top + BAR_HEIGHT}
        bottomInset={insets.bottom}
      />
      {/* 안내 문구가 화면 전체의 가운데에 오도록 닫기 버튼은 위에 겹쳐 띄워요 */}
      <View style={[S.bar, { paddingTop: insets.top }]}>
        <Press
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={S.closeButton}
        >
          <XIcon size={24} color={color.ink} />
        </Press>
      </View>
      <Toast {...toast} />
      {children}
    </View>
  );
}

function SharedProfileContent({
  state,
  openingProfile,
  onPressProfile,
  topInset,
  bottomInset,
}: Pick<SharedProfileScreenProps, 'state' | 'openingProfile' | 'onPressProfile'> & {
  topInset: number;
  bottomInset: number;
}) {
  switch (state.status) {
    case 'loading':
      return <LoadingView accessibilityLabel="공유 프로필 불러오는 중" />;
    case 'login':
      return (
        <View style={S.login}>
          <Text variant="titleSm" accessibilityRole="header" style={S.loginText}>
            공유받은 프로필이 있어요
          </Text>
          <Text variant="body" color="textMuted" style={S.loginText}>
            로그인하면 프로필 카드를 볼 수 있어요.
          </Text>
          <Button label="로그인하기" onPress={state.onPressLogin} style={S.loginButton} />
        </View>
      );
    case 'gone':
      return (
        <ErrorView
          title="볼 수 없는 링크예요"
          body={'공유 링크는 3시간 동안만 열려 있어요.\n링크를 다시 받아주세요.'}
        />
      );
    case 'error':
      return (
        <ErrorView
          title="프로필을 불러오지 못했어요"
          onRetry={state.onRetry}
          retryAccessibilityLabel="공유 프로필 다시 불러오기"
        />
      );
    case 'ready':
      return (
        <ScrollView
          contentContainerStyle={[
            S.content,
            { paddingVertical: Math.max(topInset + space[2], bottomInset + space[8]) },
          ]}
        >
          {/* 추천 수와 협업 수는 공유 카드 응답에 없어서 넘기지 않아요 */}
          <FloatingCard>
            <ProfileCard
              profile={toSharedProfileCard(state.profile)}
              actions={
                <Button
                  label="전체 프로필 보기"
                  onPress={onPressProfile}
                  loading={openingProfile}
                  style={S.action}
                />
              }
            />
          </FloatingCard>
        </ScrollView>
      );
  }
}

const BAR_HEIGHT = 52;
const CLOSE_SIZE = 44;

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  bar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    alignItems: 'flex-end',
    paddingHorizontal: space[2],
    backgroundColor: color.surface,
  },
  closeButton: {
    width: CLOSE_SIZE,
    height: CLOSE_SIZE,
    marginVertical: (BAR_HEIGHT - CLOSE_SIZE) / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 카드를 화면 가운데에 둬요. 위아래 여백이 같아야 정확히 가운데이고, 카드가 길면 스크롤돼요
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: space[4],
  },
  login: {
    flex: 1,
    justifyContent: 'center',
    gap: space[1],
    paddingHorizontal: space[6],
  },
  loginText: {
    textAlign: 'center',
  },
  loginButton: {
    marginTop: space[5],
  },
  // 다른 사람 프로필 카드의 버튼과 같은 모양
  action: {
    ...shadow.brand,
    height: 48,
    borderRadius: radius.xl,
  },
});
