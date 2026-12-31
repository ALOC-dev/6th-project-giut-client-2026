import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DetailHeader } from '@/components/header/DetailHeader';
import { Text, Toast, type ToastProps } from '@/components/ui';
import { color, space } from '@/theme';

type SettingsScreenProps = {
  onPressPushDevices: () => void;
  onPressBlockedUsers: () => void;
  onPressInquiry: () => void;
  onPressLogout: () => void;
  onPressWithdraw: () => void;
  toast: ToastProps;
};

// 마이페이지 메뉴 버튼으로 여는 설정 및 더보기 화면
export function SettingsScreen({
  onPressPushDevices,
  onPressBlockedUsers,
  onPressInquiry,
  onPressLogout,
  onPressWithdraw,
  toast,
}: SettingsScreenProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={S.screen}>
      <DetailHeader title="설정 및 더보기" background="surface" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space[6] }}>
        <SettingsRow label="푸시 기기 설정" onPress={onPressPushDevices} />
        <SettingsRow label="차단 관리" onPress={onPressBlockedUsers} />
        <SettingsRow label="문의하기" onPress={onPressInquiry} />
        <SettingsRow label="로그아웃" onPress={onPressLogout} />
        <SettingsRow label="회원 탈퇴" danger onPress={onPressWithdraw} />
      </ScrollView>
      <Toast {...toast} />
    </View>
  );
}

type SettingsRowProps = {
  label: string;
  danger?: boolean; // 빨간 글자
  onPress: () => void;
};

function SettingsRow({ label, danger = false, onPress }: SettingsRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [S.row, pressed && S.rowPressed]}
    >
      <Text variant="body" color={danger ? 'danger' : 'ink'}>
        {label}
      </Text>
    </Pressable>
  );
}

const S = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: color.surface,
  },
  row: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: space[5],
    borderBottomWidth: 1,
    borderBottomColor: color.lineSoft,
  },
  rowPressed: {
    backgroundColor: color.surfaceMuted,
  },
});
