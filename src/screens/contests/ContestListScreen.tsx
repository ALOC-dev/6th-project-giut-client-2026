import { XIcon } from 'phosphor-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Animated as RNAnimated,
  Easing as RNEasing,
  RefreshControl,
  ScrollView,
  View,
  type LayoutChangeEvent,
  type ListRenderItemInfo,
  type ScrollViewInstance,
} from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { CompetitionSort } from '@/api';
import { ContestCard } from '@/components/contests/ContestCard';
import { CheckIcon, ChevronIcon } from '@/components/icons';
import { AppHeader, BottomSheet, Press, Text, Toast, type ToastProps } from '../../components/ui';
import { color, useMotion } from '../../theme';
import {
  ACTIVITY_LABEL,
  ACTIVITY_TABS,
  EMPTY_FILTER,
  countFilters,
  type ActivityType,
  type Contest,
  type ContestFilter,
} from './contest';
import { ContestFilterButton, ContestFilterSheet } from './ContestFilter';
import { emptyStyles, screenStyles } from './ContestListScreen.styles';

const SORTS = [
  { key: 'deadline', label: '마감 임박 순' },
  { key: 'recent', label: '최근 등록 순' },
  { key: 'views', label: '조회수 순' },
  { key: 'scraps', label: '스크랩 순' },
] as const;
type SortKey = (typeof SORTS)[number]['key'];

const API_SORT: Record<SortKey, CompetitionSort> = {
  deadline: 'DEADLINE',
  recent: 'LATEST',
  views: 'VIEWS',
  scraps: 'SCRAPS',
};

const EMPTY_PATH_X = [0, -34, -20, 4, 0];
const EMPTY_PATH_Y = [0, 8, 34, 22, 0];
const NOOP_CONTEST = (_contest: Contest) => undefined;

function ContestSeparator() {
  return <View style={screenStyles.sepLine} />;
}

function EmptyContests({ title }: { title: string }) {
  const { reduced } = useMotion(); // 동작 줄이기 설정 시 애니메이션 중지
  const [progress] = useState(() => new RNAnimated.Value(0));

  useEffect(() => {
    if (reduced) {
      progress.stopAnimation();
      progress.setValue(0);
      return;
    }

    const loop = RNAnimated.loop(
      RNAnimated.timing(progress, {
        toValue: 1,
        duration: 3600,
        easing: RNEasing.inOut(RNEasing.ease),
        useNativeDriver: true,
      }),
    );
    loop.start();

    return () => loop.stop();
  }, [progress, reduced]);

  const inputRange = [0, 0.25, 0.5, 0.75, 1];
  const translateX = progress.interpolate({ inputRange, outputRange: EMPTY_PATH_X });
  const translateY = progress.interpolate({ inputRange, outputRange: EMPTY_PATH_Y });

  return (
    <View style={emptyStyles.wrap}>
      <View style={emptyStyles.art} accessible={false}>
        <View style={emptyStyles.cardBack} />
        <View style={emptyStyles.cardFront}>
          <View style={[emptyStyles.line, emptyStyles.lineTint]} />
          <View style={emptyStyles.line} />
          <View style={[emptyStyles.line, emptyStyles.lineShort]} />
          <View style={[emptyStyles.line, emptyStyles.lineLast]} />
        </View>

        <RNAnimated.View
          style={[emptyStyles.lens, { transform: [{ translateX }, { translateY }] }]}
        >
          <View style={emptyStyles.lensGlass}>
            <View style={emptyStyles.lensShine} />
          </View>
          <View style={emptyStyles.lensHandle} />
        </RNAnimated.View>
      </View>

      <Text variant="titleLg" style={emptyStyles.title}>
        {title}
      </Text>
    </View>
  );
}

// 다른 화면에서 특정 탭으로 목록을 열어달라는 요청. key가 바뀔 때마다 한 번 적용해요
// keyword: 검색 화면에서 검색했을 때의 검색어 (없으면 검색을 풀어요)
export type ContestActivityRequest = {
  key: string;
  activityType: ActivityType | null;
  keyword: string | null;
};

export type ContestListScreenProps = {
  contests: Contest[];
  totalCount?: number;
  loading?: boolean;
  refreshing?: boolean;
  loadingMore?: boolean;
  loadMoreError?: boolean;
  loadError?: boolean;
  activityRequest?: ContestActivityRequest;
  keyword?: string | null; // 지금 검색 중인 검색어
  savedIds?: string[];
  verificationLocked?: boolean; // 학생 인증 전이면 종 버튼과 스크랩을 잠가요
  toast?: ToastProps;
  onPressHome?: () => void;
  onPressSearch?: () => void;
  onPressNotification?: () => void;
  hasUnreadNotification?: boolean; // 종 버튼의 파란 점
  onToggleSave?: (c: Contest) => void;
  onPressContest?: (c: Contest) => void;
  onRefresh?: () => void;
  onLoadMore?: () => void;
  onRetryLoadMore?: () => void;
  onRetry?: () => void;
  onActivityRequest?: (request: ContestActivityRequest) => void;
  onClearKeyword?: () => void;
  onActivityTypeChange?: (activityType: ActivityType | null) => void;
  onFilterChange?: (filter: ContestFilter) => void;
  onSortChange?: (sort: CompetitionSort) => void;
};

export function ContestListScreen({
  contests,
  totalCount = contests.length,
  loading = false,
  refreshing = false,
  loadingMore = false,
  loadMoreError = false,
  loadError = false,
  activityRequest,
  keyword = null,
  savedIds = [],
  verificationLocked = false,
  toast,
  onPressHome,
  onPressSearch,
  onPressNotification,
  hasUnreadNotification = false,
  onToggleSave,
  onPressContest,
  onRefresh,
  onLoadMore,
  onRetryLoadMore,
  onRetry,
  onActivityRequest,
  onClearKeyword,
  onActivityTypeChange,
  onFilterChange,
  onSortChange,
}: ContestListScreenProps) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<ContestFilter>(EMPTY_FILTER);

  // 새 요청이 오면 필터를 초기화하고 요청한 탭을 선택해요
  // (탭 화면은 계속 살아 있어서 처음 한 번이 아니라 요청이 올 때마다 적용해야 해요)
  const [appliedRequestKey, setAppliedRequestKey] = useState<string>();
  if (activityRequest && activityRequest.key !== appliedRequestKey) {
    setAppliedRequestKey(activityRequest.key);
    setFilter({ ...EMPTY_FILTER, activityType: activityRequest.activityType });
  }

  useEffect(() => {
    if (activityRequest) onActivityRequest?.(activityRequest);
  }, [activityRequest, onActivityRequest]);

  // 선택된 탭이 화면 밖에 있으면 가운데로 스크롤해요
  const tabsRef = useRef<ScrollViewInstance>(null);
  const tabsWidth = useRef(0);
  const tabsContentWidth = useRef(0);
  const tabLayouts = useRef<Record<string, { x: number; width: number }>>({});
  const pendingTabScroll = useRef(false); // 탭 위치를 아직 못 쟀으면 잰 뒤에 스크롤
  const selectedTabKey = filter.activityType ?? 'all';

  const scrollToTab = useCallback((key: string, animated: boolean) => {
    const layout = tabLayouts.current[key];
    if (!layout || tabsWidth.current === 0 || tabsContentWidth.current === 0) return false;
    // 끝 탭이면 내용 끝을 넘지 않게 최대 위치로 제한해요 (iOS는 넘어가도 그대로 멈춰 있어요)
    const maxX = Math.max(tabsContentWidth.current - tabsWidth.current, 0);
    const centered = layout.x - (tabsWidth.current - layout.width) / 2;
    const x = Math.min(Math.max(centered, 0), maxX);
    tabsRef.current?.scrollTo({ x, animated });
    return true;
  }, []);

  useEffect(() => {
    pendingTabScroll.current = !scrollToTab(selectedTabKey, true);
  }, [selectedTabKey, scrollToTab]);

  const handleTabLayout = (key: string, e: LayoutChangeEvent) => {
    const { x, width } = e.nativeEvent.layout;
    tabLayouts.current[key] = { x, width };
    if (pendingTabScroll.current && key === selectedTabKey) {
      pendingTabScroll.current = !scrollToTab(key, false);
    }
  };

  const [sort, setSort] = useState<SortKey>('deadline');
  const [sheet, setSheet] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const saved = useMemo(() => new Set(savedIds), [savedIds]);

  const filterCount = countFilters(filter);
  // 불러오는 중이거나 못 불러왔으면 몇 건인지 몰라서, 수를 보여주지 않아요
  const countKnown = !loading && !(loadError && contests.length === 0);
  const sortLabel = SORTS.find((x) => x.key === sort)!.label;
  const renderContest = useCallback(
    ({ item, index }: ListRenderItemInfo<Contest>) => (
      <ContestCard
        contest={item}
        index={index}
        saved={saved.has(item.id)}
        scrapLocked={verificationLocked}
        onPress={onPressContest ?? NOOP_CONTEST}
        onToggleSave={onToggleSave ?? NOOP_CONTEST}
      />
    ),
    [onPressContest, onToggleSave, saved, verificationLocked],
  );

  return (
    <View style={[screenStyles.screen, { paddingTop: insets.top }]}>
      <AppHeader
        onPressLogo={onPressHome}
        onPressNotification={onPressNotification ?? (() => undefined)}
        onPressSearch={onPressSearch ?? (() => undefined)}
        hasUnreadNotification={hasUnreadNotification}
        notificationLocked={verificationLocked}
        style={screenStyles.header}
      />

      <View style={screenStyles.tabsWrap}>
        <ScrollView
          ref={tabsRef}
          horizontal
          accessibilityRole="tablist"
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={screenStyles.tabs}
          onLayout={(e) => {
            tabsWidth.current = e.nativeEvent.layout.width;
          }}
          onContentSizeChange={(width) => {
            tabsContentWidth.current = width;
            if (pendingTabScroll.current) {
              pendingTabScroll.current = !scrollToTab(selectedTabKey, false);
            }
          }}
        >
          {[null, ...ACTIVITY_TABS].map((t) => {
            const on = filter.activityType === t;
            return (
              <Pressable
                key={t ?? 'all'}
                onLayout={(e) => handleTabLayout(t ?? 'all', e)}
                hitSlop={{ left: 8, right: 8 }}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[screenStyles.tab, on && screenStyles.tabOn]}
                onPress={() => {
                  setFilter((f) => ({ ...f, activityType: t }));
                  onActivityTypeChange?.(t);
                }}
              >
                <Text
                  variant="titleMd"
                  color={on ? 'ink' : 'textFaint'}
                  style={on ? undefined : screenStyles.tabOff}
                  numberOfLines={1}
                >
                  {t === null ? '전체' : ACTIVITY_LABEL[t]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <Animated.FlatList
        data={contests}
        keyExtractor={(c) => c.id}
        onEndReached={onLoadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={color.brand}
              colors={[color.brand]}
            />
          ) : undefined
        }
        contentContainerStyle={contests.length === 0 ? screenStyles.emptyListContent : undefined}
        ListHeaderComponent={
          <View style={screenStyles.countRow}>
            {keyword ? (
              <View style={screenStyles.searchResult}>
                <Text variant="bodyStrong" numberOfLines={1} style={screenStyles.searchKeyword}>
                  {`'${keyword}'`}
                </Text>
                <Text variant="body" color="textSecondary">
                  {' 검색 결과'}
                  {countKnown && (
                    <>
                      {' '}
                      <Text variant="bodyStrong">{totalCount}</Text>건
                    </>
                  )}
                </Text>
                <Press
                  onPress={onClearKeyword}
                  touchSize={16}
                  accessibilityRole="button"
                  accessibilityLabel={`'${keyword}' 검색 취소`}
                  style={screenStyles.searchClear}
                >
                  <XIcon size={14} weight="bold" color={color.textMuted} />
                </Press>
              </View>
            ) : countKnown ? (
              <Text variant="body" color="textSecondary">
                총 <Text variant="bodyStrong">{totalCount}</Text>건
              </Text>
            ) : (
              // 자리를 둬서 정렬과 필터 버튼이 왼쪽으로 움직이지 않아요
              // 빈 Text는 스크린리더가 읽을 것 없이 멈춰서 View를 써요
              <View />
            )}
            <View style={screenStyles.controls}>
              <Pressable
                onPress={() => setSortOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={`정렬, ${sortLabel}`}
                style={screenStyles.control}
              >
                <Text variant="bodyStrong">{sortLabel}</Text>
                <ChevronIcon size={13} />
              </Pressable>
              <View style={screenStyles.sep} />
              <ContestFilterButton count={filterCount} onPress={() => setSheet(true)} />
            </View>
          </View>
        }
        ItemSeparatorComponent={ContestSeparator}
        renderItem={renderContest}
        ListEmptyComponent={
          loading ? (
            <View style={screenStyles.statusWrap}>
              <ActivityIndicator color={color.brand} />
              <Text color="textSecondary">공모전을 불러오고 있어요</Text>
            </View>
          ) : loadError ? (
            <View style={screenStyles.statusWrap}>
              <Text variant="titleLg">공모전을 불러오지 못했어요</Text>
              <Text color="textSecondary">네트워크 연결을 확인하고 다시 시도해 주세요.</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="공모전 목록 다시 불러오기"
                onPress={onRetry}
                style={screenStyles.retryButton}
              >
                <Text variant="label" color="surface">
                  다시 시도
                </Text>
              </Pressable>
            </View>
          ) : (
            <EmptyContests
              title={
                keyword
                  ? `'${keyword}'에 대한 결과가 없어요`
                  : filterCount > 0 || filter.activityType
                    ? '해당 조건의 공고가 없어요'
                    : '아직 공모전이 없어요'
              }
            />
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={screenStyles.loadingMore}>
              <ActivityIndicator color={color.brand} />
            </View>
          ) : loadMoreError ? (
            <View style={screenStyles.loadMoreError}>
              <Text color="textSecondary">목록을 더 불러오지 못했어요</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="다음 공모전 목록 다시 불러오기"
                onPress={onRetryLoadMore}
                style={screenStyles.loadMoreRetryButton}
              >
                <Text variant="label" color="brand">
                  다시 시도
                </Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />

      {toast && <Toast {...toast} />}

      <ContestFilterSheet
        open={sheet}
        value={filter}
        onClose={() => setSheet(false)}
        onApply={(next) => {
          setFilter(next);
          onFilterChange?.(next);
        }}
      />

      <BottomSheet
        visible={sortOpen}
        onClose={() => setSortOpen(false)}
        accessibilityLabel="정렬"
        contentStyle={screenStyles.sortContent}
      >
        <Text variant="titleLg">정렬</Text>
        <View style={screenStyles.sortOptions} accessibilityRole="radiogroup">
          {SORTS.map((option) => (
            <Pressable
              key={option.key}
              accessibilityRole="radio"
              accessibilityState={{ selected: sort === option.key }}
              onPress={() => {
                setSort(option.key);
                setSortOpen(false);
                onSortChange?.(API_SORT[option.key]);
              }}
              style={screenStyles.sortRow}
            >
              <Text variant="label" color={sort === option.key ? 'brand' : 'ink'}>
                {option.label}
              </Text>
              {sort === option.key && <CheckIcon size={16} color={color.brand} />}
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}
