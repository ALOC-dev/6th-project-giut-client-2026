import { useMutationState } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';

import { portfolioKeys, useMyPortfolioItems, useSavePortfolioShowcase } from '@/api/portfolio';
import type { PortfolioItem } from '@/api/profile';
import { ErrorView, LoadingView, StatusScreen } from '@/components/ui';
import { PortfolioEditScreen } from '@/screens/portfolio-edit';

// 돌아갈 화면이 없으면(주소로 바로 연 경우) 마이페이지로 가요
const leave = () => (router.canGoBack() ? router.back() : router.replace('/my'));

// 포트폴리오 편집 (공개할 포트폴리오와 대표 정하기)
// 마이페이지에 저장해 둔 목록이 있어도, 화면을 열 때 서버에서 새로 받은 뒤에 편집을 시작해요
// 다른 기기에서 공개 설정을 바꿨을 때 오래된 목록으로 저장해서 덮어쓰지 않게 하려는 거예요
//
// 이 화면에서 새 포트폴리오를 추가하고 돌아오면, 새 목록을 받은 뒤 편집을 처음부터 다시 시작해요
// 편집 화면은 열 때의 목록을 고정해서 써서, 그대로 두면 새 항목이 안 보이고
// 그 상태로 저장하면 서버가 새 항목을 넣어 둔 공개 목록을 예전 목록으로 덮어써요
export default function PortfolioEditRoute() {
  const {
    data: portfolioItems,
    isError,
    isFetching,
    isFetchedAfterMount,
    refetch,
  } = useMyPortfolioItems();
  const { mutateAsync: saveShowcase } = useSavePortfolioShowcase();

  // 마지막으로 성공한 포트폴리오 추가 (요청 시각, 만든 항목 ID). 없으면 시각 0
  const lastCreated = useMutationState({
    filters: { mutationKey: portfolioKeys.create(), status: 'success' },
    select: (mutation) => ({
      at: mutation.state.submittedAt,
      id: (mutation.state.data as PortfolioItem | undefined)?.id ?? null,
    }),
  }).reduce((latest, created) => (created.at > latest.at ? created : latest), {
    at: 0,
    id: null as number | null,
  });

  // restart.createdAt: 편집을 시작한 기준이 된 추가 시각 (편집 화면의 key)
  // restart.newItemId: 새 목록에 들어 있어야 하는 방금 만든 항목
  const [restart, setRestart] = useState<{ createdAt: number; newItemId: number | null }>({
    createdAt: lastCreated.at,
    newItemId: null,
  });
  // 새 추가를 알아채면 편집을 다시 시작해요 (기록은 시간이 지나면 지워져서, 늘어날 때만 봐요)
  if (lastCreated.at > restart.createdAt) {
    setRestart({ createdAt: lastCreated.at, newItemId: lastCreated.id });
  }
  // 방금 만든 항목이 목록에 들어올 때까지 기다려요
  // 시간 순서가 아니라 항목으로 확인해서, 이 화면이 늦게 그려져 새 목록이 먼저 와 있어도 멈추지 않아요
  // 새로 받는 중이 아닌데도 없으면(드문 경우) 더 기다리지 않고 지금 목록으로 열어요
  const hasNewItem =
    restart.newItemId === null ||
    (portfolioItems?.some((item) => item.id === restart.newItemId) ?? false);
  const waitingForNewItem = !hasNewItem && isFetching && !isError;

  // 새로 받은 목록으로 편집을 한 번 시작했는지
  const [started, setStarted] = useState(false);
  if (!started && isFetchedAfterMount && !isError && portfolioItems) setStarted(true);

  if (!isFetchedAfterMount || waitingForNewItem) {
    return (
      <StatusScreen button="caretLeft" onClose={leave}>
        <LoadingView accessibilityLabel="포트폴리오 불러오는 중" />
      </StatusScreen>
    );
  }
  // 편집을 시작하기 전에 새로 받기에 실패하면, 저장해 둔 목록이 있어도 편집하지 않아요
  // 시작한 뒤에 뒤에서 다시 받다가 실패하면(앱으로 돌아올 때, 수정·삭제 뒤) 편집하던 화면을 그대로 둬요
  // 다만 방금 추가한 항목이 든 목록을 못 받았으면 편집하지 않아요 (빠진 목록으로 저장하면 덮어써요)
  if (!portfolioItems || (isError && (!started || !hasNewItem))) {
    return (
      <StatusScreen button="caretLeft" onClose={leave}>
        <ErrorView
          title="포트폴리오를 불러오지 못했어요"
          onRetry={() => void refetch()}
          retryAccessibilityLabel="포트폴리오 다시 불러오기"
        />
      </StatusScreen>
    );
  }

  return (
    <PortfolioEditScreen
      key={restart.createdAt}
      items={portfolioItems}
      onPressAdd={() => router.push('/portfolio/new')}
      // 수정하고 돌아오면 이 화면으로 와요 (삭제해도 마이페이지로 가지 않아요)
      onPressItem={(item) =>
        router.push({
          pathname: '/portfolio/modify/[id]',
          params: { id: String(item.id), from: 'edit' },
        })
      }
      onSave={async (draft) => {
        await saveShowcase(draft);
      }}
      onDone={leave}
    />
  );
}
