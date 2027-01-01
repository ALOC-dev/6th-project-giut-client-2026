import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { router } from 'expo-router';
import { Text } from 'react-native';

import { getUniversityVerified } from '@/api/universityEmailApi';

import {
  LockedTab,
  LockedTabTitle,
  showVerifyRequired,
  useVerificationStatus,
  VerifiedTab,
  VerifyRequiredHost,
} from '..';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/api/universityEmailApi', () => ({ getUniversityVerified: jest.fn() }));
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

function LockProbe() {
  return <Text>{useVerificationStatus()}</Text>;
}

let client: QueryClient;

async function renderProbe() {
  client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
  await render(
    <QueryClientProvider client={client}>
      <LockProbe />
    </QueryClientProvider>,
  );
}

beforeEach(() => jest.clearAllMocks());

describe('useVerificationLock', () => {
  afterEach(() => client.clear());

  it('locks only after the server says the user is not verified', async () => {
    jest.mocked(getUniversityVerified).mockResolvedValue(false);
    await renderProbe();
    await waitFor(() => expect(screen.getByText('locked')).toBeTruthy());
  });

  it('does not lock a verified user', async () => {
    jest.mocked(getUniversityVerified).mockResolvedValue(true);
    await renderProbe();
    expect(await screen.findByText('open')).toBeTruthy();
  });

  it('does not lock when the status could not be checked', async () => {
    jest.mocked(getUniversityVerified).mockRejectedValue(new Error('offline'));
    await renderProbe();
    expect(await screen.findByText('open')).toBeTruthy();
  });
});

describe('VerifiedTab', () => {
  const Content = jest.fn(() => <Text>내용</Text>);
  const renderTab = async () => {
    client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: Infinity } } });
    await render(
      <QueryClientProvider client={client}>
        <VerifiedTab tab="chat" header={<LockedTabTitle title="채팅" />}>
          <Content />
        </VerifiedTab>
      </QueryClientProvider>,
    );
  };
  afterEach(() => client.clear());

  it('never mounts the content while checking or when the user is not verified', async () => {
    let answer!: (verified: boolean) => void;
    jest.mocked(getUniversityVerified).mockReturnValue(new Promise((done) => (answer = done)));
    await renderTab();
    expect(screen.getByText('채팅')).toBeTruthy();
    expect(screen.queryByText('학생 인증하기')).toBeNull();

    await act(async () => answer(false));

    expect(await screen.findByText('학생 인증하기')).toBeTruthy();
    expect(Content).not.toHaveBeenCalled();
  });

  it('keeps the content open while checking again after a failure', async () => {
    jest.mocked(getUniversityVerified).mockRejectedValueOnce(new Error('offline'));
    await renderTab();
    expect(await screen.findByText('내용')).toBeTruthy();

    jest.mocked(getUniversityVerified).mockReturnValue(new Promise(() => undefined));
    await act(async () => void client.refetchQueries());

    expect(screen.getByText('내용')).toBeTruthy();
  });
});

describe('VerifyRequiredHost', () => {
  it('opens on request and goes to verification', async () => {
    await render(<VerifyRequiredHost />);
    expect(screen.queryByText('학생 인증이 필요해요')).toBeNull();

    await act(async () => showVerifyRequired());
    expect(screen.getByText('학생 인증이 필요해요')).toBeTruthy();

    await fireEvent.press(screen.getByText('학생 인증하기'));
    expect(router.push).toHaveBeenCalledWith('/student-verify');
    expect(screen.queryByText('학생 인증이 필요해요')).toBeNull();
  });

  it('closes without moving', async () => {
    await render(<VerifyRequiredHost />);
    await act(async () => showVerifyRequired());

    await fireEvent.press(screen.getByText('닫기'));

    expect(screen.queryByText('학생 인증이 필요해요')).toBeNull();
    expect(router.push).not.toHaveBeenCalled();
  });
});

it('shows the tab title and a way to verify on a locked tab', async () => {
  await render(<LockedTab tab="chat" header={<LockedTabTitle title="채팅" />} />);

  expect(screen.getByText('채팅')).toBeTruthy();
  await fireEvent.press(screen.getByText('학생 인증하기'));
  expect(router.push).toHaveBeenCalledWith('/student-verify');
});
