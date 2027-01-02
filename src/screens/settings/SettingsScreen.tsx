import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/header/DetailHeader';
import { LockIcon } from '@/components/icons';
import { Text, Toast, type ToastProps } from '@/components/ui';
import { color, layout, space } from '@/theme';

// 서버 응답을 기다리는 메뉴. 없으면 null
export type SettingsBusy = 'link' | 'logout' | 'withdraw' | null;

type SettingsScreenProps = {
  locked?: boolean; // 학생 인증 전이라 인증이 필요한 메뉴에 자물쇠를 보여줘요
  busy: SettingsBusy;
  onPressNotificationSettings: () => void;
  onPressAccountLink: () => void;
  onPressBlockedUsers: () => void;
  onPressInquiry: () => void;
  onPressTerms: () => void;
  onPressPrivacy: () => void;
  onPressLogout: () => void;
  onPressWithdraw: () => void;
  toast: ToastProps;
};

// 마이페이지 메뉴 버튼으로 여는 설정 및 더보기 화면
export function SettingsScreen({
  locked = false,
  busy,
  onPressNotificationSettings,
  onPressAccountLink,
  onPressBlockedUsers,
  onPressInquiry,
  onPressTerms,
  onPressPrivacy,
  onPressLogout,
  onPressWithdraw,
  toast,
}: SettingsScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={S.screen}>
      <DetailHeader title="설정 및 더보기" background="surface" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space[6] }}>
        <SettingsRow
          label="알림 설정"
          locked={locked}
          disabled={busy !== null}
          onPress={onPressNotificationSettings}
        />
        <SettingsRow
          label="로그인 계정 연결"
          locked={locked}
          disabled={busy !== null}
          loading={busy === 'link'}
          onPress={onPressAccountLink}
        />
        <SettingsRow
          label="차단 관리"
          locked={locked}
          disabled={busy !== null}
          onPress={onPressBlockedUsers}
        />
        <SettingsRow label="문의하기" disabled={busy !== null} onPress={onPressInquiry} />
        <SettingsRow label="이용약관" disabled={busy !== null} onPress={onPressTerms} />
        <SettingsRow label="개인정보 처리방침" disabled={busy !== null} onPress={onPressPrivacy} />
        <SettingsRow
          label="로그아웃"
          disabled={busy !== null}
          loading={busy === 'logout'}
          onPress={onPressLogout}
        />
        <SettingsRow
          label="회원 탈퇴"
          danger
          disabled={busy !== null}
          loading={busy === 'withdraw'}
          onPress={onPressWithdraw}
        />
      </ScrollView>
      <Toast {...toast} />
    </View>
  );
}

type SettingsRowProps = {
  label: string;
  danger?: boolean; // 빨간 글자
  locked?: boolean; // 글자 옆에 자물쇠
  disabled: boolean;
  loading?: boolean; // 오른쪽에 로딩 표시
  onPress: () => void;
};

function SettingsRow({
  label,
  danger = false,
  locked = false,
  disabled,
  loading = false,
  onPress,
}: SettingsRowProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={locked ? `${label}, 학생 인증 필요` : label}
      accessibilityState={{ disabled, busy: loading }}
      style={({ pressed }) => [S.row, pressed && S.rowPressed]}
    >
      <View style={S.labelRow}>
        <Text variant="menuItem" color={danger ? 'danger' : 'ink'}>
          {label}
        </Text>
        {locked && <LockIcon size={16} />}
      </View>
      {loading && <ActivityIndicator color={color.brand} />}
    </Pressable>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  row: {
    minHeight: layout.settingsRowMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[5],
  },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: space[1.5] },
  rowPressed: {
    backgroundColor: color.surfaceMuted,
  },
});
