import { Image } from 'expo-image';
import { router } from 'expo-router';
import { CaretRightIcon } from 'phosphor-react-native';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, View, useWindowDimensions, type ScrollViewInstance } from 'react-native';

import { GiutMark } from '@/components/brand/GiutMark';
import { ErrorView, LoadingView, Press, Text } from '@/components/ui';
import { CATEGORY_LABEL, type Contest } from '@/screens/contests/contest';
import { color, role, space, type RoleName } from '@/theme';
import { formatDday, formatShortDate } from '@/utils/date';

import { S } from './DeadlineSection.styles';

const AUTO_SLIDE_MS = 5000;

// 포스터 없는 카드 색 순서: 파랑 → 주황 → 초록 → 노랑
const FALLBACK_ROLES: RoleName[] = ['dev', 'design', 'plan', 'mkt'];

const TITLE = '일주일 내 마감';

// 배너 카드에 쓰는 값. 목록 API에는 포스터가 없어서 posterUrl은 지금은 늘 비어 있어요
export type DeadlineContest = Pick<Contest, 'id' | 'title' | 'deadline' | 'category'> & {
  posterUrl?: string | null;
};

type DeadlineSectionProps = {
  // 지금부터 7일 안에 마감되는 공모전 (서버가 골라서 마감이 가까운 순서로 줘요)
  // 아직 못 받았으면 undefined
  contests: DeadlineContest[] | undefined;
  isError: boolean; // 받기에 실패했는지
  onRetry: () => void;
  onPressMore: () => void; // 더보기: 마감 임박 화면으로
};

export function DeadlineSection({
  contests: loaded,
  isError,
  onRetry,
  onPressMore,
}: DeadlineSectionProps) {
  // 서버는 마감일이 있는 공모전만 주지만, 혹시 없으면 D-day를 보여줄 수 없어서 빼요
  const contests = (loaded ?? []).filter(
    (contest): contest is DeadlineContest & { deadline: string } => contest.deadline !== null,
  );

  const { width } = useWindowDimensions();
  const cardWidth = width - space[4] * 2;
  const snap = cardWidth + space[3];

  const scrollRef = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const lastPage = Math.max(contests.length - 1, 0);
  const currentPage = Math.min(page, lastPage);

  const syncPage = (x: number) => {
    const next = Math.round(x / snap);
    setPage(Math.min(Math.max(next, 0), lastPage));
  };

  // 카드 너비가 바뀌면(화면 회전 등) 보던 카드 위치로 다시 맞춰요
  useEffect(() => {
    scrollRef.current?.scrollTo({ x: currentPage * snap, animated: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snap]);

  // 5초마다 다음 카드로. 손으로 넘기는 중에는 멈춰요
  useEffect(() => {
    if (contests.length <= 1 || isDragging) return;

    const timer = setTimeout(() => {
      const next = (currentPage + 1) % contests.length;
      scrollRef.current?.scrollTo({ x: next * snap, animated: true });
      setPage(next);
    }, AUTO_SLIDE_MS);

    return () => clearTimeout(timer);
  }, [currentPage, contests.length, snap, isDragging]);

  // 포스터 없는 카드끼리만 순서를 세서 같은 색이 이어지지 않게 해요
  let fallbackCount = 0;
  const cardRoles = contests.map((contest) =>
    contest.posterUrl ? null : FALLBACK_ROLES[fallbackCount++ % FALLBACK_ROLES.length],
  );

  // 처음 받는 중이거나 실패했을 때. 카드 자리만큼 높이를 잡아서 받은 뒤에 아래 섹션이 밀리지 않아요
  if (!loaded) {
    return (
      <View style={S.section}>
        <View style={S.header}>
          <Text variant="titleLg">{TITLE}</Text>
        </View>
        <View style={S.list}>
          <View style={[S.card, S.statusCard]}>
            {isError ? (
              <ErrorView
                variant="section"
                title="마감 임박 공모전을 불러오지 못했어요"
                onRetry={onRetry}
                retryAccessibilityLabel="마감 임박 공모전 다시 불러오기"
              />
            ) : (
              <LoadingView variant="section" accessibilityLabel="마감 임박 공모전 불러오는 중" />
            )}
          </View>
        </View>
      </View>
    );
  }

  if (contests.length === 0) {
    return (
      <View style={S.section}>
        <View style={S.header}>
          <Text variant="titleLg">{TITLE}</Text>
        </View>
        <View style={S.list}>
          <EmptyCard />
        </View>
      </View>
    );
  }

  return (
    <View style={S.section}>
      <View style={S.header}>
        <Text variant="titleLg">{TITLE}</Text>
        <Press
          onPress={onPressMore}
          accessibilityRole="button"
          accessibilityLabel="일주일 내 마감 공모전 더보기"
          hitSlop={12}
        >
          <Text variant="caption" color="textMuted">
            더보기 ›
          </Text>
        </Press>
      </View>

      <ScrollView
        ref={scrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={S.list}
        snapToInterval={snap}
        decelerationRate="fast"
        onScrollBeginDrag={() => setIsDragging(true)}
        // 관성 없이 멈추면 onMomentumScrollEnd가 안 불려서 여기서도 맞춰요
        onScrollEndDrag={(e) => {
          syncPage(e.nativeEvent.contentOffset.x);
          setIsDragging(false);
        }}
        onMomentumScrollEnd={(e) => syncPage(e.nativeEvent.contentOffset.x)}
      >
        {contests.map((contest, index) => {
          const hasPoster = !!contest.posterUrl;
          const textColor = hasPoster ? 'surface' : 'ink';
          const subColor = hasPoster ? 'surface' : 'textMuted';
          const palette = role[cardRoles[index] ?? FALLBACK_ROLES[0]];
          const accentColor = hasPoster ? 'surface' : palette.text;

          return (
            <Press
              key={contest.id}
              style={[
                S.card,
                { width: cardWidth },
                !hasPoster && { backgroundColor: palette.tint },
              ]}
              onPress={() => router.push({ pathname: '/contest/[id]', params: { id: contest.id } })}
              // 스크린리더가 D-day 글자 칸을 하나씩 읽지 않고 카드 전체를 한 번에 읽도록
              accessible
              accessibilityRole="button"
              accessibilityLabel={`${contest.title}, ${formatDday(contest.deadline)}, ${formatShortDate(contest.deadline)} 마감`}
            >
              {hasPoster ? (
                <>
                  <Image
                    source={contest.posterUrl}
                    style={S.poster}
                    contentFit="cover"
                    accessible={false}
                  />
                  <View style={S.dim} />
                </>
              ) : (
                <GiutMark width={200} color={palette.base} style={S.fallbackSymbol} />
              )}

              {/* Android: importantForAccessibility, iOS: accessibilityElementsHidden */}
              <View
                style={S.content}
                importantForAccessibility="no-hide-descendants"
                accessibilityElementsHidden
              >
                <View style={S.topRow}>
                  <View style={[S.badge, !hasPoster && S.badgeFallback]}>
                    <Text variant="badge" color={accentColor}>
                      {CATEGORY_LABEL[contest.category]}
                    </Text>
                  </View>
                  <Text variant="meta" color={subColor}>
                    {index + 1} / {contests.length}
                  </Text>
                </View>

                <View style={S.ddayRow}>
                  {formatDday(contest.deadline)
                    .split('')
                    .map((char, i) => (
                      <View
                        key={i}
                        style={[
                          S.ddayBox,
                          !hasPoster && S.ddayBoxFallback,
                          char === '-' && S.ddayDash,
                        ]}
                      >
                        <View style={S.ddayLineWrap}>
                          <View style={[S.ddayLine, !hasPoster && S.ddayLineFallback]} />
                        </View>
                        <Text variant="displayNumber" style={S.ddayText} color={accentColor}>
                          {char}
                        </Text>
                      </View>
                    ))}
                </View>

                <View style={S.bottom}>
                  <Text variant="caption" color={subColor}>
                    {formatShortDate(contest.deadline)} 마감
                  </Text>
                  <Text variant="titleMd" color={textColor} numberOfLines={1}>
                    {contest.title}
                  </Text>
                </View>
              </View>
            </Press>
          );
        })}
      </ScrollView>
    </View>
  );
}

// 일주일 내 마감되는 공모전이 없을 때. 누르면 공모전 목록으로
function EmptyCard() {
  return (
    <Press
      onPress={() => router.navigate('/contest')}
      accessibilityRole="button"
      accessibilityLabel="일주일 내 마감되는 공고가 없어요. 다른 공모전 둘러보기"
      style={[S.card, S.emptyCard]}
    >
      <GiutMark width={200} color={role.dev.base} style={S.fallbackSymbol} />

      <View style={S.emptyContent}>
        <Text variant="titleXl">{'일주일 내 마감되는\n공고가 없어요'}</Text>
        <Text color="textMuted">다른 공모전을 둘러볼까요?</Text>

        <View style={S.emptyButton}>
          <Text variant="button" color="brandStrong">
            공모전 둘러보기
          </Text>
          <CaretRightIcon size={14} color={color.brandStrong} weight="bold" />
        </View>
      </View>
    </Press>
  );
}
