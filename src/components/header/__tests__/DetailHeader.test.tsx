import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { DetailHeader } from '../DetailHeader';

jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({ router: { back: jest.fn() } }));

const renderHeader = (props: Parameters<typeof DetailHeader>[0]) =>
  render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 844 },
        insets: { top: 47, left: 0, right: 0, bottom: 34 },
      }}
    >
      <DetailHeader {...props} />
    </SafeAreaProvider>,
  );

describe('DetailHeader 저장 버튼', () => {
  it('수를 넘기면 아이콘 아래에 보여주고 읽어줘요 (0도 보여요)', async () => {
    const many = await renderHeader({ onPressBookmark: jest.fn(), bookmarkCount: 1234 });
    expect(many.getByText('1,234')).toBeTruthy();
    // 기기 글자 크기를 키워도 헤더 밖으로 나가지 않아요
    expect(many.getByText('1,234').props.allowFontScaling).toBe(false);
    expect(many.getByRole('button', { name: '저장, 스크랩 1,234개' })).toBeTruthy();

    const none = await renderHeader({ onPressBookmark: jest.fn(), bookmarkCount: 0 });
    expect(none.getByText('0')).toBeTruthy();
  });

  it('수를 넘기지 않는 화면(팀 상세)은 아이콘만 보여줘요', async () => {
    const { getByRole } = await renderHeader({ onPressBookmark: jest.fn(), bookmarked: true });
    expect(getByRole('button', { name: '저장 취소' })).toBeTruthy();
  });
});
