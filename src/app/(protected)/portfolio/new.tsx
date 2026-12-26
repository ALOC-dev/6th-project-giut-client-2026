import { router } from 'expo-router';

import { PortfolioFormScreen } from '@/screens/portfolio-form';

// 새 포트폴리오 추가 (포트폴리오 편집 화면의 "새 포트폴리오 추가"에서 열려요)
export default function PortfolioNewRoute() {
  return (
    <PortfolioFormScreen
      title="새 포트폴리오 추가"
      submitLabel="등록 완료"
      onClose={() => router.back()}
    />
  );
}
