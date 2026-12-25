import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';

import { useDepartmentNames, usePublicProfiles } from '@/api/profile';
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
  const [refreshing, setRefreshing] = useState(false);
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
    void refetch().finally(() => setRefreshing(false));
  }, [refetch]);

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
      error={profiles.isError}
      onRefresh={profiles.isPending ? undefined : handleRefresh}
      onRetry={handleRetry}
      onLoadMore={handleLoadMore}
      onFilterChange={setFilter}
      onPressPerson={openProfile}
      onRegisterProfile={() => router.push('/my')}
    />
  );
}
