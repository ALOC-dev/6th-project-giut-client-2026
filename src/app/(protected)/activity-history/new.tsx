import { router } from 'expo-router';

import { useCreateActivityHistory } from '@/api/activity-history';
import { ActivityHistoryFormScreen } from '@/screens/activity-history-form';

// 새 활동 이력 추가 (마이페이지 활동 이력의 "추가" 버튼에서 열려요)
// 돌아갈 화면이 없으면 마이페이지로 가요
const leave = () => (router.canGoBack() ? router.back() : router.replace('/my'));

export default function ActivityHistoryNewRoute() {
  const { mutateAsync: createActivityHistory } = useCreateActivityHistory();

  return (
    <ActivityHistoryFormScreen
      title="활동 이력 추가"
      submitLabel="추가하기"
      onBack={leave}
      // 성공하면 마이페이지 목록에 바로 들어가요 (useCreateActivityHistory)
      onSubmit={async (request) => {
        await createActivityHistory(request);
      }}
      onDone={leave}
    />
  );
}
