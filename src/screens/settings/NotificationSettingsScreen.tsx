import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native';

import { DetailHeader } from '@/components/header/DetailHeader';
import { Button, Text, Toast, type ToastProps } from '@/components/ui';
import type { PushSettingStatus } from '@/push';
import { ChatSwitch } from '@/screens/chat/ChatMenu';
import { color, layout, space } from '@/theme';

type NotificationSettingsScreenProps = {
  status: PushSettingStatus;
  saving: boolean;
  onChange: (enabled: boolean) => void;
  onOpenSettings: () => void; // 기기 설정의 이 앱 화면을 열어요
  toast: ToastProps;
};

// 설정의 알림 설정 화면. 이 기기에서 푸시를 받을지 골라요
export function NotificationSettingsScreen({
  status,
  saving,
  onChange,
  onOpenSettings,
  toast,
}: NotificationSettingsScreenProps) {
  return (
    <View style={S.screen}>
      <DetailHeader title="알림 설정" background="surface" />
      {status === 'loading' ? (
        <ActivityIndicator
          color={color.brand}
          accessibilityLabel="알림 설정 불러오는 중"
          style={S.loading}
        />
      ) : status === 'blocked' ? (
        <View style={S.blocked}>
          <Text variant="titleSm">
            {`${Platform.OS === 'ios' ? '아이폰' : '휴대폰'} 설정에서 알림이 꺼져 있어요`}
          </Text>
          <Text variant="body" color="textSecondary">
            켜야 푸시를 받을 수 있어요
          </Text>
          <Button label="설정 열기" onPress={onOpenSettings} style={S.openButton} />
        </View>
      ) : (
        <Pressable
          onPress={() => onChange(status !== 'on')}
          disabled={saving}
          accessibilityRole="switch"
          accessibilityLabel="푸시 알림 받기"
          accessibilityHint="꺼도 알림함에서는 계속 볼 수 있어요"
          accessibilityState={{ checked: status === 'on', disabled: saving, busy: saving }}
          style={({ pressed }) => [S.row, pressed && S.rowPressed]}
        >
          <View style={S.rowText}>
            <Text variant="menuItem">푸시 알림 받기</Text>
            <Text variant="caption" color="textSecondary">
              꺼도 알림함에서는 계속 볼 수 있어요
            </Text>
          </View>
          <ChatSwitch on={status === 'on'} />
        </Pressable>
      )}
      <Toast {...toast} />
    </View>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  loading: {
    marginTop: space[8],
  },
  blocked: {
    paddingTop: space[4],
    paddingHorizontal: space[5],
    gap: space[1],
  },
  openButton: {
    marginTop: space[4],
  },
  row: {
    minHeight: layout.settingsRowMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
    paddingVertical: space[3],
    paddingHorizontal: space[5],
  },
  rowPressed: {
    backgroundColor: color.surfaceMuted,
  },
  rowText: {
    flex: 1,
    gap: space[1],
  },
});
