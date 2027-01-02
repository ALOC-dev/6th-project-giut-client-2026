import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
  getCompetitions,
  setCompetitionScrap,
  subscribeCompetitionChange,
  type CompetitionPage,
  type CompetitionSort,
} from '@/api';
import { useToast } from '@/components/ui';
import {
  ContestListScreen,
  type ContestActivityRequest,
} from '@/screens/contests/ContestListScreen';
import {
  ACTIVITY_TYPES,
  type ActivityType,
  type Category,
  type Contest,
  type ContestFilter,
  type ParticipationFilter,
} from '@/screens/contests/contest';
import { useHasUnreadNotification } from '@/screens/notification';
import { normalizeKeyword } from '@/screens/search/recentSearches';
import { showVerifyRequired, useVerificationLock } from '@/verification';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

const toActivityType = (value?: string): ActivityType | null =>
  ACTIVITY_TYPES.find((type) => type === value) ?? null;

const toKeyword = (value?: string) => normalizeKeyword(value ?? '') || null;

export default function ContestListRoute() {
  const locked = useVerificationLock();
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [contests, setContests] = useState<Contest[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const nextPageRef = useRef(0);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const loadingMoreRef = useRef(false);
  const bookmarkedRef = useRef(new Set<string>());
  const contestsRef = useRef<Contest[]>([]);
  const scrapSeqRef = useRef(new Map<string, number>());
  const scrapQueueRef = useRef(new Map<string, Promise<unknown>>());
  const { show: showToast, props: toastProps } = useToast();
  // 종 버튼의 파란 점. 알림 화면에서 읽으면 바로 꺼져요
  const hasUnreadNotification = useHasUnreadNotification();

  useEffect(() => {
    contestsRef.current = contests;
  }, [contests]);

  // 홈에서 분야를 눌러 들어오면 그 분야 탭을 열어요 (activity: 'ALL'이면 전체)
  // 검색 화면에서 검색하면 keyword도 같이 와서 그 검색어로 목록을 걸러요
  const params = useLocalSearchParams<{
    activity?: string | string[];
    keyword?: string | string[];
    key?: string | string[];
  }>();
  const requestKey = first(params.key);
  const requestActivity = first(params.activity);
  const requestKeyword = first(params.keyword);
  const activityTypeRef = useRef<ActivityType | null>(toActivityType(requestActivity));
  // 검색어는 탭이나 필터를 바꿔도 유지하고, ✕를 누르거나 새 요청이 오면 바뀌어요
  const [keyword, setKeyword] = useState(() => toKeyword(requestKeyword));
  const keywordRef = useRef(keyword);
  const appliedRequestKeyRef = useRef(requestKey); // 처음 요청은 첫 불러오기에 이미 들어가 있어요
  const categoryRef = useRef<Category | null>(null);
  const periodRef = useRef<{ from: string; to: string } | null>(null);
  const participationRef = useRef<ParticipationFilter | null>(null);
  const sortRef = useRef<CompetitionSort>('DEADLINE');
  const activityRequest = useMemo(
    () =>
      requestKey
        ? {
            key: requestKey,
            activityType: toActivityType(requestActivity),
            keyword: toKeyword(requestKeyword),
          }
        : undefined,
    [requestKey, requestActivity, requestKeyword],
  );

  // 요청은 목록 화면이 그리는 즉시 적용되니, 적용 후에는 주소에서 지워요
  // (웹 새로고침·딥링크로 같은 필터가 다시 적용되지 않도록)
  useEffect(() => {
    if (requestKey) router.setParams({ activity: undefined, keyword: undefined, key: undefined });
  }, [requestKey]);

  const currentQuery = useCallback(
    () => ({
      keyword: keywordRef.current ?? undefined,
      activityType: activityTypeRef.current ?? undefined,
      category: categoryRef.current ?? undefined,
      from: periodRef.current?.from,
      to: periodRef.current?.to,
      participation: participationRef.current ?? undefined,
      sort: sortRef.current,
    }),
    [],
  );

  const syncBookmarks = useCallback((result: CompetitionPage, replace: boolean) => {
    const current = bookmarkedRef.current;
    const pending = scrapQueueRef.current;
    const next = replace ? new Set([...current].filter((id) => pending.has(id))) : new Set(current);
    const scrapped = new Set(result.scrappedIds);

    for (const { id } of result.contests) {
      const saved = pending.has(id) ? current.has(id) : scrapped.has(id);
      if (saved) next.add(id);
      else next.delete(id);
    }

    bookmarkedRef.current = next;
    setBookmarkedIds([...next]);
  }, []);

  const loadFirstPage = useCallback(
    async (refresh = false) => {
      const requestId = ++requestIdRef.current;
      abortRef.current?.abort();
      loadingMoreRef.current = false;
      setLoadingMore(false);
      setLoadMoreError(false);
      const controller = new AbortController();
      abortRef.current = controller;

      if (refresh) {
        // 못 불러왔다는 안내는 새로 받은 뒤에 지워요. 먼저 지우면 그동안 0건으로 보여요
        setRefreshing(true);
      } else {
        setLoading(true);
        setContests([]);
        setTotalCount(0);
        setHasNext(false);
        setLoadError(false);
      }

      try {
        const result = await getCompetitions({
          page: 0,
          ...currentQuery(),
          signal: controller.signal,
        });
        if (requestId !== requestIdRef.current) return;

        setLoadError(false);
        setContests(result.contests);
        syncBookmarks(result, true);
        setTotalCount(result.totalElements);
        setHasNext(result.hasNext);
        nextPageRef.current = result.page + 1;
      } catch {
        if (requestId === requestIdRef.current && !controller.signal.aborted) {
          setLoadError(true);
          if (refresh && contestsRef.current.length > 0) {
            showToast('목록을 새로고침하지 못했어요.');
          }
        }
      } finally {
        if (requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [currentQuery, showToast, syncBookmarks],
  );

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    const controller = new AbortController();
    abortRef.current = controller;

    void getCompetitions({
      page: 0,
      ...currentQuery(),
      signal: controller.signal,
    })
      .then((result) => {
        if (requestId !== requestIdRef.current) return;
        setContests(result.contests);
        syncBookmarks(result, true);
        setTotalCount(result.totalElements);
        setHasNext(result.hasNext);
        nextPageRef.current = result.page + 1;
      })
      .catch(() => {
        if (requestId === requestIdRef.current && !controller.signal.aborted) {
          setLoadError(true);
        }
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setLoading(false);
      });

    return () => {
      requestIdRef.current += 1;
      abortRef.current?.abort();
    };
  }, [currentQuery, syncBookmarks]);

  const loadNextPage = useCallback(
    async (retry = false) => {
      if (!hasNext || loading || refreshing || loadingMoreRef.current || (loadMoreError && !retry))
        return;

      loadingMoreRef.current = true;
      setLoadingMore(true);
      setLoadMoreError(false);
      const page = nextPageRef.current;
      const requestId = requestIdRef.current;
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const result = await getCompetitions({
          page,
          ...currentQuery(),
          signal: controller.signal,
        });
        if (requestId !== requestIdRef.current) return;

        setContests((current) => {
          const ids = new Set(current.map((contest) => contest.id));
          return [...current, ...result.contests.filter((contest) => !ids.has(contest.id))];
        });
        syncBookmarks(result, false);
        setTotalCount(result.totalElements);
        setHasNext(result.hasNext);
        nextPageRef.current = result.page + 1;
      } catch {
        if (requestId === requestIdRef.current && !controller.signal.aborted) {
          setLoadMoreError(true);
        }
      } finally {
        if (requestId === requestIdRef.current) {
          loadingMoreRef.current = false;
          setLoadingMore(false);
        }
      }
    },
    [currentQuery, hasNext, loadMoreError, loading, refreshing, syncBookmarks],
  );

  const changeActivityType = useCallback(
    (activityType: ActivityType | null) => {
      if (activityTypeRef.current === activityType) return;
      activityTypeRef.current = activityType;
      void loadFirstPage();
    },
    [loadFirstPage],
  );

  const changeSort = useCallback(
    (sort: CompetitionSort) => {
      if (sortRef.current === sort) return;
      sortRef.current = sort;
      void loadFirstPage();
    },
    [loadFirstPage],
  );

  const changeFilter = useCallback(
    ({ activityType, category, from, to, participationType }: ContestFilter) => {
      const period = from && to ? { from, to } : null;
      if (
        activityTypeRef.current === activityType &&
        categoryRef.current === category &&
        participationRef.current === participationType &&
        periodRef.current?.from === period?.from &&
        periodRef.current?.to === period?.to
      )
        return;
      activityTypeRef.current = activityType;
      categoryRef.current = category;
      participationRef.current = participationType;
      periodRef.current = period;
      void loadFirstPage();
    },
    [loadFirstPage],
  );

  // 다른 화면에서 온 요청: 필터를 비우고 요청한 탭과 검색어로 새로 불러와요
  // (홈에서 분야를 눌러 오면 검색어가 없어서 검색도 풀려요)
  const applyActivityRequest = useCallback(
    (request: ContestActivityRequest) => {
      if (appliedRequestKeyRef.current === request.key) return;
      appliedRequestKeyRef.current = request.key;
      activityTypeRef.current = request.activityType;
      categoryRef.current = null;
      periodRef.current = null;
      participationRef.current = null;
      keywordRef.current = request.keyword;
      setKeyword(request.keyword);
      void loadFirstPage();
    },
    [loadFirstPage],
  );

  // 검색 결과 줄의 ✕: 검색어만 풀고 지금 탭과 필터는 그대로 둬요
  const clearKeyword = useCallback(() => {
    if (keywordRef.current === null) return;
    keywordRef.current = null;
    setKeyword(null);
    void loadFirstPage();
  }, [loadFirstPage]);

  const applyBookmark = useCallback((id: string, scrapped: boolean) => {
    if (bookmarkedRef.current.has(id) === scrapped) return;
    if (scrapped) bookmarkedRef.current.add(id);
    else bookmarkedRef.current.delete(id);

    setBookmarkedIds([...bookmarkedRef.current]);
    setContests((current) =>
      current.map((contest) =>
        contest.id === id
          ? { ...contest, scraps: Math.max(0, contest.scraps + (scrapped ? 1 : -1)) }
          : contest,
      ),
    );
  }, []);

  useEffect(
    () =>
      subscribeCompetitionChange((id, { scrapped, views, scraps }) => {
        if (scrapQueueRef.current.has(id)) return;
        if (scrapped !== undefined) applyBookmark(id, scrapped);
        if (views === undefined && scraps === undefined) return;
        setContests((current) =>
          current.map((contest) =>
            contest.id === id
              ? { ...contest, views: views ?? contest.views, scraps: scraps ?? contest.scraps }
              : contest,
          ),
        );
      }),
    [applyBookmark],
  );

  const toggleBookmark = useCallback(
    (contest: Contest) => {
      const id = contest.id;
      const scrapped = !bookmarkedRef.current.has(id);
      applyBookmark(id, scrapped);

      const seq = (scrapSeqRef.current.get(id) ?? 0) + 1;
      scrapSeqRef.current.set(id, seq);

      const previous = scrapQueueRef.current.get(id) ?? Promise.resolve();
      const request = previous.catch(() => undefined).then(() => setCompetitionScrap(id, scrapped));
      scrapQueueRef.current.set(id, request);

      request
        .catch(() => {
          if (scrapSeqRef.current.get(id) !== seq) return;
          applyBookmark(id, !scrapped);
          showToast(scrapped ? '스크랩하지 못했어요.' : '스크랩을 해제하지 못했어요.');
        })
        .finally(() => {
          if (scrapQueueRef.current.get(id) === request) scrapQueueRef.current.delete(id);
        });
    },
    [applyBookmark, showToast],
  );

  const refresh = useCallback(() => void loadFirstPage(true), [loadFirstPage]);
  const retry = useCallback(() => void loadFirstPage(), [loadFirstPage]);
  const loadMore = useCallback(() => void loadNextPage(), [loadNextPage]);
  const retryLoadMore = useCallback(() => void loadNextPage(true), [loadNextPage]);
  const openHome = useCallback(() => router.navigate('/'), []);
  const openSearch = useCallback(() => router.push('/search'), []);
  const openNotifications = useCallback(() => router.push('/notifications'), []);
  const openContest = useCallback(
    (contest: Contest) => router.push({ pathname: '/contest/[id]', params: { id: contest.id } }),
    [],
  );
  return (
    <ContestListScreen
      contests={contests}
      totalCount={totalCount}
      loading={loading}
      refreshing={refreshing}
      loadingMore={loadingMore}
      loadMoreError={loadMoreError}
      loadError={loadError}
      activityRequest={activityRequest}
      keyword={keyword}
      savedIds={bookmarkedIds}
      verificationLocked={locked}
      toast={toastProps}
      onRefresh={refresh}
      onLoadMore={loadMore}
      onRetryLoadMore={retryLoadMore}
      onRetry={retry}
      onActivityRequest={applyActivityRequest}
      onClearKeyword={clearKeyword}
      onActivityTypeChange={changeActivityType}
      onFilterChange={changeFilter}
      onSortChange={changeSort}
      onPressHome={openHome}
      onPressSearch={openSearch}
      onPressNotification={locked ? showVerifyRequired : openNotifications}
      hasUnreadNotification={hasUnreadNotification}
      onToggleSave={locked ? showVerifyRequired : toggleBookmark}
      onPressContest={openContest}
    />
  );
}
