import AsyncStorage from '@react-native-async-storage/async-storage';
import { GlassView, isGlassEffectAPIAvailable } from 'expo-glass-effect';
import { XCircleIcon } from 'phosphor-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  TextInput,
  View,
  type AccessibilityActionEvent,
  type AccessibilityActionInfo,
  type LayoutChangeEvent,
  type ListRenderItem,
} from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedRef,
  useAnimatedScrollHandler,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { SearchIcon } from '@/components/icons';
import { ErrorView, Press, Text, Toast, type ToastProps } from '@/components/ui';
import { color, shadow, space } from '@/theme';

import { HubFilterButton } from './filter/HubFilterButton';
import { HubFilterSheet } from './filter/HubFilterSheet';
import { styles } from './HubScreen.styles';
import { HubEmpty } from './HubEmpty';
import { HubLoading } from './HubLoading';
import { CardEnter, PersonCard } from './PersonCard';
import { PullIndicator, PullRefreshGuide, usePullToRefresh } from './PullToRefresh';
import { EMPTY_HUB_FILTER, countHubFilters, type HubFilter, type Person } from './types';

type HubScreenProps = {
  people: Person[];
  departments: string[];
  loading?: boolean;
  loadingMore?: boolean;
  // 다음 페이지 받기에 실패했는지. 실패하면 끝에 닿아도 자동으로 다시 받지 않고 다시 시도 버튼을 보여줘요
  loadMoreError?: boolean;
  searching?: boolean;
  error?: boolean;
  onPressPerson?: (person: Person) => void;
  onRefresh?: () => void;
  onRetry?: () => void;
  onLoadMore?: () => void;
  onFilterChange?: (filter: HubFilter) => void;
  onRegisterProfile?: () => void;
  toast?: ToastProps;
};

const SEARCH_DEBOUNCE_MS = 300;
const SEARCH_MAX_LENGTH = 100;
const PULL_GUIDE_STORAGE_KEY = '@giut/hub/pull-refresh-guide:v2';
const REFRESH_ACCESSIBILITY_ACTIONS: readonly AccessibilityActionInfo[] = [
  { name: 'refresh', label: '새로고침' },
];

export function HubScreen({
  people,
  departments,
  loading = false,
  loadingMore = false,
  loadMoreError = false,
  searching = false,
  error = false,
  onPressPerson,
  onRefresh,
  onRetry,
  onLoadMore,
  onFilterChange,
  onRegisterProfile,
  toast,
}: HubScreenProps) {
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<HubFilter>(EMPTY_HUB_FILTER);
  const [filterVisible, setFilterVisible] = useState(false);
  const [compactHeader, setCompactHeader] = useState(false);
  const [expandedHeaderHeight, setExpandedHeaderHeight] = useState(0);
  const [cardGeneration, setCardGeneration] = useState(0);
  const [showPullGuide, setShowPullGuide] = useState(false);
  const refreshStartedWithCards = useRef(false);
  const dismissPullGuide = useCallback(() => {
    setShowPullGuide(false);
    void AsyncStorage.setItem(PULL_GUIDE_STORAGE_KEY, 'true').catch(() => undefined);
  }, []);
  const handlePullRefreshStart = useCallback(() => {
    if (showPullGuide) dismissPullGuide();
  }, [dismissPullGuide, showPullGuide]);
  const listRef = useAnimatedRef<Animated.FlatList<Person>>();
  const scrollY = useSharedValue(0);
  const compact = useSharedValue(false);
  const {
    listGesture,
    pullGesture,
    refresh: refreshPeople,
    done: finishRefresh,
    indicator: pullIndicator,
  } = usePullToRefresh({
    onRefresh,
    onRefreshStart: handlePullRefreshStart,
    scrollY,
    listRef,
  });

  const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelSearch = useCallback(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = null;
  }, []);
  useEffect(() => cancelSearch, [cancelSearch]);
  const changeQuery = (query: string) => {
    const next = { ...filter, query };
    setFilter(next);
    cancelSearch();
    searchTimer.current = setTimeout(() => onFilterChange?.(next), SEARCH_DEBOUNCE_MS);
  };
  const clearQuery = () => applyFilter({ ...filter, query: '' });
  const applyFilter = (next: HubFilter) => {
    setFilter(next);
    cancelSearch();
    onFilterChange?.(next);
  };
  const filterCount = countHubFilters(filter);
  const refreshAvailable = Boolean(onRefresh);
  const replayCards = useCallback(() => {
    setCardGeneration((current) => current + 1);
  }, []);
  useEffect(() => {
    if (!refreshAvailable) return;

    let active = true;

    AsyncStorage.getItem(PULL_GUIDE_STORAGE_KEY)
      .then((seen) => {
        if (active && seen !== 'true') setShowPullGuide(true);
      })
      .catch(() => {
        if (active) setShowPullGuide(true);
      });

    return () => {
      active = false;
    };
  }, [refreshAvailable]);

  useEffect(() => {
    if (loading) {
      if (people.length > 0) refreshStartedWithCards.current = true;
      return;
    }

    const shouldReplayCards = refreshStartedWithCards.current;
    refreshStartedWithCards.current = false;
    finishRefresh(shouldReplayCards ? replayCards : undefined);
  }, [finishRefresh, loading, people.length, replayCards]);

  // 스크롤 위치는 화면을 그리는 쪽에서 바로 읽어요. 헤더 모양이 바뀔 때만 화면을 다시 그려요
  const handleListScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.set(event.contentOffset.y);
      const nextCompact = event.contentOffset.y > 24;
      if (nextCompact === compact.get()) return;
      compact.set(nextCompact);
      scheduleOnRN(setCompactHeader, nextCompact);
    },
  });
  const renderPerson = useCallback<ListRenderItem<Person>>(
    ({ item, index }) => (
      <CardEnter index={index} generation={cardGeneration}>
        <PersonCard person={item} onPress={onPressPerson} />
      </CardEnter>
    ),
    [cardGeneration, onPressPerson],
  );
  const handleHeaderLayout = useCallback((event: LayoutChangeEvent) => {
    const nextHeight = event.nativeEvent.layout.height;
    setExpandedHeaderHeight((current) => Math.max(current, nextHeight));
  }, []);
  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === 'refresh') refreshPeople();
    },
    [refreshPeople],
  );

  return (
    <View style={styles.screen}>
      <GestureDetector gesture={pullGesture}>
        <View style={styles.fill} collapsable={false}>
          <GestureDetector gesture={listGesture}>
            <Animated.FlatList
              ref={listRef}
              data={people}
              numColumns={2}
              accessibilityActions={refreshAvailable ? REFRESH_ACCESSIBILITY_ACTIONS : undefined}
              onAccessibilityAction={refreshAvailable ? handleAccessibilityAction : undefined}
              style={expandedHeaderHeight === 0 ? styles.measuringList : undefined}
              keyExtractor={(person) => person.id}
              onScroll={handleListScroll}
              scrollEventThrottle={16}
              // 당겨서 새로고침이 영역을 직접 늘려요. 목록까지 늘어나면 손가락보다 많이 내려와요
              bounces={false}
              overScrollMode="never"
              columnWrapperStyle={styles.column}
              contentContainerStyle={[
                styles.content,
                { paddingTop: expandedHeaderHeight + space[3] },
                people.length === 0 && styles.emptyContent,
              ]}
              keyboardShouldPersistTaps="handled"
              ListHeaderComponent={
                <>
                  <PullIndicator {...pullIndicator} />
                  {showPullGuide ? <PullRefreshGuide onDismiss={dismissPullGuide} /> : null}
                </>
              }
              renderItem={renderPerson}
              // 실패한 뒤에는 끝에 머물러 있어도 실패 요청을 되풀이하지 않게, 다시 시도 버튼으로만 받아요
              onEndReached={loadMoreError ? undefined : onLoadMore}
              onEndReachedThreshold={0.5}
              ListFooterComponent={
                loadingMore ? (
                  <ActivityIndicator color={color.brand} style={styles.footer} />
                ) : loadMoreError && people.length > 0 ? (
                  <ErrorView
                    variant="section"
                    title="더 불러오지 못했어요"
                    onRetry={onLoadMore}
                    retryAccessibilityLabel="프로필 더 불러오기"
                  />
                ) : undefined
              }
              ListEmptyComponent={
                loading ? (
                  <HubLoading />
                ) : error ? (
                  <HubEmpty kind="error" onRetry={onRetry} />
                ) : (
                  <HubEmpty
                    kind={filterCount > 0 || filter.query.trim().length > 0 ? 'filter' : 'none'}
                    onRegister={onRegisterProfile}
                  />
                )
              }
            />
          </GestureDetector>
        </View>
      </GestureDetector>

      <HubHeader
        compact={compactHeader}
        query={filter.query}
        onChangeQuery={changeQuery}
        onClearQuery={clearQuery}
        searching={searching}
        filterCount={filterCount}
        onOpenFilter={() => setFilterVisible(true)}
        topInset={insets.top}
        onLayout={handleHeaderLayout}
      />

      <HubFilterSheet
        visible={filterVisible}
        value={filter}
        departments={departments}
        onClose={() => setFilterVisible(false)}
        onApply={applyFilter}
      />

      {toast && <Toast {...toast} />}
    </View>
  );
}

type HubHeaderProps = {
  compact: boolean;
  query: string;
  onChangeQuery: (query: string) => void;
  onClearQuery: () => void;
  searching: boolean;
  filterCount: number;
  onOpenFilter: () => void;
  topInset: number;
  onLayout: (event: LayoutChangeEvent) => void;
};

function HubHeader({
  compact,
  query,
  onChangeQuery,
  onClearQuery,
  searching,
  filterCount,
  onOpenFilter,
  topInset,
  onLayout,
}: HubHeaderProps) {
  const supportsLiquidGlass = Platform.OS === 'ios' && isGlassEffectAPIAvailable();

  return (
    <View onLayout={onLayout} style={[styles.header, { paddingTop: topInset }]}>
      {!compact ? (
        <View style={styles.titleRow}>
          <Text variant="displayNumber" color="brand">
            기웃허브
          </Text>
          <Image
            source={require('../../../assets/images/giut-symbol.png')}
            resizeMode="contain"
            accessible={false}
            style={styles.titleIcon}
          />
        </View>
      ) : null}

      <View style={styles.controls}>
        <View style={[styles.search, shadow.card]}>
          {supportsLiquidGlass ? (
            <GlassView
              colorScheme="light"
              glassEffectStyle="regular"
              tintColor={color.surfaceGlassTint}
              pointerEvents="none"
              style={styles.searchGlass}
            />
          ) : (
            <View pointerEvents="none" style={[styles.searchGlass, styles.searchFallback]} />
          )}
          <View pointerEvents="none" style={styles.searchHighlight} />
          <View style={styles.searchContent}>
            {searching ? (
              <ActivityIndicator
                size="small"
                color={color.textMuted}
                accessibilityLabel="검색 중"
                style={styles.searchIcon}
              />
            ) : (
              <SearchIcon />
            )}
            <TextInput
              value={query}
              onChangeText={onChangeQuery}
              placeholder="이름, 학과, 기술 스택으로 찾기"
              placeholderTextColor={color.textFaint}
              accessibilityLabel="기웃허브 사람 검색"
              returnKeyType="search"
              maxLength={SEARCH_MAX_LENGTH}
              style={styles.searchInput}
            />
            {query.length > 0 ? (
              <Press onPress={onClearQuery} touchSize={20} accessibilityLabel="검색어 지우기">
                <XCircleIcon size={20} weight="fill" color={color.textFaint} />
              </Press>
            ) : null}
          </View>
        </View>

        <HubFilterButton count={filterCount} onPress={onOpenFilter} />
      </View>
    </View>
  );
}
