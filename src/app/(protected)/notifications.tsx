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
  useMyInvitations,
} from '@/api/team';
import { useToast } from '@/components/ui';
import {
  getNotificationAction,
  getNotificationTarget,
  NotificationScreen,
  toInvitationAnswers,
  useNotificationAnswers,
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
  const { answers: rememberedAnswers, setAnswer } = useNotificationAnswers();
  // 팀 초대는 받은 제안 목록에 처리 상태가 있어서, 그 상태로 결과를 보여줘요
  const invitations = useMyInvitations();
  const { show: showToast, props: toastProps } = useToast();
  // 답을 보내는 중인 알림. 다시 눌러도 한 번만 보내요
  const respondingRef = useRef(new Set<number>());

  // 서버는 커서 방식이라 페이지끼리 겹치지 않아요
  const notifications = useMemo(
    () => pages.data?.pages.flatMap((page) => page.notifications),
    [pages.data],
  );

  // 앱이 기억한 답 위에 서버 상태를 덮어써요. 서버가 더 정확해요
  // (지원자 알림은 아직 서버 상태가 없어서 앱이 기억한 답만 써요)
  const answers = useMemo(
    () => ({
      ...rememberedAnswers,
      ...toInvitationAnswers(notifications ?? [], invitations.data ?? []),
    }),
    [rememberedAnswers, notifications, invitations.data],
  );

  // 받은 제안 목록을 받는 동안에는 초대 알림의 처리 상태를 몰라서 버튼을 숨겨요
  // (이미 처리한 초대에 버튼이 잠깐 보이지 않게). 목록을 못 받으면 버튼을 보여주고, 누르면 409로 안내해요
  const hiddenActionIds = useMemo(
    () =>
      invitations.isPending && notifications
        ? new Set(
            notifications
              .filter((item) => getNotificationAction(item)?.kind === 'invitation')
              .map((item) => item.id),
          )
        : undefined,
    [invitations.isPending, notifications],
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
      setAnswer(notification.id, answer);
      read(notification);
      showToast(DONE_MESSAGE[action.kind][answer]);
    } catch (error) {
      if (
        error instanceof OutdatedAnswerError ||
        OUTDATED_STATUSES.has(getApiErrorStatus(error) ?? 0)
      ) {
        // 버튼을 숨기고 알림 목록을 새로 받아요 (백엔드 안내대로)
        setAnswer(notification.id, 'UNAVAILABLE');
        read(notification);
        showToast('이미 처리됐거나 더 이상 처리할 수 없어요.');
        void queryClient.invalidateQueries({ queryKey: notificationKeys.pages() });
      } else {
        showToast('처리하지 못했어요. 잠시 후 다시 시도해 주세요.');
      }
    } finally {
      responding.delete(notification.id);
    }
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
      answers={answers}
      hiddenActionIds={hiddenActionIds}
      onReadAll={() => readAll()}
      onPressNotification={open}
      onRespond={(notification, answer) => void respond(notification, answer)}
      toast={toastProps}
    />
  );
}
