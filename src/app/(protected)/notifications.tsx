import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useMemo, useRef } from 'react';

import { getApiErrorStatus } from '@/api/errors';
import {
  notificationKeys,
  useNotificationPages,
  useReadAllNotifications,
  useReadNotification,
  useUnreadNotificationCount,
} from '@/api/notification';
import {
  getTeamApplications,
  teamKeys,
  useDecideApplication,
  useDecideInvitation,
} from '@/api/team';
import { useToast } from '@/components/ui';
import { confirmApplicationDecision } from '@/screens/myteam/confirmApplicationDecision';
import {
  getNotificationAction,
  getNotificationTarget,
  NotificationScreen,
  type AppNotification,
  type NotificationAction,
  type NotificationAnswer,
} from '@/screens/notification';

// 이미 처리됐거나 팀 상태가 바뀌어서 서버가 답을 받지 않은 경우예요
const OUTDATED_STATUSES = new Set([404, 409]);

class OutdatedAnswerError extends Error {}

const DONE_MESSAGE = {
  application: { ACCEPT: '지원을 수락했어요.', REJECT: '지원을 거절했어요.' },
  invitation: { ACCEPT: '팀에 합류했어요.', REJECT: '제안을 거절했어요.' },
} as const;

// 알림함 (홈과 공모전 탭의 종 버튼에서 열려요)
export default function NotificationsRoute() {
  const queryClient = useQueryClient();
  const pages = useNotificationPages();
  const unreadCount = useUnreadNotificationCount();
  const { mutate: readNotification } = useReadNotification();
  const { mutate: readAll } = useReadAllNotifications();
  const { mutateAsync: decideApplication } = useDecideApplication();
  const { mutateAsync: decideInvitation } = useDecideInvitation();
  const { show: showToast, props: toastProps } = useToast();
  // 답을 보내는 중인 알림. 다시 눌러도 한 번만 보내요
  const respondingRef = useRef(new Set<number>());

  // 서버는 커서 방식이라 페이지끼리 겹치지 않아요
  const notifications = useMemo(
    () => pages.data?.pages.flatMap((page) => page.notifications),
    [pages.data],
  );

  // 읽으면 종 버튼과 알림 목록이 함께 바뀌어요. 실패하면 되돌려요
  const read = (notification: AppNotification) => {
    if (!notification.read) readNotification(notification.id);
  };

  // 읽고, 알림이 가리키는 화면으로 가요
  const open = (notification: AppNotification) => {
    read(notification);
    const target = getNotificationTarget(notification);
    if (!target) return;
    if (target.screen === 'myTeam') {
      // focus는 같은 팀 알림을 다시 눌러도 그 팀이 열리게 하는 값이에요
      router.navigate({
        pathname: '/team',
        params: { teamId: target.teamId, focus: String(notification.id) },
      });
    } else if (target.screen === 'team') {
      router.push({ pathname: '/team/[id]', params: { id: target.teamId } });
    } else {
      router.push({ pathname: '/contest/[id]', params: { id: target.contestId } });
    }
  };

  // 지원 승인에는 합류 분야가 필요해서, 지원자 목록에서 그 지원서를 찾아 지원한 분야로 승인해요
  const answerApplication = async (
    action: Extract<NotificationAction, { kind: 'application' }>,
    answer: NotificationAnswer,
  ) => {
    const applications = await queryClient.fetchQuery({
      queryKey: teamKeys.applications(action.teamId),
      queryFn: ({ signal }) => getTeamApplications(action.teamId, signal),
    });
    const application = applications.find(
      (item) => item.applicationId === action.applicationId && item.status === 'PENDING',
    );
    if (!application) throw new OutdatedAnswerError();

    await decideApplication({
      teamId: action.teamId,
      applicationId: action.applicationId,
      roleCode: application.roleCode,
      decision: answer === 'ACCEPT' ? 'approve' : 'reject',
    });
    // 내 팀 탭의 지원자 목록도 바뀌어요
    void queryClient.invalidateQueries({ queryKey: teamKeys.applications(action.teamId) });
  };

  const respond = async (notification: AppNotification, answer: NotificationAnswer) => {
    const responding = respondingRef.current;
    if (responding.has(notification.id)) return;
    responding.add(notification.id);

    const action = getNotificationAction(notification);
    try {
      if (!action) throw new OutdatedAnswerError();
      if (action.kind === 'application') {
        await answerApplication(action, answer);
      } else {
        await decideInvitation({
          teamId: action.teamId,
          invitationId: action.invitationId,
          decision: answer === 'ACCEPT' ? 'accept' : 'reject',
        });
      }
      read(notification);
      showToast(DONE_MESSAGE[action.kind][answer]);
    } catch (error) {
      if (
        error instanceof OutdatedAnswerError ||
        OUTDATED_STATUSES.has(getApiErrorStatus(error) ?? 0)
      ) {
        showToast('이미 처리됐거나 더 이상 처리할 수 없어요.');
        // 알림 목록을 새로 받아서 지금 상태로 바꿔요 (백엔드 안내대로)
        // 읽음 처리는 받던 목록을 멈추기 때문에 목록을 받은 뒤에 해요. 읽음 요청이 느려도 버튼은 바로 바뀌어요
        // 둘 다 기다리지 않아서, 그동안 다시 누르면 막히지 않고 안내가 다시 나와요
        void queryClient
          .invalidateQueries({ queryKey: notificationKeys.pages() })
          .finally(() => read(notification));
      } else {
        showToast('처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      responding.delete(notification.id);
    }
  };

  // 지원자에게 답할 때는 되돌릴 수 없어서 먼저 물어봐요
  const confirmRespond = (notification: AppNotification, answer: NotificationAnswer) => {
    const send = () => void respond(notification, answer);
    if (getNotificationAction(notification)?.kind !== 'application') {
      send();
      return;
    }
    confirmApplicationDecision(
      answer === 'ACCEPT' ? 'accepted' : 'rejected',
      { notice: notification.title },
      send,
    );
  };

  return (
    <NotificationScreen
      notifications={notifications}
      unreadCount={unreadCount.data}
      isError={pages.isError && !pages.data}
      onRetry={() => void pages.refetch()}
      hasNextPage={pages.hasNextPage}
      isFetchingNextPage={pages.isFetchingNextPage}
      loadMoreError={pages.isFetchNextPageError}
      // 이미 받는 중이면 같은 요청을 다시 보내지 않아요
      onLoadMore={() => void pages.fetchNextPage({ cancelRefetch: false })}
      onReadAll={() => readAll()}
      onPressNotification={open}
      onRespond={confirmRespond}
      toast={toastProps}
    />
  );
}
