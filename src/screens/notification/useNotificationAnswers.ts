import { useQuery, useQueryClient } from '@tanstack/react-query';

import { notificationKeys } from '@/api/notification';

import type { NotificationAnswers } from './NotificationScreen';

// 알림 응답에는 처리했는지가 없어서, 답한 알림을 앱이 기억해 둬요
// 쿼리 저장소에 둬서 알림함을 닫았다 열어도 남고, 로그아웃하면 함께 지워져요
const answersKey = [...notificationKeys.all, 'answers'] as const;
const NO_ANSWERS: NotificationAnswers = {};

export function useNotificationAnswers() {
  const queryClient = useQueryClient();
  const { data } = useQuery({
    queryKey: answersKey,
    queryFn: () => NO_ANSWERS,
    initialData: NO_ANSWERS,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  const setAnswer = (id: number, answer: NotificationAnswers[number]) =>
    queryClient.setQueryData<NotificationAnswers>(answersKey, (current) => ({
      ...current,
      [id]: answer,
    }));

  return { answers: data, setAnswer };
}
