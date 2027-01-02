import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { router, Stack } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';

import SearchRoute from '../search';

jest.mock('@/api', () => ({ useTopCompetitions: () => ({ data: undefined }) }));
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));

const Empty = () => null;
const go = (move: () => void) => act(async () => move());

beforeEach(async () => {
  await AsyncStorage.clear();
});

describe('검색 화면 이동', () => {
  it.each(['/', '/contest'])(
    '%s에서 열어 검색하면 검색 화면이 닫히고, 다시 열면 방금 쓴 검색어가 있어요',
    async (from) => {
      await renderRouter(
        {
          _layout: {
            unstable_settings: { anchor: '(tabs)' },
            default: () => <Stack />,
          },
          '(tabs)/_layout': () => <Stack />,
          '(tabs)/index': Empty,
          '(tabs)/contest': Empty,
          search: SearchRoute,
        },
        { initialUrl: from },
      );
      await go(() => router.push('/search'));
      expect(screen).toHavePathname('/search');

      await fireEvent.changeText(screen.getByLabelText('공모전 검색'), 'UX');
      await act(async () => {
        await fireEvent(screen.getByLabelText('공모전 검색'), 'submitEditing');
      });
      expect(screen).toHavePathname('/contest');
      // 뒤에 남아 있으면 뒤로 가기로 예전 목록이 다시 보여요
      expect(screen.queryByLabelText('공모전 검색', { includeHiddenElements: true })).toBeNull();

      if (router.canGoBack()) await go(() => router.back());
      expect(screen).not.toHavePathname('/search');

      await go(() => router.push('/search'));
      expect(await screen.findByText('UX')).toBeTruthy();
    },
  );
});
