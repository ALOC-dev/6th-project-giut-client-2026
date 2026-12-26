import { isAxiosError } from 'axios';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';

import { getCompetitionDetail, setCompetitionScrap } from '@/api';
import { useToast } from '@/components/ui';
import {
  ContestDetailErrorScreen,
  ContestDetailLoadingScreen,
  ContestDetailScreen,
  ContestNotFoundScreen,
} from '@/screens/contest-detail';
import type { ContestDetailView } from '@/screens/contests/contestDetail';

type DetailState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error' }
  | { status: 'ready'; contest: ContestDetailView };

const NOT_FOUND_STATUSES = new Set([400, 404]);
const NO_TEAMS: never[] = [];

export default function ContestDetailRoute() {
  const params = useLocalSearchParams<{ id?: string | string[] }>();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const validId = id && /^\d+$/.test(id) ? id : undefined;

  if (!validId) return <ContestNotFoundScreen />;
  return <ContestDetailContent key={validId} id={validId} />;
}

function ContestDetailContent({ id }: { id: string }) {
  const [state, setState] = useState<DetailState>({ status: 'loading' });
  const [bookmarked, setBookmarked] = useState(false);
  const [loadKey, setLoadKey] = useState(0);
  const scrapPendingRef = useRef(false);
  const { show: showToast, props: toastProps } = useToast();

  useEffect(() => {
    const controller = new AbortController();

    getCompetitionDetail(id, controller.signal)
      .then(({ contest, scrapped }) => {
        setState({ status: 'ready', contest });
        setBookmarked(scrapped);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        const status = isAxiosError(error) ? error.response?.status : undefined;
        setState({
          status: status !== undefined && NOT_FOUND_STATUSES.has(status) ? 'notFound' : 'error',
        });
      });

    return () => controller.abort();
  }, [id, loadKey]);

  const retry = useCallback(() => {
    setState({ status: 'loading' });
    setLoadKey((key) => key + 1);
  }, []);

  const toggleBookmark = useCallback(() => {
    if (scrapPendingRef.current) return;
    scrapPendingRef.current = true;
    const next = !bookmarked;
    setBookmarked(next);

    setCompetitionScrap(id, next)
      .then(setBookmarked)
      .catch(() => {
        setBookmarked(!next);
        showToast(next ? '스크랩하지 못했어요.' : '스크랩을 해제하지 못했어요.');
      })
      .finally(() => {
        scrapPendingRef.current = false;
      });
  }, [bookmarked, id, showToast]);

  const createTeam = useCallback(
    () => router.push({ pathname: '/team/create', params: { contestId: id } }),
    [id],
  );

  if (state.status === 'loading') return <ContestDetailLoadingScreen />;
  if (state.status === 'notFound') return <ContestNotFoundScreen />;
  if (state.status === 'error') return <ContestDetailErrorScreen onRetry={retry} />;

  return (
    <ContestDetailScreen
      contest={state.contest}
      teams={NO_TEAMS}
      bookmarked={bookmarked}
      toast={toastProps}
      onToggleBookmark={toggleBookmark}
      onCreateTeam={createTeam}
    />
  );
}
