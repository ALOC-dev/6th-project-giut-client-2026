import { ExportIcon, FlagIcon, ProhibitIcon } from 'phosphor-react-native';
import { type ReactNode, useEffect, useRef } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DETAIL_HEADER_HEIGHT } from '@/components/header/DetailHeader';
import { Text } from '@/components/ui';
import { color, radius, shadowCompat, space } from '@/theme';

const ICON_SIZE = 18;
// iOS에서 onDismiss가 끝내 오지 않을 때를 대비해, 이 시간이 지나면 고른 동작을 실행해요
// 메뉴가 사라지는 애니메이션(약 0.3초)보다 넉넉하게 잡아요
const DISMISS_FALLBACK_MS = 1000;

type ProfileMoreMenuProps = {
  visible: boolean;
  onClose: () => void;
  onPressShare: () => void;
  onPressBlock: () => void;
  onPressReport: () => void;
};

// 다른 사용자 프로필의 더보기 메뉴. 헤더 오른쪽 위 더보기 버튼 아래에 펼쳐져요
// 메뉴 밖을 누르거나 안드로이드 뒤로 가기를 누르면 닫혀요
export function ProfileMoreMenu({
  visible,
  onClose,
  onPressShare,
  onPressBlock,
  onPressReport,
}: ProfileMoreMenuProps) {
  const insets = useSafeAreaInsets();

  // 항목을 누르면 메뉴를 먼저 닫고 할 일을 해요
  // iOS는 메뉴가 사라지는 중에 알림(차단 확인)을 띄우면 알림이 무시될 수 있어서,
  // 메뉴가 다 닫힌 뒤(onDismiss, iOS에서만 불려요)에 실행해요. 안드로이드는 바로 실행해요
  const pendingAction = useRef<() => void>(undefined);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const runPendingAction = () => {
    clearTimeout(fallbackTimer.current);
    const action = pendingAction.current;
    pendingAction.current = undefined;
    action?.();
  };

  const select = (action: () => void) => {
    onClose();
    if (Platform.OS !== 'ios') {
      action();
      return;
    }
    pendingAction.current = action;
    fallbackTimer.current = setTimeout(runPendingAction, DISMISS_FALLBACK_MS);
  };

  // 화면을 떠나면 실행을 기다리던 동작은 버려요
  useEffect(
    () => () => {
      clearTimeout(fallbackTimer.current);
      pendingAction.current = undefined;
    },
    [],
  );

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={runPendingAction}
    >
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="메뉴 닫기"
      />
      <View
        accessibilityRole="menu"
        style={[S.menu, { top: insets.top + DETAIL_HEADER_HEIGHT - space[1] }]}
      >
        <MenuItem
          label="공유하기"
          icon={<ExportIcon size={ICON_SIZE} color={color.ink} />}
          onPress={() => select(onPressShare)}
        />
        <MenuItem
          label="차단하기"
          icon={<ProhibitIcon size={ICON_SIZE} color={color.ink} />}
          onPress={() => select(onPressBlock)}
        />
        <MenuItem
          label="신고하기"
          danger
          icon={<FlagIcon size={ICON_SIZE} color={color.danger} />}
          onPress={() => select(onPressReport)}
        />
      </View>
    </Modal>
  );
}

type MenuItemProps = {
  label: string;
  icon: ReactNode;
  danger?: boolean; // 빨간 글자
  onPress: () => void;
};

function MenuItem({ label, icon, danger = false, onPress }: MenuItemProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="menuitem"
      accessibilityLabel={label}
      style={({ pressed }) => [S.item, pressed && S.itemPressed]}
    >
      <Text variant="body" color={danger ? 'danger' : 'ink'}>
        {label}
      </Text>
      {icon}
    </Pressable>
  );
}

const S = StyleSheet.create({
  menu: {
    position: 'absolute',
    right: space[3],
    minWidth: 160,
    paddingVertical: space[1],
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surface,
    ...shadowCompat.menu,
  },
  item: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space[4],
    paddingHorizontal: space[4],
  },
  itemPressed: {
    backgroundColor: color.surfaceMuted,
  },
});
