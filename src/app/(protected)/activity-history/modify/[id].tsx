import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import {
  useDeleteActivityHistory,
  useMyActivityHistories,
  useUpdateActivityHistory,
} from '@/api/activity-history';
import { getApiErrorStatus } from '@/api/errors';
import type { ActivityHistory } from '@/api/profile';
import { ErrorView, LoadingView, StatusScreen } from '@/components/ui';
import { ActivityHistoryFormScreen, toActivityHistoryForm } from '@/screens/activity-history-form';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

// 돌아갈 화면이 없으면(주소로 바로 연 경우) 마이페이지로 가요
const leave = () => (router.canGoBack() ? router.back() : router.replace('/my'));

const isNotFound = (error: unknown) => getApiErrorStatus(error) === 404;

// 활동 이력 수정 (마이페이지 활동 이력을 누르면 열려요)
// 수정은 전체를 바꾸는 요청이라, 저장해 둔 목록이 있어도 화면을 열 때 서버에서 새로 받은 값으로 채워요
// 다른 기기에서 바꾼 내용을 오래된 값으로 덮어쓰지 않게 하려는 거예요
export default function ActivityHistoryModifyRoute() {
  const id = first(useLocalSearchParams<{ id?: string | string[] }>().id);
  const histories = useMyActivityHistories();
  const { mutateAsync: updateActivityHistory } = useUpdateActivityHistory();
  const { mutateAsync: deleteActivityHistory } = useDeleteActivityHistory();

  const found = histories.data?.find((history) => String(history.id) === id);
  // 마지막으로 찾은 항목. 삭제하면 목록에서 바로 빠지는데,
  // 화면이 닫힐 때까지 "없는 활동 이력"으로 바뀌지 않고 폼을 그대로 두려고 기억해요
  const [lastFound, setLastFound] = useState<ActivityHistory | undefined>(found);
  if (found && found !== lastFound) setLastFound(found);
  // 삭제했거나 이미 삭제된 걸 알게 돼서 화면을 닫는 중
  const [closing, setClosing] = useState(false);

  // 새로 받기에 실패하면 저장해 둔 목록이 있어도 열지 않아요
  const loaded =
    closing || (histories.isFetchedAfterMount && !histories.isError && !!histories.data);
  if (!loaded) {
    return (
      <StatusScreen button="caretLeft" onClose={leave}>
        {!histories.isError ? (
          <LoadingView accessibilityLabel="활동 이력 불러오는 중" />
        ) : (
          <ErrorView
            title="활동 이력을 불러오지 못했어요"
            onRetry={() => void histories.refetch()}
            retryAccessibilityLabel="활동 이력 다시 불러오기"
          />
        )}
      </StatusScreen>
    );
  }

  const history = found ?? (closing ? lastFound : undefined);
  if (!history) {
    // 다시 시도해도 같아서 다시 시도 버튼 없이 안내만 해요
    return (
      <StatusScreen button="caretLeft" onClose={leave}>
        <ErrorView title="존재하지 않는 활동 이력이에요" body="이미 삭제된 활동 이력이에요." />
      </StatusScreen>
    );
  }

  return (
    <ActivityHistoryFormScreen
      // 다른 활동 이력으로 바뀌면 처음 값부터 다시 채워요
      key={history.id}
      title="활동 이력 수정"
      submitLabel="수정하기"
      initialForm={toActivityHistoryForm(history)}
      onBack={leave}
      // 성공하면 내 활동 이력 목록의 이 항목을 바로 바꿔서 마이페이지에도 보여요
      // 다른 기기에서 이미 삭제했으면(404) 알려 주고 화면을 닫아요 (목록은 새로 받아요)
      onSubmit={async (request) => {
        try {
          await updateActivityHistory({ activityHistoryId: history.id, request });
          // 성공하면 바로 닫혀요. 그 사이 목록 새로 받기가 실패해도 오류 화면으로 바뀌지 않게 해요
          setClosing(true);
        } catch (error) {
          if (!isNotFound(error)) throw error;
          setClosing(true);
          Alert.alert('이미 삭제된 활동 이력이에요', '목록을 새로 불러올게요');
        }
      }}
      onDone={leave}
      // 이미 삭제된 활동 이력이면(404) 지운 것과 같아서 그대로 닫아요
      onDelete={async () => {
        setClosing(true);
        try {
          await deleteActivityHistory(history.id);
        } catch (error) {
          if (isNotFound(error)) return;
          setClosing(false);
          throw error;
        }
      }}
      onDeleted={leave}
    />
  );
}
