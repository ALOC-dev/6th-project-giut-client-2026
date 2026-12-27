import { act, fireEvent, render } from '@testing-library/react-native';
import { Alert } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { RepresentativeSaveError } from '@/api/portfolio';
import type { PortfolioItem } from '@/api/profile';

import { PortfolioEditScreen } from '../PortfolioEditScreen';

// 공통 UI 묶음(@/components/ui)을 불러오면 제스처 라이브러리를 쓰는 컴포넌트도 함께 불러와요
// 테스트 환경에서는 제스처 라이브러리가 동작하지 않고 이 테스트에서 쓰지도 않아서 비워요
jest.mock('@/components/ui/BottomSheet', () => ({ BottomSheet: () => null }));
jest.mock('@/components/ui/BottomNavigation', () => ({ BottomNavigation: () => null }));
jest.mock('expo-router', () => ({
  router: { back: jest.fn() },
  usePreventRemove: () => () => {},
}));

const SAFE_AREA = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

const base: PortfolioItem = {
  id: 0,
  imageUrl: null,
  imageUrls: [],
  title: '',
  caption: '',
  projectStartDate: null,
  projectEndDate: null,
  teamSize: null,
  roles: [],
  markdownContent: '',
  skillTags: [],
  links: [],
  showcaseOrder: null,
  representative: false,
};

const portfolio = (
  id: number,
  title: string,
  showcaseOrder: number | null,
  representative = false,
) => ({
  ...base,
  id,
  title,
  showcaseOrder,
  representative,
});

function renderScreen(
  items: PortfolioItem[],
  onSave: jest.Mock = jest.fn().mockResolvedValue(undefined),
) {
  const onDone = jest.fn();
  const result = render(
    <SafeAreaProvider initialMetrics={SAFE_AREA}>
      <PortfolioEditScreen items={items} onSave={onSave} onDone={onDone} />
    </SafeAreaProvider>,
  );
  return { onSave, onDone, result };
}

beforeEach(() => {
  jest.spyOn(Alert, 'alert').mockImplementation(() => {});
});

afterEach(() => {
  jest.restoreAllMocks();
});

const checkbox = (title: string) => ({ name: `${title}, 프로필에 보이기` });

describe('PortfolioEditScreen', () => {
  const items = [
    portfolio(1, '찾아줘', 1, true),
    portfolio(2, '서울 따릉이', 2),
    portfolio(3, 'ESG 챌린지', null),
  ];

  it('shows showcased and archived items with the count', async () => {
    const { getByText, getByRole, getByLabelText } = await renderScreen(items).result;

    expect(getByText('노출 중 2')).toBeTruthy();
    expect(getByText('보관함 1')).toBeTruthy();
    expect(getByLabelText('6개 중 2개 선택')).toBeTruthy();
    expect(getByRole('checkbox', checkbox('찾아줘')).props.accessibilityState.checked).toBe(true);
    expect(getByRole('checkbox', checkbox('ESG 챌린지')).props.accessibilityState.checked).toBe(
      false,
    );
    expect(getByRole('button', { name: '찾아줘, 대표 포트폴리오' })).toBeTruthy();
  });

  it('enables saving only while something is changed', async () => {
    const { getByRole } = await renderScreen(items).result;
    const save = () => getByRole('button', { name: '저장하기' });

    expect(save().props.accessibilityState.disabled).toBe(true);

    await fireEvent.press(getByRole('checkbox', checkbox('ESG 챌린지')));
    expect(save().props.accessibilityState.disabled).toBe(false);
    expect(getByRole('checkbox', checkbox('ESG 챌린지')).props.accessibilityState.checked).toBe(
      true,
    );

    await fireEvent.press(getByRole('checkbox', checkbox('ESG 챌린지')));
    expect(save().props.accessibilityState.disabled).toBe(true);
  });

  it('moves the star to another showcased item', async () => {
    const { getByRole, getAllByRole } = await renderScreen(items).result;

    await fireEvent.press(getByRole('button', { name: '서울 따릉이, 대표로 지정' }));

    expect(getAllByRole('button', { name: /대표 포트폴리오$/ })).toHaveLength(1);
    expect(getByRole('button', { name: '서울 따릉이, 대표 포트폴리오' })).toBeTruthy();
    expect(getByRole('button', { name: '저장하기' }).props.accessibilityState.disabled).toBe(false);
  });

  it('removes the star when the representative is archived', async () => {
    const { getByRole, queryByRole } = await renderScreen(items).result;

    await fireEvent.press(getByRole('checkbox', checkbox('찾아줘')));

    expect(queryByRole('button', { name: /대표 포트폴리오$/ })).toBeNull();
    expect(getByRole('checkbox', checkbox('찾아줘')).props.accessibilityState.checked).toBe(false);
  });

  it('does not show a seventh item and tells the limit', async () => {
    const many = [
      ...Array.from({ length: 6 }, (_, index) =>
        portfolio(index + 1, `작업 ${index + 1}`, index + 1),
      ),
      portfolio(7, '일곱 번째', null),
    ];
    const { getByRole, getByText } = await renderScreen(many).result;

    await fireEvent.press(getByRole('checkbox', checkbox('일곱 번째')));

    expect(getByRole('checkbox', checkbox('일곱 번째')).props.accessibilityState.checked).toBe(
      false,
    );
    expect(getByText('프로필에는 6개까지 보여줄 수 있어요')).toBeTruthy();
  });

  it('keeps the sections and guides to add one when there is no portfolio', async () => {
    const { getByText, getByRole } = await renderScreen([]).result;

    expect(getByText('노출 중 0')).toBeTruthy();
    expect(getByText('보관함 0')).toBeTruthy();
    expect(getByText(/아직 포트폴리오가 없어요/)).toBeTruthy();
    expect(getByRole('button', { name: '새 포트폴리오 추가' })).toBeTruthy();
  });

  it('saves the showcase and the representative, then closes', async () => {
    const { result, onSave, onDone } = renderScreen(items);
    const { getByRole } = await result;

    await fireEvent.press(getByRole('checkbox', checkbox('ESG 챌린지')));
    await fireEvent.press(getByRole('button', { name: '서울 따릉이, 대표로 지정' }));
    await fireEvent.press(getByRole('button', { name: '저장하기' }));

    expect(onSave).toHaveBeenCalledWith({ showcaseIds: [1, 2, 3], representativeId: 2 });
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('sends one save even when pressed again while saving', async () => {
    let finish: () => void = () => {};
    const onSave = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { result, onDone } = renderScreen(items, onSave);
    const { getByRole } = await result;

    await fireEvent.press(getByRole('checkbox', checkbox('ESG 챌린지')));
    await fireEvent.press(getByRole('button', { name: '저장하기' }));
    await fireEvent.press(getByRole('button', { name: '저장하기' }));
    await act(async () => finish());

    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it('stays and tells when saving fails', async () => {
    const { result, onDone } = renderScreen(
      items,
      jest.fn().mockRejectedValue(new Error('server')),
    );
    const { getByRole } = await result;

    await fireEvent.press(getByRole('checkbox', checkbox('ESG 챌린지')));
    await fireEvent.press(getByRole('button', { name: '저장하기' }));

    expect(Alert.alert).toHaveBeenCalledWith('저장하지 못했어요', '잠시 후 다시 시도해 주세요');
    expect(onDone).not.toHaveBeenCalled();
    // 다시 누를 수 있어요
    expect(getByRole('button', { name: '저장하기' }).props.accessibilityState.disabled).toBe(false);
  });

  it('tells separately when only the representative failed', async () => {
    const failure = new RepresentativeSaveError(new Error('server'));
    const { result, onDone } = renderScreen(items, jest.fn().mockRejectedValue(failure));
    const { getByRole } = await result;

    await fireEvent.press(getByRole('button', { name: '서울 따릉이, 대표로 지정' }));
    await fireEvent.press(getByRole('button', { name: '저장하기' }));

    expect(Alert.alert).toHaveBeenCalledWith(
      '대표 포트폴리오를 바꾸지 못했어요',
      '프로필에 보이는 포트폴리오는 저장됐어요. 잠시 후 다시 시도해 주세요',
    );
    expect(onDone).not.toHaveBeenCalled();
  });

  it('makes the small checkbox and star buttons at least 44 wide and tall to touch', async () => {
    const { getByRole } = await renderScreen(items).result;
    // 보이는 크기 + 양쪽 hitSlop이 44 이상이어야 해요
    const touchWidth = (visible: number, hitSlop: { left: number; right: number }) =>
      visible + hitSlop.left + hitSlop.right;

    const check = getByRole('checkbox', checkbox('찾아줘'));
    const star = getByRole('button', { name: '찾아줘, 대표 포트폴리오' });

    expect(touchWidth(24, check.props.hitSlop)).toBeGreaterThanOrEqual(44);
    expect(touchWidth(36, star.props.hitSlop)).toBeGreaterThanOrEqual(44);
    expect(36 + star.props.hitSlop.top + star.props.hitSlop.bottom).toBeGreaterThanOrEqual(44);
  });

  it('keeps editing the list it opened with when a new list arrives', async () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    const onDone = jest.fn();
    const screen = (list: PortfolioItem[]) => (
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <PortfolioEditScreen items={list} onSave={onSave} onDone={onDone} />
      </SafeAreaProvider>
    );
    const { getByText, queryByText, rerender } = await render(screen(items));

    // 편집 중에 뒤에서 새 목록을 받아도 화면은 열 때의 목록 그대로예요
    await rerender(screen([...items, portfolio(4, '새로 생긴 항목', null)]));

    expect(queryByText('새로 생긴 항목')).toBeNull();
    expect(getByText('보관함 1')).toBeTruthy();
  });

  describe('after modifying or deleting from here', () => {
    const onSave = jest.fn().mockResolvedValue(undefined);
    const onPressItem = jest.fn();
    const screen = (list: PortfolioItem[]) => (
      <SafeAreaProvider initialMetrics={SAFE_AREA}>
        <PortfolioEditScreen
          items={list}
          onPressItem={onPressItem}
          onSave={onSave}
          onDone={jest.fn()}
        />
      </SafeAreaProvider>
    );

    it('opens the item to modify it', async () => {
      const { getByRole } = await render(screen(items));

      await fireEvent.press(getByRole('button', { name: '서울 따릉이' }));

      expect(onPressItem).toHaveBeenCalledWith(items[1]);
    });

    it('shows the modified title right away and keeps what was being edited', async () => {
      const { getByRole, getByText, queryByText, rerender } = await render(screen(items));
      await fireEvent.press(getByRole('checkbox', checkbox('ESG 챌린지')));

      await rerender(screen(items.map((it) => (it.id === 2 ? { ...it, title: '따릉이 2' } : it))));

      expect(getByText('따릉이 2')).toBeTruthy();
      expect(queryByText('서울 따릉이')).toBeNull();
      expect(getByText('노출 중 3')).toBeTruthy();
    });

    it('drops a deleted item without counting it as a change, and does not save it', async () => {
      const { getByRole, getByText, queryByText, rerender } = await render(screen(items));
      const save = () => getByRole('button', { name: '저장하기' });

      // 대표였던 항목을 삭제했어요
      await rerender(screen(items.filter((it) => it.id !== 1)));

      expect(queryByText('찾아줘')).toBeNull();
      expect(getByText('노출 중 1')).toBeTruthy();
      expect(save().props.accessibilityState).toMatchObject({ disabled: true });

      await fireEvent.press(getByRole('checkbox', checkbox('ESG 챌린지')));
      await fireEvent.press(save());

      expect(onSave).toHaveBeenCalledWith({ showcaseIds: [2, 3], representativeId: null });
    });
  });
});
