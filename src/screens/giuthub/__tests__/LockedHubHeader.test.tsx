import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LockedHubHeader } from '../HubHeader';

const mockShowVerifyRequired = jest.fn();
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/api/universityEmailApi', () => ({ getUniversityVerified: jest.fn() }));
jest.mock('@/verification/VerifyRequiredHost', () => ({
  showVerifyRequired: () => mockShowVerifyRequired(),
}));

it('shows the search box, and asks for verification when it is pressed', async () => {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <LockedHubHeader />
    </SafeAreaProvider>,
  );

  expect(
    screen.getByPlaceholderText('이름, 학과, 기술 스택으로 찾기', { includeHiddenElements: true }),
  ).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: '사람 검색과 필터, 학생 인증 필요' }));
  expect(mockShowVerifyRequired).toHaveBeenCalledTimes(1);
});
