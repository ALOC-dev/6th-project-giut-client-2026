import { useState } from 'react';
import { SectionList, View } from 'react-native';

import { DetailHeader } from '@/components/header/DetailHeader';
import { Press, Text } from '@/components/ui';
import { useToday } from '@/screens/closing-soon/useToday';

import {
  countUnread,
  filterNotifications,
  groupNotificationsByDay,
  NOTIFICATION_TABS,
  type AppNotification,
  type NotificationTab,
} from './notification';
import { S } from './NotificationScreen.styles';
import { NotificationTabs } from './NotificationTabs';

type NotificationScreenProps = {
  notifications: AppNotification[]; // 최신순
  onReadAll: () => void;
};

const EMPTY_TEXT: Record<NotificationTab, string> = {
  ALL: '아직 받은 알림이 없어요',
  TEAM: '팀 알림이 없어요',
  COMPETITION: '공모전 알림이 없어요',
};

// 알림함. 홈과 공모전 탭의 종 버튼에서 열려요
export function NotificationScreen({ notifications, onReadAll }: NotificationScreenProps) {
  const [tab, setTab] = useState<NotificationTab>('ALL');
  // 자정을 넘기면 "오늘", "어제" 묶음을 새 날짜로 다시 그려요
  const now = useToday();

  const unreadCounts = Object.fromEntries(
    NOTIFICATION_TABS.map(({ key }) => [key, countUnread(notifications, key)]),
  ) as Record<NotificationTab, number>;
  const unread = unreadCounts.ALL;
  const sections = groupNotificationsByDay(filterNotifications(notifications, tab), now);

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
        // TODO: 3단계에서 종류별 카드로 바꿔요
        renderItem={({ item }) => (
          <View style={S.item}>
            <Text variant="body">{item.title}</Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={S.empty}>
            <Text color="textMuted">{EMPTY_TEXT[tab]}</Text>
          </View>
        }
      />
    </View>
  );
}
