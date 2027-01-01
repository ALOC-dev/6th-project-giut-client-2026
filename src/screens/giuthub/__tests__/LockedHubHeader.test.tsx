import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LockedHubHeader } from '../HubHeader';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/api/universityEmailApi', () => ({ getUniversityVerified: jest.fn() }));

it('shows the search box and filter, but neither can be used', async () => {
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
  expect(screen.queryByRole('button', { name: '필터' })).toBeNull();
});
