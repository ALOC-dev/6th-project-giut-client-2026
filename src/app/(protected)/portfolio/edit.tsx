import { router } from 'expo-router';

import { useMyPortfolioItems, useSavePortfolioShowcase } from '@/api/portfolio';
import { ErrorView, LoadingView } from '@/components/ui';
import { PortfolioEditScreen } from '@/screens/portfolio-edit';

// 포트폴리오 편집 (공개할 포트폴리오와 대표 정하기)
// 마이페이지와 같은 포트폴리오 목록을 써서, 마이페이지에서 들어오면 로딩 없이 바로 보여요
export default function PortfolioEditRoute() {
  const { data: portfolioItems, isError, refetch } = useMyPortfolioItems();
  const { mutateAsync: saveShowcase } = useSavePortfolioShowcase();

  if (!portfolioItems) {
    if (!isError) return <LoadingView accessibilityLabel="포트폴리오 불러오는 중" />;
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
      onSave={async (draft) => {
        await saveShowcase(draft);
      }}
      onDone={() => router.back()}
    />
  );
}
