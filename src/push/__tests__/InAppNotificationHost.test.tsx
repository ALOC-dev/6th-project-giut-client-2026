import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { openInAppNotice } from '../foregroundPush';
import { InAppNotificationHost } from '../InAppNotificationHost';
import {
  getVisiblePath,
  isInAppNoticeHostActive,
  resetInAppNotice,
  showInAppNotice,
  type InAppNotice,
} from '../inAppNotice';

jest.mock('expo-router', () => ({ usePathname: () => '/contest' }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 47, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../foregroundPush', () => ({ openInAppNotice: jest.fn() }));

const notice: InAppNotice = {
  key: 'push-1',
  notificationId: 9,
  type: 'TEAM_INVITED',
  title: 'UX러버 팀이 나를 팀원으로 초대했어요',
  body: '공공 사이니지 UX 개선 공모전',
  href: { pathname: '/team/[id]', params: { id: '5' } },
};

beforeEach(() => {
  jest.clearAllMocks();
  resetInAppNotice();
});

describe('InAppNotificationHost', () => {
  it('takes over from the system banner while it is on screen', async () => {
    const view = await render(<InAppNotificationHost />);
    expect(isInAppNoticeHostActive()).toBe(true);
    expect(getVisiblePath()).toBe('/contest');

    await view.unmount();
    expect(isInAppNoticeHostActive()).toBe(false);
  });

  it('shows a notice with its kind and opens it on press', async () => {
    await render(<InAppNotificationHost />);
    expect(screen.queryByText(notice.title)).toBeNull();

    await act(async () => showInAppNotice(notice));

    expect(screen.getByText('팀 초대')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: /팀 초대, UX러버 팀이/ }));
    expect(openInAppNotice).toHaveBeenCalledWith(notice);
  });

  it('uses the plain notice look when the kind is unknown', async () => {
    await render(<InAppNotificationHost />);

    await act(async () => showInAppNotice({ ...notice, type: null }));

    expect(screen.getByText('공지')).toBeTruthy();
  });
});
