import { CameraIcon, XIcon } from 'phosphor-react-native';
import { Image, StyleSheet, View } from 'react-native';

import { Press, Text } from '@/components/ui';
import { color, radius, space } from '@/theme';

import { MAX_PHOTOS } from './portfolioForm';

const TILE_SIZE = 76;
const REMOVE_SIZE = 22;

type PortfolioPhotoFieldProps = {
  photos: string[]; // 고른 순서대로. 첫 번째가 카드 대표 사진
  onPressAdd: () => void;
  onRemove: (index: number) => void;
};

// 사진 고르기. 왼쪽 칸을 누르면 앨범이 열리고, 고른 사진은 오른쪽에 이어서 보여요
export function PortfolioPhotoField({ photos, onPressAdd, onRemove }: PortfolioPhotoFieldProps) {
  const full = photos.length >= MAX_PHOTOS;

  return (
    <View style={S.row}>
      <Press
        onPress={onPressAdd}
        disabled={full}
        accessibilityRole="button"
        accessibilityLabel={`사진 추가, ${photos.length}장 / 최대 ${MAX_PHOTOS}장`}
        accessibilityState={{ disabled: full }}
        style={[S.tile, S.addTile]}
      >
        <CameraIcon size={22} color={full ? color.textDisabled : color.textMuted} />
        <Text variant="caption" color={full ? 'textDisabled' : 'textMuted'}>
          {photos.length}/{MAX_PHOTOS}
        </Text>
      </Press>

      {photos.map((uri, index) => (
        <View key={`${index}-${uri}`} style={S.tile}>
          <Image source={{ uri }} style={S.image} accessibilityLabel={`고른 사진 ${index + 1}`} />
          <Press
            onPress={() => onRemove(index)}
            accessibilityRole="button"
            accessibilityLabel={`사진 ${index + 1} 빼기`}
            hitSlop={space[2.5]}
            style={S.remove}
          >
            <XIcon size={12} color={color.surface} weight="bold" />
          </Press>
        </View>
      ))}
    </View>
  );
}

const S = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: space[2.5],
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
  },
  addTile: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[1],
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: color.surface,
  },
  image: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: radius.xl,
    borderCurve: 'continuous',
    backgroundColor: color.surfaceSunken,
  },
  remove: {
    position: 'absolute',
    top: -space[1.5],
    right: -space[1.5],
    width: REMOVE_SIZE,
    height: REMOVE_SIZE,
    borderRadius: REMOVE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.surfaceInverse,
  },
});
