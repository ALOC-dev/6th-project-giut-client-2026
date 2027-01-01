import { useMutationState } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';

import { useMyPortfolioItems } from '@/api/portfolio';

import PortfolioEditRoute from '../edit';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: (href: unknown) => mockPush(href) },
}));
jest.mock('@tanstack/react-query', () => ({ useMutationState: jest.fn() }));
jest.mock('@/api/portfolio', () => ({
  portfolioKeys: { create: () => ['portfolio', 'create'] },
  useMyPortfolioItems: jest.fn(),
  useSavePortfolioShowcase: () => ({ mutateAsync: jest.fn() }),
}));
// 화면 자체는 따로 테스트해서, 여기서는 어떤 목록으로 열렸는지만 봐요
// 진짜 화면처럼 처음 받은 목록을 고정해서, 다시 시작했는지(새로 그려졌는지) 알 수 있어요
jest.mock('@/screens/portfolio-edit', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  const { useState: mockUseState } = jest.requireActual<typeof import('react')>('react');
  return {
    PortfolioEditScreen: ({
      items,
      onPressItem,
    }: {
      items: { title: string }[];
      onPressItem: (item: { id: number }) => void;
    }) => {
      mockOnPressItem = onPressItem;
      const [frozen] = mockUseState(items);
      return <MockText>{`편집: ${frozen.map((item) => item.title).join(', ')}`}</MockText>;
    },
  };
});
jest.mock('@/components/ui', () => {
  const { Text: MockText } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    LoadingView: () => <MockText>로딩</MockText>,
    ErrorView: ({ title }: { title: string }) => <MockText>{title}</MockText>,
    StatusScreen: ({ children }: { children: unknown }) => children,
  };
});

let mockOnPressItem: (item: { id: number }) => void;
const mockedUseMyPortfolioItems = useMyPortfolioItems as jest.Mock;
const mockedUseMutationState = useMutationState as jest.Mock;

type Item = { id?: number; title: string };

function query(state: {
  data?: Item[];
  isError?: boolean;
  isFetching?: boolean;
  isFetchedAfterMount: boolean;
}) {
  mockedUseMyPortfolioItems.mockReturnValue({
    isError: false,
    isFetching: false,
    refetch: jest.fn(),
    ...state,
  });
}

// 성공한 포트폴리오 추가들 (요청 시각, 만든 항목 ID)
function created(...mutations: { at: number; id: number }[]) {
  mockedUseMutationState.mockReturnValue(mutations);
}

beforeEach(() => {
  created();
});

describe('PortfolioEditRoute', () => {
  it('waits for a fresh list even when an old one is stored', async () => {
    query({ data: [{ title: '오래된 목록' }], isFetchedAfterMount: false });

    const { getByText, queryByText } = await render(<PortfolioEditRoute />);

    expect(getByText('로딩')).toBeTruthy();
    expect(queryByText(/편집/)).toBeNull();
  });

  it('opens the editor with the list loaded after opening', async () => {
    query({ data: [{ title: '새 목록' }], isFetchedAfterMount: true });

    const { getByText } = await render(<PortfolioEditRoute />);

    expect(getByText('편집: 새 목록')).toBeTruthy();
  });

  it('does not edit the stored list when loading it again fails', async () => {
    query({ data: [{ title: '오래된 목록' }], isError: true, isFetchedAfterMount: true });

    const { getByText, queryByText } = await render(<PortfolioEditRoute />);

    expect(getByText('포트폴리오를 불러오지 못했어요')).toBeTruthy();
    expect(queryByText(/편집/)).toBeNull();
  });

  it('keeps the editor open when loading again in the background fails', async () => {
    query({ data: [{ id: 1, title: 'A' }], isFetchedAfterMount: true });
    const screen = await render(<PortfolioEditRoute />);

    // 앱으로 돌아오거나 수정·삭제한 뒤 다시 받다가 실패해도, 편집하던 내용이 사라지지 않아요
    query({ data: [{ id: 1, title: 'A' }], isError: true, isFetchedAfterMount: true });
    await screen.rerender(<PortfolioEditRoute />);

    expect(screen.getByText('편집: A')).toBeTruthy();
    expect(screen.queryByText('포트폴리오를 불러오지 못했어요')).toBeNull();
  });

  describe('after adding a portfolio', () => {
    const A = { id: 1, title: 'A' };
    const B = { id: 2, title: 'B' };

    it('waits for the list with the new item, then starts editing again with it', async () => {
      query({ data: [A], isFetchedAfterMount: true });
      const screen = await render(<PortfolioEditRoute />);
      expect(screen.getByText('편집: A')).toBeTruthy();

      // 추가에 성공했고 새 목록을 받는 중이에요
      created({ at: 20, id: 2 });
      query({ data: [A], isFetching: true, isFetchedAfterMount: true });
      await screen.rerender(<PortfolioEditRoute />);
      expect(screen.getByText('로딩')).toBeTruthy();

      query({ data: [B, A], isFetchedAfterMount: true });
      await screen.rerender(<PortfolioEditRoute />);
      expect(screen.getByText('편집: B, A')).toBeTruthy();
    });

    it('starts again right away when the new list arrived before this screen noticed the add', async () => {
      query({ data: [A], isFetchedAfterMount: true });
      const screen = await render(<PortfolioEditRoute />);

      // 화면이 늦게 그려져서, 알아챘을 때 이미 새 목록이 와 있어요 (예전에는 여기서 멈췄어요)
      created({ at: 20, id: 2 });
      query({ data: [B, A], isFetchedAfterMount: true });
      await screen.rerender(<PortfolioEditRoute />);

      expect(screen.getByText('편집: B, A')).toBeTruthy();
    });

    it('does not wait forever when the new item never shows up', async () => {
      query({ data: [A], isFetchedAfterMount: true });
      const screen = await render(<PortfolioEditRoute />);

      created({ at: 20, id: 2 });
      query({ data: [A], isFetching: false, isFetchedAfterMount: true });
      await screen.rerender(<PortfolioEditRoute />);

      expect(screen.queryByText('로딩')).toBeNull();
    });

    it('keeps editing when a list arrives without a new portfolio', async () => {
      query({ data: [A], isFetchedAfterMount: true });
      const screen = await render(<PortfolioEditRoute />);

      query({ data: [{ id: 1, title: 'A2' }], isFetchedAfterMount: true });
      await screen.rerender(<PortfolioEditRoute />);

      expect(screen.getByText('편집: A')).toBeTruthy();
    });

    it('does not start again when an old add is forgotten', async () => {
      // 열 때 이미 있던 추가 기록은 다시 시작할 이유가 아니에요
      created({ at: 5, id: 1 });
      query({ data: [A], isFetchedAfterMount: true });
      const screen = await render(<PortfolioEditRoute />);

      // 시간이 지나 기록이 지워져도 그대로예요
      created();
      query({ data: [{ id: 1, title: 'A2' }], isFetchedAfterMount: true });
      await screen.rerender(<PortfolioEditRoute />);

      expect(screen.getByText('편집: A')).toBeTruthy();
    });

    it('shows the error when the new list cannot be loaded', async () => {
      query({ data: [A], isFetchedAfterMount: true });
      const screen = await render(<PortfolioEditRoute />);

      created({ at: 20, id: 2 });
      query({ data: [A], isError: true, isFetching: false, isFetchedAfterMount: true });
      await screen.rerender(<PortfolioEditRoute />);

      expect(screen.getByText('포트폴리오를 불러오지 못했어요')).toBeTruthy();
    });
  });

  it('opens an item to modify it, telling it to come back here', async () => {
    query({ data: [{ id: 7, title: '기웃' }], isFetchedAfterMount: true });
    await render(<PortfolioEditRoute />);

    mockOnPressItem({ id: 7 });

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/portfolio/modify/[id]',
      params: { id: '7', from: 'edit' },
    });
  });
});
