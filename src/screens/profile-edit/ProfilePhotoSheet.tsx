import { ImageIcon, UserCircleIcon } from 'phosphor-react-native';
import { useRef, type ReactNode } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { BottomSheet, Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { pickProfilePhoto } from './pickPhoto';

type ProfilePhotoSheetProps = {
  visible: boolean;
  onClose: () => void;
  onPick: (localUri: string) => void; // 앨범에서 고른 사진 (휴대폰 안의 경로)
  onPressDefault?: () => void; // 없으면 "기본 이미지로 변경"을 숨겨요 (사진이 없을 때)
};

// 프로필 사진 편집 메뉴: 앨범에서 선택 / 기본 이미지로 변경 (프로필 편집, 프로필 만들기)
// 앨범은 메뉴를 연 채로 그 위에 바로 띄우고, 사진을 고르거나 그만두면 메뉴를 닫아요
// iOS는 메뉴(Modal)가 사라지는 중에 사진 선택 화면을 띄우면 조용히 무시해서, 닫고 나서 열지 않아요
export function ProfilePhotoSheet({
  visible,
  onClose,
  onPick,
  onPressDefault,
}: ProfilePhotoSheetProps) {
  const picking = useRef(false); // 사진 선택 화면이 뜨는 동안 다시 누르면 무시해요

  const pickFromAlbum = async () => {
    if (picking.current) return;
    picking.current = true;
    try {
      const localUri = await pickProfilePhoto();
      if (localUri) onPick(localUri);
    } catch {
      Alert.alert('사진을 불러오지 못했어요', '잠시 후 다시 시도해 주세요');
    } finally {
      picking.current = false;
      onClose();
    }
  };

  const handlePressDefault =
    onPressDefault &&
    (() => {
      onPressDefault();
      onClose();
    });

  return (
    <BottomSheet visible={visible} onClose={onClose} accessibilityLabel="프로필 사진 편집 메뉴">
      <SheetRow
        label="앨범에서 선택"
        icon={<ImageIcon size={20} color={color.ink} />}
        onPress={() => void pickFromAlbum()}
      />
      {handlePressDefault && (
        <SheetRow
          label="기본 이미지로 변경"
          icon={<UserCircleIcon size={20} color={color.ink} />}
          onPress={handlePressDefault}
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
