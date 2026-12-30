import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import { competitionKeys } from '@/api';
import { profileKeys } from '@/api/profile';
import { teamKeys } from '@/api/team';
import { emitScrapChange } from '@/api/scrapEvents';

import { useRefreshScrapsOnFocus } from '../useRefreshScrapsOnFocus';

let mockFocusListener: (() => void) | undefined;
const mockNavigation = {
  addListener: (event: string, listener: () => void) => {
    if (event === 'focus') mockFocusListener = listener;
    return () => {
      mockFocusListener = undefined;
    };
  },
};
jest.mock('expo-router', () => ({ useNavigation: () => mockNavigation }));

const KEYS = {
  post: competitionKeys.scraps(),
  team: teamKeys.scraps(),
  profile: profileKeys.me(),
};

async function setup() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  Object.values(KEYS).forEach((queryKey) => queryClient.setQueryData(queryKey, {}));
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  const view = await renderHook(() => useRefreshScrapsOnFocus(), { wrapper });
  const invalidated = () =>
    Object.fromEntries(
      Object.entries(KEYS).map(([name, queryKey]) => [
        name,
        queryClient.getQueryState(queryKey)?.isInvalidated ?? false,
      ]),
    );
  const focus = () => act(async () => mockFocusListener?.());
  return { queryClient, view, invalidated, focus };
}

describe('useRefreshScrapsOnFocus', () => {
  it('does nothing on focus when no scrap changed', async () => {
    const { invalidated, focus, queryClient } = await setup();

    await focus();

    expect(invalidated()).toEqual({ post: false, team: false, profile: false });
    queryClient.clear();
  });

  it('refreshes the changed list and the counts when the page shows again', async () => {
    const { invalidated, focus, queryClient } = await setup();

    emitScrapChange('competition');
    // 바뀐 순간이 아니라 다시 보일 때 받아요
    expect(invalidated()).toEqual({ post: false, team: false, profile: false });

    await focus();
    expect(invalidated()).toEqual({ post: true, team: false, profile: true });
    queryClient.clear();
  });

  it('forgets the change after refreshing once', async () => {
    const { invalidated, focus, queryClient } = await setup();

    emitScrapChange('team');
    await focus();
    expect(invalidated()).toEqual({ post: false, team: true, profile: true });

    Object.values(KEYS).forEach((queryKey) => queryClient.setQueryData(queryKey, {}));
    await focus();
    expect(invalidated()).toEqual({ post: false, team: false, profile: false });
    queryClient.clear();
  });

  it('stops listening after unmount', async () => {
    const { view, invalidated, focus, queryClient } = await setup();

    await view.unmount();
    emitScrapChange('competition');
    await focus();

    expect(invalidated()).toEqual({ post: false, team: false, profile: false });
    queryClient.clear();
  });
});
