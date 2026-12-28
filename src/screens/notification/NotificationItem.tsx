import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { formatNotificationTime, getNotificationKind, type AppNotification } from './notification';

export type NotificationAnswer = 'ACCEPT' | 'REJECT';

type NotificationItemProps = {
  notification: AppNotification;
  now: Date;
  responded: boolean; // 이미 수락/거절했으면 버튼을 숨겨요
  onPress?: (notification: AppNotification) => void; // 없으면 눌리지 않아요
  onRespond?: (notification: AppNotification, response: NotificationAnswer) => void; // 없으면 버튼을 숨겨요
};

// 알림 한 개. 아이콘, 종류 이름, 시간, 안 읽음 점, 제목, 내용, (지원자·초대면) 거절 / 수락하기
function NotificationItemBase({
  notification,
  now,
  responded,
  onPress,
  onRespond,
}: NotificationItemProps) {
  const { label, Icon, tone, actionable } = getNotificationKind(notification.type);
  const time = formatNotificationTime(notification.createdAt, now);
  const unread = !notification.read;
  const showActions = actionable && !responded && !!onRespond;

  const a11yLabel = [label, notification.title, notification.body, time, unread ? '안 읽음' : '']
    .filter(Boolean)
    .join(', ');

  return (
    <View style={S.item}>
      {/* 버튼을 카드 Press 밖에 둬서 스크린리더가 카드와 버튼을 따로 읽어요 */}
      <Press
        onPress={onPress ? () => onPress(notification) : undefined}
        disabled={!onPress}
        scaleOnPress={false}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={a11yLabel}
        style={S.content}
      >
        <View style={[S.iconCircle, { backgroundColor: tone.tint }]}>
          <Icon size={20} color={tone.text} />
        </View>

        <View style={S.texts}>
          <View style={S.metaRow}>
            <Text variant="meta" style={[S.kind, { color: tone.label ?? tone.text }]}>
              {label}
            </Text>
            <Text variant="meta" color="textFaint">
              {time}
            </Text>
            {/* 안 읽음 점. 자리는 늘 잡아둬서 읽어도 시간이 움직이지 않아요 */}
            <View style={[S.dot, unread && S.dotUnread]} />
          </View>
          <Text variant="body" color="ink">
            {notification.title}
          </Text>
          {notification.body ? (
            <Text variant="caption" color="textMuted">
              {notification.body}
            </Text>
          ) : null}
        </View>
      </Press>

      {showActions && (
        <View style={S.actions}>
          <Button
            label="거절"
            variant="secondary"
            onPress={() => onRespond(notification, 'REJECT')}
            full={false}
            style={[S.action, S.reject]}
          />
          <Button
            label="수락하기"
            onPress={() => onRespond(notification, 'ACCEPT')}
            full={false}
            style={S.action}
          />
        </View>
      )}
    </View>
  );
}

export const NotificationItem = memo(NotificationItemBase);

const S = StyleSheet.create({
  item: {
    paddingHorizontal: space[5],
    paddingVertical: space[4],
    gap: space[3],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  content: {
    flexDirection: 'row',
    gap: space[3],
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: {
    flex: 1,
    gap: space[1],
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1.5],
  },
  kind: {
    flex: 1,
    fontWeight: '700',
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  dotUnread: {
    backgroundColor: color.brand,
  },
  actions: {
    flexDirection: 'row',
    gap: space[2],
    paddingLeft: 40 + space[3], // 아이콘 너비만큼 들여서 글자와 맞춰요
  },
  action: {
    flex: 1,
    height: 44,
    borderRadius: radius.control,
  },
  reject: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderColor: color.line,
  },
});
