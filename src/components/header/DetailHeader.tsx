import { router } from 'expo-router';
import {
  CaretLeftIcon,
  DotsThreeVerticalIcon,
  ExportIcon,
  PencilSimpleIcon,
  StarIcon,
} from 'phosphor-react-native';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AnimatedBookmarkIcon, LockedBookmarkIcon } from '@/components/icons';
import { Press, Text } from '@/components/ui';
import { color, layout, space } from '@/theme';

type DetailHeaderProps = {
  title?: string;
  background?: 'surface' | 'surfaceSunken'; // 화면 배경색과 맞춰요
  bookmarked?: boolean;
  bookmarkLocked?: boolean; // 학생 인증 전이면 자물쇠를 붙여요
  bookmarkCount?: number; // 저장 아이콘 아래에 작게 보여줄 수. 없으면 아이콘만 보여요
  onPressBookmark?: () => void; // 없으면 버튼 숨김
  onPressShare?: () => void; // 없으면 버튼 숨김
  onPressEdit?: () => void; // 없으면 버튼 숨김
  recommended?: boolean;
  onPressRecommend?: () => void; // 없으면 버튼 숨김
  onPressMore?: () => void; // 없으면 버튼 숨김
};

// 상세 화면 공통 헤더 (공모전 상세, 팀 상세, 포트폴리오 상세, 다른 사람 프로필)
export function DetailHeader({
  title,
  background = 'surfaceSunken',
  bookmarked = false,
  bookmarkLocked = false,
  bookmarkCount,
  onPressBookmark,
  onPressShare,
  onPressEdit,
  recommended = false,
  onPressRecommend,
  onPressMore,
}: DetailHeaderProps) {
  const insets = useSafeAreaInsets();
  const bookmarkLabel = bookmarkLocked ? '저장, 학생 인증 필요' : bookmarked ? '저장 취소' : '저장';

  return (
    <View style={{ paddingTop: insets.top, backgroundColor: color[background] }}>
      <View style={[S.bar, bookmarkCount !== undefined && S.barWithCount]}>
        {/* 제목은 버튼 개수와 상관없이 항상 가운데 */}
        {title && (
          <View style={S.titleWrap} pointerEvents="none">
            <Text variant="titleSm">{title}</Text>
          </View>
        )}

        <Press
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
          style={S.iconButton}
        >
          <CaretLeftIcon size={24} color={color.ink} />
        </Press>

        <View style={S.right}>
          {onPressBookmark && (
            <Press
              onPress={onPressBookmark}
              accessibilityRole="button"
              accessibilityLabel={
                bookmarkCount === undefined
                  ? bookmarkLabel
                  : `${bookmarkLabel}, 스크랩 ${bookmarkCount.toLocaleString()}개`
              }
              accessibilityState={{ selected: bookmarked }}
              style={S.iconButton}
            >
              {bookmarkLocked ? (
                <LockedBookmarkIcon size={24} color={color.ink} />
              ) : (
                <AnimatedBookmarkIcon saved={bookmarked} size={24} idleColor={color.ink} />
              )}
              {bookmarkCount !== undefined && (
                // 기기 글자 크기를 키워도 헤더 밖으로 나가지 않게 크기를 고정해요. 수는 버튼 라벨로도 읽어줘요
                <Text
                  variant="micro"
                  color="textMuted"
                  numberOfLines={1}
                  allowFontScaling={false}
                  style={S.count}
                >
                  {bookmarkCount.toLocaleString()}
                </Text>
              )}
            </Press>
          )}
          {onPressShare && (
            <Press
              onPress={onPressShare}
              accessibilityRole="button"
              accessibilityLabel="공유"
              style={S.iconButton}
            >
              <ExportIcon size={24} color={color.ink} />
            </Press>
          )}
          {onPressEdit && (
            <Press
              onPress={onPressEdit}
              accessibilityRole="button"
              accessibilityLabel="편집"
              style={S.iconButton}
            >
              <PencilSimpleIcon size={24} color={color.ink} />
            </Press>
          )}
          {onPressRecommend && (
            <Press
              onPress={onPressRecommend}
              accessibilityRole="button"
              accessibilityLabel={recommended ? '추천 취소' : '추천'}
              accessibilityState={{ selected: recommended }}
              style={S.iconButton}
            >
              <StarIcon
                size={24}
                color={recommended ? color.brand : color.ink}
                weight={recommended ? 'fill' : 'regular'}
              />
            </Press>
          )}
          {onPressMore && (
            <Press
              onPress={onPressMore}
              accessibilityRole="button"
              accessibilityLabel="더보기"
              style={S.iconButton}
            >
              <DotsThreeVerticalIcon size={24} color={color.ink} weight="bold" />
            </Press>
          )}
        </View>
      </View>
    </View>
  );
}

// 헤더 막대 높이 (안전 영역 제외). 헤더 아래에 붙여 띄우는 메뉴도 이 값을 써요
export const DETAIL_HEADER_HEIGHT = layout.appHeaderHeight;
const ICON_BUTTON_SIZE = 44;

const S = StyleSheet.create({
  bar: {
    height: DETAIL_HEADER_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space[2],
  },
  // 수가 막대 바닥에 닿지 않게 아래만 늘려요. 아이콘 위치는 그대로예요
  barWithCount: {
    height: DETAIL_HEADER_HEIGHT + space[1],
    paddingBottom: space[1],
  },
  titleWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // 최소 터치 영역 44pt
  iconButton: {
    width: ICON_BUTTON_SIZE,
    height: ICON_BUTTON_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // 아이콘은 옆 공유 아이콘과 같은 높이에 그대로 두고, 그 아래로 조금 띄워요
  // 버튼(44)보다 4 내려와서 원래 막대 높이(52)에 딱 닿아요. 그래서 barWithCount로 아래를 띄워요
  count: {
    position: 'absolute',
    top: (ICON_BUTTON_SIZE + 24) / 2 + space[0.5],
    left: 0,
    right: 0,
    textAlign: 'center',
  },
});
