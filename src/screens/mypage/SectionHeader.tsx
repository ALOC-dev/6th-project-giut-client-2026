import { StyleSheet, View } from 'react-native';

import { Press, Text } from '@/components/ui';
import { color, radius, shadow, space } from '@/theme';

const EDIT_BUTTON_HEIGHT = 36;

type SectionHeaderProps = {
  title: string;
  count?: number; // 없으면 숨김 (불러오는 중처럼 아직 모를 때)
  onPressEdit?: () => void; // 없으면 오른쪽 버튼 숨김
  actionLabel?: string; // 오른쪽 버튼 글자. 기본은 "편집" (활동 이력은 "추가")
};

// 마이페이지 구역 제목 (포트폴리오, 활동 이력, 스크랩)
export function SectionHeader({
  title,
  count,
  onPressEdit,
  actionLabel = '편집',
}: SectionHeaderProps) {
  return (
    <View style={S.wrap}>
      <Text variant="titleLg" accessibilityRole="header">
        {title}
        {count !== undefined && (
          <Text variant="titleLg" color="textFaint">
            {` ${count}`}
          </Text>
        )}
      </Text>
      {onPressEdit && (
        <Press
          onPress={onPressEdit}
          touchSize={EDIT_BUTTON_HEIGHT}
          accessibilityRole="button"
          accessibilityLabel={`${title} ${actionLabel}`}
          style={S.editButton}
        >
          <Text variant="caption">{actionLabel}</Text>
        </Press>
      )}
    </View>
  );
}

const S = StyleSheet.create({
  wrap: {
    minHeight: EDIT_BUTTON_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  editButton: {
    ...shadow.control,
    height: EDIT_BUTTON_HEIGHT,
    paddingHorizontal: space[3.5],
    justifyContent: 'center',
    borderRadius: radius.full,
    backgroundColor: color.surface,
  },
});
