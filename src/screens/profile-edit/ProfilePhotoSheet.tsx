import { ImageIcon, UserCircleIcon } from 'phosphor-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { BottomSheet, Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

type ProfilePhotoSheetProps = {
  visible: boolean;
  onClose: () => void;
  onPressAlbum: () => void; // 메뉴는 닫지 않아요. 사진을 고른 뒤에 화면이 닫아요
  onPressDefault?: () => void; // 없으면 "기본 이미지로 변경"을 숨겨요 (사진이 없을 때)
};

// 프로필 사진 편집 메뉴: 앨범에서 선택 / 기본 이미지로 변경
export function ProfilePhotoSheet({
  visible,
  onClose,
  onPressAlbum,
  onPressDefault,
}: ProfilePhotoSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} accessibilityLabel="프로필 사진 편집 메뉴">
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
