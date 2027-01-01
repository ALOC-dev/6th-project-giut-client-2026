import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { BlockedUser } from '@/api/profile';
import { DetailHeader } from '@/components/header/DetailHeader';
import { ErrorView, LoadingView, Press, Text, Toast, type ToastProps } from '@/components/ui';
import { color, radius, space } from '@/theme';

type BlockedUsersScreenProps = {
  users: BlockedUser[] | undefined; // 아직 못 받았으면 undefined
  isError: boolean; // 첫 페이지 받기에 실패했는지
  onRetry: () => void;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  loadMoreError: boolean; // 다음 페이지 받기에 실패했는지
  onLoadMore: () => void;
  unblockingIds: readonly number[]; // 차단을 해제하는 중인 사용자
  onPressUnblock: (user: BlockedUser) => void;
  toast: ToastProps;
};

// 내가 차단한 사용자 목록. 설정 및 더보기의 차단 관리에서 열어요
export function BlockedUsersScreen({
  users,
  isError,
  onRetry,
  hasNextPage,
  isFetchingNextPage,
  loadMoreError,
  onLoadMore,
  unblockingIds,
  onPressUnblock,
  toast,
}: BlockedUsersScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={S.screen}>
      <DetailHeader title="차단 관리" background="surface" />
      {!users ? (
        isError ? (
          <ErrorView
            title="차단한 사용자를 불러오지 못했어요"
            onRetry={onRetry}
            retryAccessibilityLabel="차단한 사용자 다시 불러오기"
          />
        ) : (
          <LoadingView accessibilityLabel="차단한 사용자 불러오는 중" />
        )
      ) : (
        <FlatList
          data={users}
          // 해제 중 표시가 바뀌면 줄도 다시 그려요
          extraData={unblockingIds}
          keyExtractor={(user) => String(user.userId)}
          contentContainerStyle={[S.list, { paddingBottom: insets.bottom + space[6] }]}
          ListEmptyComponent={
            // 받은 사람을 모두 해제했지만 다음 페이지가 남아 있으면, 다시 받을 때까지 로딩을 보여줘요
            hasNextPage ? (
              <LoadingView variant="section" />
            ) : (
              <View style={S.empty}>
                <Text variant="body" color="textMuted">
                  차단한 사용자가 없어요
                </Text>
              </View>
            )
          }
          ListFooterComponent={
            isFetchingNextPage ? (
              <View style={S.footer}>
                <ActivityIndicator color={color.brand} accessibilityLabel="더 불러오는 중" />
              </View>
            ) : loadMoreError ? (
              <ErrorView
                variant="section"
                title="더 불러오지 못했어요"
                onRetry={onLoadMore}
                retryAccessibilityLabel="차단한 사용자 더 불러오기"
              />
            ) : undefined
          }
          onEndReached={() => {
            // 실패한 뒤에는 끝에 머물러 있어도 실패 요청을 되풀이하지 않게, 다시 시도 버튼으로만 받아요
            if (hasNextPage && !isFetchingNextPage && !loadMoreError) onLoadMore();
          }}
          onEndReachedThreshold={0.5}
          renderItem={({ item }) => (
            <BlockedUserRow
              nickname={item.nickname}
              unblocking={unblockingIds.includes(item.userId)}
              onPressUnblock={() => onPressUnblock(item)}
            />
          )}
        />
      )}
      <Toast {...toast} />
    </View>
  );
}

type BlockedUserRowProps = {
  nickname: string;
  unblocking: boolean;
  onPressUnblock: () => void;
};

function BlockedUserRow({ nickname, unblocking, onPressUnblock }: BlockedUserRowProps) {
  return (
    <View style={S.row}>
      <Text variant="menuItem" numberOfLines={1} style={S.nickname}>
        {nickname}
      </Text>
      <Press
        onPress={onPressUnblock}
        disabled={unblocking}
        touchSize={BUTTON_HEIGHT}
        accessibilityRole="button"
        accessibilityLabel={`${nickname} 차단 해제`}
        accessibilityState={{ disabled: unblocking, busy: unblocking }}
        style={S.button}
      >
        {/* 로딩으로 바뀌어도 버튼 폭이 그대로이게 글자는 자리를 지켜요 */}
        <Text variant="caption" color="brandStrong" style={unblocking && S.hidden}>
          차단 해제
        </Text>
        {unblocking && (
          <ActivityIndicator
            size="small"
            color={color.brandStrong}
            style={StyleSheet.absoluteFill}
          />
        )}
      </Press>
    </View>
  );
}

const BUTTON_HEIGHT = 36;

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  list: {
    paddingTop: space[2],
  },
  row: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[4],
    paddingHorizontal: space[5],
  },
  nickname: {
    flexShrink: 1,
  },
  button: {
    height: BUTTON_HEIGHT,
    justifyContent: 'center',
    paddingHorizontal: space[4],
    borderRadius: radius.md,
    backgroundColor: color.brandTint,
  },
  hidden: {
    opacity: 0,
  },
  empty: {
    alignItems: 'center',
    paddingVertical: space[8],
  },
  footer: {
    paddingVertical: space[4],
  },
});
