import { render } from '@testing-library/react-native';

import { MAIN_TAB_ITEMS } from '@/components/navigation/mainTabItems';

import { BottomNavigation } from '../BottomNavigation';

// 탭을 끄는 동작은 여기서 보지 않아요
jest.mock('react-native-gesture-handler', () => ({
  GestureDetector: ({ children }: { children: unknown }) => children,
  usePanGesture: () => undefined,
}));

const setup = (chat?: number) =>
  render(
    <BottomNavigation items={MAIN_TAB_ITEMS} value="home" onChange={jest.fn()} badges={{ chat }} />,
  );

describe('BottomNavigation 안 읽은 수', () => {
  it.each([
    [3, '3'],
    [100, '99+'],
  ])('%d개면 %s로 보여줘요', async (count, label) => {
    const { getByText, getByRole } = await setup(count);
    expect(getByText(label)).toBeTruthy();
    expect(getByRole('tab', { name: `채팅 탭, 안 읽은 메시지 ${count}개` })).toBeTruthy();
  });

  it.each([0, undefined])('%s이면 보여주지 않아요', async (count) => {
    const { queryByText, getByRole } = await setup(count);
    expect(queryByText('0')).toBeNull();
    expect(getByRole('tab', { name: '채팅 탭' })).toBeTruthy();
  });
});
