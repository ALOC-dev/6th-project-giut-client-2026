import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';
import { AxiosError, AxiosHeaders } from 'axios';
import type { ReactNode } from 'react';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import type { NotificationPage, NotificationResponse } from '@/api/notification';

import NotificationsRoute from '../notifications';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const mockPush = jest.fn();
const mockNavigate = jest.fn();
jest.mock('expo-router', () => ({
  router: {
    push: (href: unknown) => mockPush(href),
    navigate: (href: unknown) => mockNavigate(href),
    back: jest.fn(),
  },
}));

const mockGetNotifications = jest.fn();
const mockGetUnreadCount = jest.fn();
const mockRead = jest.fn();
const mockReadAll = jest.fn();
jest.mock('@/api/notification/notificationApi', () => ({
  getNotifications: (cursor: number | null) => mockGetNotifications(cursor),
  getUnreadNotificationCount: () => mockGetUnreadCount(),
  readNotification: (id: number) => mockRead(id),
  readAllNotifications: () => mockReadAll(),
}));

const mockGetTeamApplications = jest.fn();
const mockApprove = jest.fn();
const mockRejectApplication = jest.fn();
const mockAcceptInvitation = jest.fn();
const mockRejectInvitation = jest.fn();
jest.mock('@/api/team/teamApi', () => ({
  getTeamApplications: (teamId: number) => mockGetTeamApplications(teamId),
  approveApplication: (...args: unknown[]) => mockApprove(...args),
  rejectApplication: (...args: unknown[]) => mockRejectApplication(...args),
  acceptInvitation: (...args: unknown[]) => mockAcceptInvitation(...args),
  rejectInvitation: (...args: unknown[]) => mockRejectInvitation(...args),
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const notification = (overrides: Partial<NotificationResponse>): NotificationResponse => ({
  id: 1,
  type: 'SYSTEM',
  title: '제목',
  body: '',
  actionPath: null,
  payload: {},
  read: false,
  readAt: null,
  createdAt: minutesAgo(1),
  ...overrides,
});

const INVITED = notification({
  id: 9,
  type: 'TEAM_INVITED',
  title: 'UX러버 팀이 나를 초대했어요',
  actionPath: '/teams/7',
  payload: { teamId: 7, invitationId: 2, status: 'PENDING' },
});
const APPLICANT = notification({
  id: 8,
  type: 'TEAM_APPLICATION_RECEIVED',
  title: '이하은님이 내 팀에 지원했어요',
  actionPath: '/teams/4',
  payload: { teamId: 4, applicationId: 3, status: 'PENDING' },
});
const ACCEPTED = notification({
  id: 6,
  type: 'TEAM_APPLICATION_ACCEPTED',
  title: '모아이 팀이 지원을 수락했어요',
  actionPath: '/teams/5',
  payload: { teamId: 5, applicationId: 1 },
});
const DEADLINE = notification({
  id: 5,
  type: 'COMPETITION_DEADLINE_SOON',
  title: '청년 정책 공모전 마감 3일 전이에요',
  actionPath: '/competitions/11',
  payload: { competitionId: 11 },
});
const NOTICE = notification({
  id: 4,
  title: '서비스 점검 안내',
  read: true,
  readAt: minutesAgo(1),
});

const PAGE: NotificationPage = {
  notifications: [INVITED, APPLICANT, ACCEPTED, DEADLINE, NOTICE],
  nextCursor: 4,
  hasNext: false,
};

const conflict = () =>
  new AxiosError('conflict', '409', undefined, undefined, {
    status: 409,
    statusText: '',
    data: {},
    headers: {},
    config: { headers: new AxiosHeaders() },
  });

const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => undefined);
// 마지막 확인창에서 버튼을 눌러요
const pressAlert = (label: string) =>
  act(async () => {
    alertSpy.mock.calls
      .at(-1)?.[2]
      ?.find((button) => button.text === label)
      ?.onPress?.();
  });

const queryClients: QueryClient[] = [];

const renderRoute = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
  queryClients.push(queryClient);
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <NotificationsRoute />
    </SafeAreaProvider>,
    { wrapper },
  );
};

// 카드 안의 버튼은 위에서부터 초대(9번), 지원자(8번) 순서예요
const INVITED_CARD = 0;
const APPLICANT_CARD = 1;

beforeEach(() => {
  jest.clearAllMocks();
  mockGetNotifications.mockResolvedValue(PAGE);
  // 서버는 아직 받지 않은 페이지의 알림까지 세요
  mockGetUnreadCount.mockResolvedValue(5);
  mockRead.mockResolvedValue(undefined);
  mockReadAll.mockResolvedValue(undefined);
  mockGetTeamApplications.mockResolvedValue([
    { applicationId: 3, teamId: 4, roleCode: 'BACKEND_DEVELOPER', status: 'PENDING' },
  ]);
  mockApprove.mockResolvedValue(undefined);
  mockRejectApplication.mockResolvedValue(undefined);
  mockAcceptInvitation.mockResolvedValue(undefined);
  mockRejectInvitation.mockResolvedValue(undefined);
});

afterEach(() => {
  queryClients.splice(0).forEach((queryClient) => queryClient.clear());
});

describe('NotificationsRoute', () => {
  it('shows the notifications from the server with the server unread count', async () => {
    const { findByText, getByText } = await renderRoute();

    expect(await findByText('UX러버 팀이 나를 초대했어요')).toBeTruthy();
    await waitFor(() => expect(getByText('5개')).toBeTruthy());
    expect(mockGetNotifications).toHaveBeenCalledWith(null);
  });

  it('reads everything at once', async () => {
    const { getByRole, getByText } = await renderRoute();
    await waitFor(() => expect(getByText('5개')).toBeTruthy());
    mockGetUnreadCount.mockResolvedValue(0);

    await fireEvent.press(getByRole('button', { name: '모두 읽음' }));

    expect(mockReadAll).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(getByText('0개')).toBeTruthy());
  });

  it('asks to retry when the list fails to load', async () => {
    mockGetNotifications.mockRejectedValueOnce(new Error('network'));
    const { findByLabelText, findByText } = await renderRoute();

    await fireEvent.press(await findByLabelText('알림 다시 불러오기'));

    expect(await findByText('UX러버 팀이 나를 초대했어요')).toBeTruthy();
  });

  describe('pressing a notification', () => {
    it('reads it and opens the team for an invitation', async () => {
      const { findByRole } = await renderRoute();

      await fireEvent.press(await findByRole('button', { name: /UX러버 팀이 나를 초대했어요/ }));

      expect(mockRead).toHaveBeenCalledWith(9);
      expect(mockPush).toHaveBeenCalledWith({ pathname: '/team/[id]', params: { id: '7' } });
    });

    it('opens that team in my team tab for a new applicant', async () => {
      const { findByRole } = await renderRoute();

      await fireEvent.press(await findByRole('button', { name: /이하은님이 내 팀에 지원했어요/ }));

      expect(mockNavigate).toHaveBeenCalledWith({
        pathname: '/team',
        params: { teamId: '4', focus: '8' },
      });
    });

    it('opens the team from the server path for an answered application', async () => {
      const { findByRole } = await renderRoute();

      await fireEvent.press(await findByRole('button', { name: /모아이 팀이 지원을 수락했어요/ }));

      expect(mockPush).toHaveBeenCalledWith({ pathname: '/team/[id]', params: { id: '5' } });
    });

    it('opens the contest for a deadline notification', async () => {
      const { findByRole } = await renderRoute();

      await fireEvent.press(
        await findByRole('button', { name: /청년 정책 공모전 마감 3일 전이에요/ }),
      );

      expect(mockPush).toHaveBeenCalledWith({ pathname: '/contest/[id]', params: { id: '11' } });
    });

    it('stays for a notice without a path, and does not read it again', async () => {
      const { findByRole } = await renderRoute();

      await fireEvent.press(await findByRole('button', { name: /서비스 점검 안내/ }));

      expect(mockPush).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
      expect(mockRead).not.toHaveBeenCalled();
    });
  });

  describe('answering from the card', () => {
    it('keeps the old card rejected when the same person applies again', async () => {
      const again = { ...APPLICANT, id: 10, payload: { ...APPLICANT.payload, applicationId: 12 } };
      const rejected = { ...APPLICANT, payload: { ...APPLICANT.payload, status: 'REJECTED' } };
      mockGetNotifications.mockResolvedValue({ ...PAGE, notifications: [again, rejected] });
      const { findByText, getAllByRole } = await renderRoute();

      expect(await findByText('거절했어요')).toBeTruthy();
      expect(getAllByRole('button', { name: '수락하기' })).toHaveLength(1);
    });

    it('accepts an invitation and hides its buttons', async () => {
      const { findAllByRole, getAllByRole, findByText } = await renderRoute();

      await fireEvent.press((await findAllByRole('button', { name: '수락하기' }))[INVITED_CARD]);

      expect(await findByText('팀에 합류했어요.')).toBeTruthy();
      expect(mockAcceptInvitation).toHaveBeenCalledWith(7, 2);
      expect(alertSpy).not.toHaveBeenCalled();
      expect(mockRead).toHaveBeenCalledWith(9);
      expect(getAllByRole('button', { name: '수락하기' })).toHaveLength(1);
      expect(await findByText('수락했어요')).toBeTruthy();
    });

    it('rejects an invitation', async () => {
      const { findAllByRole, findByText } = await renderRoute();

      await fireEvent.press((await findAllByRole('button', { name: '거절' }))[INVITED_CARD]);

      expect(await findByText('제안을 거절했어요.')).toBeTruthy();
      expect(mockRejectInvitation).toHaveBeenCalledWith(7, 2);
      expect(await findByText('거절했어요')).toBeTruthy();
    });

    it('approves an applicant with the role they applied for', async () => {
      const { findAllByRole, findByText } = await renderRoute();

      await fireEvent.press((await findAllByRole('button', { name: '수락하기' }))[APPLICANT_CARD]);
      expect(alertSpy).toHaveBeenCalledWith(
        '이 지원을 수락할까요?',
        expect.stringContaining('이하은님이 내 팀에 지원했어요'),
        expect.any(Array),
        expect.any(Object),
      );
      expect(mockApprove).not.toHaveBeenCalled();
      await pressAlert('수락');

      expect(await findByText('지원을 수락했어요.')).toBeTruthy();
      expect(mockGetTeamApplications).toHaveBeenCalledWith(4);
      expect(mockApprove).toHaveBeenCalledWith(4, 3, 'BACKEND_DEVELOPER');
    });

    it('rejects an applicant', async () => {
      const { findAllByRole, findByText } = await renderRoute();

      await fireEvent.press((await findAllByRole('button', { name: '거절' }))[APPLICANT_CARD]);
      expect(alertSpy).toHaveBeenCalledWith(
        '이 지원을 거절할까요?',
        expect.stringContaining('이하은님이 내 팀에 지원했어요'),
        expect.any(Array),
        expect.any(Object),
      );
      expect(mockRejectApplication).not.toHaveBeenCalled();
      await pressAlert('거절');

      expect(await findByText('지원을 거절했어요.')).toBeTruthy();
      expect(mockRejectApplication).toHaveBeenCalledWith(4, 3);
    });

    it('does nothing when the confirmation is canceled', async () => {
      const { findAllByRole, getAllByRole } = await renderRoute();

      await fireEvent.press((await findAllByRole('button', { name: '수락하기' }))[APPLICANT_CARD]);
      await pressAlert('취소');

      expect(mockGetTeamApplications).not.toHaveBeenCalled();
      expect(mockApprove).not.toHaveBeenCalled();
      expect(getAllByRole('button', { name: '수락하기' })).toHaveLength(2);
    });

    it('tells, hides the buttons and refreshes when the applicant was already handled', async () => {
      mockGetTeamApplications.mockResolvedValue([
        { applicationId: 3, teamId: 4, roleCode: 'BACKEND_DEVELOPER', status: 'APPROVED' },
      ]);
      const { findAllByRole, getAllByRole, findByText } = await renderRoute();
      const buttons = await findAllByRole('button', { name: '수락하기' });
      const handled = { ...APPLICANT, payload: { ...APPLICANT.payload, status: 'APPROVED' } };
      mockGetNotifications.mockResolvedValue({ ...PAGE, notifications: [INVITED, handled] });

      await fireEvent.press(buttons[APPLICANT_CARD]);
      await pressAlert('수락');

      expect(await findByText('이미 처리됐거나 더 이상 처리할 수 없어요.')).toBeTruthy();
      expect(mockApprove).not.toHaveBeenCalled();
      expect(await findByText('수락했어요')).toBeTruthy();
      expect(getAllByRole('button', { name: '수락하기' })).toHaveLength(1);
      await waitFor(() => expect(mockGetNotifications).toHaveBeenCalledTimes(2));
    });

    it('treats a conflict from the server the same way', async () => {
      mockAcceptInvitation.mockRejectedValue(conflict());
      const { findAllByRole, findByText } = await renderRoute();

      await fireEvent.press((await findAllByRole('button', { name: '수락하기' }))[INVITED_CARD]);

      expect(await findByText('이미 처리됐거나 더 이상 처리할 수 없어요.')).toBeTruthy();
      await waitFor(() => expect(mockGetNotifications).toHaveBeenCalledTimes(2));
    });

    it('refreshes the list without waiting for a slow read request', async () => {
      mockAcceptInvitation.mockRejectedValue(conflict());
      mockRead.mockReturnValue(new Promise(() => {}));
      const { findAllByRole, getAllByRole, findByText } = await renderRoute();
      const buttons = await findAllByRole('button', { name: '수락하기' });
      const handled = { ...INVITED, payload: { ...INVITED.payload, status: 'CANCELED' } };
      mockGetNotifications.mockResolvedValue({ ...PAGE, notifications: [handled, APPLICANT] });

      await fireEvent.press(buttons[INVITED_CARD]);

      expect(await findByText('이미 처리된 요청이에요')).toBeTruthy();
      expect(getAllByRole('button', { name: '수락하기' })).toHaveLength(1);
      await waitFor(() => expect(mockRead).toHaveBeenCalledWith(9));
    });

    it('can be pressed again while the list is still being refreshed', async () => {
      mockAcceptInvitation.mockRejectedValue(conflict());
      const { findAllByRole, findByText } = await renderRoute();
      const accept = (await findAllByRole('button', { name: '수락하기' }))[INVITED_CARD];
      mockGetNotifications.mockReturnValue(new Promise(() => {}));

      await fireEvent.press(accept);
      expect(await findByText('이미 처리됐거나 더 이상 처리할 수 없어요.')).toBeTruthy();
      await fireEvent.press(accept);

      await waitFor(() => expect(mockAcceptInvitation).toHaveBeenCalledTimes(2));
    });

    it('keeps the buttons when answering fails for another reason', async () => {
      mockAcceptInvitation.mockRejectedValue(new Error('network'));
      const { findAllByRole, getAllByRole, findByText } = await renderRoute();

      await fireEvent.press((await findAllByRole('button', { name: '수락하기' }))[INVITED_CARD]);

      expect(await findByText('처리하지 못했어요. 잠시 후 다시 시도해 주세요.')).toBeTruthy();
      expect(getAllByRole('button', { name: '수락하기' })).toHaveLength(2);
      expect(mockRead).not.toHaveBeenCalled();
    });

    it('sends only once when pressed twice', async () => {
      let finish!: () => void;
      mockAcceptInvitation.mockReturnValue(new Promise<void>((done) => (finish = done)));
      const { findAllByRole, findByText } = await renderRoute();
      const accept = (await findAllByRole('button', { name: '수락하기' }))[INVITED_CARD];

      await fireEvent.press(accept);
      await fireEvent.press(accept);
      finish();

      expect(await findByText('팀에 합류했어요.')).toBeTruthy();
      expect(mockAcceptInvitation).toHaveBeenCalledTimes(1);
    });
  });
});
