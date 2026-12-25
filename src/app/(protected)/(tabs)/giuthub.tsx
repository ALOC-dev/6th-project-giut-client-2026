import { useQueryClient, type InfiniteData } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { profileKeys, useDepartmentNames, usePublicProfiles } from '@/api/profile';
import { useToast } from '@/components/ui';
import {
  EMPTY_HUB_FILTER,
  HubScreen,
  toHubQuery,
  toPerson,
  type HubFilter,
  type Person,
} from '@/screens/giuthub';

const NO_DEPARTMENTS: string[] = [];

function openProfile(person: Person) {
  router.push({ pathname: '/profile/[userId]', params: { userId: person.id } });
}

export default function GiutHubScreen() {
  const [filter, setFilter] = useState<HubFilter>(EMPTY_HUB_FILTER);
  const queryClient = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const { show: showToast, props: toastProps } = useToast();
  const query = useMemo(() => toHubQuery(filter), [filter]);
  const profiles = usePublicProfiles(query);
  const departments = useDepartmentNames();
  const { fetchNextPage, hasNextPage, isFetchingNextPage, isPlaceholderData, refetch } = profiles;

  const people = useMemo(() => {
    const seen = new Set<string>();
    return (profiles.data?.pages ?? [])
      .flatMap((page) => page.profiles.map(toPerson))
      .filter((person) => {
        if (seen.has(person.id)) return false;
        seen.add(person.id);
        return true;
      });
  }, [profiles.data]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    queryClient.setQueryData<InfiniteData<unknown, number>>(
      profileKeys.publicList(query),
      (data) => data && { pages: data.pages.slice(0, 1), pageParams: data.pageParams.slice(0, 1) },
    );
    void refetch()
      .then((result) => {
        if (result.isError && result.data?.pages.length) {
          showToast('목록을 새로고침하지 못했어요.');
        }
      })
      .finally(() => setRefreshing(false));
  }, [query, queryClient, refetch, showToast]);

  const handleRetry = useCallback(() => {
    void refetch();
  }, [refetch]);

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage && !isPlaceholderData) void fetchNextPage();
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, isPlaceholderData]);

  return (
    <HubScreen
      people={people}
      departments={departments.data ?? NO_DEPARTMENTS}
      loading={profiles.isPending || refreshing}
      loadingMore={isFetchingNextPage}
      searching={isPlaceholderData}
      error={profiles.isError}
      onRefresh={profiles.isPending ? undefined : handleRefresh}
      onRetry={handleRetry}
      onLoadMore={handleLoadMore}
      onFilterChange={setFilter}
      onPressPerson={openProfile}
      onRegisterProfile={() => router.push('/my')}
      toast={toastProps}
    />
  );
}
