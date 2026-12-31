import { useEffect, useState } from 'react';
import { ActivityIndicator, SectionList, View } from 'react-native';

import { DetailHeader } from '@/components/header/DetailHeader';
import { ErrorView, LoadingView, Press, Text, Toast, type ToastProps } from '@/components/ui';
import { useNow } from '@/hooks/useNow';
import { color } from '@/theme';

import {
  countUnread,
  filterNotifications,
  groupNotificationsByDay,
  NOTIFICATION_TABS,
  type AppNotification,
  type NotificationTab,
} from './notification';
import {
  NotificationItem,
  type NotificationAnswer,
  type NotificationResult,
} from './NotificationItem';
import { S } from './NotificationScreen.styles';
import { NotificationTabs } from './NotificationTabs';

// 답을 마친 알림. UNAVAILABLE은 이미 처리됐거나 처리할 수 없어서 버튼을 숨긴 알림이에요
export type NotificationAnswers = Readonly<Record<number, NotificationResult>>;

type NotificationScreenProps = {
  notifications: AppNotification[] | undefined; // 받은 페이지를 이어 붙인 최신순 목록. 아직 못 받았으면 undefined
  // 서버가 센 안 읽은 알림 수. 아직 못 받은 페이지의 알림도 들어 있어요. 없으면 받은 목록에서 세요
  unreadCount?: number;
  isError?: boolean; // 첫 페이지 받기에 실패했는지
  onRetry?: () => void;
  hasNextPage?: boolean;
  isFetchingNextPage?: boolean;
  loadMoreError?: boolean; // 다음 페이지 받기에 실패했는지
  onLoadMore?: () => void;
  onReadAll: () => void;
  answers?: NotificationAnswers; // 수락/거절을 마친 알림
  // 처리 상태를 아직 모르는 알림. 결과 없이 버튼만 숨겨요
  hiddenActionIds?: ReadonlySet<number>;
  onPressNotification?: (notification: AppNotification) => void;
  onRespond?: (notification: AppNotification, answer: NotificationAnswer) => void;
  toast?: ToastProps;
};

const NO_ANSWERS: NotificationAnswers = {};
const NO_HIDDEN: ReadonlySet<number> = new Set();

const EMPTY_TEXT: Record<NotificationTab, string> = {
  ALL: '아직 받은 알림이 없어요',
  TEAM: '팀 알림이 없어요',
  COMPETITION: '공모전 알림이 없어요',
};

// 알림함. 홈과 공모전 탭의 종 버튼에서 열려요
export function NotificationScreen({
  notifications,
  unreadCount,
  isError = false,
  onRetry,
  hasNextPage = false,
  isFetchingNextPage = false,
  loadMoreError = false,
  onLoadMore,
  onReadAll,
  answers = NO_ANSWERS,
  hiddenActionIds = NO_HIDDEN,
  onPressNotification,
  onRespond,
  toast,
}: NotificationScreenProps) {
  const [tab, setTab] = useState<NotificationTab>('ALL');
  // '5분 전' 같은 시간과 오늘/어제 묶음을 1분마다 새로 그려요
  const now = useNow();

  const loaded = notifications ?? [];
  // 팀, 공모전 탭의 수는 받은 알림에서 세요 (서버는 전체 수만 알려줘요)
  const unreadCounts = Object.fromEntries(
    NOTIFICATION_TABS.map(({ key }) => [key, countUnread(loaded, key)]),
  ) as Record<NotificationTab, number>;
  if (unreadCount !== undefined) unreadCounts.ALL = unreadCount;
  const unread = unreadCounts.ALL;
  const sections = groupNotificationsByDay(filterNotifications(loaded, tab), now);
  const canLoadMore = hasNextPage && !isFetchingNextPage && !loadMoreError;

  // 고른 탭에 보여줄 알림이 없으면 스크롤할 목록이 없어서, 더 받을 페이지가 있을 때 바로 이어 받아요
  const shouldFillTab = notifications !== undefined && sections.length === 0 && canLoadMore;
  useEffect(() => {
    if (shouldFillTab) onLoadMore?.();
  }, [shouldFillTab, onLoadMore]);

  return (
    <View style={S.screen}>
      <DetailHeader background="surface" />

      <View style={S.top}>
        <View style={S.titleBlock}>
          <Text variant="titleXl" accessibilityRole="header">
            알림
          </Text>
          <Text variant="caption" color="textMuted">
            {'읽지 않은 알림 '}
            <Text variant="caption" color="brand" style={S.unreadCount}>
              {unread}개
            </Text>
          </Text>
        </View>
        <Press
          onPress={onReadAll}
          disabled={unread === 0}
          touchSize={20}
          accessibilityRole="button"
        >
          <Text variant="label" color={unread === 0 ? 'textDisabled' : 'textBody'}>
            모두 읽음
          </Text>
        </Press>
      </View>

      <NotificationTabs value={tab} unreadCounts={unreadCounts} onChange={setTab} />

      {!notifications ? (
        isError ? (
          <ErrorView
            title="알림을 불러오지 못했어요"
            onRetry={() => onRetry?.()}
            retryAccessibilityLabel="알림 다시 불러오기"
          />
        ) : (
          <LoadingView accessibilityLabel="알림 불러오는 중" />
        )
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(notification) => String(notification.id)}
          contentContainerStyle={S.list}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }) => (
            <Text variant="caption" color="textMuted" style={S.sectionTitle}>
              {section.title}
            </Text>
          )}
          renderItem={({ item }) => (
            <NotificationItem
              notification={item}
              now={now}
              responded={item.id in answers || hiddenActionIds.has(item.id)}
              result={answers[item.id]}
              onPress={onPressNotification}
              onRespond={onRespond}
            />
          )}
          ListEmptyComponent={
            // 더 받을 페이지가 있으면 아직 비었다고 하지 않아요 (아래에 불러오는 표시가 나와요)
            hasNextPage ? undefined : (
              <View style={S.empty}>
                <Text color="textMuted">{EMPTY_TEXT[tab]}</Text>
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
                onRetry={() => onLoadMore?.()}
                retryAccessibilityLabel="알림 더 불러오기"
              />
            ) : undefined
          }
          onEndReached={() => {
            // 실패한 뒤에는 끝에 머물러 있어도 실패 요청을 되풀이하지 않게, 다시 시도 버튼으로만 받아요
            if (canLoadMore) onLoadMore?.();
          }}
          onEndReachedThreshold={0.5}
        />
      )}
      {toast && <Toast {...toast} />}
    </View>
  );
}
