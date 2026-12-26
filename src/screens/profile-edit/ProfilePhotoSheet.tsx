import { ImageIcon, UserCircleIcon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomSheet, Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

type ProfilePhotoSheetProps = {
  visible: boolean;
  onClose: () => void;
  // 메뉴가 다 닫힌 뒤에 불러요. 사진 선택 화면은 메뉴가 닫힌 다음에 열어야 해요
  onDismiss: () => void;
  onPressAlbum: () => void;
  onPressDefault?: () => void; // 없으면 "기본 이미지로 변경"을 숨겨요 (사진이 없을 때)
};

// 프로필 사진 편집 메뉴: 앨범에서 선택 / 기본 이미지로 변경
export function ProfilePhotoSheet({
  visible,
  onClose,
  onDismiss,
  onPressAlbum,
  onPressDefault,
}: ProfilePhotoSheetProps) {
  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      onDismiss={onDismiss}
      accessibilityLabel="프로필 사진 편집 메뉴"
    >
      <SheetRow
        label="앨범에서 선택"
        icon={<ImageIcon size={20} color={color.ink} />}
        onPress={onPressAlbum}
      />
      {onPressDefault && (
        <SheetRow
          label="기본 이미지로 변경"
          icon={<UserCircleIcon size={20} color={color.ink} />}
          onPress={onPressDefault}
        />
      )}
    </BottomSheet>
  );
}

type SheetRowProps = {
  label: string;
  icon: ReactNode;
  onPress: () => void;
};

function SheetRow({ label, icon, onPress }: SheetRowProps) {
  return (
    <Press
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      scaleOnPress={false}
      style={S.row}
    >
      <View style={S.icon}>{icon}</View>
      <Text variant="bodyStrong">{label}</Text>
    </Press>
  );
}

const S = StyleSheet.create({
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[2],
  },
  icon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    backgroundColor: color.surfaceMuted,
  },
});
