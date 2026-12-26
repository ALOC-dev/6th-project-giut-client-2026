import { router } from 'expo-router';

import { useMyPortfolioItems, useSavePortfolioShowcase } from '@/api/portfolio';
import { ErrorView, LoadingView } from '@/components/ui';
import { PortfolioEditScreen } from '@/screens/portfolio-edit';

// 포트폴리오 편집 (공개할 포트폴리오와 대표 정하기)
// 마이페이지에 저장해 둔 목록이 있어도, 화면을 열 때 서버에서 새로 받은 뒤에 편집을 시작해요
// 다른 기기에서 공개 설정을 바꿨을 때 오래된 목록으로 저장해서 덮어쓰지 않게 하려는 거예요
export default function PortfolioEditRoute() {
  const { data: portfolioItems, isError, isFetchedAfterMount, refetch } = useMyPortfolioItems();
  const { mutateAsync: saveShowcase } = useSavePortfolioShowcase();

  if (!isFetchedAfterMount) {
    return <LoadingView accessibilityLabel="포트폴리오 불러오는 중" />;
  }
  // 저장해 둔 목록이 있어도 새로 받기에 실패하면 편집하지 않아요
  if (isError || !portfolioItems) {
    return (
      <ErrorView
        title="포트폴리오를 불러오지 못했어요"
        onRetry={() => void refetch()}
        retryAccessibilityLabel="포트폴리오 다시 불러오기"
      />
    );
  }

  return (
    <PortfolioEditScreen
      items={portfolioItems}
      onPressAdd={() => router.push('/portfolio/new')}
      onSave={async (draft) => {
        await saveShowcase(draft);
      }}
      onDone={() => router.back()}
    />
  );
}
